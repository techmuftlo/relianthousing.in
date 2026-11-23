import type { Route } from "./+types/events";
import Gallery from "../pages/events";
import { getAllEvents } from "../lib/db.server";

export const meta: Route.MetaFunction = () => [
  { title: "Events & Gallery | Reliant Housing Jaipur" },
  {
    name: "description",
    content: "View pictures and updates from recent events, site visits, and ceremonies at Reliant Housing.",
  },
  { property: "og:title", content: "Events & Gallery | Reliant Housing" },
  { property: "og:url", content: "https://relianthousing.in/events" },
];

export async function loader() {
  const events = await getAllEvents();
  return { events };
}

export default function Events() {
  return <Gallery />;
}

