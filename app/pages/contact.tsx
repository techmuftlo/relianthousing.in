import "./styles/contact.css";
import CTAButton from "../components/CTAButton";
import { Link } from "react-router";
import { motion, type Variants } from "motion/react";
// import PillContainer from "../components/PillContainer";
import { useState } from "react";
import { submitForm, sendToCRM } from "../api/api";
import { Helmet } from "react-helmet-async";
import { gtag } from "../lib/gtag";
import ThankYou from "../components/ThankYou";
import { useRecaptcha } from "../hooks/useRecaptcha";
import Select from "react-select";

const containerVariants: Variants = {
    hidden: {},
    show: {
        transition: {
            staggerChildren: 0.2,
        },
    },
};

const cardVariants: Variants = {
    hidden: { opacity: 0, y: 60 },
    show: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.8, ease: "easeOut" },
    },
};

const budgetOptions = [
    { label: "50 lac - 1cr", value: "50-lac-1cr" },
    { label: "1cr - 1.5cr", value: "1cr-1.5cr" },
    { label: ">1.5cr", value: ">1.5cr" },
];

const projectOptions = [
    { label: "Felecia", value: "felecia" },
    { label: "Floresta", value: "floresta" },
];

const requirementOptions = [
    { label: "2BHK Apartment", value: "2bhk" },
    { label: "3BHK Apartment", value: "3bhk" },
    { label: "4BHK Apartment", value: "4bhk" },
    { label: "Penthouse", value: "penthouse" },
    { label: "Office Space", value: "office" }
];

const selectStyles = {
    control: (base: any, state: any) => ({
        ...base,
        backgroundColor: "#ffffff",
        borderColor: state.isFocused ? "#aaa" : "#ddd",
        borderRadius: "12px",
        padding: "2px 4px",
        fontSize: "14px",
        minHeight: "48px",
        boxShadow: "none",
        "&:hover": {
            borderColor: state.isFocused ? "#aaa" : "#ccc"
        }
    }),
    placeholder: (base: any) => ({
        ...base,
        color: "#999",
    }),
    singleValue: (base: any) => ({
        ...base,
        color: "#000",
    }),
    indicatorSeparator: () => ({
        display: "none",
    }),
    dropdownIndicator: (base: any) => ({
        ...base,
        color: "#999",
        "&:hover": {
            color: "#666"
        }
    }),
    menu: (base: any) => ({
        ...base,
        borderRadius: "12px",
        overflow: "hidden",
        zIndex: 9999,
        border: "1px solid #ddd",
        boxShadow: "0 4px 12px rgba(0,0,0,0.08)"
    }),
    option: (base: any, state: any) => ({
        ...base,
        backgroundColor: state.isSelected
            ? "#DD2A1B"
            : state.isFocused
                ? "#f5f5f5"
                : "#ffffff",
        color: state.isSelected ? "#ffffff" : "#333333",
        fontSize: "14px",
        "&:active": {
            backgroundColor: "#DD2A1B",
            color: "#ffffff"
        }
    })
};

