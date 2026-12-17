import dns from "node:dns";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";

const HEALTHY_IP_TTL_MS = 60_000;
const STAGGER_MS = 150;
const PER_IP_CONNECT_TIMEOUT_MS = 3_000;

const healthyIpCache = new Map();

export function clearHealthyIpCache() {
  healthyIpCache.clear();
}

export function isNativeFetch() {
  if (typeof globalThis.fetch !== "function") return false;
  const src = Function.prototype.toString.call(globalThis.fetch);
  return (
    globalThis.fetch.name === "fetch" &&
    (src.includes("undici") || src.includes("[native code]"))
  );
}

export async function connectFirstHealthyAddress(options) {
  const {
    addresses,
    port,
    signal,
    perIpTimeoutMs = PER_IP_CONNECT_TIMEOUT_MS,
    staggerMs = STAGGER_MS,
    connectFn = (opts) => net.createConnection(opts),
  } = options;

  if (addresses.length === 0) {
    throw new Error("No addresses provided for connection");
  }
  if (signal?.aborted) {
    throw signal.reason;
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let nextIndex = 0;
    let finishedCount = 0;
    let staggerTimer;
    const activeSockets = new Set();
    const ipTimers = new Set();
    const errors = [];

    const cleanup = (winner) => {
      if (staggerTimer) {
        clearTimeout(staggerTimer);
        staggerTimer = undefined;
      }
      for (const timer of ipTimers) clearTimeout(timer);
      ipTimers.clear();
      signal?.removeEventListener("abort", onAbort);
      for (const sock of activeSockets) {
        if (sock !== winner) {
          sock.removeAllListeners();
          sock.destroy();
        }
      }
      activeSockets.clear();
    };

    const failIfAllDone = () => {
      if (settled || finishedCount < addresses.length) return;
      settled = true;
      cleanup();
      if (errors.length === 1) {
        reject(errors[0]);
      } else {
        reject(new AggregateError(errors, "All resolved IP connection attempts failed"));
      }
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(signal?.reason || new DOMException("The operation was aborted", "AbortError"));
    };

    signal?.addEventListener("abort", onAbort, { once: true });

    const startNext = () => {
      if (settled || nextIndex >= addresses.length) return;
      const target = addresses[nextIndex++];
      const socket = connectFn({
        host: target.address,
        port,
        family: target.family,
      });
      activeSockets.add(socket);

      let attemptDone = false;
      const timer = setTimeout(() => {
        if (settled || attemptDone) return;
        attemptDone = true;
        ipTimers.delete(timer);
        activeSockets.delete(socket);
        socket.removeAllListeners();
        socket.destroy();
        errors.push(
          Object.assign(
            new Error(`Connect Timeout Error (${target.address}:${port}, timeout: ${perIpTimeoutMs}ms)`),
            {
              name: "ConnectTimeoutError",
              code: "UND_ERR_CONNECT_TIMEOUT",
              address: target.address,
              port,
            }
          )
        );
        finishedCount++;
        if (nextIndex < addresses.length) {
          if (staggerTimer) clearTimeout(staggerTimer);
          startNext();
        }
        failIfAllDone();
      }, perIpTimeoutMs);
      ipTimers.add(timer);

      const onConnect = () => {
        if (settled || attemptDone) return;
        attemptDone = true;
        settled = true;
        socket.removeListener("error", onError);
        socket.removeListener("connect", onConnect);
        cleanup(socket);
        resolve({ socket, address: target });
      };

      const onError = (err) => {
        if (settled || attemptDone) return;
        attemptDone = true;
        ipTimers.delete(timer);
        clearTimeout(timer);
        activeSockets.delete(socket);
        socket.removeAllListeners();
        socket.destroy();
        errors.push(err);
        finishedCount++;
        if (nextIndex < addresses.length) {
          if (staggerTimer) clearTimeout(staggerTimer);
          startNext();
        }
        failIfAllDone();
      };

      socket.once("connect", onConnect);
      socket.once("error", onError);

      if (nextIndex < addresses.length && !settled) {
        staggerTimer = setTimeout(startNext, staggerMs);
      }
    };

    startNext();
  });
}

export function orderWithCachedIp(hostname, raw) {
  const seen = new Set();
  const unique = [];
  for (const item of raw) {
    const key = `${item.address}:${item.family}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }

  const cached = healthyIpCache.get(hostname);
  if (!cached || cached.expiresAt <= Date.now()) {
    if (cached) healthyIpCache.delete(hostname);
    return unique;
  }

  const idx = unique.findIndex(
    (item) => item.address === cached.address && item.family === cached.family
  );
  if (idx === -1) {
    healthyIpCache.delete(hostname);
    return unique;
  }
  if (idx === 0) return unique;

  return [unique[idx], ...unique.slice(0, idx), ...unique.slice(idx + 1)];
}

export async function postJsonHttpsWithFailover(endpoint, body, signal, options = {}) {
  const lookupFn =
    options.lookupFn || ((hostname) => dns.promises.lookup(hostname, { all: true }));
  const raw = await lookupFn(endpoint.hostname);
  if (!raw.length) {
    throw Object.assign(new Error(`getaddrinfo ENOTFOUND ${endpoint.hostname}`), {
      code: "ENOTFOUND",
      hostname: endpoint.hostname,
    });
  }

  const ordered = orderWithCachedIp(endpoint.hostname, raw);
  const port = endpoint.port ? Number(endpoint.port) : 443;

  let socket;
  let chosen;
  try {
    const connected = await connectFirstHealthyAddress({
      addresses: ordered,
      port,
      signal,
    });
    socket = connected.socket;
    chosen = connected.address;
    healthyIpCache.set(endpoint.hostname, {
      ...chosen,
      expiresAt: Date.now() + HEALTHY_IP_TTL_MS,
    });
  } catch (err) {
    healthyIpCache.delete(endpoint.hostname);
    throw err;
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const finishError = (err) => {
      if (settled) return;
      settled = true;
      healthyIpCache.delete(endpoint.hostname);
      reject(err);
    };

    const req = https.request(
      {
        hostname: endpoint.hostname,
        port,
        path: `${endpoint.pathname}${endpoint.search}`,
        method: "POST",
        headers: {
          Host: endpoint.host,
          "Content-Type": "application/json",
          Accept: "application/json",
          "Content-Length": String(Buffer.byteLength(body)),
        },
        agent: false,
        createConnection: () =>
          tls.connect({
            socket,
            ...(net.isIP(endpoint.hostname) ? {} : { servername: endpoint.hostname }),
            ...options.tlsOptions,
          }),
        signal,
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
        res.on("end", () => {
          if (settled) return;
          settled = true;
          const status = res.statusCode ?? 500;
          const rawCt = res.headers["content-type"];
          const contentType = Array.isArray(rawCt) ? rawCt[0] : rawCt;
          resolve({
            status,
            ok: status >= 200 && status < 300,
            contentType: contentType?.split(";")[0],
            text: Buffer.concat(chunks).toString("utf8"),
          });
        });
        res.on("error", finishError);
      }
    );

    req.on("error", finishError);
    req.write(body);
    req.end();
  });
}

