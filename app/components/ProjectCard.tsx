import React from "react";
import type { Project } from "../types/project";
import { MapPin, Grid3X3, Building2, Layers3 } from "lucide-react";

interface Props {
  project: Project;
  reverse?: boolean;
}

const ProjectCard: React.FC<Props> = ({ project, reverse }) => {
  return (
    <div
      className={`relative flex flex-col lg:flex-row ${reverse ? "lg:flex-row-reverse" : ""
        } items-center`}
    >
      {/* ================= IMAGE ================= */}
      <div className="w-full lg:w-[65%]">
        <img
          src={project.image}
          alt={project.name}
          className="rounded-2xl w-full h-[520px] object-cover"
        />
      </div>

      {/* ================= FLOATING CARD ================= */}
      <div
        className={`w-full lg:w-[48%] bg-white rounded-2xl border border-gray-200 
        shadow-[0_15px_40px_rgba(0,0,0,0.08)] p-10 absolute 
        top-12 ${reverse ? "lg:left-0 lg:-ml-20" : "lg:right-0 lg:-mr-20"
          }`}
      >
        {/* TITLE */}
        <h2 className="text-2xl font-serif tracking-wide text-gray-900">
          {project.name}
        </h2>

        {/* DESCRIPTION */}
        <p className="text-gray-500 mt-4 text-sm leading-relaxed">
          {project.description}
        </p>

        {/* DIVIDER */}
        <div className="border-t border-gray-200 my-6"></div>

        {/* INFO GRID */}
        <div className="grid grid-cols-2 gap-y-6 gap-x-10 text-sm text-gray-700">
          <div className="flex items-start gap-3">
            <MapPin size={18} className="text-gray-400 mt-1" />
            <span>{project.location}</span>
          </div>

          <div className="flex items-start gap-3">
            <Grid3X3 size={18} className="text-gray-400 mt-1" />
            <span>{project.type}</span>
          </div>
        </div>

        {/* BADGES */}
        <div className="flex gap-4 mt-8">
          <div className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-md text-xs text-gray-700">
            <Layers3 size={14} />
            {project.units}
          </div>

          <div className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-md text-xs text-gray-700">
            <Building2 size={14} />
            {project.towers}
          </div>

          <div className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-md text-xs text-gray-700">
            <Layers3 size={14} />
            {project.floors}
          </div>
        </div>

        {/* RERA */}
        <p className="text-[11px] text-gray-400 mt-6 tracking-wide">
          RERA.RAJASTHAN.GOV.IN | RERA REG. NO. RAJ/P/2025/3924
        </p>

        {/* VIEW DETAILS */}
        <button className="mt-6 text-sm text-gray-800 flex items-center gap-2 hover:gap-3 transition-all">
          View details →
        </button>
      </div>
    </div>
  );
};

export default ProjectCard;
