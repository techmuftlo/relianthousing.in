import { useLocation } from "react-router";
import "./styles/CTAFooterCard.css";

export default function CTAFooterCard() {
    const location = useLocation();
    const pathname = location.pathname.toLowerCase();

    const phoneNumber = pathname === "/projects/floresta"
        ? "+91 8740922922"
        : pathname === "/projects/felecia"
            ? "+91 9694233233"
            : "+91 9057833000";

    return (
        <div className="dream-banner">
            <div className="banner-overlay">
                <div className="banner-content">
                    <h1>
                        YOUR DREAM HOME <br />
                        IS JUST A CALL AWAY
                    </h1>
                </div>

                <div className="booking-box">
                    <div className="icon">📱</div>
                    <div className="booking-text">
                        <h3>For Quick Call</h3>
                        <p>{phoneNumber}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
