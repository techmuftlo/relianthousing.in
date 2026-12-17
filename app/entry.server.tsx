import { PassThrough } from "node:stream";
import type { EntryContext, RouterContextProvider } from "react-router";
import { createReadableStreamFromReadable } from "@react-router/node";
import { ServerRouter } from "react-router";
import { isbot } from "isbot";
import type { RenderToPipeableStreamOptions } from "react-dom/server";
import { renderToPipeableStream } from "react-dom/server";
import { getCorsHeaders } from "./lib/cors.server";

import { wakeNotificationWorker } from "./lib/notificationWorker.server";

// Start draining durable pending notifications on Node server boot, even when
// nobody submits a new form. The flag is set by npm start, not during builds.
if (process.env.NOTIFICATION_WORKER_ENABLED === "1") wakeNotificationWorker();

export const streamTimeout = 5_000;

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  loadContext: RouterContextProvider,
) {
  // CORS Preflight handling for any route handled by SSR
  if (request.method.toUpperCase() === "OPTIONS") {
    const cors = getCorsHeaders(request);
    for (const [k, v] of Object.entries(cors)) {
      responseHeaders.set(k, v);
    }
    return new Response(null, {
      status: 204,
      headers: responseHeaders,
    });
  }

  // HEAD method support (RFC 9110)
  if (request.method.toUpperCase() === "HEAD") {
    return new Response(null, {
      status: responseStatusCode,
      headers: responseHeaders,
    });
  }

  // Set standard security headers
  responseHeaders.set("X-Content-Type-Options", "nosniff");
  responseHeaders.set("X-Frame-Options", "SAMEORIGIN");
  responseHeaders.set("Referrer-Policy", "strict-origin-when-cross-origin");
  responseHeaders.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  responseHeaders.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");

  const requestPath = new URL(request.url).pathname;
  if (requestPath === "/admin" || requestPath.startsWith("/admin/") || responseStatusCode === 404) {
    responseHeaders.set("X-Robots-Tag", "noindex, nofollow");
  }

  // If request has Origin header, attach CORS headers
  const origin = request.headers.get("origin");
  if (origin) {
    const cors = getCorsHeaders(request);
    for (const [k, v] of Object.entries(cors)) {
      if (!responseHeaders.has(k)) {
        responseHeaders.set(k, v);
      }
    }
  }

  return new Promise((resolve, reject) => {
    let shellRendered = false;
    let userAgent = request.headers.get("user-agent");

    let readyOption: keyof RenderToPipeableStreamOptions =
      (userAgent && isbot(userAgent)) || routerContext.isSpaMode
        ? "onAllReady"
        : "onShellReady";

    let timeoutId: ReturnType<typeof setTimeout> | undefined = setTimeout(
      () => abort(),
      streamTimeout + 1000,
    );

    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={routerContext} url={request.url} />,
      {
        [readyOption]() {
          shellRendered = true;
          const body = new PassThrough({
            final(callback) {
              clearTimeout(timeoutId);
              timeoutId = undefined;
              callback();
            },
          });
          const stream = createReadableStreamFromReadable(body);

          responseHeaders.set("Content-Type", "text/html; charset=utf-8");

          resolve(
            new Response(stream, {
              headers: responseHeaders,
              status: responseStatusCode,
            }),
          );

          pipe(body);
        },
        onShellError(error: unknown) {
          reject(error);
        },
        onError(error: unknown) {
          responseStatusCode = 500;
          if (shellRendered) {
            console.error("SSR rendering stream error:", error);
          }
        },
      },
    );
  });
}

