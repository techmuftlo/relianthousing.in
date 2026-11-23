import "./styles/about.css";
import { Helmet } from "react-helmet-async";
import AboutStats from "../components/AboutStat";
import LeadershipSection from "../components/LeadershipSection";
import KeyFundamentalSection from "../components/KeyFundamental";
import { motion, type Variants } from "motion/react";
import PillContainer from "../components/PillContainer";
const containerVariants: Variants = {
    hidden: {},
    show: {
        transition: {
            staggerChildren: 0.2,
        },
    },
};

const fadeUp: Variants = {
    hidden: { opacity: 0, y: 40 },
    show: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.9, ease: "easeOut" },
    },
};

const slideLeft: Variants = {
    hidden: { opacity: 0, x: -80 },
    show: {
        opacity: 1,
        x: 0,
        transition: { duration: 1, ease: "easeOut" },
    },
};

const slideRight: Variants = {
    hidden: { opacity: 0, x: 80 },
    show: {
        opacity: 1,
        x: 0,
        transition: { duration: 1, ease: "easeOut" },
    },
};

export default function AboutPage() {
    return <>
        <Helmet>
            <title>
                About Reliant Housing - Trusted Real Estate Builder in Jaipur
            </title>

            <meta
                name="description"
                content="Learn about Reliant Housing, a trusted real estate developer in Jaipur known for quality construction, modern design & timely project delivery."
            />

            <meta
                name="keywords"
                content="real estate Jaipur, builder Jaipur, housing Jaipur, property Jaipur, trusted builder Jaipur"
            />

            <link
                rel="canonical"
                href="https://relianthousing.in/about"
            />

            <meta name="robots" content="index, follow" />
        </Helmet>
        
        <section className="about-hero-section">
            <motion.img className="about-hero-img" src="/images/about-bg.jpg"
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1, ease: "easeOut" }}
                alt="" />
            <div className="about-hero-item">
                <div className="about-hero-content">
                    <p className="about-pill">
                        HOME • ABOUT
                    </p>
                    <h1>Creating spaces for better living</h1>
                </div>
            </div>
        </section>
        <section className="about-our-story">
            <div className="container">
                <motion.div
                    className="story-header"
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, amount: 0.2 }}
                >
                    <PillContainer text="OUR STORY" />
                    <div className="story-top">
                        <motion.h2 variants={fadeUp}>
                            Shaping your dream <br />
                            life, one brick at a time
                        </motion.h2>

                        <motion.div className="story-text" variants={fadeUp}>
                            <p>
                                Entering the real estate arena with a vision to provide homes that blend luxury with affordability, Reliant Housing is committed to excellence in crafting your dream spaces. Our dedication ensures timely delivery, complete customer satisfaction, and construction of the highest quality.
                            </p>
                            <br />
                            <p>
                                At Reliant Housing, we understand that a home is not just a
                                building, it is a haven where memories are created and families
                                flourish. With spacious designs, modern amenities, eco-friendly
                                construction methods, and a keen eye for details, we continuously
                                strive to exceed our client's expectations with every project.
                            </p>
                        </motion.div>
                    </div>
                </motion.div>
                <motion.div
                    className="story-images"
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, amount: 0.3 }}
                >
                    <motion.div className="img-left" variants={slideLeft}>
                        <img src="/images/about/our-story-2.png" alt="Architecture planning" />
                    </motion.div>

                    <motion.div className="img-right" variants={slideRight}>
                        <img src="/images/about/our-story-1.png" alt="Team discussion" />
                    </motion.div>
                </motion.div>
            </div>
        </section >
        <AboutStats />
        <KeyFundamentalSection />
        <LeadershipSection />
    </>
}