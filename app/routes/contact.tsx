import type { Route } from "./+types/contact";
import ContactPage from "../pages/contact";
import { socialMeta } from "../lib/seo";

export const meta: Route.MetaFunction = () =>
  socialMeta({
    title: "Contact Us | Reliant Housing Jaipur",
    description:
      "Get in touch with Reliant Housing. Schedule a site visit or enquire about 2, 3 & 4 BHK luxury apartments in Mansarovar, Jaipur.",
    path: "/contact",
    image: "/images/contact.png",
  });

export default function Contact() {
  return <ContactPage />;
}

