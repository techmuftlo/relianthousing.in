import type { Variants } from "motion";
import { motion } from "motion/react";
import "./styles/KeyFundamental.css";
import PillContainer from "./PillContainer";

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.2,
    },
  },
};

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 40 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.9, ease: "easeOut" },
  },
};

export default function KeyFundamentalSection() {
  const fundamentals = [
    {
      icon: "/images/icon/4.svg",
      title: "Customer Centric",
      text: "Before starting any project, we deeply research our customer's needs and desires, ensuring home exceeds expectations.",
    },
    {
      icon: "/images/icon/3.svg",
      title: "Timely Delivery",
      text: "We value the importance of on-time completion and deliver quality residential projects as scheduled.",
    },
    {
      icon: "/images/icon/1.svg",
      title: "Constantly Innovating",
      text: "We embrace advanced technologies and innovative techniques to enhance construction quality.",
    },
    {
      icon: "/images/icon/2.svg",
      title: "Quality",
      text: "Quality guides every step through superior construction, thoughtful design, and lasting value.",
    },
  ];

  return (
    <div className="fundamentalsWrapper">
      <div className="fundamentalsContainer">

        <motion.div
          className="fundamentalsHeader"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={fadeUp}
        >
          <PillContainer text="KEY FUNDAMENTALS" />
          <h2 className="fundamentalsTitle">
            Lavish spaces,
            inspired by you
            and for you
          </h2>
        </motion.div>

        <motion.div
          className="fundamentalsGrid"
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
        >
          {fundamentals.map((item, index) => (
            <motion.div
              key={index}
              className="fundamentalsCard"
              variants={fadeUp}
              whileHover={{ y: -6 }}
            >
              <div className="fundamentalsIcon">
                <img src={item.icon} alt="" loading="lazy" />
              </div>
              <h4 className="fundamentalsCardTitle">{item.title}</h4>

              <p className="fundamentalsCardText">{item.text}</p>
            </motion.div>
          ))}
        </motion.div>

      </div>
    </div>
  );
}
