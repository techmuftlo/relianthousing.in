import type { Route } from "./+types/admin-login";
import AdminLogin from "../pages/AdminLogin";

export const meta: Route.MetaFunction = () => [
  { title: "Admin Login | Reliant Housing" },
  { name: "robots", content: "noindex, nofollow" },
];

export default function AdminLoginRoute() {
  return <AdminLogin />;
}

