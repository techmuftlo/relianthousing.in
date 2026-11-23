// @ts-ignore
import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import PillContainer from "./PillContainer";

interface ProjectGalleryItem {
  category: string;
  images: string[];
}

interface GallerySectionProps {
  projectData: {
    title: string;
    gallery: ProjectGalleryItem[];
  };
}

export default function GallerySection({ projectData }: GallerySectionProps) {
  const tabs = useMemo(() => {
    return projectData?.gallery?.map((item) => ({
      label: item.category.toUpperCase(),
      value: item.category,
    }));
  }, [projectData.gallery]);

  const [activeTab, setActiveTab] = useState<string>(
    projectData.gallery?.[0]?.category || ""
  );

  const activeImages =
    projectData.gallery.find((g) => g.category === activeTab)?.images || [];

  // 🔥 Lightbox states
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const openLightbox = (index: number) => setSelectedIndex(index);
  const closeLightbox = () => setSelectedIndex(null);

  const nextImage = useCallback(() => {
    if (selectedIndex === null) return;
    setSelectedIndex((prev) =>
      prev !== null ? (prev + 1) % activeImages.length : prev
    );
  }, [selectedIndex, activeImages.length]);

  const prevImage = useCallback(() => {
    if (selectedIndex === null) return;
    setSelectedIndex((prev) =>
      prev !== null
        ? (prev - 1 + activeImages.length) % activeImages.length
        : prev
    );
  }, [selectedIndex, activeImages.length]);

  return (
    <section id="gallery" className="py-16 pt-10 overflow-hidden">
      <motion.div
        className="max-w-6xl mx-auto px-6"
        initial={{ opacity: 0, y: 60 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
        viewport={{ once: true, amount: 0.2 }}
      >
        {/* HEADER */}
        <div className="mb-10">
          <motion.div
            className="amenities-left text-center"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            viewport={{ once: true }}
          >
            <PillContainer text="GALLERY" />
          </motion.div>
          <h1 className="font-playfair text-[32px] sm:text-[40px] text-center md:text-[48px] text-[#DD2A1B] lg:text-[54px] leading-[1.15] font-light -mt-3">
            See the life inside
          </h1>
          <div className="flex items-center justify-center flex-wrap gap-4 pb-4 mt-3.5">
            <div className="overflow-x-auto">
              <div className="flex items-center gap-5 text-[11px] sm:text-[12px] tracking-[0.12em] uppercase whitespace-nowrap">
                {tabs.map((tab, index) => (
                  <div key={tab.value} className="flex items-center gap-5">
                    <button
                      onClick={() => setActiveTab(tab.value)}
                      className={`relative transition-colors duration-300 ${activeTab === tab.value
                        ? "text-black"
                        : "text-gray-400 hover:text-black"
                        }`}
                    >
                      {tab.label}
                      <span
                        className={`absolute left-0 -bottom-1 h-[1px] bg-black transition-all duration-300 ${activeTab === tab.value ? "w-full" : "w-0"
                          }`}
                      />
                    </button>

                    {index !== tabs.length - 1 && (
                      <span className="text-gray-300">|</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* IMAGES */}
        <div className="relative">
          <div className="flex overflow-x-auto gap-6 scroll-smooth snap-x snap-mandatory">
            {activeImages.map((img, i) => (
              <div
                key={i}
                onClick={() => openLightbox(i)}
                className="cursor-pointer min-w-[80%] md:min-w-[45%] lg:min-w-[30%] snap-start rounded-2xl overflow-hidden aspect-[4/3] bg-gray-200"
              >
                <img
                  src={img}
                  alt={`${activeTab}-${i}`}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* 🔥 LIGHTBOX */}
      <AnimatePresence>
        {selectedIndex !== null && (
          <motion.div
            className="fixed inset-0 bg-black/90 z-[100000] flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* CLOSE */}
            <button
              onClick={closeLightbox}
              className="absolute top-6 right-6 text-white"
            >
              <X size={32} />
            </button>

            {/* LEFT */}
            <button
              onClick={prevImage}
              className="absolute left-6 text-white"
            >
              <ChevronLeft size={40} />
            </button>

            {/* IMAGE */}
            <motion.img
              key={selectedIndex}
              src={activeImages[selectedIndex]}
              className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
            />

            {/* RIGHT */}
            <button
              onClick={nextImage}
              className="absolute right-6 text-white"
            >
              <ChevronRight size={40} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}