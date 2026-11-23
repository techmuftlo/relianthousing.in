import "./styles/Loader.css"
import { useLocation } from "react-router";
import { useEffect, useState } from "react";
export default function () {
    const location = useLocation();
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setLoading(true);

        const timer = setTimeout(() => {
            setLoading(false);
        }, 1000);

        return () => clearTimeout(timer);
    }, [location.pathname]);

    if (!loading) return null;
    return <div className="loader-section">
        <img className="loader-img" src="/images/red_a.webp" />
    </div>
}