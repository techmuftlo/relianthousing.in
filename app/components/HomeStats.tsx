import "./styles/HomeStats.css";
import { motion } from "motion/react";
import AboutStats from "./AboutStat";

export default function HomeStatsShowcase() {
  return (
    <section className="stats-section">
      <AboutStats />
      <div className="stats-container">
        <motion.div
          className="stats-image-left"
          initial={{ opacity: 0, x: -80 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
          viewport={{ once: true, amount: 0.3 }}
        >
          <img src="/images/home-stat1.jpeg" alt="Residential Project" />
        </motion.div>

        <div className="stats-right">
          <motion.div
            className="stats-image-right"
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.3 }}
            viewport={{ once: true }}
          >
            <img src="/images/home-stat2.jpeg" alt="Happy Family" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
