import { motion } from "motion/react";
import "./styles/ThankYou.css";

type ThankYouProps = {
  title?: string;
  message?: string;
  onReset?: () => void;
  resetText?: string;
};

export default function ThankYou({
  title = "THANK YOU!",
  message = "Thank you for getting in touch. We have received your submission and our team will get back to you shortly.",
  onReset,
  resetText = "Submit Another Response",
}: ThankYouProps) {
  return (
    <motion.div
      className="thank-you-container"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -30 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="thank-you-icon-wrapper">
        <motion.div
          className="thank-you-circle"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: "spring",
            stiffness: 260,
            damping: 20,
            delay: 0.2,
          }}
        >
          <svg
            className="checkmark-svg"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 52 52"
          >
            <motion.path
              className="checkmark-path"
              fill="none"
              stroke="#fff"
              strokeWidth="5"
              strokeLinecap="round"
              d="M14 27l7.5 7.5L38 18"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.5, ease: "easeOut", delay: 0.5 }}
            />
          </svg>
        </motion.div>
      </div>

      <h3 className="thank-you-title">{title}</h3>
      <p className="thank-you-message">{message}</p>

      {onReset && (
        <motion.div
          className="thank-you-action"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <button onClick={onReset} className="thank-you-btn">
            {resetText}
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}
