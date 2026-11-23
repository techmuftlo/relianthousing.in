import CTAButton from "./CTAButton";
import "./styles/QuickEnquiry.css";
import Select from "react-select";
import PillContainer from "./PillContainer";

const options = [
    { value: "residential", label: "Residential" },
    { value: "commercial", label: "Commercial" },
    { value: "investment", label: "Investment" },
];

export default function QuickEnquiry() {
    return (
        <section className="enquiry-wrapper">
            <div className="enquiry-bg">
                <div className="enquiry-bg-overlay"></div>
                <div className="enquiry-card">

                    <div className="enquiry-card-item">
                        <PillContainer text="QUICK ENQUIRY" />
                        <h2 className="enquiry-title">
                            Get expert guidance for your  <br /> dream home construction
                        </h2>

                        <form className="enquiry-form">
                            <input type="text" placeholder="Your Name*" />
                            <input type="email" placeholder="Email*" />
                            <input type="tel" placeholder="Phone Number*" maxLength={12} />
                            <Select
                                options={options}
                                placeholder="Your inquiry about..."
                                className="react-select-container"
                                classNamePrefix="react-select"
                                menuPosition="fixed"
                                menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                styles={{
                                    menuPortal: (base) => ({ ...base, zIndex: 9999 })
                                }}
                            />
                        </form>

                        <div className="enquiry-footer">
                            <p>
                                We're excited to connect with you! <br />
                                Required fields are marked *
                            </p>

                            <div>
                                <CTAButton text="GET A CALLBACK" arrowBg="#000" buttonBg="#DD2A1B" />
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
}
