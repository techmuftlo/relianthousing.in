import "./styles/career-details.css";
import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router";
import { submitForm, getCareerBySlug } from "../api/api";
import ThankYou from "../components/ThankYou";
import { useRecaptcha } from "../hooks/useRecaptcha";

type Section = {
  heading: string;
  content: string | string[];
};

type JobDetails = {
  _id: string;
  slug: string;
  title: string;
  type: string;
  salary: string;
  experience: string;
  location: string;
  description: string;
  sections: Section[];
};

export default function CareerDetails() {
  const { executeRecaptcha } = useRecaptcha();
  const { slug } = useParams();
  const [job, setJob] = useState<JobDetails | null>(null);
  const [loadingJob, setLoadingJob] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<any>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const submittingRef = useRef(false);
  const nameRegex = /^[A-Za-z\s]{2,50}$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[0-9]{10,12}$/;

  useEffect(() => {
    if (!slug) return;
    setIsSubmitted(false);

    const fetchJob = async () => {
      try {
        setLoadingJob(true);

        const res = await getCareerBySlug(slug);

        setJob(res.data.data);
      } catch (err) {
        console.error("Failed to fetch job", err);
        setJob(null);
      } finally {
        setLoadingJob(false);
      }
    };

    fetchJob();
  }, [slug]);

  const validate = (data: any, file: File | null) => {
    const newErrors: any = {};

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
      message: String(formData.get("message") || ""),
      jobRole: job?.title, // 🔥 AUTO FROM PAGE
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
      const recaptchaToken = await executeRecaptcha("career");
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

  const handleChange = (field: string) => {
    setErrors((prev: any) => ({ ...prev, [field]: "" }));
  };

  const renderSectionContent = (content: string | string[]) => {
    const lines = Array.isArray(content)
      ? content
      : content.split(/\r?\n/).map(line => line.trim()).filter(Boolean);

    if (lines.length === 0) return null;
    if (lines.length === 1) {
      return <p className="cd-section-text">{lines[0]}</p>;
    }

    // Check if the majority of items are numbered (e.g. "1. ", "2. ")
    const numberedCount = lines.filter(line => /^\d+\.\s*/.test(line)).length;
    const isNumberedList = numberedCount > lines.length / 2;

    if (isNumberedList) {
      return (
        <ol className="cd-section-ol-list">
          {lines.map((line, idx) => {
            // Strip the manual number prefix (e.g. "1. ") since <ol> handles it
            const displayText = line.replace(/^\d+\.\s*/, "");
            return <li key={idx}>{displayText}</li>;
          })}
        </ol>
      );
    }

    return (
      <ul className="cd-section-ul-list">
        {lines.map((line, idx) => {
          let displayText = line;
          if (displayText.startsWith("•") || displayText.startsWith("-") || displayText.startsWith("*")) {
            displayText = displayText.substring(1).trim();
          }
          return <li key={idx}>{displayText}</li>;
        })}
      </ul>
    );
  };

  if (loadingJob) {
    return <div>Loading job...</div>;
  }

  if (!job) {
    return <div>Job not found</div>;
  }

  return (
    <div className="cd-container mt-10">
      {/* LEFT */}
      <div className="cd-left">
        <h1 className="cd-title">{job.title}</h1>

        <div className="cd-meta">
          <span>{job.type}</span>
          <span>{job.salary}</span>
          <span>{job.location}</span>
          <span>{job.experience}</span>
        </div>

        <p className="cd-description">{job.description}</p>

        {job.sections?.map((section, index) => (
          <div key={index} className="cd-section">
            <h3>{section.heading}</h3>
            {renderSectionContent(section.content)}
          </div>
        ))}
      </div>

      {/* RIGHT FORM */}
      <div className="cd-right">
        <div className="cd-form-wrapper">
          {isSubmitted ? (
            <ThankYou onReset={() => setIsSubmitted(false)} />
          ) : (
            <>
              <h3 className="cd-form-title">
                Apply for {job.title}
              </h3>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* GRID */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                  {/* FIRST NAME */}
                  <div className="flex flex-col">
                    <input
                      type="text"
                      name="firstName"
                      placeholder="First Name"
                      className={`border-b pb-2 ${errors.firstName ? "border-red-500" : "border-gray-300"
                        }`}
                      onChange={() => handleChange("firstName")}
                    />
                    {errors.firstName && (
                      <span className="text-red-500 text-xs -mt-4">
                        {errors.firstName}
                      </span>
                    )}
                  </div>

                  {/* LAST NAME */}
                  <div className="flex flex-col">
                    <input
                      type="text"
                      name="lastName"
                      placeholder="Last Name"
                      className={`border-b pb-2 ${errors.lastName ? "border-red-500" : "border-gray-300"
                        }`}
                      onChange={() => handleChange("lastName")}
                    />
                    {errors.lastName && (
                      <span className="text-red-500 text-xs -mt-4">
                        {errors.lastName}
                      </span>
                    )}
                  </div>

                  {/* EMAIL */}
                  <div className="flex flex-col">
                    <input
                      type="email"
                      name="email"
                      placeholder="Email"
                      className={`border-b pb-2 ${errors.email ? "border-red-500" : "border-gray-300"
                        }`}
                      onChange={() => handleChange("email")}
                    />
                    {errors.email && (
                      <span className="text-red-500 text-xs -mt-4">
                        {errors.email}
                      </span>
                    )}
                  </div>

                  {/* PHONE */}
                  <div className="flex flex-col">
                    <input
                      type="tel"
                      name="phone"
                      placeholder="Phone No."
                      maxLength={12}
                      className={`border-b pb-2 ${errors.phone ? "border-red-500" : "border-gray-300"
                        }`}
                      onChange={(e) => {
                        e.target.value = e.target.value.replace(/\D/g, "").slice(0, 12);
                        handleChange("phone");
                      }}
                    />
                    {errors.phone && (
                      <span className="text-red-500 text-xs -mt-4">
                        {errors.phone}
                      </span>
                    )}
                  </div>
                </div>

                {/* FILE */}
                <div className="flex flex-col">
                  <label className="text-sm text-gray-500 mb-1">
                    Upload Resume (PDF)
                  </label>

                  <input
                    type="file"
                    name="resume"
                    accept="application/pdf"
                    className={`border-b pb-2 ${errors.resume ? "border-red-500" : "border-gray-300"
                      }`}
                    onChange={() => handleChange("resume")}
                  />

                  {errors.resume && (
                    <span className="text-red-500 text-xs -mt-4">
                      {errors.resume}
                    </span>
                  )}
                </div>

                {/* MESSAGE */}
                <div className="flex flex-col">
                  <textarea
                    name="message"
                    placeholder="Message"
                    rows={4}
                    className="border-b border-gray-300 outline-none pb-2 focus:border-black resize-none"
                  />
                </div>

                {/* CHECKBOX */}
                <label className="flex items-start gap-2 text-sm text-gray-600">
                  <input type="checkbox" required className="mt-1" />
                  I’ve read and agree with the Privacy Policy.
                </label>

                {submitError && (
                  <p role="alert" className="text-red-500 text-sm">
                    {submitError}
                  </p>
                )}

                {/* BUTTON */}
                <button
                  className="cd-submit-btn w-full mt-2"
                  disabled={loading}
                >
                  {loading ? "Submitting..." : "SUBMIT APPLICATION"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
