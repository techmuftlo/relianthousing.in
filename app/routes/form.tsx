import type { Route } from "./+types/form";
import FormPage from "../pages/form";
import { socialMeta } from "../lib/seo";

const FORM_META: Record<string, { title: string; description: string }> = {
  "customer-inquiry": {
    title: "Customer Inquiry | Reliant Housing",
    description:
      "Have questions about flats in Jaipur? Fill out our customer inquiry form for pricing, floor plans, and site visits.",
  },
  "vendor-registration": {
    title: "Vendor Registration | Reliant Housing",
    description:
      "Register as a vendor with Reliant Housing and partner on premium residential projects in Jaipur.",
  },
  "channel-partner-registration": {
    title: "Channel Partner Registration | Reliant Housing",
    description:
      "Become a channel partner with Reliant Housing and access exclusive opportunities across premium residential projects in Jaipur.",
  },
};

export const meta: Route.MetaFunction = ({ params }) => {
  const formID = params.formID || "";
  const info = FORM_META[formID];
  const path = `/form/${formID}`;
  return socialMeta({
    title: info?.title || "Enquiry Form | Reliant Housing",
    description: info?.description || "Submit your enquiry to Reliant Housing.",
    path,
    image: "/images/form-bg.png",
  });
};

export default function FormRoute() {
  return <FormPage />;
}

