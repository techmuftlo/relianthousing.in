import type { JSX } from "react";
import { Navigate } from "react-router";
import { jwtDecode } from "jwt-decode";

const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  if (typeof window === "undefined") {
    return children;
  }

  const token = localStorage.getItem("adminToken") || localStorage.getItem("token");

  if (!token) return <Navigate to="/admin/login" replace />;

  try {
    const decoded: any = jwtDecode(token);

    if (decoded.exp * 1000 < Date.now()) {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("token");
      return <Navigate to="/admin/login" replace />;
    }

    return children;
  } catch {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("token");
    return <Navigate to="/admin/login" replace />;
  }
};

export default ProtectedRoute;
