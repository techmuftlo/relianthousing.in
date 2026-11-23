import { useEffect, useState } from "react";
import "./styles/JobListingSection.css";
import JobCardComponent from "./JobCard";
import PillContainer from "./PillContainer";
import { getCareers } from "../api/api";
import type { Career } from "../api/api";

type Job = {
  id: string;
  slug: string;
  type: string;
  salary: string;
  location: string;
  experience: string;
  title: string;
  description: string;
};

export default function JobListings() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchJobs = async () => {
    try {
      setLoading(true);

      const res = await getCareers();

      const formattedJobs: Job[] = res.data.data.map((job: Career) => ({
        id: job._id,
        slug: job.slug,
        type: job.type,
        salary: job.salary,
        location: job.location,
        experience: job.experience,
        title: job.title,
        description: job.description,
      }));

      setJobs(formattedJobs);

    } catch (err) {
      console.error("Failed to fetch jobs", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  return (
    <section className="job-section">
      <div className="job-container">

        <div className="left-side">
          <PillContainer text="JOB LISTINGS" />

          <h2>
            Explore opportunities that lead with purpose
          </h2>

          <p className="subtitle">
            Join a team that shapes the future of Real Estate
          </p>
        </div>

        {/* ── JOB GRID ── */}
        <div className="job-grid">

          {loading ? (
            <p>Loading jobs...</p>
          ) : jobs.length === 0 ? (
            <p>No openings available</p>
          ) : (
            jobs.map((job) => (
              <JobCardComponent
                key={job.id}
                job={job}
              />
            ))
          )}

        </div>

      </div>
    </section>
  );
}