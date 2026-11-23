import "./styles/gallery.css";
import { motion } from "motion/react";
import GalleryCard from "../components/GalleryCard";
import { Helmet } from "react-helmet-async";

export default function Gallery() {
    return <>
        <Helmet>
            <title>
                Company Events & Project Highlights | Reliant Housing
            </title>
            <meta
                name="description"
                content="Stay updated with the latest project launches, events, community activities, and company announcements from Reliant Housing."
            />
            <meta
                name="keywords"
                content="Project Launches in Jaipur, Real Estate Events Jaipur, New Residential Projects, Community Events,Property Updates Jaipur"
            />
            <link
                rel="canonical"
                href="https://relianthousing.in/events"
            />
            <meta name="robots" content="index, follow" />
            <meta
                property="og:title"
                content=" Company Events & Project Highlights | Reliant Housing "
            />
            <meta
                property="og:description"
                content="Stay updated with the latest project launches, events, community activities, and company announcements from Reliant Housing."
            />
            <meta
                property="og:url"
                content="https://relianthousing.in/events"
            />
        </Helmet>
        <section className="gallery-hero-section">
            <motion.img className="gallery-hero-img" src="/images/event-bg.jpg"
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1, ease: "easeOut" }}
                alt="" />
            <div className="gallery-hero-item">
                <div className="gallery-hero-content">
                    <p className="gallery-pill">
                        HOME • EVENTS
                    </p>
                    <h1>Trusted, Featured,
                        Talked About
                    </h1>
                </div>
            </div>
        </section>
        <>
            <GalleryCard />
        </>
    </>
}
