import { useEffect, useState } from "react";
import "./styles/IntrestModal.css";
import CTAButton from "./CTAButton";
import { submitForm, sendToCRM } from "../api/api";
import { gtag } from "../lib/gtag";
import { useRecaptcha } from "../hooks/useRecaptcha";

type FloorPlanModalProps = {
  isVisible: boolean;
  onClose: () => void;
  onUnlock: () => void;
  projectTitle: string;
};

type FormErrors = {
  name?: string;
  email?: string;
  phone?: string;
};

export default function FloorPlanModal({
  isVisible,
  onClose,
  onUnlock,
  projectTitle,
}: FloorPlanModalProps) {
  const { executeRecaptcha } = useRecaptcha();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    if (isVisible) document.addEventListener("keydown", handleEsc);

    return () => document.removeEventListener("keydown", handleEsc);
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  const nameRegex = /^[A-Za-z\s]{2,50}$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[0-9]{10,12}$/;

  const validate = (data: Record<string, any>) => {
    const newErrors: FormErrors = {};

    if (!nameRegex.test(String(data.name))) {
      newErrors.name = "Please enter a valid full name";
    }

    if (!emailRegex.test(String(data.email))) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!phoneRegex.test(String(data.phone))) {
      newErrors.phone = "Enter a valid phone number (10-12 digits)";
    }

    return newErrors;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);

    const form = e.currentTarget;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    const validationErrors = validate(data);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setLoading(false);
      return;
    }

    try {
      const recaptchaToken = await executeRecaptcha("floorplan");
      await submitForm({
        formName: "floorPlanUnlock",
        data: {
          ...data,
          projectTitle,
        },
      }, undefined, recaptchaToken);

      try {
        await sendToCRM({
          name: String(data.name),
          mobile: String(data.phone),
          email: String(data.email),
          project: projectTitle,
        });
      } catch (crmErr) {
        console.error("CRM submission failed:", crmErr);
      }

      onUnlock();

      gtag('event', 'floor_plan_download');
      gtag('event', 'generate_lead');
      gtag('event', 'project_enquiry');

      form.reset();
      setErrors({});
      onClose();

    } catch (err) {
      console.error("Form submission failed", err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof FormErrors) => {
    setErrors((prev) => ({
      ...prev,
      [field]: "",
    }));
  };

  return (
    <div className="ri-overlay" onClick={onClose}>
      <div className="ri-modal" onClick={(e) => e.stopPropagation()}>
        {/* CLOSE */}
        <button className="ri-close" onClick={onClose}>
          ×
        </button>

        {/* TITLE */}
        <h2 className="ri-title">VIEW FLOOR PLAN</h2>

        {/* PROJECT NAME */}
        <p className="ri-policy" style={{ marginBottom: "12px" }}>
          Project: <span>{projectTitle}</span>
        </p>

        <form className="ri-form" onSubmit={handleSubmit}>
          {/* NAME */}
          <div className="ri-field">
            <label>FULL NAME *</label>
            <input
              type="text"
              name="name"
              required
              onChange={() => handleChange("name")}
            />
            {errors.name && <span className="ri-error">{errors.name}</span>}
          </div>

          {/* EMAIL */}
          <div className="ri-field">
            <label>YOUR E-MAIL *</label>
            <input
              type="email"
              name="email"
              required
              onChange={() => handleChange("email")}
            />
            {errors.email && <span className="ri-error">{errors.email}</span>}
          </div>

          {/* PHONE */}
          <div className="ri-field ri-phone">
            <label>PHONE NUMBER *</label>
            <div className="ri-phone-wrapper">
              <span className="ri-country">+91</span>
              <input
                type="tel"
                name="phone"
                maxLength={12}
                required
                onChange={(e) => {
                  e.target.value = e.target.value.replace(/\D/g, "").slice(0, 12);
                  handleChange("phone");
                }}
              />
            </div>
            {errors.phone && <span className="ri-error">{errors.phone}</span>}
          </div>

          {/* CHECKBOX */}
          <div className="ri-checkbox">
            <input type="checkbox" id="updates-floor" name="updates" />
            <label htmlFor="updates-floor">
              Keep me updated on new projects.
            </label>
          </div>

          {/* SUBMIT */}
          <div>
            <CTAButton
              text={loading ? "Submitting..." : "Submit & View Plans"}
              arrowBg="#000"
              buttonBg="#DD2A1B"
              disabled={loading}
            />
          </div>
        </form>
      </div>
    </div>
  );
}