import type { Route } from "./+types/about";
import AboutPage from "../pages/about";

export const meta: Route.MetaFunction = () => [
  { title: "About Us | Reliant Housing - Builders in Jaipur" },
  {
    name: "description",
    content:
      "Learn about Reliant Housing, our vision, mission, and leadership team delivering quality residential apartments in Jaipur.",
  },
  { property: "og:title", content: "About Us | Reliant Housing" },
  { property: "og:url", content: "https://relianthousing.in/about" },
];

export default function About() {
  return <AboutPage />;
}

