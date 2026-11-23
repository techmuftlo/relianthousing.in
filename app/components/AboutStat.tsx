import "./styles/AboutStats.css";

import { motion, useInView, animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
type CountUpProps = {
    end: number;
    suffix: string;
}

export function CountUp({ end, suffix = "" }: CountUpProps) {
    const ref = useRef(null);
    const isInView = useInView(ref, {
        once: true,
        margin: "-50px",
    });

    const [display, setDisplay] = useState(0);

    useEffect(() => {
        if (!isInView) return;

        const controls = animate(0, end, {
            duration: 1.5,
            ease: "easeOut",
            onUpdate(value) {
                setDisplay(Math.floor(value));
            },
        });

        return () => controls.stop();
    }, [isInView, end]);

    return (
        <motion.span
            ref={ref}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={isInView ? { scale: 1, opacity: 1 } : {}}
            transition={{ duration: 0.4 }}
        >
            {display}
            {suffix}
        </motion.span>
    );
}

export default function AboutStats() {
    const stats = [
        { value: 8, suffix: "+", label: " YEARS EXPERIENCE" },
        { value: 600, suffix: "+", label: " HAPPY FAMILY" },
        { value: 7, suffix: "L+", label: " SQ. FT. DELIVERED" },
        { value: 1, suffix: "M+", label: " SQ FT UNDER DEVELOPMENT" },
    ];
    return (
        <section className="aboutStatsWrapper">
            <div className="aboutStatsContainer">
                {stats.map((item, index) => (
                    <motion.div key={index} className="aboutStatsItem">
                        <div className="aboutStatsContent">
                            <h2 className="aboutStatsNumber">
                                <CountUp end={item.value} suffix={item.suffix} />
                            </h2>
                            <p className="aboutStatsLabel">
                                <span className="square"></span>
                                {item.label}
                            </p>
                        </div>

                        {index !== stats.length - 1 && (
                            <div className="aboutStatsDivider" />
                        )}
                    </motion.div>
                ))}
            </div>
        </section>
    );
}
