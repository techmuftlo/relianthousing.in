// @ts-ignore
import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, BedDouble, Building2, FileText } from "lucide-react";
import Lenis from "@studio-freight/lenis";
import { useParams } from "react-router";
import { Helmet } from "react-helmet-async";
import GallerySection from "../components/GallerySection";
import IntrestModal from "../components/Broucher";
import FloorPlanModal from "../components/FloorPlanForm";
import PillContainer from "../components/PillContainer";
import AnimatedButton from "../components/AnimatedButton";
import { getProjectBySlug } from "../api/api";
import { PROJECT_SEO_DATA } from "../data/projectSeo.data";

interface Project {
    _id: string;
    slug: string;

    title: string;
    coverImage: string;
    image: string;

    description: string;
    location: string;

    config: string;
    features: string;

    units: string;
    towers: string;
    floors: string;

    rera: string;
    status: "Under Construction" | "Ready To Move" | "Sold Out";

    overviewHeadingLine1: string;
    overviewHeadingHighlight: string;
    overviewHeadingLine2: string;
    overviewParagraph1: string;
    overviewParagraph2: string;
    
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string[];

    walkthroughVideo?: string;
    locationURL?: string;

    buildingAmenities?: string[];

    locationHighlights?: {
        title: string;
        items: string[];
    }[];

    floorPlans?: {
        type: string;
        images: string[];
    }[];

    otherAmenities?: {
        left: string[];
        right: string[];
    };

    amenities?: {
        title: string;
        description: string;
        image: string;
    }[];

    brochure?: string;

    gallery?: {
        category: string;
        images: string[];
    }[];
}

