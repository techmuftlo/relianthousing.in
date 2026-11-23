import type { Route } from "./+types/contact";
import ContactPage from "../pages/contact";

export const meta: Route.MetaFunction = () => [
  { title: "Contact Us | Reliant Housing Jaipur" },
  {
    name: "description",
    content:
      "Get in touch with Reliant Housing. Schedule a site visit or enquire about 2, 3 & 4 BHK luxury apartments in Mansarovar, Jaipur.",
  },
  { property: "og:title", content: "Contact Us | Reliant Housing Jaipur" },
  { property: "og:url", content: "https://relianthousing.in/contact" },
];

export default function Contact() {
  return <ContactPage />;
}

