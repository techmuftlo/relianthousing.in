import type { Route } from "./+types/about";
import AboutPage from "../pages/about";
import { socialMeta } from "../lib/seo";

export const meta: Route.MetaFunction = () =>
  socialMeta({
    title: "About Us | Reliant Housing - Builders in Jaipur",
    description:
      "Learn about Reliant Housing, our vision, mission, and leadership team delivering quality residential apartments in Jaipur.",
    path: "/about",
    image: "/images/about-bg.jpg",
  });

export default function About() {
  return <AboutPage />;
}

