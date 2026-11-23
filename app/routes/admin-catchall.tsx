import type { Route } from "./+types/admin-catchall";
import ProtectedRoute from "../components/ProtectedRoute";
import AdminRoutes from "../pages/admin/AdminRoutes";

export const meta: Route.MetaFunction = () => [
  { title: "Admin Portal | Reliant Housing" },
  { name: "robots", content: "noindex, nofollow" },
];

export default function AdminCatchAll() {
  return (
    <ProtectedRoute>
      <AdminRoutes />
    </ProtectedRoute>
  );
}

