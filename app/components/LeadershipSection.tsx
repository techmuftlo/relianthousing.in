import type { Variants } from "motion";
import "./styles/LeadershipSection.css";
import { motion } from "motion/react"
import PillContainer from "./PillContainer";
import { useState } from "react";
const containerVariants: Variants = {
    hidden: {},
    show: {
        transition: {
            staggerChildren: 0.25,
        },
    },
};

const fadeUp: Variants = {
    hidden: { opacity: 0, y: 50 },
    show: {
        opacity: 1,
        y: 0,
        transition: { duration: 1, ease: [0.22, 1, 0.36, 1] },
    },
};

const imageReveal: Variants = {
    hidden: { opacity: 0, scale: 1.1 },
    show: {
        opacity: 1,
        scale: 1,
        transition: { duration: 1.2, ease: [0.22, 1, 0.36, 1] },
    },
};
const LeaderData = [
    {
        id: "leader_1",
        image: "/images/director/b.png",
        name: "Mr. Rakesh Kumar Mahala",
        role: "Founder & Managing Director",
        linkedin: "https://www.linkedin.com/in/rakeshmahala?",
        description: [
            "Mr. Rakesh Kumar Mahala is the Founder and Managing Director of Reliant Housing Group, a Jaipur-based real estate development company engaged in the planning, development, construction, and delivery of diverse real estate projects.",
            "He completed his postgraduate degree in Structural Engineering from Cardiff University, Wales, United Kingdom, in 2016. He subsequently gained international professional experience with leading engineering firms in Birmingham, United Kingdom, and Dubai, United Arab Emirates, where he worked until 2018.",
            "His professional exposure in the United Kingdom and the Gulf region provided him with a strong understanding of European and GCC construction standards, engineering practices, project coordination, quality control, and professional management systems. He applies this international experience across the Group's projects and business operations while adapting it to local market requirements and regulatory standards.",
            "In 2018, Mr. Mahala founded Reliant Housing Group with a vision to develop professionally planned real estate projects built on quality construction, modern design, transparency, customer satisfaction, and long-term value creation.",
            "As the principal leader and driving force behind the Group, he oversees corporate strategy, project planning, design coordination, construction management, sales and marketing, customer relationship management, human resources, branding, operations, and future expansion.",
            "In addition to real estate development, Mr. Mahala leads international recruitment and workforce solutions activities. Skilled workforce recruitment has been part of his family business since 1992. He manages recruitment operations for employers across various countries and industries through an established office network in Delhi, Mumbai, Kolkata, Patna, Jaipur, and Chennai.",
            "With professional exposure across India, the United Kingdom, the United Arab Emirates, the GCC, and European markets, Mr. Rakesh Kumar Mahala plays a central role in the strategic direction, operational growth, and long-term development of Reliant Housing Group."
        ],
        expertise: [
            "Real Estate Development", "Structural Engineering",
            "European & GCC Construction Standards", "Project Planning",
            "Construction Management", "Quality Control",
            "Corporate Strategy", "Sales & Marketing",
            "Customer Relationship Management", "International Recruitment",
            "Skilled Workforce Solutions", "Business Leadership"
        ]
    },
    {
        id: "leader_2",
        image: "/images/director/a.png",
        name: "Mr. Nanu Ram",
        role: "Director, Reliant Housing Group",
        description: [
            "Mr. Nanu Ram is a Director of Reliant Housing Group and an important member of the Group’s leadership team. He brings extensive administrative experience, institutional knowledge, discipline, and a strong understanding of organisational management.",
            "Before joining the Group’s leadership, he served in the education sector and retired after a distinguished career with a reputed government education department. His professional background provided him with valuable experience in administration, team coordination, public dealing, documentation, compliance, and responsible decision-making.",
            "At Reliant Housing Group, Mr. Nanu Ram contributes to corporate governance, management oversight, internal coordination, and the long-term development of the organisation. His experience and practical guidance support the Group in maintaining discipline, transparency, ethical business practices, and systematic operations.",
            "He works closely with the management team in reviewing key matters related to administration, organisational policies, employee coordination, customer relations, and business operations. His balanced approach and years of public-sector experience add strength and stability to the Group’s decision-making process.",
            "As a senior member of the leadership team, Mr. Nanu Ram plays an important role in supporting Reliant Housing Group’s commitment to quality, professional management, customer trust, and sustainable growth."
        ],
        expertise: [
            "Corporate Governance", "Administration",
            "Organizational Management", "Policy Guidance",
            "Team Coordination", "Documentation",
            "Compliance", "Customer Relations",
            "Ethical Leadership", "Management Oversight"
        ]
    }
]
export default function LeadershipSection() {
    return (
        <div className="leadershipWrapper">
            <div className="leadershipContainer">

                {/* HEADER */}
                <motion.div
                    className="leadershipHeader"
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, amount: 0.2 }}
                    variants={fadeUp}
                >
                    <PillContainer text="LEADERSHIP" />
                    <h2 className="leadershipTitle">
                        Guided by leaders with vision
                    </h2>
                </motion.div>

                {/* CARD GRID */}
                <motion.div
                    className="leadershipCardGrid"
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, amount: 0.2 }}
                >

                    {LeaderData.map((item) => (
                        <LeadershipCardComponent key={item.id} item={item} />
                    ))}

                </motion.div>
            </div>
        </div>
    );
}

function LeadershipCardComponent({ item }: { item: any }) {
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <motion.div
            className="leadershipCard"
            variants={fadeUp}
            whileHover={{ y: -10 }}
        >
            <motion.div
                className="leadershipImageWrapper"
                variants={imageReveal}
            >
                <motion.img
                    src={item.image}
                    alt="Leader"
                    className="leadershipImage"
                    whileHover={{ scale: 1.05 }}
                    transition={{ duration: 0.4 }}
                />
            </motion.div>

            <div className="leadershipContent">
                <div className="leadershipNameRow">
                    <div>
                        <h4 className="leadershipName">
                            {item.name}
                        </h4>
                        <p className="leadershipRole">{item.role}</p>
                    </div>
                    {item.linkedin && (
                        <a href={item.linkedin} target="_blank" rel="noopener noreferrer" className="leadershipLinkedin">
                            <img src="/images/icon/linkedin.svg" alt="LinkedIn" />
                        </a>
                    )}
                </div>

                <div className="leadershipDivider" />

                <div className="leadershipDescBlock">
                    {item.description.map((para: string, i: number) => {
                        if (!isExpanded && i > 0) return null;
                        return <p key={i} className="leadershipQuote">{para}</p>;
                    })}

                    {item.description.length > 1 && (
                        <button 
                            className="readMoreBtn" 
                            onClick={() => setIsExpanded(!isExpanded)}
                        >
                            {isExpanded ? "Read Less" : "Read More..."}
                        </button>
                    )}
                </div>

                {isExpanded && item.expertise && (
                    <>
                        <div className="leadershipDivider" />
                        <h5 className="expertiseTitle">CORE AREAS OF EXPERTISE</h5>
                        <ul className="expertiseList">
                            {item.expertise.map((exp: string, i: number) => (
                                <li key={i}>{exp}</li>
                            ))}
                        </ul>
                    </>
                )}
            </div>
        </motion.div>
    );
}
