const ALLOWED_ORIGIN_PATTERNS = [
  /^https?:\/\/localhost(:\d+)?$/,
  /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
  /^https:\/\/([a-zA-Z0-9-]+\.)*relianthousing\.in$/,
  /^https:\/\/reliant-backend-kappa\.vercel\.app$/,
];

export function isOriginAllowed(origin?: string | null): boolean {
  if (!origin) return true;
  return ALLOWED_ORIGIN_PATTERNS.some((pattern) => pattern.test(origin));
}

export function getCorsHeaders(request?: Request): Record<string, string> {
  const origin = request?.headers.get("origin");
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, X-Requested-With, Accept, Origin, x-recaptcha-token, x-admin-token",
    "Access-Control-Max-Age": "86400",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };

  if (origin && isOriginAllowed(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Credentials"] = "true";
  } else if (!origin) {
    headers["Access-Control-Allow-Origin"] = "*";
  } else {
    // Untrusted cross-origin request
    headers["Access-Control-Allow-Origin"] = "https://www.relianthousing.in";
  }

  return headers;
}

export function handleCorsPreflight(request: Request): Response | null {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: getCorsHeaders(request),
    });
  }
  return null;
}

export function corsResponse(
  data: any,
  init?: ResponseInit,
  request?: Request
): Response {
  const corsHeaders = getCorsHeaders(request);
  const headers = new Headers(init?.headers);

  for (const [key, value] of Object.entries(corsHeaders)) {
    headers.set(key, value);
  }

  // Ensure JSON content type if data is provided and not raw response
  if (!headers.has("Content-Type") && data !== null && data !== undefined) {
    headers.set("Content-Type", "application/json; charset=utf-8");
  }

  return new Response(JSON.stringify(data), {
    ...init,
    headers,
  });
}

export function corsError(
  message: string,
  status = 500,
  request?: Request,
  extra?: Record<string, any>
): Response {
  // Prevent leaking raw internal database errors to clients in production
  const isProd = process.env.NODE_ENV === "production";
  const safeMessage =
    isProd && status >= 500
      ? "An internal server error occurred. Please try again later."
      : message;

  return corsResponse(
    {
      success: false,
      message: safeMessage,
      ...extra,
    },
    { status },
    request
  );
}
