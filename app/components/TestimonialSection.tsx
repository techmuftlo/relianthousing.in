import "swiper/css";
import "swiper/css/autoplay";
import { useRef } from "react";
import "./styles/TestimonialSection.css";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
import { Autoplay, Navigation } from "swiper/modules";
import type { UserTestimonialDataProps } from "../data/testimonial.data";
import PillContainer from "./PillContainer";
import { Quote } from "lucide-react";

type TestimonialSectionProps = {
    data: UserTestimonialDataProps[];
};

export default function TestimonialSection({ data }: TestimonialSectionProps) {
    const swiperRef = useRef<SwiperType | null>(null);
    return (
        <section className="testimonial-section">
            <div className="testimonial-left">
                <PillContainer text="TESTIMONIALS" />
                <h1 className="testimonial-title">
                    What our clients say
                </h1>
            </div>

            <div className="testimonial-right">
                <Swiper modules={[Autoplay, Navigation]}
                    onSwiper={(swiper) => (swiperRef.current = swiper)}
                    spaceBetween={32}
                    autoplay={{
                        delay: 3000,
                        disableOnInteraction: false,
                    }}
                    breakpoints={{
                        0: {
                            slidesPerView: 1,
                        },
                        768: {
                            slidesPerView: 2,
                        },
                        1024: {
                            slidesPerView: 3,
                        },
                    }}>
                    {data.map((item, index) => (
                        <SwiperSlide key={item.id}>
                            <TestimonialCard

                                {...item}
                                faded={index !== 0}
                            />
                        </SwiperSlide>
                    ))}
                </Swiper>
            </div>
        </section>
    );
}

type CardProps = UserTestimonialDataProps & {
    faded?: boolean;
};

function TestimonialCard({ name, title, review }: CardProps) {
    return (
        <div className={`testimonial-card`}>
            {/* <FaQuoteRight className="quote-icon" /> */}
            <Quote className="quote-icon"/>

            <p className="review-text">{review}</p>

            <div className="user-info">
                <div>
                    <p className="user-name">{name}</p>
                    <span className="user-title">{title}</span>
                </div>
            </div>
        </div>
    );
}
