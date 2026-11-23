"use client";
import "swiper/css";
import "swiper/css/autoplay";
import "./styles/HomeCarousel.css";

import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import type { HeroCarouselDataType } from "../data/herocarousel.data";

type HomeCarouselProp = {
    data: HeroCarouselDataType[];
    setBgSwiper: (swiper: SwiperType) => void;
    onSlideChange: (index: number) => void;
};

export default function HomeCarousel({
    data,
    setBgSwiper,
    onSlideChange
}: HomeCarouselProp) {

    return (
        <Swiper
            modules={[Autoplay]}
            loop
            autoplay={{
                delay: 5000,
                disableOnInteraction: false,
            }}
            speed={800}
            onSwiper={(swiper) => setBgSwiper(swiper)}
            onRealIndexChange={(swiper) => {
                onSlideChange(swiper.realIndex);
            }}
            className="home-carsouel-swiper"
        >
            {data.map((item) => (
                <SwiperSlide key={item.id}>
                    <div className="home-carousel-img-container">
                        <picture>
                            <source
                                media="(max-width: 768px)"
                                srcSet={item.mobile}
                            />
                            <img
                                className="home-carousel-img"
                                src={item.bg}
                                alt={item.title}
                                loading="eager"

                            />
                        </picture>
                        <div className="hero-card-content">
                            <h1>{item.title}</h1>
                        </div>
                    </div>
                </SwiperSlide>
            ))}
        </Swiper>
    );
}