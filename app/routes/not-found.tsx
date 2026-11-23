import type { Route } from "./+types/not-found";
import NotFound from "../pages/not-found";

export const meta: Route.MetaFunction = () => [
  { title: "Page Not Found | Reliant Housing" },
  { name: "robots", content: "noindex, nofollow" },
];

export default function NotFoundRoute() {
  return <NotFound />;
}

