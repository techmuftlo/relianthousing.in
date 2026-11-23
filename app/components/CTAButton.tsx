import "./styles/CTAButton.css";
import { motion } from "motion/react";

type CTAButtonProps = {
  text: string
  buttonBg: string;
  type?: "button" | "submit" | "reset";
  arrowBg: string;
  textColor?: string;
  disabled?: boolean;
}
export default function CTAButton({
  text,
  buttonBg,
  arrowBg,
  textColor,
  type = "submit",
  disabled = false,
}: CTAButtonProps) {
  return (
    <motion.button
      className="dual-btn"
      type={type}
      disabled={disabled}
      initial="rest"
      whileHover={disabled ? "rest" : "hover"}
      animate="rest"
      style={{
        backgroundColor: buttonBg,
        opacity: disabled ? 0.6 : 1,
        cursor: disabled ? "not-allowed" : "pointer"
      }}
    >
      <motion.span className="btn-text" style={{
        color: textColor ? textColor : "#fff"
      }}
        whileHover={{
          color: textColor == "#000000" ? "#fff" : ""
        }}
      >{text}</motion.span>
      <motion.span
        className="expand-layer"
        style={{
          backgroundColor: arrowBg
        }}
        variants={{
          rest: {  borderRadius: "50%" },
          hover: { width: "calc(100% - 20px)", borderRadius: "50px" },
        }}
        transition={{
          duration: 1,
          ease: [0.22, 1, 0.36, 1],
        }}
      />
      <motion.span
        className="arrow"
        variants={{
          rest: { rotate: 0 },
          hover: { rotate: 45 },
        }}

        transition={{
          duration: 0.45,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <motion.img src="/images/arrow.svg" alt="arrow" />
      </motion.span>
    </motion.button>
  );
}
