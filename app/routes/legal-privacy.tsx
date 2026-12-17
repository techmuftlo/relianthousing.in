import type { Route } from "./+types/legal-privacy";
import PrivacyPolicy from "../pages/legal/privacy";
import { socialMeta } from "../lib/seo";

export const meta: Route.MetaFunction = () =>
  socialMeta({
    title: "Privacy Policy | Reliant Housing",
    description: "Privacy Policy of Reliant Housing Jaipur.",
    path: "/legal/privacy",
  });

export default function LegalPrivacy() {
  return <PrivacyPolicy />;
}

