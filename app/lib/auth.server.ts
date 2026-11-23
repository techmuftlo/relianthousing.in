import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "reliant-secret-key-super-secure-2026";

export interface AuthResult {
  valid: boolean;
  adminId?: string;
  error?: string;
}

export function verifyAdminToken(request: Request): AuthResult {
  const authHeader =
    request.headers.get("authorization") ||
    request.headers.get("Authorization") ||
    "";
  let token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : authHeader.trim();

  if (!token) {
    token =
      request.headers.get("x-admin-token") ||
      request.headers.get("x-access-token") ||
      "";
  }

  if (!token) {
    const cookie = request.headers.get("cookie") || "";
    const match = cookie.match(/(?:adminToken|token)=([^;]+)/);
    if (match) {
      token = decodeURIComponent(match[1].trim());
    }
  }

  if (!token) {
    return { valid: false, error: "Authentication token required" };
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      id?: string;
      adminId?: string;
      [key: string]: any;
    };
    return {
      valid: true,
      adminId: decoded.id || decoded.adminId || "admin",
    };
  } catch (err: any) {
    return { valid: false, error: "Invalid or expired token" };
  }
}

