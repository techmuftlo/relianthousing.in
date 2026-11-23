import React, { useEffect, useRef, useState } from "react";
import { Layers, Building2, Grid2x2, ChevronDown, Search, MapPin, ArrowRight, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Lenis from "@studio-freight/lenis";
import { Link } from "react-router";
import { Helmet } from "react-helmet-async";
import { getProjects } from "../api/api";

interface Filters {
  status: string;
  type: string;
  location: string;
  budget: string;
}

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

  // optional (safe)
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

const ProjectsPage: React.FC = () => {
  const [filters, setFilters] = useState<Filters>({
    status: "",
    type: "",
    location: "",
    budget: "",
  });

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const filterOptions = {
    status: ["Ready to Move", "Under Construction", "Sold Out"],
    type: ["2 BHK", "3 BHK", "4 BHK"],
    location: ["Mansarovar", "Vaishali Nagar", "Ajmer Road", "Nemi Nagar"],
    budget: ["Above 50L"],
  };

  // Lenis Smooth Scroll Setup
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      // smooth: true,
      lerp: 0.08,
    });

    lenisRef.current = lenis;

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  const [projectsData, setProjectsData] = useState<Project[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        const res = await getProjects();

        // backend: { success, data }
        const data = res.data.data;

        // 🔥 sort: Under Construction first
        const sorted = [...data].sort((a, b) => {
          if (a.status === "Under Construction" && b.status !== "Under Construction") return -1;
          if (a.status !== "Under Construction" && b.status === "Under Construction") return 1;
          return 0;
        });

        setProjectsData(sorted);
        setFilteredProjects(sorted);
      } catch (err) {
        console.error("Error fetching projects:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const applyFilters = () => {
    const result = projectsData.filter((project) => {
      const matchesType =
        filters.type === "" ||
        project.config
          ?.toLowerCase()
          .includes(filters.type.split(" ")[0]);

      const matchesLocation =
        filters.location === "" ||
        project.location?.toLowerCase().includes(filters.location.toLowerCase());

      const matchesStatus =
        filters.status === "" ||
        project.status?.toLowerCase().includes(filters.status.toLowerCase());

      return matchesType && matchesLocation && matchesStatus;
    });

    setFilteredProjects(result);
  };

  const handleFilterChange = (key: keyof Filters, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key] === value ? "" : value,
    }));
    setOpenDropdown(null);
  };

  const clearFilters = () => {
    setFilters({
      status: "",
      type: "",
      location: "",
      budget: "",
    });
  };

  const activeFilterCount = Object.values(filters).filter((v) => v !== "").length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading project...
      </div>
    );
  }


  return (

    <>
      <Helmet>
        <title>
          Best Property in Mansarovar Jaipur | Reliant Housing Projects
        </title>
        <meta
          name="description"
          content="Explore the best property in Mansarovar including Felecia and Floresta, offering premium homes, modern amenities, and quality construction."
        />

        <meta
          name="keywords"
          content="Best Project in Mansarovar, Luxury Project in Mansarovar, Flats in Mansarovar Jaipur, RERA Approved Project in Mansarovar, Upcoming Project in Mansarovar"
        />

        <link
          rel="canonical"
          href="https://relianthousing.in/projects"
        />

        <meta name="robots" content="index, follow" />

        <meta
          property="og:title"
          content="Best Property in Mansarovar Jaipur | Reliant Housing Projects"
        />
        <meta
          property="og:description"
          content="Explore the best property in Mansarovar including Felecia and Floresta, offering premium homes, modern amenities, and quality construction."
        />
        <meta
          property="og:url"
          content="https://relianthousing.in/projects"
        />
      </Helmet>

      <div className="bg-white overflow-hidden">
        {/* ================= HERO ================= */}
        <div className="relative h-[500px] md:h-[72vh] overflow-hidden">
          <motion.img
            src="/images/project-bg.jpg"
            alt="Luxury Residential Projects"
            loading="lazy"
            className="w-full h-full object-cover"
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
            transition={{ duration: 2, ease: "easeOut" }}
          />

          <div className=" absolute inset-0 bg-gradient-to-r from-black/60 via-black/40 to-transparent" />

          {/* Content */}
          <div className="flex justify-center items-center flex-col absolute inset-0 px-2 md:px-5 lg:px-20 pt-0 md:pt-10 lg:pt-20">
            {/* Breadcrumb */}
            <motion.p
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 1 }}
              className="text-white text-sm tracking-[3px] ml-2 text-center uppercase font-medium flex items-center gap-3"
            >
              <span>HOME • PROJECTS</span>
            </motion.p>

            {/* Heading */}
            <motion.h1
              initial={{ y: 60 }}
              animate={{ y: 0 }}
              transition={{ duration: 1.4, ease: "easeOut" }}
              className="text-white text-5xl lg:text-7xl font-light leading-tight"
            >
              Our projects
            </motion.h1>
          </div>
        </div>

        {/* ================= WHITE SECTION ================= */}
        <div className="bg-white pt-16 pb-24 rounded-t-[15px] md:rounded-t-[30px] -mt-10 relative z-10">
          {/* FILTER BAR */}
          <motion.div
            className="max-w-6xl mx-auto px-4 mb-20 relative z-50"
            initial={{ y: 30, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 1 }}
          >
            {/* WRAPPER */}
            <div className="overflow-visible">

              <div
                className="
      grid grid-cols-2 gap-4
      
      lg:flex lg:flex-wrap lg:items-center lg:justify-start lg:gap-8
      "
              >
                {[
                  { label: "Project Status", key: "status" as keyof Filters },
                  { label: "Project Type", key: "type" as keyof Filters },
                  { label: "Project Location", key: "location" as keyof Filters },
                  { label: "Project Budget", key: "budget" as keyof Filters },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="relative w-full lg:w-auto lg:min-w-[200px]"
                  >
                    {/* BUTTON */}
                    <button
                      onClick={() =>
                        setOpenDropdown(openDropdown === item.key ? null : item.key)
                      }
                      className={`flex items-center justify-between gap-4 w-full
            px-4 py-4 lg:px-6 lg:py-3.5
            ${filters[item.key]
                          ? "bg-gray-100 text-black"
                          : "bg-[#F2F2F2] text-black"
                        }
            rounded-full text-sm transition-all duration-200`}
                    >
                      <span className="truncate">
                        {filters[item.key] || item.label}
                      </span>

                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${openDropdown === item.key ? "rotate-180" : ""
                          }`}
                      />
                    </button>

                    {/* DROPDOWN */}
                    <AnimatePresence>
                      {openDropdown === item.key && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.2 }}
                          className="absolute top-full left-0 mt-2 w-full bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-[999]"
                        >
                          {filterOptions[item.key].map((option) => (
                            <button
                              key={option}
                              onClick={() =>
                                handleFilterChange(item.key, option)
                              }
                              className={`w-full text-left px-5 py-3 text-sm transition-colors
                    ${filters[item.key] === option
                                  ? "bg-gray-100 text-gray-700 font-medium"
                                  : "text-gray-500 hover:bg-gray-50"
                                }`}
                            >
                              {option}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}

                {/* SEARCH BUTTON */}
                <div className="col-span-2 lg:col-span-1 w-full lg:w-auto">
                  <button
                    onClick={() => {
                      applyFilters();
                      setOpenDropdown(null);
                    }}
                    className="w-full lg:w-auto px-6 py-3 lg:px-8 lg:py-3.5
          bg-red-600 text-white rounded-full text-sm font-medium
          hover:bg-red-700 transition lg:min-w-[140px]"
                  >
                    Search
                  </button>
                </div>
              </div>
            </div>

            {/* ACTIVE FILTERS */}
            {activeFilterCount > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 mt-6 flex-wrap justify-center"
              >
                <span className="text-sm text-gray-500 font-medium">
                  Active Filters:
                </span>

                {Object.entries(filters).map(
                  ([key, value]) =>
                    value && (
                      <button
                        key={key}
                        onClick={() =>
                          handleFilterChange(key as keyof Filters, value)
                        }
                        className="flex items-center gap-2 px-4 py-2
              bg-gray-100 text-gray-600 rounded-full text-sm font-medium
              hover:bg-gray-200 transition"
                      >
                        {value}
                        <X className="w-3.5 h-3.5 text-gray-500" />
                      </button>
                    )
                )}

                <button
                  onClick={clearFilters}
                  className="text-sm text-gray-400 hover:text-gray-600 underline"
                >
                  Clear all
                </button>
              </motion.div>
            )}
          </motion.div>

          {/* ================= PROJECTS ================= */}
          <div className="max-w-6xl mx-auto px-4 space-y-15">
            <AnimatePresence mode="wait">
              {filteredProjects.length > 0 ? (
                filteredProjects.map((project, index) => (
                  <motion.div
                    key={project._id}
                    initial={{ y: 40, opacity: 0 }}
                    whileInView={{ y: 0, opacity: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.8,
                      ease: "easeOut",
                      delay: index * 0.1,
                    }}
                    className={`relative flex flex-col ${index % 2 === 0 ? "lg:flex-row" : "lg:flex-row-reverse"
                      } items-center gap-0 md:gap-12`}
                  >
                    {/* IMAGE */}
                    <div className="w-full lg:w-[60%] relative group overflow-hidden rounded-2xl">
                      <img
                        src={project.image}
                        alt={project.title}
                        loading="lazy"
                        className="w-full h-[460px] object-cover md:object-fill rounded-2xl transition-transform duration-700 group-hover:scale-105"
                      />

                      {/* 🔥 SOLD OUT BADGE */}
                      {project.status === "Sold Out" && (
                        <div
                          className={`absolute top-4 z-10 ${index % 2 === 0 ? "left-4" : "right-4"}`}
                        >
                          <div
                            className="w-20 h-20 rounded-full flex flex-col items-center justify-center
        bg-red-600 text-white font-black tracking-widest uppercase
        shadow-[0_4px_20px_rgba(0,0,0,0.4)]
        border-[3px] border-white
        rotate-[-12deg]
        select-none"
                            style={{ lineHeight: 1 }}
                          >
                            <span className="text-[15px] leading-tight">SOLD</span>
                            <span className="text-[15px] leading-tight">OUT</span>
                          </div>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    </div>

                    {/* OVERLAPPING CARD */}
                    <div
                      className={`w-full lg:w-[45%] z-1 relative lg:absolute -mt-10 md:-mt-30 lg:mt-0 ${index % 2 === 0 ? "lg:right-0" : "lg:left-0"
                        }`}
                    >
                      <div className="bg-white rounded-2xl shadow-xl 
                p-5 sm:p-6 md:p-7 lg:p-8 
                hover:shadow-2xl transition-all duration-300">

                        {/* Title */}
                        <h2 className="text-xl sm:text-2xl font-medium text-[#1A1A1A] mb-2">
                          {project.title}
                        </h2>

                        {/* Description */}
                        <p className="text-[#8A8A8A] mb-4 text-sm sm:text-[15px] leading-relaxed">
                          {project.description}
                        </p>

                        <div className="h-px bg-gray-200 mb-4" />

                        {/* Info Section */}
                        <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 mb-6">

                          {/* Location */}
                          <div className="flex items-start gap-2 sm:w-1/2">
                            <MapPin className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400 shrink-0" />
                            <p className="text-black text-sm leading-snug">
                              {project.location}
                            </p>
                          </div>

                          {/* Config */}
                          <div className="flex items-start gap-2 sm:w-1/2">
                            <Grid2x2 className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400 shrink-0" />
                            <div>
                              <p className="text-black text-sm leading-tight">
                                {project.config?.includes("BHK") ? (
                                  <>
                                    {project.config.split("BHK ")[0]}BHK <br />
                                    {project.config.split("BHK ")[1]}
                                  </>
                                ) : (
                                  project.config
                                )}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Badges */}
                        <div className="flex flex-wrap gap-3 sm:gap-4 mb-6">
                          {[
                            { icon: Layers, text: project.units, word: "UNIT" },
                            { icon: Building2, text: project.towers, word: "TOWER" },
                            { icon: Grid2x2, text: project.floors, word: "FLOORS" }
                          ].map((item, i) => (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, y: 20 }}
                              whileInView={{ opacity: 1, y: 0 }}
                              viewport={{ once: true }}
                              transition={{ duration: 0.4, delay: i * 0.1 }}
                              className="flex items-center gap-2 px-3 sm:px-4 py-1.5 
                   bg-gray-50 rounded-md text-xs text-black uppercase 
                   border border-gray-200 shadow-sm"
                            >
                              <item.icon className="w-4 h-4 text-gray-400" />
                              {item.text} {item.word}
                            </motion.div>
                          ))}
                        </div>

                        {/* RERA */}
                        <p className="text-xs text-gray-400 mb-5 leading-relaxed">
                          RERA.RAJASTHAN.GOV.IN | RERA REG. NO. {project.rera}
                        </p>

                        {/* Button */}
                        {index < 2 ? (
                          <Link to={`/projects/${project.slug}`}>
                            <button className="flex items-center gap-2 text-[#1A1A1A] 
                         text-sm sm:text-base font-medium cursor-pointer
                         hover:gap-3 transition-all duration-300 group">
                              View details
                              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform text-gray-500" />
                            </button>
                          </Link>
                        ) : (
                          <div />
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                // no changes here
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-20"
                >
                  <div className="max-w-md mx-auto">
                    <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Search className="w-12 h-12 text-gray-400" />
                    </div>
                    <h3 className="text-2xl font-semibold text-gray-900 mb-3">
                      No projects found
                    </h3>
                    <p className="text-gray-600 mb-6">
                      Try adjusting your filters to see more results
                    </p>
                    <button
                      onClick={clearFilters}
                      className="px-6 py-3 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
                    >
                      Clear all filters
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProjectsPage;
