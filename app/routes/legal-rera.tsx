import type { Route } from "./+types/legal-rera";
import ReraGuidelines from "../pages/legal/rera";
import { socialMeta } from "../lib/seo";

export const meta: Route.MetaFunction = () =>
  socialMeta({
    title: "RERA Guidelines | Reliant Housing",
    description: "RERA Guidelines and Compliances by Reliant Housing Jaipur.",
    path: "/legal/rera",
  });

export default function LegalRera() {
  return <ReraGuidelines />;
}

