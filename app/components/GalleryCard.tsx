import { useState, useEffect } from "react";
import "./styles/GalleryCard.css";
import { getEvents } from "../api/api";

type EventData = {
    id: string;
    title: string;
    description: string;
    year: string | null;
    images: string[];
    cover: string;
};

export default function GalleryCard() {
    const [eventsData, setEventsData] = useState<EventData[]>([]);
    const [activeEvent, setActiveEvent] = useState<EventData | null>(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [expanded, setExpanded] = useState<string | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                setLoading(true);

                const res = await getEvents();

                const formattedEvents: EventData[] = res.data.data.map((event: any) => ({
                    id: event._id,
                    title: event.title,
                    description: event.description,
                    year: event.createdAt
                        ? new Date(event.createdAt).getFullYear().toString()
                        : null,
                    images: event.images?.length
                        ? event.images
                        : ["/images/gallery/default.jpg"],
                    cover: event.images?.[0] || "/images/gallery/default.jpg",
                }));

                setEventsData(formattedEvents);
            } catch (err) {
                console.error("Error fetching events:", err);
                setError(true);
            } finally {
                setLoading(false);
            }
        };

        fetchEvents();
    }, []);

    const toggleReadMore = (id: string) => {
        setExpanded(expanded === id ? null : id);
    };

    const openModal = (event: EventData) => {
        setActiveEvent(event);
        setCurrentIndex(0);
    };

    const closeModal = () => {
        setActiveEvent(null);
    };

    const nextSlide = () => {
        if (!activeEvent) return;

        setCurrentIndex((prev) =>
            prev === activeEvent.images.length - 1 ? 0 : prev + 1
        );
    };

    const prevSlide = () => {
        if (!activeEvent) return;

        setCurrentIndex((prev) =>
            prev === 0 ? activeEvent.images.length - 1 : prev - 1
        );
    };

    if (loading) {
        return (
            <section className="events-section">
                <div className="flex items-center justify-center min-h-[60vh] text-gray-500 text-lg">
                    Loading events...
                </div>
            </section>
        );
    }

    if (error) {
        return (
            <section className="events-section">
                <div className="flex items-center justify-center min-h-[60vh] text-gray-500 text-base md:text-lg">
                    Failed to load events. Please try again later.
                </div>
            </section>
        );
    }
    return (
        <>
            <section className="events-section">
                {eventsData.length === 0 ? (
                    <div className="flex items-center justify-center min-h-[60vh] text-gray-500 text-lg">
                        No events found.
                    </div>
                ) : (
                    <div className="events-grid">
                        {eventsData.map((event) => (
                            <div
                                key={event.id}
                                className="events-card"
                                onClick={() => openModal(event)}
                            >
                                <img src={event.cover} alt={event.title} />
                                <div className="events-card-content">
                                    <h4>{event.title}</h4>
                                    <hr color="#E0E0E0" />

                                    {event.year && <span>{event.year}</span>}

                                    <p className={expanded === event.id ? "expanded" : "clamped"}>
                                        {event.description}
                                    </p>

                                    {event.description.length > 120 && (
                                        <button
                                            className="read-more-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                toggleReadMore(event.id);
                                            }}
                                        >
                                            {expanded === event.id ? "Read Less" : "Read More"}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {activeEvent && (
                <div className="events-modal">
                    <button className="events-close" onClick={closeModal}>
                        ✕
                    </button>

                    <button className="events-prev" onClick={prevSlide}>
                        ❮
                    </button>

                    <img
                        className="events-modal-image"
                        src={activeEvent.images[currentIndex]}
                        alt="event"
                    />

                    <button className="events-next" onClick={nextSlide}>
                        ❯
                    </button>

                    <div className="events-thumbnails">
                        {activeEvent.images.map((img, i) => (
                            <img
                                key={i}
                                src={img}
                                alt="thumb"
                                loading="lazy"
                                className={
                                    i === currentIndex
                                        ? "events-thumb active-thumb"
                                        : "events-thumb"
                                }
                                onClick={() => setCurrentIndex(i)}
                            />
                        ))}
                    </div>
                </div>
            )}
        </>
    );
}