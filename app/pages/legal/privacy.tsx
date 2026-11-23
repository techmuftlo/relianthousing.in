import "./styles/privacy.css";

export default function PrivacyPolicy() {
    return (
        <section className="reliant-privacy-wrapper">
            <div className="reliant-privacy-container">
                <h1 className="reliant-privacy-title">Privacy Policy</h1>
                <p className="reliant-privacy-updated">
                    Last Updated: {new Date().getFullYear()}
                </p>

                <div className="reliant-privacy-section">
                    <h2>1. Introduction</h2>
                    <p>
                        Welcome to Reliant House. We respect your privacy and are committed
                        to protecting your personal information. This Privacy Policy
                        explains how we collect, use, and safeguard your data when you
                        visit our website.
                    </p>
                </div>

                <div className="reliant-privacy-section">
                    <h2>2. Information We Collect</h2>
                    <ul>
                        <li>Personal details (Name, Email, Phone number)</li>
                        <li>Property preferences and inquiries</li>
                        <li>Usage data and cookies</li>
                        <li>Device and browser information</li>
                    </ul>
                </div>

                <div className="reliant-privacy-section">
                    <h2>3. How We Use Your Information</h2>
                    <ul>
                        <li>To respond to inquiries</li>
                        <li>To provide property-related updates</li>
                        <li>To improve our website and services</li>
                        <li>For marketing communication (with consent)</li>
                    </ul>
                </div>

                <div className="reliant-privacy-section">
                    <h2>4. Data Protection</h2>
                    <p>
                        We implement appropriate security measures to protect your personal
                        information from unauthorized access, disclosure, or alteration.
                    </p>
                </div>

                <div className="reliant-privacy-section">
                    <h2>5. Sharing of Information</h2>
                    <p>
                        We do not sell your personal information. We may share data with
                        trusted partners or service providers strictly for business
                        operations.
                    </p>
                </div>

                <div className="reliant-privacy-section">
                    <h2>6. Cookies</h2>
                    <p>
                        Our website may use cookies to enhance user experience and analyze
                        traffic. You may disable cookies through your browser settings.
                    </p>
                </div>

                <div className="reliant-privacy-section">
                    <h2>7. Your Rights</h2>
                    <p>
                        You have the right to access, update, or delete your personal data.
                        For any privacy-related concerns, please contact us.
                    </p>
                </div>

                <div className="reliant-privacy-section">
                    <h2>8. Contact Us</h2>
                    <p>
                        If you have any questions about this Privacy Policy, please contact
                        Reliant House through our official website.
                    </p>
                </div>
            </div>
        </section>
    );
}