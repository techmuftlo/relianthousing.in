import "./styles/MarqueePill.css";
import { motion } from "motion/react";

type Props = {
    text: string;
    speed?: number; // duration in seconds (lower = faster)
};

export default function MarqueePill({ text, speed = 15 }: Props) {
    return (
        <div className="marquee-wrapper">
            <div className="marquee-wrapper-item">
                <motion.div
                    className="marquee-track"
                    animate={{ x: ["0%", "-50%"] }}
                    transition={{
                        repeat: Infinity,
                        ease: "linear",
                        duration: speed,
                    }}
                >
                    {/* ONE FULL SET */}
                    <div className="marquee-set">
                        <span>{text} &nbsp;</span>
                    </div>

                    {/* DUPLICATE SET */}
                    <div className="marquee-set">
                        <span>{text} &nbsp;</span>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}