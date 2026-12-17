import type { Route } from "./+types/events";
import Gallery from "../pages/events";
import { getAllEvents } from "../lib/db.server";
import { socialMeta } from "../lib/seo";

export const meta: Route.MetaFunction = ({ loaderData }) => {
  const firstEventImage = loaderData?.events?.[0]?.images?.[0];
  return socialMeta({
    title: "Events & Gallery | Reliant Housing Jaipur",
    description:
      "View pictures and updates from recent events, site visits, and ceremonies at Reliant Housing.",
    path: "/events",
    image: firstEventImage || "/images/event-bg.jpg",
  });
};

export async function loader() {
  const events = await getAllEvents();
  return { events };
}

export default function Events() {
  return <Gallery />;
}

