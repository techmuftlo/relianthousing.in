import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { getAdminByAdminId } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { checkRateLimit, getClientIp } from "../../lib/rateLimit.server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "reliant-secret-key-super-secure-2026";

export async function loader({ request }: LoaderFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;
  return corsError("Method not allowed", 405, request);
}

export async function action({ request }: ActionFunctionArgs) {
  const preflight = handleCorsPreflight(request);
  if (preflight) return preflight;

  if (request.method !== "POST") {
    return corsError("Method not allowed", 405, request);
  }

  const clientIp = getClientIp(request);
  // Rate limit: max 5 login attempts per 15 minutes per IP
  const rateLimit = checkRateLimit(`login:${clientIp}`, 5, 15 * 60 * 1000);
  if (rateLimit.limited) {
    return corsError(
      `Too many login attempts. Please try again after ${rateLimit.resetSeconds} seconds.`,
      429,
      request
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const id = typeof body.id === "string" ? body.id.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!id || !password) {
      return corsError("Admin ID and password are required", 400, request);
    }

    if (id.length > 100 || password.length > 200) {
      return corsError("Invalid credentials format", 400, request);
    }

    const admin = await getAdminByAdminId(id);
    if (!admin) {
      // Use generic error to avoid user enumeration
      return corsError("Invalid credentials", 401, request);
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return corsError("Invalid credentials", 401, request);
    }

    const token = jwt.sign(
      { id: admin.admin_id, adminId: admin.admin_id },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    return corsResponse(
      {
        message: "Login successful",
        token,
      },
      { status: 200 },
      request
    );
  } catch (err: any) {
    console.error("Admin login error:", err);
    return corsError("An unexpected server error occurred", 500, request);
  }
}
