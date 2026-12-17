import type net from "node:net";
import type tls from "node:tls";

export interface HttpPostResult {
  status: number;
  ok: boolean;
  contentType?: string;
  text: string;
}

export type ResolvedAddress = { address: string; family: number };

export function clearHealthyIpCache(): void;
export function isNativeFetch(): boolean;
export function connectFirstHealthyAddress(options: {
  addresses: ResolvedAddress[];
  port: number;
  signal?: AbortSignal;
  perIpTimeoutMs?: number;
  staggerMs?: number;
  connectFn?: (opts: { host: string; port: number; family?: number }) => net.Socket;
}): Promise<{ socket: net.Socket; address: ResolvedAddress }>;
export function orderWithCachedIp(hostname: string, raw: ResolvedAddress[]): ResolvedAddress[];
export function postJsonHttpsWithFailover(
  endpoint: URL,
  body: string,
  signal: AbortSignal,
  options?: {
    lookupFn?: (hostname: string) => Promise<ResolvedAddress[]>;
    tlsOptions?: Partial<tls.ConnectionOptions>;
  }
): Promise<HttpPostResult>;

