import PillContainer from "./PillContainer";
import "./styles/CultureSection.css";

export default function CultureSection() {
    return (
        <section className="culture">
            <div className="culture-container">
                <div className="culture-left">
                    <div>
                        <PillContainer text="OUR CULTURE" />
                    </div>

                    <h2 className="culture-title">
                        A culture of excellence <br />
                        from the ground up
                    </h2>

                    <p className="culture-text">
                        At Reliant, we don’t just construct buildings, we shape skylines and create lasting communities.
                    </p>

                    <p className="culture-text">
                        We are always looking for passionate professionals who believe in quality, integrity, and innovation. Whether you're an experienced industry expert or a young professional ready to grow, we offer opportunities that challenge you, inspire you, and help you build a meaningful career.
                    </p>
                </div>

                <div className="culture-right">
                    <img
                        src="/images/culture.png"
                        alt="Team discussion"
                    />
                </div>
            </div>
        </section>
    );
}