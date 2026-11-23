import "./styles/BadgeMarquee.css";
import { motion } from "motion/react";

type MarqueeBadgeProps = {
  text: string;
  speed?: number;
  direction?: "left" | "right";
};

export default function BadgeMarquee({
  text,
  speed = 12,
  direction = "left",
}: MarqueeBadgeProps) {
  return (
    <div className="badge-container">
      <motion.div
        className="badge-track"
        animate={{
          x: direction === "left" ? ["0%", "-50%"] : ["-50%", "0%"],
        }}
        transition={{
          ease: "linear",
          duration: speed,
          repeat: Infinity,
        }}
      >
        <span className="badge-item">
          {text}
          <span className="dot" />
        </span>

        <span className="badge-item">
          {text}
          <span className="dot" />
        </span>
      </motion.div>
    </div>
  );
}
