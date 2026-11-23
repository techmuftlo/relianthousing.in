"use client";

import { Link } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import "./styles/FloatingWhatsapp.css";

export default function FloatingWhatsapp() {
    const [show, setShow] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            const viewportHeight = 300;

            if (window.scrollY > viewportHeight) {
                setShow(true);
            } else {
                setShow(false);
            }
        };

        window.addEventListener("scroll", handleScroll);

        handleScroll();

        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <AnimatePresence>
            {show && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.6, y: 40 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.6, y: 40 }}
                    transition={{
                        duration: 0.4,
                        ease: "easeOut"
                    }}
                >
                    <Link to="https://wa.me/919057833000">
                        <img
                            className="floating-whatsapp"
                            src="/images/whatsapp.svg"
                            alt="whatsapp"
                            loading="lazy"
                        />
                    </Link>
                </motion.div>
            )}
        </AnimatePresence>
    );
}