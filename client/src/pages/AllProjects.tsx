import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import ContentDialog from "@/components/ContentDialog";

type Project = {
  id: string;
  section: string;
  title: string;
  subtitle?: string | null;
  body?: string | null;
  data?: Record<string, unknown>;
  sort_order: number;
};

const apiBase =
  (import.meta.env.VITE_API_URL as string | undefined) ||
  "http://localhost:8000";

function getExternalUrl(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function getProjectImage(data?: Record<string, unknown>): string {
  return (
    getExternalUrl(data?.thumbnail_url) ||
    getExternalUrl(data?.image_url) ||
    getExternalUrl(data?.cover_image) ||
    getExternalUrl(data?.image)
  );
}

export default function AllProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`${apiBase}/api/content?section=projects`)
      .then(response => {
        if (!response.ok) throw new Error("Projects API unavailable");
        return response.json() as Promise<{ items?: Project[] }>;
      })
      .then(result => {
        if (cancelled) return;
        if (!Array.isArray(result.items))
          throw new Error("Projects response is invalid");
        setProjects(
          result.items
            .filter(project => project.data?.featured !== true)
            .slice()
            .sort((left, right) => left.sort_order - right.sort_order)
        );
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error("Could not load projects.", error);
        setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="site-shell">
      <header className="site-header all-projects-header">
        <a className="wordmark" href="/" aria-label="Chandrakant home">
          Chandrakant<span className="wordmark-dot">.</span>
        </a>
        <a className="all-projects-back" href="/">
          <ArrowLeft size={15} /> Back home
        </a>
      </header>
      <main className="all-projects section-pad">
        <p className="section-kicker">Selected work</p>
        <h1>
          All projects<span className="wordmark-dot">.</span>
        </h1>
        <p className="all-projects-intro">
          A collection of things I’ve built, from practical tools to
          experiments.
        </p>
        {loading ? (
          <p className="all-projects-status" role="status">
            Loading projects…
          </p>
        ) : loadError ? (
          <p className="all-projects-status" role="alert">
            Projects couldn’t be loaded right now. Please try again later.
          </p>
        ) : projects.length === 0 ? (
          <p className="all-projects-status">No additional projects yet.</p>
        ) : (
          <div className="all-project-grid">
            {projects.map((project, index) => {
              const data = project.data ?? {};
              const image = getProjectImage(data);
              const technologies = Array.isArray(data.technologies)
                ? data.technologies.filter(
                    (technology): technology is string =>
                      typeof technology === "string"
                  )
                : [];
              const github = getExternalUrl(data.github_url);
              const demo = getExternalUrl(data.demo_url);
              return (
                <article className="all-project-card" key={project.id}>
                  <div className="all-project-card-heading">
                    <span className="project-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <button
                      className="project-title-button"
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      aria-haspopup="dialog"
                    >
                      <h2>{project.title}</h2>
                    </button>
                  </div>
                  <p className="all-project-description">
                    {project.subtitle ||
                      project.body ||
                      "Project details coming soon."}
                  </p>
                  {technologies.length > 0 && (
                    <div className="project-tech">
                      {technologies.map(technology => (
                        <span key={technology}>{technology}</span>
                      ))}
                    </div>
                  )}
                  {(github || demo) && (
                    <div className="project-links">
                      {github && (
                        <a href={github} target="_blank" rel="noreferrer">
                          GitHub <ArrowUpRight size={13} />
                        </a>
                      )}
                      {demo && (
                        <a href={demo} target="_blank" rel="noreferrer">
                          Live demo <ArrowUpRight size={13} />
                        </a>
                      )}
                    </div>
                  )}
                  {image && (
                    <img
                      className="all-project-image"
                      src={image}
                      alt={`${project.title} preview`}
                      loading="lazy"
                    />
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
      {selectedProject && (
        <ContentDialog
          item={selectedProject}
          onClose={() => setSelectedProject(null)}
        />
      )}
    </div>
  );
}
