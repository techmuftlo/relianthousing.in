import { useRef, useState } from "react";
import type { FormEvent } from "react";
import CTAButton from "./CTAButton";
import "./styles/QuickEnquiry.css";
import Select from "react-select";
import PillContainer from "./PillContainer";
import { submitForm } from "../api/api";
import { useRecaptcha } from "../hooks/useRecaptcha";

const options = [
  { value: "residential", label: "Residential" },
  { value: "commercial", label: "Commercial" },
  { value: "investment", label: "Investment" },
];

export default function QuickEnquiry() {
  const { executeRecaptcha } = useRecaptcha();
  const [interest, setInterest] = useState<(typeof options)[number] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const submittingRef = useRef(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setLoading(true);
    setError("");

    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    if (interest) data.inquiryType = interest.value;

    try {
      const recaptchaToken = await executeRecaptcha("quick_enquiry");
      await submitForm({ formName: "quickEnquiry", data }, undefined, recaptchaToken);
      form.reset();
      setInterest(null);
      setSubmitted(true);
    } catch (submissionError) {
      console.error("Quick enquiry submission failed:", submissionError);
      setError("We couldn't send your enquiry. Please try again.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <section className="enquiry-wrapper">
      <div className="enquiry-bg">
        <div className="enquiry-bg-overlay" />
        <div className="enquiry-card">
          <div className="enquiry-card-item">
            <PillContainer text="QUICK ENQUIRY" />
            <h2 className="enquiry-title">Get expert guidance for your <br /> dream home construction</h2>

            {submitted ? (
              <p role="status">Thanks for your enquiry. Our team will contact you shortly.</p>
            ) : (
              <form className="enquiry-form" onSubmit={handleSubmit}>
                <input type="text" name="name" placeholder="Your Name*" autoComplete="name" required minLength={2} />
                <input type="email" name="email" placeholder="Email*" autoComplete="email" required />
                <input type="tel" name="phone" placeholder="Phone Number*" autoComplete="tel-national" maxLength={12} required />
                <Select
                  options={options}
                  placeholder="Your inquiry about..."
                  value={interest}
                  onChange={setInterest}
                  className="react-select-container"
                  classNamePrefix="react-select"
                  menuPosition="fixed"
                  menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                  styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
                />

                <div className="enquiry-footer">
                  <div>
                    <p>We're excited to connect with you! <br />Required fields are marked *</p>
                    {error && <p role="alert">{error}</p>}
                  </div>
                  <CTAButton text={loading ? "SENDING..." : "GET A CALLBACK"} arrowBg="#000" buttonBg="#DD2A1B" disabled={loading} />
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
