import "./styles/career.css";
import { motion } from "motion/react";
import CultureSection from "../components/CultureSection";
import JobListings from "../components/JobLisitingSection";
import ApplyForm from "../components/ApplyForm";
import { Helmet } from "react-helmet-async";

const CareerData = [
    {
        source: "/images/icon/8.svg",
        title: "You are trusted",
        description:
            "We believe in giving people real responsibility, right from the start and trust to make decisions, solve problems and lead projects worth crores.",
    },
    {
        source: "/images/icon/9.svg",
        title: "You are valued",
        description:
            "Our people are more than employees, they're parents, adults, first-generation graduates, and more. We value their individuality and help them grow.",
    },
    {
        source: "/images/icon/10.svg",
        title: "Your skills matter",
        description:
            "We prioritise the skills that you bring to the table and how you approach challenges to get the job done.",
    },
    {
        source: "/images/icon/11.svg",
        title: "You grow with Reliant",
        description:
            "We believe hard work deserves recognition and that careers are built by those who step up and lead from the ground.",
    },
];

export default function Carrer() {
    return <>
        <Helmet>
            <title>
                Careers at Reliant Housing | Build Your Future With Us
            </title>
            <meta
                name="description"
                content="Join Reliant Housing, a trusted real estate builder in Jaipur, and explore exciting career opportunities in real estate."
            />
            <meta
                name="keywords"
                content="Jobs in Real Estate Jaipur,Careers at Reliant Housing,Construction Industry Jobs,Property Sector Careers"
            />
            <link
                rel="canonical"
                href="https://relianthousing.in/careers"
            />
            <meta name="robots" content="index, follow" />
            <meta
                property="og:title"
                content="Careers at Reliant Housing | Build Your Future With Us"
            />
            <meta
                property="og:description"
                content="Join Reliant Housing, a trusted real estate builder in Jaipur, and explore exciting career opportunities in real estate."
            />
            <meta
                property="og:url"
                content="https://relianthousing.in/careers"
            />
        </Helmet>

        <section className="career-hero-section">
            <motion.img className="career-hero-img" src="/images/career.png"
                initial={{ scale: 1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1, ease: "easeOut" }}
                alt="" />
            <div className="career-hero-item">
                <div className="career-hero-content">
                    <p className="career-pill">
                        HOME • CAREER
                    </p>
                    <h1>Where Passion Meets Opportunity</h1>
                </div>
            </div>
        </section>
        <div className="rh-culture-section">
            <CultureSection />
        </div>
        <section className="why-relient">
            <div className="why-container">
                {CareerData.map((item, index) => (
                    <div className="why-card" key={index}>
                        <div className="why-card-image-container">
                            <img className={index == 0 ? "why-first-image " : "" + "why-card-img"} src={item.source} />
                        </div>
                        <h3>{item.title}</h3>
                        <p>{item.description}</p>
                    </div>
                ))}
            </div>
        </section>
        <JobListings />
        <ApplyForm />
    </>
}