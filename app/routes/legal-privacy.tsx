import type { Route } from "./+types/legal-privacy";
import PrivacyPolicy from "../pages/legal/privacy";

export const meta: Route.MetaFunction = () => [
  { title: "Privacy Policy | Reliant Housing" },
  { name: "description", content: "Privacy Policy of Reliant Housing Jaipur." },
  { property: "og:title", content: "Privacy Policy | Reliant Housing" },
];

export default function LegalPrivacy() {
  return <PrivacyPolicy />;
}