const ProjectDetailPage: React.FC = () => {
    const [activeSection, setActiveSection] = useState<string>("overview");
    const [openIndex, setOpenIndex] = useState<number | null>(0);
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [playVideo, setPlayVideo] = useState(false)
    const { slug } = useParams<{ slug: string }>();
    const [active, setActive] = useState<string>("");
    const [isBrochureModalOpen, setIsBrochureModalOpen] = useState(false);
    const [isFloorModalOpen, setIsFloorModalOpen] = useState(false);
    const pillsRef = useRef<HTMLDivElement>(null);
    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);

    const projectSeo = slug ? PROJECT_SEO_DATA[slug.toLowerCase()] : undefined;

    const sections = [
        "overview",

        ...(project?.amenities?.length ? ["amenities"] : []),

        ...(project?.floorPlans?.length ? ["plan"] : []),

        ...(project?.walkthroughVideo ? ["walkthrough"] : []),

        "location",

        ...(project?.gallery?.length ? ["gallery"] : []),
    ];


    useEffect(() => {
        if (!slug) return;

        const fetchProject = async () => {
            try {
                setLoading(true);
                const res = await getProjectBySlug(slug);
                setProject(res.data.data);
            } catch (err) {
                console.error("Error fetching project:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchProject();
    }, [slug]);

    useEffect(() => {
        const revealObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.remove("opacity-0", "translate-y-10");
                        entry.target.classList.add("opacity-100", "translate-y-0");
                    }
                });
            },
            { threshold: 0.1 }
        );

        document.querySelectorAll(".scroll-reveal").forEach((el) => {
            revealObserver.observe(el);
        });

        return () => revealObserver.disconnect();
    }, []);

    // useEffect(() => {
    //     const sectionObserver = new IntersectionObserver(
    //         (entries) => {
    //             entries.forEach((entry) => {
    //                 if (entry.isIntersecting) {
    //                     setActiveSection(entry.target.id);
    //                 }
    //             });
    //         },
    //         { threshold: 0.6 }
    //     );

    //     sections.forEach((id) => {
    //         const el = document.getElementById(id);
    //         if (el) sectionObserver.observe(el);
    //     });

    //     return () => sectionObserver.disconnect();
    // }, []);

    useEffect(() => {
        setIsUnlocked(false);
    }, [slug]);

    const scrollToSection = (id: string) => {
        const element = document.getElementById(id);
        if (element) {
            element.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        }
    };

    useEffect(() => {
        if (!pillsRef.current) return;
        const activeBtn = pillsRef.current.querySelector(`[data-section="${activeSection}"]`);
        if (activeBtn) {
            (activeBtn as HTMLElement).scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
        }
    }, [activeSection]);

    useEffect(() => {
        const lenis = new Lenis({
            duration: 1.2,
            smoothWheel: true,
        });

        function raf(time: number) {
            lenis.raf(time);
            requestAnimationFrame(raf);
        }

        requestAnimationFrame(raf);

        return () => {
            lenis.destroy();
        };
    }, []);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [slug]);

    useEffect(() => {
        const activeDescription = projectSeo?.metaDescription || project?.metaDescription;
        const activeTitle = projectSeo?.metaTitle || project?.metaTitle || project?.title;
        if (activeTitle) {
            document.title = activeTitle;
        }
        if (activeDescription) {
            const metaDescs = document.querySelectorAll('meta[name="description"]');
            if (metaDescs.length > 0) {
                metaDescs.forEach((el) => el.setAttribute('content', activeDescription));
            } else {
                const meta = document.createElement('meta');
                meta.name = 'description';
                meta.content = activeDescription;
                document.head.appendChild(meta);
            }
        }
    }, [slug, projectSeo, project]);

    useEffect(() => {
        if (project?.floorPlans?.length) {
            setActive(project.floorPlans[0].type);
        }
    }, [project]);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setActiveSection(entry.target.id);
                    }
                });
            },
            {
                rootMargin: "-30% 0px -60% 0px",
                threshold: 0,
            }
        );

        sections.forEach((id) => {
            const el = document.getElementById(id);
            if (el) observer.observe(el);
        });

        return () => observer.disconnect();
    }, [sections]);

    const activePlan = project?.floorPlans?.find(
        (plan) => plan.type === active
    );
    const images = activePlan?.images || [];
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        setCurrentIndex(0);
    }, [active]);

    useEffect(() => {
        if (images.length <= 1) return;

        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % images.length);
        }, 3000);

        return () => clearInterval(interval);
    }, [images]);

    const sectionImages = {
        overview: "/overview.png",
        amenities: "/amenities.png",
        walkthrough: "/walkthrough.png",
        location: "/location.png",
        plan: "/plan.png",
        gallery: "/gallery.png",
    };

    const hasFloorPlans = (project?.floorPlans?.length ?? 0) > 0;

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                {projectSeo && (
                    <Helmet>
                        <title>{projectSeo.metaTitle}</title>
                        <meta name="description" content={projectSeo.metaDescription} />
                    </Helmet>
                )}
                Loading project...
            </div>
        );
    }

    if (!project) {
        return (
            <div className="min-h-screen flex items-center justify-center font-inter">
                Project not found
            </div>
        );
    }

    const isYouTube = (url: string) => {
        return url.includes("youtube.com") || url.includes("youtu.be");
    };

    const getYouTubeEmbedUrl = (url: string) => {
        if (url.includes("youtu.be")) {
            return `https://www.youtube.com/embed/${url.split("/").pop()}?autoplay=1`;
        }
        const urlObj = new URL(url);
        return `https://www.youtube.com/embed/${urlObj.searchParams.get("v")}?autoplay=1`;
    };

    const metaTitle = projectSeo?.metaTitle || project.metaTitle || project.title;
    const metaDescription = projectSeo?.metaDescription || project.metaDescription || project.description;
    const metaKeywords = projectSeo?.keywords?.join(", ") || (project.keywords ? project.keywords.join(", ") : "");
    const canonicalUrl = `https://relianthousing.in/projects/${project.slug || slug}`;
    const projectH1 = projectSeo?.h1 || `${project.overviewHeadingLine1} ${project.overviewHeadingHighlight}`;

    return (
        <div className="bg-[#f6f3ef] text-gray-800 font-inter" style={{ overflowX: "clip" }}>
            <Helmet>
                <title>{metaTitle}</title>
                <meta name="description" content={metaDescription} />
                {metaKeywords && <meta name="keywords" content={metaKeywords} />}
                <link rel="canonical" href={canonicalUrl} />
                <meta name="robots" content="index, follow" />
                <meta property="og:type" content="website" />
                <meta property="og:title" content={metaTitle} />
                <meta property="og:description" content={metaDescription} />
                <meta property="og:image" content={project.coverImage || "https://relianthousing.in/favicon.png"} />
                <meta property="og:url" content={canonicalUrl} />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content={metaTitle} />
                <meta name="twitter:description" content={metaDescription} />
                <meta name="twitter:image" content={project.coverImage || "https://relianthousing.in/favicon.png"} />
                <meta name="twitter:url" content={canonicalUrl} />
            </Helmet>
            
            {project.brochure && (
                <IntrestModal
                    isVisible={isBrochureModalOpen}
                    onClose={() => setIsBrochureModalOpen(false)}
                    brochure={project.brochure}
                    projectTitle={project.title}
                />
            )}

            <FloorPlanModal
                isVisible={isFloorModalOpen}
                onClose={() => setIsFloorModalOpen(false)}
                onUnlock={() => {
                    setIsUnlocked(true);
                    setIsFloorModalOpen(false);
                }}
                projectTitle={project.title}
            />

            {/* ================= HERO ================= */}
            <section className="relative h-[500px] md:h-[72vh] flex items-center">

                {/* Background */}
                <motion.div
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 2, ease: "easeOut" }}
                    className="absolute inset-0 bg-cover"
                    style={{
                        backgroundImage: `url(${project.coverImage})`,
                        backgroundPosition: "center 30%", // 🔥 move image down
                    }}
                />
                {/* Gradient */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/20 to-transparent" />

                {/* NAV */}
                <nav className="absolute top-0 w-full flex justify-between items-center 
                  px-4 md:px-8 lg:px-20 
                  py-6 md:py-8 text-white z-20">
                    <div className="text-base md:text-lg tracking-widest">
                        {project.title}
                    </div>

                    <ul className="hidden lg:flex gap-6 xl:gap-10 text-sm">
                        {sections.map((item) => (
                            <li key={item}>
                                <button
                                    onClick={() => scrollToSection(item)}
                                    className={`transition-opacity ${activeSection === item
                                        ? "opacity-100"
                                        : "opacity-70 hover:opacity-100"
                                        }`}
                                >
                                    {item.charAt(0).toUpperCase() + item.slice(1)}
                                </button>
                            </li>
                        ))}
                    </ul>
                </nav>

                {/* HERO CONTENT */}
                <div className="absolute inset-0 flex flex-col items-center justify-center
                  px-4 md:px-8 lg:px-20
                  pt-0 md:pt-10 lg:pt-20
                  text-white z-10">

                    {/* Subtitle */}
                    <motion.div
                        initial={{ y: 30, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 1 }}
                        className="uppercase text-xs font-medium tracking-[2px] mb-2 opacity-80"
                    >
                        HOME • {project.title}
                    </motion.div>

                    <motion.h1
                        initial={{ y: 60 }}
                        animate={{ y: 0 }}
                        transition={{ duration: 1.4, ease: "easeOut" }}
                        className="font-playfair
                 text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl
                 leading-tight font-light text-center"
                    >
                        {projectH1}
                    </motion.h1>

                </div>
            </section>

            {/* ================= WHITE SECTION ================= */}
            <div className="bg-white rounded-t-[15px] md:rounded-t-[30px] -mt-10 relative z-10">

                {/* Floating Pills Navigation */}
                <div className="sticky top-0 z-30 flex justify-center px-4 pt-4 sm:pt-6 pb-2 bg-white/80 backdrop-blur-md">
                    <motion.div
                        ref={pillsRef}
                        initial={{ y: 40, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="bg-white/90 backdrop-blur-md shadow-xl rounded-full 
        px-3 sm:px-6 py-2 sm:py-3 
        flex gap-2 sm:gap-4 
        text-xs sm:text-sm text-gray-600 
        overflow-x-auto max-w-full"
                    >
                        {sections.map((item, i) => (
                            <motion.button
                                key={item}
                                data-section={item}
                                onClick={() => scrollToSection(item)}
                                initial={{ opacity: 0, y: 10 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.1, duration: 0.4 }}
                                viewport={{ once: true }}
                                className={`flex items-center justify-center gap-2 px-4 sm:px-5 h-8 sm:h-9 rounded-full cursor-pointer transition-all duration-300 whitespace-nowrap
${activeSection === item
                                        ? "bg-gray-200 text-gray-900"
                                        : "text-black hover:text-gray-900"
                                    }`}
                            >
                                <img
                                    src={sectionImages[item as keyof typeof sectionImages]}
                                    alt={item}
                                    loading="lazy"
                                    className="w-4 h-4 object-contain"
                                />

                                <span>
                                    {item.charAt(0).toUpperCase() + item.slice(1)}
                                </span>
                            </motion.button>
                        ))}
                    </motion.div>
                </div>

                {/* ================= OVERVIEW ================= */}
                <section id="overview" className="pb-7 sm:pb-7 pt-12 sm:pt-20 scroll-mt-32">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6">

                        <div className="grid lg:grid-cols-[380px_1fr] gap-8 sm:gap-16 items-start">

                            {/* LEFT STATS CARD */}
                            <motion.div initial={{ opacity: 0, x: -80 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                transition={{ duration: 1.4, ease: "easeOut" }}
                                viewport={{ once: true, amount: 0.3 }} className="relative
  bg-white
  rounded-2xl
  p-6 sm:py-12 px-8F
  border border-gray-100
  shadow-[0_10px_10px_rgba(0,0,0,0.08)]
  before:absolute before:inset-0 
  before:rounded-2xl 
  before:pointer-events-none 
  before:shadow-inner">

                                {/* Location */}
                                <div className="flex gap-4 pb-6 border-b border-gray-100">
                                    <MapPin className="w-7 h-7 text-gray-400 mt-1 shrink-0" />
                                    <div>
                                        <p className="text-md text-[#DD2A1B] font-inter font-normal text-[18px] leading-[20px] tracking-normal align-middle uppercase">
                                            Location
                                        </p>
                                        <p className="text-sm sm:text-base text-gray-400 mt-1 font-inter font-light text-[17px] leading-[20px] tracking-normal align-middle capitalize">
                                            {project.location}
                                        </p>
                                    </div>
                                </div>

                                {/* Type */}
                                <div className="flex gap-4 py-6 border-b border-gray-100">
                                    <BedDouble className="w-7 h-7 text-gray-400 mt-1 shrink-0" />
                                    <div>
                                        <p className="text-xs font-inter font-normal text-[18px] leading-[20px] tracking-normal align-middle uppercase text-[#DD2A1B]">
                                            Type
                                        </p>
                                        <p className="text-sm sm:text-base text-gray-400 mt-1 font-inter font-light text-[17px] leading-[20px] tracking-normal align-middle capitalize">
                                            {project.config}
                                        </p>
                                    </div>
                                </div>

                                {/* Floor */}
                                <div className="flex gap-4 py-6 border-b border-gray-100">
                                    <Building2 className="w-7 h-7 text-gray-400 mt-1 shrink-0" />
                                    <div>
                                        <p className="text-xs font-inter font-normal text-[18px] leading-[20px] tracking-normal align-middle uppercase text-[#DD2A1B] ">
                                            Floor
                                        </p>
                                        <p className="text-sm sm:text-base text-gray-400 mt-1 font-inter font-light text-[17px] leading-[20px] tracking-normal align-middle capitalize">
                                            {project.floors}
                                        </p>
                                    </div>
                                </div>

                                {/* RERA */}
                                <div className="flex gap-4 pt-6">
                                    <FileText className="w-7 h-7 text-gray-400 mt-1 shrink-0" />
                                    <div>
                                        <p className="text-xs font-inter font-normal text-[18px] leading-[20px] tracking-normal align-middle uppercase text-[#DD2A1B] text-400">
                                            Rera Registration No.
                                        </p>
                                        <p className="text-sm sm:text-base text-gray-400 mt-1 font-inter font-light text-[17px] leading-[20px] tracking-normal align-middle capitalize">
                                            RERA REG. NO. {project.rera}
                                        </p>
                                    </div>
                                </div>

                            </motion.div>

                            {/* RIGHT CONTENT */}
                            <motion.div initial={{ opacity: 0, x: 80 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                transition={{ duration: 1.4, ease: "easeOut", delay: 0.2 }}
                                viewport={{ once: true, amount: 0.2 }}>

                                <h2 className="font-playfair text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-light text-[#DD2A1B] leading-tight mb-6 sm:mb-8">
                                    {project.overviewHeadingLine2}
                                </h2>

                                <p className="text-sm sm:text-base text-justify text-[#8A8A8A] leading-relaxed mb-4 sm:mb-6 font-inter">
                                    {project.overviewParagraph1}
                                </p>

                                <p className="text-sm sm:text-base text-justify text-[#8A8A8A] leading-relaxed mb-8 sm:mb-10">
                                    {project.overviewParagraph2}
                                </p>
                                {project.brochure && (
                                    <AnimatedButton
                                        text="Download Brochure"
                                        onClick={() => setIsBrochureModalOpen(true)}
                                    />)
                                }

                            </motion.div>

                        </div>
                    </div>
                </section>

                {/* ================= AMENITIES ================= */}
                <section
                    id="amenities"
                    className="py-12 sm:py-10 scroll-mt-24 -mt-6 md:mt-0"
                >
                    <motion.div initial={{ y: 40, opacity: 0 }}
                        whileInView={{ y: 0, opacity: 1 }}
                        viewport={{ once: true, amount: 0.02 }}
                        transition={{ duration: 0.2, ease: "easeOut" }} className="max-w-6xl mx-auto px-4 sm:px-6">

                        {/* Pill */}
                        <motion.div
                            className="amenities-left text-center"
                            initial={{ opacity: 0, y: 40 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            viewport={{ once: true }}
                        >
                            <PillContainer text="AMENITIES" />

                        </motion.div>

                        {/* Heading */}
                        <h2 className="font-playfair text-3xl sm:text-4xl md:text-5xl text-[#DD2A1B] font-light text-center leading-tight mb-12 sm:mb-10 -mt-3">
                            Where everyday
                            feels like a retreat
                        </h2>

                        {/* Rows */}
                        <div className="space-y-8 sm:space-y-10 -mt-4 md:mt-0">
                            <div className="relative">
                                {project.amenities?.map((item, i) => (
                                    <motion.div
                                        key={i}
                                        initial={{ y: 60, opacity: 0 }}
                                        whileInView={{ y: 0, opacity: 1 }}
                                        transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
                                        className="sticky top-28 mb-24"
                                        style={{ zIndex: 10 }}
                                    >
                                        <div className="grid lg:grid-cols-[380px_1fr] gap-0 sm:gap-12 items-stretch">

                                            {/* Card */}
                                            <div className="bg-[#F6F6F6] rounded-xl p-6 sm:p-10 min-h-[200px] sm:h-[260px] flex flex-col justify-start items-start">
                                                <h3 className="text-base sm:text-[16px] font-medium text-gray-800">
                                                    {item.title}
                                                </h3>
                                                <p className="text-sm text-gray-500 mt-2 sm:mt-3 leading-relaxed">
                                                    {item.description}
                                                </p>
                                            </div>

                                            {/* Image */}
                                            <div className="h-[200px] sm:h-[260px] rounded-2xl overflow-x-hidden -mt-10 md:mt-0">
                                                <img
                                                    src={item.image}
                                                    alt={item.title}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                                                />
                                            </div>

                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                </section>

                <section className="bg-[#F6F6F6] py-20">
                    <div className="max-w-6xl mx-auto px-6">
                        <motion.div
                            className="amenities-lef text-center"
                            initial={{ opacity: 0, y: 40 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            viewport={{ once: true }}
                        >
                            <PillContainer text="FEATURED AMENITIES" />

                        </motion.div>

                        <div className="flex flex-col items-center text-center mb-7 md:mb-12 -mt-3">
                            <motion.div
                                initial={{ opacity: 0, y: 60 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.9, ease: "easeOut", delay: 0.1 }}
                                viewport={{ once: true }}
                            >
                                <h2 className="font-playfair text-[36px] sm:text-[42px] md:text-[52px] font-light leading-[1.15] text-[#DD2A1B]">
                                    Spaces that
                                    go beyond <br />
                                    convenience
                                </h2>
                            </motion.div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 max-w-5xl mx-auto">

                            {/* BUILDING AMENITIES */}
                            <motion.div
                                className="text-center"
                                initial={{ opacity: 0, y: 60 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.9, ease: "easeOut", delay: 0.2 }}
                                viewport={{ once: true }}
                            >
                                <h3 className="text-[18px] font-medium text-black mb-3 text-left max-w-[220px] mx-auto">
                                    Building Amenities
                                </h3>

                                <ul className="list-disc space-y-2 text-[15px] text-gray-500 text-left max-w-[220px] mx-auto pl-5">
                                    {project.buildingAmenities?.map((item, i) => (
                                        <li key={i}>{item}</li>
                                    ))}
                                </ul>
                            </motion.div>

                            {/* FACILITY AMENITIES LEFT */}
                            <motion.div
                                className="text-center"
                                initial={{ opacity: 0, y: 60 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.9, ease: "easeOut", delay: 0.3 }}
                                viewport={{ once: true }}
                            >
                                <h3 className="text-[18px] font-medium text-black mb-3 text-left max-w-[220px] mx-auto">
                                    Facility Amenities
                                </h3>

                                <ul className="list-disc space-y-2 text-[15px] text-gray-500 text-left max-w-[220px] mx-auto pl-5">
                                    {project.otherAmenities?.left?.map((item, i) => (
                                        <li key={i}>{item}</li>
                                    ))}
                                </ul>
                            </motion.div>

                            {/* FACILITY AMENITIES RIGHT */}
                            <motion.div
                                className="text-center"
                                initial={{ opacity: 0, y: 60 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.9, ease: "easeOut", delay: 0.4 }}
                                viewport={{ once: true }}
                            >
                                <h3 className="text-[18px] font-medium text-black mb-3 text-left max-w-[220px] mx-auto">
                                    Facility Amenities
                                </h3>

                                <ul className="list-disc space-y-2 text-[15px] text-gray-500 text-left max-w-[220px] mx-auto pl-5">
                                    {project.otherAmenities?.right?.map((item, i) => (
                                        <li key={i}>{item}</li>
                                    ))}
                                </ul>
                            </motion.div>

                        </div>

                    </div>

                </section>
                {/*  */}
                {hasFloorPlans && (<section id="plan" className="pb-16 pt-12 sm:pb-12 sm:pt-12">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6">

                        {/* Pill */}
                        <motion.div
                            className="amenities-left text-center"
                            initial={{ opacity: 0, y: 40 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            viewport={{ once: true }}
                        >
                            {/* Moving pill */}
                            <PillContainer text="FLOOR PLANNING" />

                        </motion.div>

                        {/* Heading */}
                        <motion.h2 initial={{ opacity: 0, y: 60 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.9, ease: "easeOut", delay: 0.1 }}
                            viewport={{ once: true }} className="font-playfair text-[36px] sm:text-[40px] md:text-[50px] text-center text-[#DD2A1B] font-light leading-[1.15] mb-10 sm:mb-16 -mt-3">
                            Explore every level with
                            our detailed floor planning
                        </motion.h2>

                        <div className="grid lg:grid-cols-[260px_1fr] gap-8 sm:gap-16 items-start">

                            {/* LEFT BUTTONS */}
                            <motion.div initial={{ opacity: 0, x: -80 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
                                viewport={{ once: true }} className="flex lg:flex-col gap-3 sm:gap-4 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
                                {project.floorPlans?.map((plan) => {
                                    const isActive = active === plan.type;

                                    return (
                                        <button
                                            key={plan.type}
                                            onClick={() => setActive(plan.type)}
                                            className={`flex-shrink-0 lg:w-full flex justify-between cursor-pointer items-center px-5 sm:px-6 py-3 sm:py-4 rounded-lg text-sm transition-all duration-300 whitespace-nowrap ${isActive
                                                ? "bg-[#e0281b] text-white"
                                                : "bg-[#F6F6F6] text-gray-700 hover:bg-[#F6F6F6]/90"
                                                }`}
                                        >
                                            {plan.type}
                                            <span>→</span>
                                        </button>
                                    );
                                })}
                            </motion.div>

                            {/* RIGHT IMAGE */}
                            <motion.div
                                initial={{ opacity: 0, x: 80 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.8, ease: "easeOut", delay: 0.3 }}
                                viewport={{ once: true }}
                                className="bg-[#F6F6F6] rounded-2xl sm:rounded-3xl shadow-xl"
                            >
                                <div className="overflow-x-hidden rounded-2xl relative">

                                    <AnimatePresence mode="wait">
                                        <motion.img
                                            key={images[currentIndex]}
                                            src={images[currentIndex]}
                                            loading="lazy"
                                            alt={active}
                                            initial={{ opacity: 0, scale: 1.02 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.5 }}
                                            className={`w-full h-[300px] sm:h-[420px] object-contain transition-all duration-500 ${!isUnlocked ? "blur-xs scale-105" : ""
                                                }`}
                                        />
                                    </AnimatePresence>

                                    {/* 🔒 Overlay (only when locked) */}
                                    {!isUnlocked && (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/15 backdrop-blur-sm">
                                            <p className="text-white mb-2 text-sm tracking-wide">
                                                Unlock Floor Plan
                                            </p>
                                            <button
                                                onClick={() => setIsFloorModalOpen(true)}
                                                className="px-5 py-2 bg-[#e0281b] cursor-pointer text-white rounded-full text-sm hover:bg-[#c81f14] transition"
                                            >
                                                View Plan
                                            </button>
                                        </div>
                                    )}

                                    {/* LEFT BUTTON */}
                                    {images.length > 1 && (
                                        <button
                                            onClick={() =>
                                                setCurrentIndex((prev) =>
                                                    prev === 0 ? images.length - 1 : prev - 1
                                                )
                                            }
                                            className="absolute left-3 top-1/2 cursor-pointer -translate-y-1/2 bg-white/80 hover:bg-white px-2 py-1 rounded-full"
                                        >
                                            ←
                                        </button>
                                    )}

                                    {/* RIGHT BUTTON */}
                                    {images.length > 1 && (
                                        <button
                                            onClick={() =>
                                                setCurrentIndex((prev) => (prev + 1) % images.length)
                                            }
                                            className="absolute right-3 top-1/2 cursor-pointer -translate-y-1/2 bg-white/80 hover:bg-white px-2 py-1 rounded-full"
                                        >
                                            →
                                        </button>
                                    )}

                                    {/* DOTS */}
                                    {images.length > 1 && (
                                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
                                            {images.map((_, i) => (
                                                <div
                                                    key={i}
                                                    className={`w-2 h-2 rounded-full ${i === currentIndex ? "bg-black" : "bg-black/30"
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>
                )}

                {project.walkthroughVideo && (
                    <section id="walkthrough" className="py-12 sm:py-10">
                        <motion.div initial={{ opacity: 0, y: 60 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.9, ease: "easeOut" }}
                            viewport={{ once: true, amount: 0.2 }} className="max-w-6xl mx-auto px-4 sm:px-6">

                            <motion.div
                                className="amenities-left text-center"
                                initial={{ opacity: 0, y: 40 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.8, ease: "easeOut" }}
                                viewport={{ once: true }}
                            >
                                <PillContainer text="WALKTHROUGH" />

                            </motion.div>
                            {/* Video Container */}
                            <motion.div className="relative rounded-[24px] sm:rounded-[40px] overflow-x-hidden shadow-[0_20px_60px_rgba(0,0,0,0.08)]">

                                <div className="absolute inset-0 bg-black/30 z-10 pointer-events-none" />

                                {!playVideo ? (
                                    <>
                                        <img
                                            src={project.image}
                                            alt="Walkthrough"
                                            loading="lazy"
                                            className="w-full h-[300px] sm:h-[420px] md:h-[520px] object-cover"
                                        />

                                        <div className="absolute inset-0 z-20 flex items-center justify-center">
                                            <button
                                                onClick={() => setPlayVideo(true)}
                                                className="w-16 cursor-pointer h-16 sm:w-20 sm:h-20 bg-white rounded-full flex items-center justify-center shadow-[0_10px_30px_rgba(0,0,0,0.15)] hover:scale-110 transition duration-300"
                                            >
                                                <span className="text-xl sm:text-2xl ml-1">▶</span>
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    isYouTube(project.walkthroughVideo) ? (
                                        <iframe
                                            src={getYouTubeEmbedUrl(project.walkthroughVideo)}
                                            title="Walkthrough Video"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                            className="w-full h-[300px] sm:h-[420px] md:h-[520px] rounded-[24px] sm:rounded-[40px]"
                                        />
                                    ) : (
                                        <video
                                            src={project.walkthroughVideo}
                                            autoPlay
                                            controls
                                            playsInline
                                            className="w-full h-[300px] sm:h-[420px] md:h-[520px] object-cover"
                                        />
                                    )
                                )}
                            </motion.div>
                        </motion.div>
                    </section>
                )}

                <section id="location" className="py-12 sm:py-10">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6">

                        <motion.div initial={{ opacity: 0, y: 60 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.9, ease: "easeOut" }}
                            viewport={{ once: true, amount: 0.2 }} className="rounded-[20px] sm:rounded-[28px] shadow-[0px_20px_30px_rgba(0,0,0,0.1)] p-4 sm:p-6">

                            <div className="grid lg:grid-cols-[420px_1fr] gap-4 sm:gap-6">

                                {/* LEFT PANEL */}
                                <div className="bg-[#F6F6F6] rounded-xl sm:rounded-2xl p-6 sm:p-8">

                                    <motion.div
                                        className="amenities-left"
                                        initial={{ opacity: 0, y: 40 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.8, ease: "easeOut" }}
                                        viewport={{ once: true }}
                                    >
                                        <PillContainer text="KEY TRANSPORT" />

                                    </motion.div>

                                    <h2 className="font-playfair text-[32px] text-[#DD2A1B] sm:text-[42px] font-light mb-6 sm:mb-8">
                                        Location
                                    </h2>

                                    {/* Accordion Sections */}
                                    <div className="space-y-1">

                                        {project.locationHighlights?.map((section, i) => (
                                            <div key={i} className="border-t border-gray-200 py-2">

                                                {/* Header */}
                                                <button
                                                    onClick={() => setOpenIndex(openIndex === i ? null : i)}
                                                    className="w-full flex justify-between items-center text-left"
                                                >
                                                    <p className="text-base uppercase sm:text-md font-medium text-black">
                                                        {section.title}
                                                    </p>

                                                    <span className="text-gray-400 text-xl">
                                                        {openIndex === i ? "−" : "+"}
                                                    </span>
                                                </button>

                                                {/* Content */}
                                                {openIndex === i && (
                                                    <ul className="mt-3 space-y-1.5 sm:space-y-1 text-sm sm:text-[15px] text-gray-500">
                                                        {section.items.map((item, j) => (
                                                            <li key={j} className="flex gap-3">
                                                                <span className="text-gray-400">•</span> {item}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}

                                            </div>
                                        ))}
                                    </div>
                                </div>


                                {/* RIGHT MAP */}
                                <div className="rounded-xl sm:rounded-2xl overflow-x-hidden">
                                    {project.locationURL && (
                                        <iframe
                                            src={project.locationURL}
                                            width="100%"
                                            height="100%"
                                            className="min-h-[400px] sm:min-h-[520px] border-0"
                                            loading="lazy"
                                            referrerPolicy="no-referrer-when-downgrade"
                                            allowFullScreen
                                        />
                                    )}
                                </div>

                            </div>
                        </motion.div>
                    </div>
                </section>

                {
                    project.gallery && project.gallery.length > 0 && (
                        /* @ts-ignore */
                        <GallerySection projectData={project} />
                    )
                }
            </div >
        </div >
    );
};

export default ProjectDetailPage;