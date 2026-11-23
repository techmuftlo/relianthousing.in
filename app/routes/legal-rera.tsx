import type { Route } from "./+types/legal-rera";
import ReraGuidelines from "../pages/legal/rera";

export const meta: Route.MetaFunction = () => [
  { title: "RERA Guidelines | Reliant Housing" },
  { name: "description", content: "RERA Guidelines and Compliances by Reliant Housing Jaipur." },
  { property: "og:title", content: "RERA Guidelines | Reliant Housing" },
];

export default function LegalRera() {
  return <ReraGuidelines />;
}

