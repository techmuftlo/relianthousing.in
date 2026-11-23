"use client";
import "swiper/css";
import "swiper/css/autoplay";
import "swiper/css/navigation";
import "./styles/HeroCard.css";
import { Link } from "react-router";
import { motion } from "motion/react";
import { Swiper, SwiperSlide } from "swiper/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Autoplay, Controller, Navigation } from "swiper/modules";
import type { HeroCarouselDataType } from "../data/herocarousel.data";
import type { Swiper as SwiperType } from "swiper";

type HeroCardProps = {
    data: HeroCarouselDataType[];
    setHeroSwiper: (swiper: SwiperType) => void;
    onSlideChange: (index: number) => void;
};
export default function HeroCard({ data, setHeroSwiper, onSlideChange }: HeroCardProps) {
    return (
        <motion.div
            className="hero-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
        >
            <Swiper
                modules={[Navigation, Autoplay, Controller]}
                loop
                navigation={{
                    prevEl: ".hero-prev",
                    nextEl: ".hero-next",
                }}
                autoplay={{
                    delay: 5000,
                    disableOnInteraction: false,
                }}
                spaceBetween={20}
                slidesPerView={1}
                onSwiper={setHeroSwiper}
                // onRealIndexChange={(swiper) => {
                //     onSlideChange(swiper.realIndex);
                // }}
                onRealIndexChange={(swiper) => {
                    onSlideChange(swiper.realIndex);
                }}
            >
                {data.map((item) => (
                    <SwiperSlide key={item.id}>
                        <div className="hero-card-inner">
                            <Link to={item.href}>
                                <div className="hero-card-image">
                                    <motion.img
                                        // src={item.src}
                                        alt={item.title}
                                    // whileHover={{ scale: 1.03 }}
                                    // transition={{ duration: 0.4 }}
                                    />
                                </div>

                                <div className="hero-card-content">
                                    <h1>{item.title}</h1>
                                    {/* <p>{item.description}</p> */}
                                </div></Link>
                        </div>
                    </SwiperSlide>
                ))}
            </Swiper>

            <div className="hero-nav">
                <button className="hero-prev"> <div><ArrowLeft /></div>Prev</button>
                <button className="hero-next"> Next <div><ArrowRight /></div></button>
            </div>
        </motion.div>
    );
}
