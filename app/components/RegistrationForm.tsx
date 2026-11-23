import CTAButton from "./CTAButton";
import "./styles/RegistrationForm.css";
import type { FORMDATAPROPS } from "../pages/form";
import { useParams } from "react-router";
import Select from "react-select";
import { useState, useEffect } from "react";
import { submitForm, sendToCRM } from "../api/api";
import { gtag } from "../lib/gtag";
import ThankYou from "./ThankYou";
import { useRecaptcha } from "../hooks/useRecaptcha";

const options = [
    { label: "50Lac - 1cr", value: "0.5-1" },
    { label: "1cr - 1.5cr", value: "1-1.5" },
    { label: ">1.5cr", value: "1.5" },
];

const projectOptions = [
    { label: "Felecia", value: "felecia" },
    { label: "Floresta", value: "floresta" },
];
const projectTypes = [
    { label: "2 BHK Apartment", value: "2bhk" },
    { label: "3 BHK Apartment", value: "3bhk" },
    { label: "4 BHK Apartment", value: "4bhk" },
    { label: "Penthouse", value: "penthouse" },
    { label: "Office Space", value: "office" }

]
export default function RegistrationForm({
    title,
    inputPlaceholder,
    companyInput,
}: FORMDATAPROPS) {
    const { formID } = useParams();
    const { executeRecaptcha } = useRecaptcha();

    const [budget, setBudget] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<any>({});
    const [project, setProject] = useState<any>(null);
    const [requirement, setRequirement] = useState<any>(null);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const nameRegex = /^[A-Za-z\s]{2,50}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[0-9]{10,12}$/;

    const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    useEffect(() => {
        setErrors({});
        setBudget(null);
        setProject(null);
        setRequirement(null);
        setIsSubmitted(false);
    }, [formID]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (loading) return;
        setLoading(true);

        const form = e.currentTarget;
        const formData = new FormData(form);
        const data: any = Object.fromEntries(formData.entries());

        if (formID === "customer-inquiry") {
            data.budget = budget?.value;
            data.project = project?.value;
            data.requirement = requirement?.value;
        }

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

        if (formID !== "customer-inquiry") {
            if (!emailRegex.test(String(data.email))) {
                newErrors.email = "Enter a valid email";
            }
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            setLoading(false);
            return;
        }

        try {
            const recaptchaToken = await executeRecaptcha("registration");

            await submitForm({
                formName: formID || "registrationForm",
                data,
            }, undefined, recaptchaToken);

            if (formID === "customer-inquiry") {
                await sendToCRM({
                    name: `${data.firstName} ${data.lastName}`,
                    mobile: data.phone,
                    email: data.email || "",
                    project: project?.label || "",
                    budget: budget?.label || "",
                });
            }

            await delay(1400);

            gtag('event', 'generate_lead');

            form.reset();
            setBudget(null);
            setProject(null);
            setErrors({});
            setIsSubmitted(true);
        } catch (err) {
            console.error("Form submission failed", err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="registration-section">
            <div className="registration-container">
                <img
                    className="form-bg-img"
                    src="/images/double-arrow.svg"
                    alt="double arrow"
                />

                <div className="registration-container-item">
                    {isSubmitted ? (
                        <ThankYou onReset={() => setIsSubmitted(false)} />
                    ) : (
                        <>
                            <h2 className="registration-title">{title}</h2>

                            {/* KEY ensures React remounts form per formID */}
                            <form
                                key={formID}
                                className="registration-form"
                                onSubmit={handleSubmit}
                            >
                                <div className="registration-grid">
                                    <div>
                                        <input
                                            type="text"
                                            name="firstName"
                                            placeholder="First Name"
                                            className="registration-input"
                                        />
                                        {errors.firstName && (
                                            <span className="text-red-600 text-[11px] mt-1 block ml-2">
                                                {errors.firstName}
                                            </span>
                                        )}
                                    </div>

                                    <div>
                                        <input
                                            type="text"
                                            name="lastName"
                                            placeholder="Last Name"
                                            className="registration-input"
                                        />
                                        {errors.lastName && (
                                            <span className="text-red-600 text-[11px] mt-1 block ml-2">
                                                {errors.lastName}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {formID !== "customer-inquiry" && (
                                    <div className="registration-grid">
                                        <div>
                                            <input
                                                type="email"
                                                name="email"
                                                placeholder="Email Address"
                                                className="registration-input"
                                            />
                                            {errors.email && (
                                                <span className="text-red-600 text-[11px] mt-1 block ml-2">
                                                    {errors.email}
                                                </span>
                                            )}
                                        </div>

                                        <div>
                                            <input
                                                type="tel"
                                                name="phone"
                                                placeholder="Phone Number"
                                                maxLength={12}
                                                onChange={(e) => {
                                                    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 12);
                                                }}
                                                className="registration-input"
                                            />
                                            {errors.phone && (
                                                <span className="text-red-600 text-[11px] mt-1 block ml-2">
                                                    {errors.phone}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {formID === "customer-inquiry" && (
                                    <>
                                        <div className="registration-grid">
                                            <div>
                                                <input
                                                    type="tel"
                                                    name="phone"
                                                    placeholder="Phone No"
                                                    maxLength={12}
                                                    onChange={(e) => {
                                                        e.target.value = e.target.value.replace(/\D/g, "").slice(0, 12);
                                                    }}
                                                    className="registration-input"
                                                />
                                                {errors.phone && (
                                                    <span className="text-red-600 text-[11px] mt-1 block ml-2">
                                                        {errors.phone}
                                                    </span>
                                                )}
                                            </div>

                                            <Select
                                                options={options}
                                                placeholder="Budget"
                                                value={budget}
                                                onChange={setBudget}
                                                className="react-select-container"
                                                classNamePrefix="react-select"
                                                menuPosition="fixed"
                                                menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                                styles={{
                                                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                                                }}
                                            />

                                        </div>

                                        <div className="registration-grid">
                                            <Select
                                                options={projectOptions}
                                                placeholder="Project"
                                                value={project}
                                                onChange={setProject}
                                                className="react-select-container"
                                                classNamePrefix="react-select"
                                                menuPosition="fixed"
                                                menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                                styles={{
                                                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                                                }}
                                            />
                                            <Select
                                                options={projectTypes}
                                                placeholder="Requirement"
                                                value={requirement}
                                                onChange={setRequirement}
                                                className="react-select-container"
                                                classNamePrefix="react-select"
                                                menuPosition="fixed"
                                                menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                                styles={{
                                                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                                                }}
                                            />
                                        </div>
                                    </>
                                )}

                                {formID !== "customer-inquiry" && (
                                    <div className="registration-grid">
                                        <input
                                            type="text"
                                            name="company"
                                            placeholder={companyInput}
                                            className="registration-input"
                                        />
                                        <input
                                            type="text"
                                            name="service"
                                            placeholder={inputPlaceholder}
                                            className="registration-input"
                                        />
                                    </div>
                                )}

                                {formID !== "customer-inquiry" && (
                                    <textarea
                                        name="description"
                                        placeholder="Description of Services"
                                        className="registration-textarea"
                                        rows={4}
                                    />
                                )}

                                {formID === "customer-inquiry" && (
                                    <textarea
                                        name="inquiry"
                                        placeholder="Inquiry Form"
                                        className="registration-textarea"
                                        rows={4}
                                    />
                                )}

                                <div className="registration-button-wrapper">
                                    <CTAButton
                                        text={loading ? "Submitting..." : "Submit"}
                                        buttonBg="#fff"
                                        textColor="#000"
                                        arrowBg="#DD2A1B"
                                        disabled={loading}
                                    />
                                </div>
                            </form>
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}