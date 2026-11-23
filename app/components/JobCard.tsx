import { Link } from "react-router";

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

type Props = {
    job: Job;
};

export default function JobCardComponent({ job }: Props) {
    return (
        <div className="job-card">

            <div className="job-top">
                <span>{job.type}</span>
                <span>{job.salary}</span>
                <span className="location">{job.location}</span>
            </div>

            <div className="job-divider" />

            <div className="experience-badge">
                {job.experience} Experience
            </div>

            <h3>{job.title}</h3>

            <p>{job.description}</p>

            <Link to={`/career/${job.slug}`}>
                <button className="apply-btn">
                    APPLY ↗
                </button>
            </Link>

        </div>
    );
}