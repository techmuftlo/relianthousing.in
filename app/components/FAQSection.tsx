import { useState } from "react";
import "./styles/FAQSection.css";
import PillContainer from "./PillContainer";
import { buildFaqSchemaObject } from "../lib/seo";

const faqData = [
    {
        question: "What types of projects does your company specialize in?",
        answer:
            "We specialize in residential, commercial, and mixed-use architectural projects, tailored to meet client needs."
    },
    {
        question: "How does the architectural design process work?",
        answer:
            "Our process includes consultation, concept design, development, documentation, and project execution."
    },
    {
        question: "How long does a typical project take from start to finish?",
        answer:
            "Project timelines vary depending on scope, but most projects range from 3 to 12 months."
    },
    {
        question: "Do you offer 3D renderings or virtual walkthroughs?",
        answer:
            "Yes, we provide detailed 3D renderings and immersive walkthroughs to visualize your project before construction."
    },
    {
        question: "How much do architectural services cost?",
        answer:
            "Costs depend on project size and complexity. We provide customized quotes after initial consultation."
    }
];

export default function FAQSection() {
    const [activeIndex, setActiveIndex] = useState<number | null>(null);

    const toggleFAQ = (index: number) => {
        setActiveIndex(activeIndex === index ? null : index);
    };

    const faqSchema = buildFaqSchemaObject(faqData);

    return (
        <section className="faq-section">
            {faqSchema && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c"),
                    }}
                />
            )}
            <div className="faq-container">
                <div className="faq-left">
                    <PillContainer text="FAQ "  />
                    <h2 className="faq-title">
                        We've got you covered
                    </h2>
                    <p className="faq-description">
                        Whether you're curious about our design process, pricing,
                        timelines, or how we bring your vision to life, we've answered the
                        most common questions here to help you feel confident every step
                        of the way.
                    </p>
                </div>

                <div className="faq-right">
                    {faqData.map((item, index) => (
                        <div
                            key={index}
                            className={`faq-item ${activeIndex === index ? "faq-active" : ""
                                }`}
                        >
                            <button
                                className="faq-question"
                                onClick={() => toggleFAQ(index)}
                            >
                                {item.question}
                                <span className="faq-icon">
                                    {activeIndex === index ? "−" : "+"}
                                </span>
                            </button>
                            <div className="faq-answer">
                                <p>{item.answer}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

