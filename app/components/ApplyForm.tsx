import { useRef, useState } from "react";
import "./styles/ApplyForm.css";
import { submitForm } from "../api/api";
import ThankYou from "./ThankYou";
import { useRecaptcha } from "../hooks/useRecaptcha";

type Errors = {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    jobRole?: string;
    resume?: string;
};

export default function ApplyForm() {
    const { executeRecaptcha } = useRecaptcha();
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Errors>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const submittingRef = useRef(false);

    const nameRegex = /^[A-Za-z\s]{2,50}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[0-9]{10,12}$/;

    const validate = (data: any, file: File | null) => {
        const newErrors: Errors = {};

        if (!nameRegex.test(data.firstName)) {
            newErrors.firstName = "Enter valid first name";
        }

        if (!nameRegex.test(data.lastName)) {
            newErrors.lastName = "Enter valid last name";
        }

        if (!emailRegex.test(data.email)) {
            newErrors.email = "Enter valid email";
        }

        if (!phoneRegex.test(data.phone)) {
            newErrors.phone = "Enter valid phone number (10-12 digits)";
        }

        if (!data.jobRole || data.jobRole.trim().length < 2) {
            newErrors.jobRole = "Enter job role";
        }

        if (!file || file.size === 0) {
            newErrors.resume = "Resume is required";
        } else {
            const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
            if (!isPdf) {
                newErrors.resume = "Only PDF allowed";
            }

            if (file.size > 50 * 1024 * 1024) {
                newErrors.resume = "Max file size is 50MB";
            }
        }

        return newErrors;
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submittingRef.current) return;
        submittingRef.current = true;
        setLoading(true);

        const form = e.currentTarget;
        const formData = new FormData(form);

        const file = formData.get("resume") as File;

        const data = {
            firstName: String(formData.get("firstName")),
            lastName: String(formData.get("lastName")),
            email: String(formData.get("email")),
            phone: String(formData.get("phone")),
            jobRole: String(formData.get("jobRole")),
            message: String(formData.get("message") || ""),
        };

        const validationErrors = validate(data, file);

        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            submittingRef.current = false;
            setLoading(false);
            return;
        }

        setSubmitError(null);
        try {
            const recaptchaToken = await executeRecaptcha("apply");
            await submitForm(
                {
                    formName: "jobApplication",
                    data,
                },
                file,
                recaptchaToken
            );

            form.reset();
            setErrors({});
            setIsSubmitted(true);
        } catch (err: any) {
            console.error("Submission failed", err);
            setSubmitError(err?.response?.data?.message || "Submission failed. Please try again.");
        } finally {
            submittingRef.current = false;
            setLoading(false);
        }
    };

    const handleChange = (field: keyof Errors) => {
        setErrors((prev) => ({ ...prev, [field]: "" }));
    };

    return (
        <section className="apply-section">
            <div className="apply-container">
                {isSubmitted ? (
                    <ThankYou onReset={() => setIsSubmitted(false)} />
                ) : (
                    <>
                        <h2 className="apply-title">Submit Your CV</h2>

                        <form className="apply-form" onSubmit={handleSubmit}>
                            <div className="form-grid">
                                <div className="form-group">
                                    <input
                                        type="text"
                                        name="firstName"
                                        placeholder="First Name"
                                        onChange={() => handleChange("firstName")}
                                        required
                                    />
                                    {errors.firstName && <span className="text-red-500 text-xs mt-1 block">
                                        {errors.firstName}
                                    </span>}
                                </div>

                                <div className="form-group">
                                    <input
                                        type="text"
                                        name="lastName"
                                        placeholder="Last Name"
                                        onChange={() => handleChange("lastName")}
                                        required
                                    />
                                    {errors.lastName && <span className="text-red-500 text-xs mt-1 block">{errors.lastName}</span>}
                                </div>

                                <div className="form-group">
                                    <input
                                        type="email"
                                        name="email"
                                        placeholder="Email"
                                        onChange={() => handleChange("email")}
                                        required
                                    />
                                    {errors.email && <span className="text-red-500 text-xs mt-1 block">{errors.email}</span>}
                                </div>

                                <div className="form-group">
                                    <input
                                        type="tel"
                                        name="phone"
                                        placeholder="Phone No."
                                        maxLength={12}
                                        onChange={(e) => {
                                            e.target.value = e.target.value.replace(/\D/g, "").slice(0, 12);
                                            handleChange("phone");
                                        }}
                                        required
                                    />
                                    {errors.phone && <span className="text-red-500 text-xs mt-1 block">{errors.phone}</span>}
                                </div>
                            </div>

                            <div className="form-grid mt-2 mb-2">
                                <div className="form-group">
                                    <input
                                        type="text"
                                        name="jobRole"
                                        placeholder="Job Role (e.g. Sales Executive)"
                                        onChange={() => handleChange("jobRole")}
                                        required
                                    />
                                    {errors.jobRole && <span className="text-red-500 text-xs mt-1 block">{errors.jobRole}</span>}
                                </div>

                                <div className="form-group">
                                    <input
                                        type="file"
                                        name="resume"
                                        accept="application/pdf"
                                        onChange={() => handleChange("resume")}
                                        required
                                    />
                                    {errors.resume && <span className="text-red-500 text-xs mt-1 block">{errors.resume}</span>}
                                </div>
                            </div>

                            <div className="form-group full">
                                <textarea name="message" placeholder="Message"></textarea>
                            </div>

                            <div className="form-checkbox">
                                <input type="checkbox" required />
                                <span>
                                    I've read and agree with the{" "}
                                    <a href="/legal/privacy">Privacy Policy</a>.
                                </span>
                            </div>

                            {submitError && (
                                <p role="alert" className="text-red-500 text-sm mb-3">
                                    {submitError}
                                </p>
                            )}

                            <button className="submit-btn" disabled={loading}>
                                {loading ? "Submitting..." : "SUBMIT APPLICATION"}
                            </button>
                        </form>
                    </>
                )}
            </div>
        </section>
    );
}
