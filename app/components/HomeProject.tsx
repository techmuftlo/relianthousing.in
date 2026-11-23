import "./styles/HomeProject.css";
import { Link } from "react-router";
import { motion } from "motion/react";
import ScrollStack from "./ScrollStack";
import PillContainer from "./PillContainer";

export default function HomeProject() {
    return (
        <section className="home-project-section">
            <div className="home-project-container">
                <div className="home-project-header">
                    <PillContainer text="OUR PROJECTS " />
                    <h2 className="home-project-title">
                        Our projects generate
                        lasting dividends
                    </h2>
                </div>
                <ScrollStack>
                    <div className="home-project-image-wrapper">
                        <div className="home-project-image-mask">
                            <img
                                src="/images/project/felecia.jpg"
                                alt="Project"
                                loading="lazy"
                                className="home-project-image first-project"
                            />
                        </div>
                        <div className="home-project-card">
                            <h3 className="home-project-brand">
                                <img src="/images/project/felecia-logo.svg" alt="Felecia" loading="lazy" />
                            </h3>

                            <h4 className="home-project-heading">
                                Home to serene <br />
                                way of life
                            </h4>

                            <div className="home-project-divider" />

                            <p className="home-project-description">
                                Felecia 2 & 3 BHK Premium Homes : Located in the prime area of Mansarovar, offering modern living with comfort, connectivity, and contemporary amenities.
                            </p>

                        </div>
                        <Link to="/projects/felecia">
                            <motion.button
                                className="home-project-action-btn"
                                whileHover="hover"
                                initial="rest"
                                animate="rest"
                            >
                                <motion.img
                                    src="/images/arrow.svg"
                                    variants={{
                                        rest: { rotate: 0 },
                                        hover: { rotate: 45 },
                                    }}
                                    loading="lazy"
                                    transition={{ duration: 0.3, ease: "easeOut" }}
                                />
                            </motion.button>
                        </Link>
                    </div>
                    <div className="home-project-image-wrapper">
                        <div className="home-project-image-mask">
                            <img
                                src="/images/project/floresta.jpg"
                                alt="Project"
                                loading="lazy"
                                className="home-project-image"
                            />
                        </div>
                        <div className="home-project-card">
                            <h3 className="home-project-brand home-project-florestra-logo">
                                <img src="/images/project/floresta-logo.svg" alt="floresta" loading="lazy" />
                            </h3>

                            <h4 className="home-project-heading">
                                Home to serene <br />
                                way of life
                            </h4>

                            <div className="home-project-divider" />

                            <p className="home-project-description">
                                Floresta Luxury 3 & 4 BHK Residences at Mansarovar, Near ISKCON Temple, crafted for refined living, spacious comfort, and contemporary elegance.
                            </p>

                        </div>
                        <Link to="/projects/floresta">
                            <motion.button
                                className="home-project-action-btn"
                                whileHover="hover"
                                initial="rest"
                                animate="rest"
                            >
                                <motion.img
                                    src="/images/arrow.svg"
                                    variants={{
                                        rest: { rotate: 0 },
                                        hover: { rotate: 45 },
                                    }}
                                    loading="lazy"
                                    transition={{ duration: 0.3, ease: "easeOut" }}
                                />
                            </motion.button>
                        </Link>
                    </div>
                </ScrollStack>
            </div>
        </section>
    )
}
