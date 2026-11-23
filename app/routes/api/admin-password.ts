import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { getAdminByAdminId, updateAdminPassword } from "../../lib/db.server";
import { corsResponse, corsError, handleCorsPreflight } from "../../lib/cors.server";
import { verifyAdminToken } from "../../lib/auth.server";
import bcrypt from "bcryptjs";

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

  const auth = verifyAdminToken(request);
  if (!auth.valid) {
    return corsError(auth.error || "Unauthorized", 401, request);
  }

  try {
    const { oldPassword, newPassword } = await request.json();

    if (!oldPassword || !newPassword) {
      return corsError("All fields are required", 400, request);
    }

    const admin = await getAdminByAdminId(auth.adminId || "");
    if (!admin) {
      return corsError("Admin not found", 404, request);
    }

    const isMatch = await bcrypt.compare(oldPassword, admin.password);
    if (!isMatch) {
      return corsError("Old password is incorrect", 400, request);
    }

    const isSame = await bcrypt.compare(newPassword, admin.password);
    if (isSame) {
      return corsError("New password must be different", 400, request);
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await updateAdminPassword(admin.admin_id, hashed);

    return corsResponse(
      { message: "Password updated successfully" },
      { status: 200 },
      request
    );
  } catch (err: any) {
    console.error("Change password error:", err);
    return corsError("Server error", 500, request);
  }
}
