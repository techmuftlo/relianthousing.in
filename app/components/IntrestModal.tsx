import { useEffect } from "react";
import "./styles/IntrestModal.css";
import CTAButton from "./CTAButton";

type RegisterInterestModalProps = {
    isVisible: boolean;
    onClose: () => void;
};
export default function IntrestModal({
    isVisible,
    onClose,
}: RegisterInterestModalProps) {
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        if (isVisible) document.addEventListener("keydown", handleEsc);
        return () => document.removeEventListener("keydown", handleEsc);
    }, [isVisible, onClose]);

    if (!isVisible) return null;

    return (
        <div className="ri-overlay" onClick={onClose}>
            <div
                className="ri-modal"
                onClick={(e) => e.stopPropagation()}
            >
                <button className="ri-close" onClick={onClose}>
                    ×
                </button>

                <h2 className="ri-title">GET IN TOUCH</h2>

                <form className="ri-form">
                    <div className="ri-field">
                        <label>FULL NAME *</label>
                        <input type="text" />
                    </div>

                    <div className="ri-field">
                        <label>YOUR E-MAIL *</label>
                        <input type="email" />
                    </div>

                    <div className="ri-field ri-phone">
                        <label>PHONE NUMBER</label>
                        <div className="ri-phone-wrapper">
                            <span className="ri-country">+91</span>
                            <input type="tel" maxLength={12} />
                        </div>
                    </div>

                    <div className="ri-field">
                        <label>ORGANIZATION/COMPANY</label>
                        <input type="text" />
                    </div>

                    <div className="ri-checkbox">
                        <input type="checkbox" id="updates" />
                        <label htmlFor="updates">
                            Keep me updated on news.
                        </label>
                    </div>

                    <p className="ri-policy">
                        Please visit the <span>Privacy Policy</span> to understand how
                        Reliant Housing handles your personal data.
                    </p>
                    <div>
                        <CTAButton text="Submit" arrowBg="#000" buttonBg="#DD2A1B" />
                    </div>
                </form>
            </div>
        </div>
    )
}