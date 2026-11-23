import "./styles/HomeAbout.css";
import { Link } from "react-router";
import CTAButton from "./CTAButton";
import { motion } from "motion/react"
import PillContainer from "./PillContainer";

export default function HomeAboutSection() {
  return (
    <section className="about-section">
      <PillContainer text="ABOUT US" />
      <motion.img
        src="/images/a.svg"
        alt=""
        loading="lazy"
        className="about-section-img"
        initial={{ y: 80, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
        viewport={{ once: true, amount: 0.4 }}
      />

      <div className="about-container">

        <motion.h2
          className="about-heading"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          Shaping your dream life,
          <br />
          one brick at a time
        </motion.h2>

        <motion.div
          className="about-text"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2 }}
        >
          <p>
            Entering the real estate arena with a vision to provide homes that
            blend luxury with affordability, Reliant Housing is committed to
            excellence in crafting your dream spaces. Our dedication ensures
            timely delivery, complete customer satisfaction, and construction
            of the highest quality.
          </p>

          <p>
            At Reliant Housing, we understand that a home is not just a
            building, it is a haven where memories are created and families
            flourish. With spacious designs, modern amenities, eco-friendly
            construction methods, and a keen eye for details, we continuously
            strive to exceed our client's expectations with every project.
          </p>

          <Link to="/about">
            <CTAButton
              text="KNOW MORE"
              buttonBg="#fff"
              arrowBg="#DD2A1B"
              textColor="#000"
            />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}