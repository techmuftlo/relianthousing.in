import "./styles/index.css";
import { Helmet } from "react-helmet-async";
import { useState } from "react";
import { Link } from "react-router";
import type { Swiper as SwiperType } from "swiper";
import HomeCarousel from "../components/HomeCarousel";
import { HeroCarouselData } from "../data/herocarousel.data";
import HomeAboutSection from "../components/HomeAbout";
import HomeStatsShowcase from "../components/HomeStats";
import ArticlesSection from "../components/ArticleSection";
import HomeProject from "../components/HomeProject";
import { UserTestimonialData } from "../data/testimonial.data";
import AnimatedButton from "../components/AnimatedButton";
import TestimonialSection from "../components/TestimonialSection";

export default function IndexPage() {
    const [activeIndex, setActiveIndex] = useState(0);
    const [, setBgSwiper] = useState<SwiperType | null>(null);
    return <>
        <Helmet>
            <title>
                Best Builder in Mansarovar Jaipur | Reliant Housing
            </title>

            <meta
                name="description"
                content="Reliant Housing is a trusted real estate builder in Jaipur delivering premium 2, 3 & 4 BHK homes with quality construction and excellent locations."
            />
            <meta
                name="keywords"
                content="Best Builder in Mansarovar, Best Property in Mansarovar, Luxury Project in Mansarovar, Flats in Mansarovar Jaipur, 2 BHK Flats in Mansarovar, 3 BHK Flats in Mansarovar, Budget Flats in Mansarovar, Luxury Project in Mansarovar"
            />
            <meta name="robots" content="index, follow" />
            <meta
                property="og:title"
                content="Best Builder in Mansarovar Jaipur | Reliant Housing"
            />
            <meta
                property="og:description"
                content="Reliant Housing is a trusted real estate builder in Jaipur delivering premium 2, 3 & 4 BHK homes with quality construction and excellent locations."
            />
            <meta property="og:url" content="https://www.relianthousing.in/" />
        </Helmet>

        <main className="main-banner">
            <HomeCarousel
                data={HeroCarouselData}
                setBgSwiper={setBgSwiper}
                onSlideChange={setActiveIndex}
            />
            <div className="main-carousel-content-container">
                <div className="banner-bottom-row">
                    <div className="hero-card-content">
                        <h1>{HeroCarouselData[activeIndex].title}</h1>
                    </div>
                    <Link
                        to={HeroCarouselData[activeIndex].href}
                        className="home-banner-btn"
                    >
                        <AnimatedButton
                            key={activeIndex}
                            text={HeroCarouselData[activeIndex].hrefText}
                        />
                    </Link>
                </div>
            </div>
        </main>
        <HomeAboutSection />
        <HomeStatsShowcase />
        <HomeProject />
        <TestimonialSection data={UserTestimonialData} />
        <ArticlesSection />
    </>
}