export default function ContactPage() {
    const { executeRecaptcha } = useRecaptcha();
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<any>({});
    const [isSubmitted, setIsSubmitted] = useState(false);

    const [budget, setBudget] = useState<any>(null);
    const [project, setProject] = useState<any>(null);
    const [requirement, setRequirement] = useState<any>(null);

    const nameRegex = /^[A-Za-z\s]{2,50}$/;
    const phoneRegex = /^[0-9]{10,12}$/;

    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (loading) return;
        setLoading(true);

        const form = e.currentTarget;
        const formData = new FormData(form);
        const data: any = Object.fromEntries(formData.entries());
        data.budget = budget?.value;
        data.project = project?.value;
        data.requirement = requirement?.value;

        const newErrors: any = {};

        if (!nameRegex.test(String(data.firstName))) {
            newErrors.firstName = "Enter a valid first name";
        }

        if (!nameRegex.test(String(data.lastName))) {
            newErrors.lastName = "Enter a valid last name";
        }

        if (!phoneRegex.test(String(data.phone))) {
            newErrors.phone = "Enter a valid phone number";
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            setLoading(false);
            return;
        }

        try {
            const recaptchaToken = await executeRecaptcha("contact");
            await submitForm({
                formName: "contactSiteVisit",
                data,
            }, undefined, recaptchaToken);

            try {
                await sendToCRM({
                    name: `${data.firstName} ${data.lastName}`,
                    mobile: data.phone as string,
                    email: "",
                    project: project?.label || "Site Visit",
                    budget: budget?.label || "",
                    requirement: requirement?.label || "",
                });
            } catch (crmErr) {
                console.error("CRM submission failed:", crmErr);
            }

            gtag('event', 'schedule_site_visit');
            gtag('event', 'generate_lead');

            await sleep(1200);

            form.reset();
            setBudget(null);
            setProject(null);
            setRequirement(null);
            setErrors({});
            setIsSubmitted(true);
        } catch (err) {
            console.error("Contact form submission failed", err);
        } finally {
            setLoading(false);
        }
    };

    return <>
        <Helmet>
            <title>
                Contact Reliant Housing | Book Site Visit & Inquiry
            </title>

            <meta
                name="description"
                content="Fill out the inquiry form to explore premium flats by Reliant Housing. Get pricing, brochures & expert assistance today."
            />

            <meta
                name="keywords"
                content="contact Reliant Housing, book site visit Jaipur, property inquiry Jaipur, real estate contact Jaipur"
            />

            <link
                rel="canonical"
                href="https://relianthousing.in/contact"
            />

            <meta name="robots" content="index, follow" />

            <meta
                property="og:title"
                content="Contact Reliant Housing | Book Site Visit"
            />
            <meta
                property="og:description"
                content="Book your site visit and get expert assistance for premium flats in Jaipur."
            />
            <meta
                property="og:url"
                content="https://relianthousing.in/contact"
            />
        </Helmet>
        {/* <section className="contact-hero-section">
            <motion.img
                className="contact-hero-section-img"
                src="/images/contact.png"
                alt="Contact"
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1, ease: "easeOut" }}
            />            <div className="contact-hero-item">
                <div className="contact-hero-content">
                    <p className="contact-pill">
                        HOME • CONTACT
                    </p>

                    <h1>Get in Touch</h1>
                </div>
            </div>
        </section> */}
        <div className="contactWrapper" style={{
            paddingTop: "250px",
        }}>
            <div className="contactContainer">
                <div className="contactHeader">
                    {/* <PillContainer text="CONTACT INFORMATION" /> */}
                    <h2 className="contactTitle">
                        Let's Connect
                    </h2>
                    <p className="contactSubtitle">
                        Share your details and our team will connect with you soon
                    </p>
                </div>


                {/* Request Section */}
                <div className="contactRequestWrapper">

                    <div className="contactFormSide">
                        {isSubmitted ? (
                            <ThankYou onReset={() => setIsSubmitted(false)} />
                        ) : (
                            <>
                                {/* <h3 className="contactRequestTitle"> */}
                                {/* Request for site visit */}
                                {/* </h3> */}
                                {/* <p className="contactRequestText"> */}
                                {/* Have questions or ready to take the next step? Whether you're */}
                                {/* looking to visit a project site or connect for any other work, */}
                                {/* we're here to help. */}
                                {/* </p> */}

                                <form className="contactForm" onSubmit={handleSubmit}>
                                    <div className="contactFormRow">
                                        <div className="relative mb-1">
                                            <input
                                                className="contactInput"
                                                name="firstName"
                                                placeholder="First Name"
                                                required
                                            />
                                            {errors.firstName && <span className="text-red-600 text-xs ml-1 md:ml-0 mt-1 block">{errors.firstName}</span>}
                                        </div>
                                        <div className="relative mb-1">
                                            <input
                                                className="contactInput"
                                                name="lastName"
                                                placeholder="Last Name"
                                                required
                                            />
                                            {errors.lastName && <span className="text-red-600 text-xs ml-1 md:ml-0 mt-1 block">{errors.lastName}</span>}
                                        </div>
                                    </div>

                                    <div className="contactFormRow">
                                        <div className="relative mb-1">
                                            <input
                                                className="contactInput"
                                                name="phone"
                                                placeholder="Phone No"
                                                maxLength={12}
                                                onChange={(e) => {
                                                    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 12);
                                                }}
                                                required
                                            />

                                            {errors.phone && (
                                                <span className="absolute left-1 top-full text-red-600 ml-1 md:ml-0 text-xs mt-1">
                                                    {errors.phone}
                                                </span>
                                            )}
                                        </div>

                                        <div>
                                            <Select
                                                options={budgetOptions}
                                                placeholder="Budget"
                                                value={budget}
                                                onChange={setBudget}
                                                menuPosition="fixed"
                                                menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                                styles={{
                                                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                                                    ...selectStyles
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <div className="contactFormRow">
                                        <div>
                                            <Select
                                                options={projectOptions}
                                                placeholder="Project"
                                                value={project}
                                                onChange={setProject}
                                                menuPosition="fixed"
                                                menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                                styles={{
                                                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                                                    ...selectStyles
                                                }}
                                            />
                                        </div>
                                        <div>
                                            <Select
                                                options={requirementOptions}
                                                placeholder="Requirement"
                                                value={requirement}
                                                onChange={setRequirement}
                                                menuPosition="fixed"
                                                menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                                styles={{
                                                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                                                    ...selectStyles
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <textarea
                                        className="contactTextarea"
                                        name="inquiry"
                                        placeholder="Inquiry Form"
                                    />

                                    <CTAButton
                                        text={loading ? "Submitting..." : "SUBMIT"}
                                        arrowBg="#000"
                                        buttonBg="#DD2A1B"
                                        textColor="#fff"
                                        disabled={loading}
                                    />
                                </form>
                            </>
                        )}
                    </div>
                    <motion.div
                        className="contactCardGrid"
                        variants={containerVariants}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <motion.div className="contactCard" variants={cardVariants} whileHover={{ y: -8 }}>
                            <div className="contactIcon">
                                <img src="/images/icon/6.svg" alt="" />
                            </div>
                            <p className="contactCardTitle">SUPPORT EMAIL</p>
                            <p className="contactCardText">info@relianthousing.in</p>
                            <Link className="contactCardButtonLink" to="mailto:info@relianthousing.in">
                                <button className="contactCardButton">EMAIL US</button>
                            </Link>
                        </motion.div>

                        <motion.div className="contactCard" variants={cardVariants} whileHover={{ y: -8 }}>
                            <div className="contactIcon">
                                <img src="/images/icon/5.svg" alt="" />
                            </div>
                            <p className="contactCardTitle">PHONE NUMBER</p>
                            <p className="contactCardText">+91 9057833000</p>
                            <Link className="contactCardButtonLink" to="tel:+919057833000">
                                <button className="contactCardButton">CALL US</button>
                            </Link>
                        </motion.div>

                        <motion.div className="contactCard" variants={cardVariants} whileHover={{ y: -8 }}>
                            <div className="contactIcon">
                                <img src="/images/icon/7.svg" alt="" />
                            </div>
                            <p className="contactCardTitle">LOCATION</p>
                            <p className="contactCardText">
                                Khasra No. 222–225,
                                Shraddha Homes, Patarkar Colony,
                                Mansarovar, Jaipur – 302020
                            </p>
                            <Link className="contactCardButtonLink" to="https://maps.app.goo.gl/iXsyGU3xAzpL4yiH9">
                                <button className="contactCardButton">VISIT US</button>
                            </Link>
                        </motion.div>
                    </motion.div>

                    <div className="contactMapSide">
                        <iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3560.289938307206!2d75.7231035!3d26.830729!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x396db5e43b75aca9%3A0xb36e22c26370e696!2sReliant%20Housing%20Group!5e0!3m2!1sen!2sin!4v1783682064333!5m2!1sen!2sin" width="100%" height="100%" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade"></iframe>
                    </div>

                </div>

            </div>
        </div >
    </>
}
