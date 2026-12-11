import { useEffect, useRef, useState } from "react";
import "./styles/IntrestModal.css";
import CTAButton from "./CTAButton";
import { submitForm } from "../api/api";
import { useRecaptcha } from "../hooks/useRecaptcha";

type RegisterInterestModalProps = {
  isVisible: boolean;
  onClose: () => void;
};

export default function IntrestModal({ isVisible, onClose }: RegisterInterestModalProps) {
  const { executeRecaptcha } = useRecaptcha();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isVisible) document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [isVisible, onClose]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setLoading(true);
    setError("");

    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      const recaptchaToken = await executeRecaptcha("navigation_interest");
      await submitForm({ formName: "navigationInterest", data: values }, undefined, recaptchaToken);
      form.reset();
      setSubmitted(true);
    } catch (submissionError) {
      console.error("Interest form submission failed:", submissionError);
      setError("We couldn't send your enquiry. Please try again.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  if (!isVisible) return null;

  return (
    <div className="ri-overlay" onClick={onClose}>
      <div className="ri-modal" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="ri-close" onClick={onClose} aria-label="Close enquiry form">
          ×
        </button>

        <h2 className="ri-title">GET IN TOUCH</h2>

        {submitted ? (
          <div role="status" className="ri-policy">
            Thanks for your enquiry. Our team will get in touch with you shortly.
          </div>
        ) : (
          <form className="ri-form" onSubmit={handleSubmit}>
            <div className="ri-field">
              <label htmlFor="interest-name">FULL NAME *</label>
              <input id="interest-name" name="name" type="text" autoComplete="name" required minLength={2} />
            </div>

            <div className="ri-field">
              <label htmlFor="interest-email">YOUR E-MAIL *</label>
              <input id="interest-email" name="email" type="email" autoComplete="email" required />
            </div>

            <div className="ri-field ri-phone">
              <label htmlFor="interest-phone">PHONE NUMBER *</label>
              <div className="ri-phone-wrapper">
                <span className="ri-country">+91</span>
                <input id="interest-phone" name="phone" type="tel" autoComplete="tel-national" maxLength={12} required />
              </div>
            </div>

            <div className="ri-field">
              <label htmlFor="interest-company">ORGANIZATION/COMPANY</label>
              <input id="interest-company" name="company" type="text" autoComplete="organization" />
            </div>

            <div className="ri-checkbox">
              <input type="checkbox" id="interest-updates" name="updates" value="yes" />
              <label htmlFor="interest-updates">Keep me updated on news.</label>
            </div>

            {error && <p className="ri-policy" role="alert">{error}</p>}
            <p className="ri-policy">
              Please visit the <span>Privacy Policy</span> to understand how Reliant Housing handles your personal data.
            </p>
            <div>
              <CTAButton text={loading ? "Sending..." : "Submit"} arrowBg="#000" buttonBg="#DD2A1B" disabled={loading} />
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
