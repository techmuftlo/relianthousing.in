import { Link } from "react-router";
import CTAButton from "../components/CTAButton";
import "./styles/not-found.css";
export default function NotFound() {
    return <div className="not-found">
        <div className="not-found-item">
            <h1 className="not-found-title">Not Found</h1>
            <Link to="/">
                <CTAButton text="Back To Home" arrowBg="#000000" buttonBg="#DD2A1B"/>
            </Link>
        </div>

    </div>
}