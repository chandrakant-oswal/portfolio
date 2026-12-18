import { ArrowUpRight, Menu, X, MapPin, Mail, Copy, Github, Linkedin, Instagram, Youtube, Globe, ArrowDownRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";

type CmsItem = {
  id: string;
  section: string;
  title: string;
  subtitle?: string | null;
  body?: string | null;
  data?: Record<string, unknown>;
  highlights?: string[] | null;
  tags?: string[] | null;
  description?: string | null;
  coursework?: string[] | null;
  excerpt?: string | null;
  read_time?: string | null;
  sort_order: number;
};
type SiteData = Record<string, unknown>;
const skillCategoryGroups = [
  { key: "languages", label: "Languages" },
  { key: "backend", label: "Backend" },
  { key: "tools", label: "AI & Tools" },
] as const;

function getSkillCategory(item: CmsItem): string {
  const rawCategory = typeof item.data?.category === "string" ? item.data.category.trim().toLowerCase() : "";
  const category = rawCategory === "language" ? "languages" : rawCategory === "tool" ? "tools" : rawCategory;
  return skillCategoryGroups.find((group) => group.key === category)?.key ?? "uncategorized";
}

function getStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

const fallbackProjects: CmsItem[] = [
  { id: "cosmos", section: "projects", title: "Cosmos", subtitle: "Automates cross-platform content publishing, replacing repetitive reposting with one organized workflow.", body: "Built with FastAPI for request orchestration and Supabase for managed persistence, Cosmos centralizes publishing logic behind a maintainable API and provides a foundation for multi-platform integrations.", data: { technologies: ["FastAPI", "Supabase"], tone: "cosmos", featured: true }, sort_order: 0 },
  { id: "telegram", section: "projects", title: "Telegram AI Assistant", subtitle: "Brings an AI assistant into Telegram, turning natural-language prompts into useful answers and concise summaries.", body: "Python coordinates the bot workflow, Telegram Bot API handles message exchange, and OpenAI API generates responses. The familiar chat interface brings message handling and AI-powered processing together in one conversational flow.", data: { technologies: ["Python", "Telegram Bot API", "OpenAI API"], tone: "telegram", featured: true }, sort_order: 1 },
  { id: "maivisto", section: "projects", title: "Maivisto", subtitle: "A puzzle game shaped around clear rules, readable feedback, and satisfying moment-to-moment decisions.", body: "Maivisto focuses on the player experience: each interaction should be understandable, each challenge should reward thought, and feedback should make progress clear. Its self-contained puzzles keep the board readable and progression deliberate.", data: { technologies: [], tone: "maivisto", featured: true }, sort_order: 2 },
];
const fallbackCmsItems: CmsItem[] = [
  { id: "skill-python", section: "skills", title: "Python", subtitle: "Automation, scripting, and reliable backend workflows.", data: { category: "languages" }, sort_order: 0 },
  { id: "skill-fastapi", section: "skills", title: "FastAPI", subtitle: "Typed, high-performance APIs for Python services.", data: { category: "backend" }, sort_order: 1 },
  { id: "experience-independent-builder", section: "experience", title: "Independent Builder", subtitle: "Independent Projects", body: "Build practical software around automation, backend APIs, and applied AI. Take ideas from problem framing through implementation, iteration, and documentation, with an emphasis on maintainable solutions.", data: { duration: "Ongoing" }, highlights: ["Design and build portfolio projects around automation, backend APIs, and applied AI.", "Take ideas from problem framing through implementation, iteration, and documentation."], tags: ["Python", "Automation", "API design"], sort_order: 0 },
  { id: "education-independent-learning", section: "education", title: "Independent Technical Learning", subtitle: "Software engineering foundations", body: "A self-directed learning path focused on Python, backend engineering, API design, data persistence, and applied AI. Concepts are reinforced through implementation and iteration on working projects.", coursework: ["Python", "Backend engineering", "API design", "Data persistence", "Applied AI"], sort_order: 0 },
  { id: "achievement-applied-engineering", section: "achievements", title: "Applied Engineering", subtitle: "Selected portfolio work", body: "Built practical projects spanning workflow automation, API-backed services, Telegram-based AI, and interactive puzzle design. This entry highlights applied project work rather than an unverified award or certification.", description: "Built practical projects spanning workflow automation, API-backed services, Telegram-based AI, and interactive puzzle design. This entry highlights applied project work rather than an unverified award or certification.", sort_order: 0 },
  { id: "writing-engineering-notes", section: "blog", title: "Engineering Notes", subtitle: "Practical software, clearly explained", body: "An editorial space for concise notes on Python automation, backend architecture, and practical AI. Planned pieces will focus on implementation trade-offs, maintainability, and lessons from project work.", excerpt: "An editorial space for concise notes on Python automation, backend architecture, and practical AI. Planned pieces will focus on implementation trade-offs, maintainability, and lessons from project work.", sort_order: 0 },
];
const apiBase = (import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:8000";
const sectionVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};
const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

function getExternalUrl(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function getContentImage(data?: Record<string, unknown>): string {
  return getExternalUrl(data?.thumbnail_url) || getExternalUrl(data?.image_url) || getExternalUrl(data?.cover_image) || getExternalUrl(data?.image);
}

function ProjectVisual({ tone }: { tone: string }) {
  if (tone === "cosmos") {
    return (
      <div className="project-visual cosmos-visual" aria-hidden="true">
        <div className="phone-card phone-back"><span>New ideas</span><i /></div>
        <div className="phone-card phone-front"><small>Cosmos</small><strong>A quiet place<br />to return to.</strong><div className="ring"><span>72%</span></div></div>
        <div className="orbit-dot" />
      </div>
    );
  }
  if (tone === "telegram") {
    return (
      <div className="project-visual telegram-visual" aria-hidden="true">
        <div className="mini-window"><div className="window-top"><b>Telegram AI Assistant</b><span>•••</span></div><div className="chat-line muted" /><div className="chat-line short" /><div className="assistant-bubble">Here's the summary…</div><div className="chat-input">Ask anything <span>↗</span></div></div>
      </div>
    );
  }
  return (
    <div className="project-visual maivisto-visual" aria-hidden="true">
      <div className="maivisto-window"><div className="mv-nav"><b>Maivisto</b><span>PUZZLE 03 / 05</span></div><div className="mv-title">Find the pattern<br /><em>make your next move.</em></div><div className="mv-grid">{Array.from({ length: 9 }, (_, index) => <i key={index} />)}</div></div>
    </div>
  );
}

function ProjectArtwork({ imageUrl, title, tone }: { imageUrl: string; title: string; tone: string }) {
  const [imageFailed, setImageFailed] = useState(false);
  if (!imageUrl || imageFailed) return <ProjectVisual tone={tone} />;
  return <img className="project-image" src={imageUrl} alt={`${title} preview`} loading="lazy" onError={() => setImageFailed(true)} />;
}

function formatDetailValue(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map((item) => typeof item === "string" || typeof item === "number" ? String(item) : JSON.stringify(item)).filter(Boolean).join(", ");
  if (value && typeof value === "object") return JSON.stringify(value);
  return "";
}

function ContentDialog({ item, onClose }: { item: CmsItem; onClose: () => void }) {
  const [closing, setClosing] = useState(false);
  const closeRef = useRef<() => void>(() => undefined);
  const timerRef = useRef<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const imageUrl = getContentImage(item.data);
  const summary = item.subtitle?.trim() || "";
  const description = item.body?.trim() || "";
  const isSkill = item.section === "skills";
  const hiddenFields = new Set(["thumbnail_url", "image_url", "cover_image", "image", "icon", "tone", "featured"]);
  const details = isSkill ? [] : Object.entries(item.data ?? {})
    .filter(([key]) => !hiddenFields.has(key))
    .map(([key, value]) => ({ key, label: key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()), value: formatDetailValue(value) }))
    .filter((entry) => entry.value);

  const close = () => {
    if (closing) return;
    setClosing(true);
    timerRef.current = window.setTimeout(onClose, 180);
  };
  closeRef.current = close;

  useEffect(() => {
    const body = document.body;
    const root = document.documentElement;
    const previousBodyOverflow = body.style.overflow;
    const previousRootOverflow = root.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    body.style.overflow = "hidden";
    root.style.overflow = "hidden";
    closeButtonRef.current?.focus({ preventScroll: true });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      body.style.overflow = previousBodyOverflow;
      root.style.overflow = previousRootOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      previousFocus?.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(<div className={`entry-dialog-backdrop${closing ? " is-closing" : ""}`} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
    <section className={`entry-dialog${isSkill ? " entry-dialog-skill" : ""}`} role="dialog" aria-modal="true" aria-labelledby="entry-dialog-title">
      <button ref={closeButtonRef} className="entry-dialog-close" type="button" onClick={close} aria-label="Close details"><X size={17} /></button>
      {imageUrl && <img className="entry-dialog-image" src={imageUrl} alt={`${item.title} image`} />}
      <div className="entry-dialog-heading">
        <div><p className="eyebrow">{isSkill ? "SKILL DETAILS" : `${item.section.toUpperCase()} DETAILS`}</p><h2 id="entry-dialog-title">{item.title}</h2></div>
      </div>
      {summary && <p className="entry-dialog-summary">{summary}</p>}
      {description && <p className="entry-dialog-description">{description}</p>}
      {details.length > 0 && <dl className="entry-detail-list">{details.map((entry) => {
        const url = entry.key.endsWith("_url") ? getExternalUrl(entry.value) : "";
        return <div key={entry.key}><dt>{entry.label}</dt><dd>{url ? <a href={url} target="_blank" rel="noreferrer">Open link <ArrowUpRight size={13} /></a> : entry.value}</dd></div>;
      })}</dl>}
    </section>
  </div>, document.body);
}

function StaggerContainer({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  return <motion.div
    className={className}
    variants={containerVariants}
    initial={reduceMotion ? false : "hidden"}
    animate="visible"
  >{children}</motion.div>;
}

function StaggerItem({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  return <motion.div
    className={className}
    variants={itemVariants}
    transition={{ duration: reduceMotion ? 0 : 0.6, ease: "easeOut" }}
  >{children}</motion.div>;
}

function Reveal({ children, className = "", trigger = "view", delay = 0, hoverLift = false }: {
  children: React.ReactNode;
  className?: string;
  trigger?: "mount" | "view";
  delay?: number;
  hoverLift?: boolean;
}) {
  const reduceMotion = useReducedMotion();

  return <motion.div
    className={className}
    variants={itemVariants}
    initial={reduceMotion ? false : "hidden"}
    animate={trigger === "mount" ? "visible" : undefined}
    whileInView={trigger === "view" && !reduceMotion ? "visible" : undefined}
    viewport={{ once: true, margin: "0px" }}
    transition={{ duration: reduceMotion ? 0 : 0.6, ease: "easeOut", delay }}
    whileHover={hoverLift && !reduceMotion ? { y: -3, boxShadow: "0 15px 30px rgba(34,35,32,.08)", transition: { duration: 0.22, ease: "easeOut" } } : undefined}
    whileTap={hoverLift && !reduceMotion ? { y: -1, transition: { duration: 0.16, ease: "easeOut" } } : undefined}
  >{children}</motion.div>;
}

function SectionReveal({ children, id, className }: { children: React.ReactNode; id: string; className: string }) {
  const reduceMotion = useReducedMotion();
  return <motion.section
    id={id}
    className={className}
    variants={sectionVariants}
    initial={reduceMotion ? false : "hidden"}
    whileInView={reduceMotion ? undefined : "visible"}
    viewport={{ once: true, margin: "-100px" }}
    transition={{ duration: reduceMotion ? 0 : 0.7, ease: "easeOut" }}
  >{children}</motion.section>;
}

export default function Home() {
  const reduceMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cmsItems, setCmsItems] = useState<CmsItem[]>([]);
  const [cmsLoaded, setCmsLoaded] = useState(false);
  const [profileData, setProfileData] = useState<SiteData>({});
  const [siteSettings, setSiteSettings] = useState<SiteData>({});
  const [selectedItem, setSelectedItem] = useState<CmsItem | null>(null);
  const [copyToast, setCopyToast] = useState("");
  const [breakingSkillId, setBreakingSkillId] = useState<string | null>(null);
  const copyToastTimerRef = useRef<number | null>(null);
  const skillBreakTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (copyToastTimerRef.current !== null) window.clearTimeout(copyToastTimerRef.current);
    if (skillBreakTimerRef.current !== null) window.clearTimeout(skillBreakTimerRef.current);
  }, []);

  useEffect(() => {
    fetch(`${apiBase}/api/content`).then((response) => { if (!response.ok) throw new Error("Content API unavailable"); return response.json(); })
      .then((result) => setCmsItems(result.items ?? []))
      .catch((error: unknown) => {
        console.error("Could not load portfolio content; showing bundled starter content.", error);
        setCmsItems(fallbackCmsItems);
      })
      .finally(() => setCmsLoaded(true));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadSiteSettings = async (key: string): Promise<SiteData> => {
      const response = await fetch(`${apiBase}/api/site-settings/${key}`);
      if (!response.ok) throw new Error(`Could not load ${key} settings`);
      const result = await response.json();
      return result.value ?? {};
    };
    Promise.all([loadSiteSettings("profile"), loadSiteSettings("settings")])
      .then(([profile, settings]) => {
        if (!cancelled) {
          setProfileData(profile);
          setSiteSettings(settings);
        }
      })
      .catch((error: unknown) => console.error("Could not load public site settings", error));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const favicon = getExternalUrl(siteSettings.favicon_url);
    if (favicon) {
      let icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!icon) {
        icon = document.createElement("link");
        icon.rel = "icon";
        document.head.append(icon);
      }
      icon.href = favicon;
    }

    const socialImage = getExternalUrl(siteSettings.og_image_url);
    if (socialImage) {
      let meta = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("property", "og:image");
        document.head.append(meta);
      }
      meta.content = socialImage;
    }
  }, [siteSettings]);

  const closeMenu = () => setMenuOpen(false);
  const liveProjectItems = cmsLoaded ? cmsItems.filter((item) => item.section === "projects") : [];
  const projectItems = (liveProjectItems.length > 0 ? liveProjectItems : fallbackProjects)
    .slice()
    .sort((left, right) => Number(right.data?.featured === true) - Number(left.data?.featured === true) || left.sort_order - right.sort_order);
  const featuredProjectItems = projectItems.filter((project) => project.data?.featured === true);
  const cmsSections = ["skills", "experience", "education", "achievements", "blog", "testimonials"] as const;
  const visibleCmsSections = cmsLoaded ? cmsSections.filter((section) => cmsItems.some((item) => item.section === section)) : [];
  const profilePhoto = getExternalUrl(profileData.photo_url);
  const siteLogo = getExternalUrl(siteSettings.logo_url);
  const siteTitle = typeof siteSettings.site_title === "string" && siteSettings.site_title.trim() ? siteSettings.site_title : "Chandrakant";
  const brand = siteLogo ? <img className="site-logo" src={siteLogo} alt={siteTitle} /> : <>Chandrakant<span className="wordmark-dot">.</span></>;
  const resumeUrl = getExternalUrl(profileData.resume_url);
  const githubUrl = getExternalUrl(profileData.github_url);
  const linkedinUrl = getExternalUrl(profileData.linkedin_url);
  const twitterUrl = getExternalUrl(profileData.twitter_url);
  const socialLinks = [
    { label: "GitHub", url: githubUrl, icon: <Github size={16} /> },
    { label: "X (Twitter)", url: twitterUrl },
    { label: "LinkedIn", url: linkedinUrl, icon: <Linkedin size={16} /> },
    { label: "Instagram", url: getExternalUrl(profileData.instagram_url), icon: <Instagram size={16} /> },
    { label: "YouTube", url: getExternalUrl(profileData.youtube_url), icon: <Youtube size={16} /> },
    { label: "Website", url: getExternalUrl(profileData.website_url), icon: <Globe size={16} /> },
  ].filter((link) => link.url);
  const publicEmail = typeof profileData.email === "string" && profileData.email.trim() ? profileData.email.trim() : "me@bychandrakant.com";
  const copyEmail = async () => {
    let message: string;
    if (!navigator.clipboard?.writeText) {
      message = "Copy unavailable";
    } else {
      try {
        await navigator.clipboard.writeText(publicEmail);
        message = "Copied!";
      } catch {
        message = "Couldn't copy email";
      }
    }
    setCopyToast(message);
    if (copyToastTimerRef.current !== null) window.clearTimeout(copyToastTimerRef.current);
    copyToastTimerRef.current = window.setTimeout(() => {
      setCopyToast("");
      copyToastTimerRef.current = null;
    }, 1800);
  };
  const openSkill = (skill: CmsItem) => {
    if (skillBreakTimerRef.current !== null) window.clearTimeout(skillBreakTimerRef.current);
    setBreakingSkillId(skill.id);
    skillBreakTimerRef.current = window.setTimeout(() => {
      setSelectedItem(skill);
      setBreakingSkillId(null);
      skillBreakTimerRef.current = null;
    }, 240);
  };

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <a className="wordmark" href="#home" onClick={closeMenu} aria-label={`${siteTitle} home`}>{brand}</a>
        <nav className={`desktop-nav ${menuOpen ? "mobile-open" : ""}`} aria-label="Primary navigation">
          <a href="#home" onClick={closeMenu}>Home</a>
          <a href="#about" onClick={closeMenu}>About</a>
          <a href="#projects" onClick={closeMenu}>Projects</a>
          {visibleCmsSections.includes("testimonials") && <a href="#testimonials" onClick={closeMenu}>Testimonials</a>}
          <a href="#contact" onClick={closeMenu}>Contact</a>
          {resumeUrl && <a className="resume-link" href={resumeUrl} target="_blank" rel="noreferrer" onClick={closeMenu}>Resume <ArrowUpRight size={13} /></a>}
        </nav>
        <button className="menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label={menuOpen ? "Close menu" : "Open menu"}>
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      <main id="main">
        <section id="home" className="hero section-pad">
          <StaggerContainer className="hero-copy">
            <StaggerItem><p className="eyebrow"><span className="sage-dot" />BUILDER  <span>·</span> SECURITY <span>·</span> AI <span>·</span> CLOUD </p></StaggerItem>
            <StaggerItem><h1>Exploring security,<br /><em>AI  &amp; cloud systems.</em></h1></StaggerItem>
            <StaggerItem><p className="hero-intro">I build Python backends, experiment with AI-driven security automation, and explore cloud infrastructure always learning, breaking down complex systems, and turning ideas into reliable software and solve real-world problems.</p></StaggerItem>
            <StaggerItem><div className="hero-actions"><motion.a className="hero-cta-primary" href="#projects" whileHover={reduceMotion ? undefined : { y: -3, boxShadow: "0 8px 18px rgba(34,35,32,.12)", transition: { duration: 0.22, ease: "easeOut" } }}>View projects</motion.a><motion.a className="hero-cta-secondary" href="#contact" whileHover={reduceMotion ? undefined : { y: -3, boxShadow: "0 8px 18px rgba(34,35,32,.08)", transition: { duration: 0.22, ease: "easeOut" } }}>Contact me</motion.a></div></StaggerItem>
          </StaggerContainer>
          <Reveal trigger="mount" delay={0.48} className="hero-side">
            <div className="portrait-frame">
              {profilePhoto
                ? <img className="portrait-image" src={profilePhoto} alt={`${typeof profileData.full_name === "string" ? profileData.full_name : "Profile"} portrait`} />
                : <><div className="portrait-placeholder"><span>Y</span></div><small>Portrait<br />to be added</small></>}
            </div>
            <div className="hero-meta"><div><MapPin size={13} /><span>Location<br /><b>India</b></span></div><div><span className="sage-dot" /> <span>Status<br /><b>Available for select<br className="desktop-only" /> collaborations</b></span></div></div>
          </Reveal>
        </section>

        <SectionReveal id="about" className="about section-pad">
          <Reveal className="section-label"><span>01</span><p>About</p></Reveal>
          <div className="about-grid">
            <Reveal className="about-copy"><p className="section-kicker">A little context</p><p className="about-lede">I learn by building—exploring how cloud systems, AI, and security come together in real-world software.</p><p className="about-body">For me, good engineering starts with curiosity. I enjoy diving into new tools, understanding how systems break and scale, and building clean Python backends and automated workflows around them. Right now, my main focus is sharpening my skills across cloud infrastructure, AI integrations, and application security—keeping things practical, adaptable, and grounded in solid fundamentals.</p></Reveal>
            <Reveal className="principles" delay={0.08}><div className="principle"><span className="principle-mark">○</span><div><h3>Curiosity & Adaptability</h3><p>Quick to pick up new stacks, experiment in isolated environments, and turn unfamiliar concepts into working code.</p></div></div><div className="principle"><span className="principle-mark">◒</span><div><h3>Security Mindset</h3><p>Learning how systems fail so I can build cleaner API boundaries, safer workflows, and resilient backends.</p></div></div><div className="principle"><span className="principle-mark">⌁</span><div><h3>Practical Automation</h3><p>Using Python, AI, and cloud tools to simplify complex tasks and cut out repetitive work.</p></div></div></Reveal>
            <Reveal className="about-quote" delay={0.16}><blockquote>“Stay curious, understand the fundamentals, and build things that actually work.”</blockquote><span className="quote-line" /></Reveal>
          </div>
        </SectionReveal>

        <SectionReveal id="projects" className="projects section-pad">
          <Reveal className="section-label"><span>02</span><p>Featured projects</p><a href="/projects">View all projects <ArrowUpRight size={14} /></a></Reveal>
          {featuredProjectItems.length > 0 ? <div className="project-grid">
            {featuredProjectItems.map((project, index) => {
              const data = project.data ?? {};
              const technologies = Array.isArray(data.technologies) ? data.technologies as string[] : [];
              const tone = typeof data.tone === "string" ? data.tone : "cosmos";
              const github = getExternalUrl(data.github_url);
              const demo = getExternalUrl(data.demo_url);
              const projectUrl = demo || github;
              const projectImage = getContentImage(data);
              return <Reveal key={project.id} hoverLift delay={Math.min(index, 3) * 0.08} className={`project-card ${index === 0 ? "featured" : ""}`}>
                <div className="project-header"><div><span className="project-index">{String(index + 1).padStart(2, "0")}</span><button className="project-title-button" type="button" onClick={() => setSelectedItem(project)} aria-haspopup="dialog"><h2>{project.title}</h2></button></div>{projectUrl ? <a className="project-arrow-link" href={projectUrl} target="_blank" rel="noreferrer" aria-label={`Open ${project.title}`}><ArrowUpRight className="project-arrow" size={19} /></a> : <ArrowUpRight className="project-arrow" size={19} aria-hidden="true" />}</div>
                <p className="project-description">{project.subtitle || project.body || "Project details coming soon."}</p>
                <div className="project-tech">{technologies.map((item) => <span key={item}>{item}</span>)}</div>
                {(github || demo) && <div className="project-links">{github && <a href={github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={13} /></a>}{demo && <a href={demo} target="_blank" rel="noreferrer">Live demo <ArrowUpRight size={13} /></a>}</div>}
                <ProjectArtwork imageUrl={projectImage} title={project.title} tone={tone} />
              </Reveal>;
            })}
          </div> : <p className="featured-projects-empty">No featured projects yet.</p>}
        </SectionReveal>

        <div className="cms-sections section-pad">
        {visibleCmsSections.map((section, sectionIndex) => {
          const entries = cmsItems.filter((item) => item.section === section);
          const labels: Record<string, string> = { skills: "Skills", experience: "Experience", education: "Education", achievements: "Achievements", blog: "Writing", testimonials: "Testimonials" };
          if (section === "skills") {
            const groups = [
              ...skillCategoryGroups.map((group) => ({
                ...group,
                skills: entries.filter((skill) => getSkillCategory(skill) === group.key),
              })),
              { key: "uncategorized", label: "Uncategorized", skills: entries.filter((skill) => getSkillCategory(skill) === "uncategorized") },
            ].filter((group) => group.skills.length > 0);
            return <SectionReveal id={section} className="cms-section" key={section}>
              <div className="section-label"><span>{String(sectionIndex + 3).padStart(2, "0")}</span><p>{labels[section]}</p></div>
              <div className="skill-groups">
                <p className="skills-intro">Core tools for building automation, dependable APIs, and practical AI workflows.</p>
                {groups.map((group) => <div className={`skill-group${group.key === "uncategorized" ? " skill-group-uncategorized" : ""}`} key={group.key}>
                {group.key !== "uncategorized" && <p className="skill-category-label">{group.label}</p>}
                <div className="skill-pills">{group.skills.map((skill) => {
                  const imageUrl = getContentImage(skill.data);
                  const level = typeof skill.data?.level === "string" || typeof skill.data?.level === "number" ? String(skill.data.level) : "";
                  return <button className={`skill-pill${breakingSkillId === skill.id ? " is-breaking" : ""}`} type="button" key={skill.id} onClick={() => openSkill(skill)} aria-haspopup="dialog">{imageUrl && <img src={imageUrl} alt="" loading="lazy" />}{skill.title}{level && <small>{level}</small>}</button>;
                })}</div>
              </div>)}</div>
            </SectionReveal>;
          }
          const sectionIntro: Record<string, string> = {
            experience: "Roles that have shaped how I design, build, and ship dependable software.",
            education: "A focused foundation in computing, problem-solving, and continuous learning.",
            achievements: "Selected milestones from projects, learning, and technical growth.",
            blog: "Short notes on practical software, implementation trade-offs, and lessons from building.",
          };
          const isMilestoneSection = ["experience", "education", "achievements", "blog"].includes(section);
          return <SectionReveal id={section} className={`cms-section${isMilestoneSection ? " cms-section-milestone" : ""}`} key={section}>
            <div className="section-label"><span>{String(sectionIndex + 3).padStart(2, "0")}</span><p>{labels[section]}</p></div>
            <div className="cms-content">
              {sectionIntro[section] && <p className="cms-section-intro">{sectionIntro[section]}</p>}
              <div className={`cms-grid${isMilestoneSection ? " cms-grid-milestones" : ""}`}>{entries.map((item) => {
              const imageUrl = getContentImage(item.data);
              const duration = typeof item.data?.duration === "string" ? item.data.duration : "";
              const highlights = (getStringList(item.highlights).length > 0
                ? getStringList(item.highlights)
                : getStringList(item.data?.highlights)).slice(0, 3);
              const tags = getStringList(item.tags).length > 0
                ? getStringList(item.tags)
                : getStringList(item.data?.tags);
              const coursework = getStringList(item.coursework).length > 0
                ? getStringList(item.coursework)
                : getStringList(item.data?.coursework).length > 0
                  ? getStringList(item.data?.coursework)
                  : getStringList(item.data?.focus_areas);
              const description = typeof item.description === "string" && item.description.trim()
                ? item.description
                : item.body || "";
              const excerpt = typeof item.excerpt === "string" && item.excerpt.trim()
                ? item.excerpt
                : typeof item.data?.excerpt === "string" && item.data.excerpt.trim()
                  ? item.data.excerpt
                  : item.body || "";
              const readTime = typeof item.read_time === "string" && item.read_time.trim()
                ? item.read_time
                : typeof item.data?.read_time === "string" ? item.data.read_time : "";
              const scope = typeof item.data?.scope === "string" ? item.data.scope : "";
              const status = typeof item.data?.status === "string" ? item.data.status : "";
              const isMilestone = ["experience", "education", "achievements", "blog"].includes(section);
              return <motion.button
                className={`cms-card cms-card-button${isMilestone ? " milestone-card" : ""} ${section === "testimonials" ? "testimonial-card" : ""} ${section === "experience" ? "experience-card" : ""}`}
                key={item.id}
                type="button"
                onClick={() => setSelectedItem(item)}
                aria-haspopup="dialog"
                whileHover={reduceMotion ? undefined : { y: -3, boxShadow: "0 12px 24px rgba(34,35,32,.08)" }}
                whileTap={reduceMotion ? undefined : { y: -1 }}
                transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
              >
                {imageUrl && <img className={`cms-image cms-image-${section}`} src={imageUrl} alt={`${item.title} image`} loading="lazy" />}
                <p className="section-kicker">{item.subtitle || labels[section]}</p>
                {section === "experience"
                  ? <div className="experience-card-heading"><h2>{item.title}</h2>{duration && <span className="experience-duration">{duration}</span>}</div>
                  : <h2>{item.title}</h2>}
                {section === "blog" ? excerpt && <p className="cms-body writing-excerpt">{excerpt}</p> : description && <p className="cms-body">{description}</p>}
                {section === "education" && coursework.length > 0 && <div className="milestone-tags" aria-label="Coursework">{coursework.map((course) => <span key={course}>{course}</span>)}</div>}
                {section === "experience" && tags.length > 0 && <div className="milestone-tags" aria-label="Experience tags">{tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
                {section === "achievements" && scope && <p className="milestone-supporting-detail">{scope}</p>}
                {section === "blog" && readTime && <p className="writing-read-time">{readTime}</p>}
                {section === "experience" && highlights.length > 0 && <ul className="experience-highlights">{highlights.map((highlight, index) => <li key={`${item.id}-${index}`}>{highlight}</li>)}</ul>}
                {section === "testimonials" && typeof item.data?.rating === "number" && <p className="testimonial-rating">{item.data.rating}/5</p>}
                {Array.isArray(item.data?.technologies) && <div className="project-tech">{(item.data.technologies as string[]).map((tag) => <span key={tag}>{tag}</span>)}</div>}
              </motion.button>;
              })}</div>
            </div>
          </SectionReveal>;
        })}
        </div>

        <SectionReveal id="contact" className="contact section-pad">
          <Reveal className="contact-label"><span>{String(visibleCmsSections.length + 3).padStart(2, "0")}</span><p>Contact</p></Reveal>
          <Reveal trigger="mount" className="contact-panel" delay={0.08}><div><p className="section-kicker">Let’s make something useful.</p><h2>Have a good idea?<br /><em>Let’s build it.</em></h2></div><div className="contact-details"><button className="email-copy" type="button" onClick={() => void copyEmail()} aria-label={`Copy ${publicEmail} to clipboard`} title="Copy email address"><Mail size={16} /><span>{publicEmail}</span><Copy size={14} /></button><a className="contact-cta" href={`mailto:${publicEmail}`}>Let’s work together <ArrowUpRight size={16} /></a>{socialLinks.length > 0 && <div className="social-links">{socialLinks.map((link) => <a key={link.label} href={link.url} target="_blank" rel="noreferrer">{link.icon}{link.label}<ArrowUpRight size={13} /></a>)}</div>}</div></Reveal>
          {copyToast && <div className="copy-toast" role="status" aria-live="polite">{copyToast}</div>}
        </SectionReveal>
      </main>

      {selectedItem && <ContentDialog item={selectedItem} onClose={() => setSelectedItem(null)} />}
      <footer className="site-footer section-pad"><a className="wordmark footer-mark" href="#home">{brand}</a><p>© 2026 {siteTitle}. All rights reserved.</p><nav aria-label="Footer navigation"><a href="#home">Home</a><a href="#about">About</a><a href="#projects">Projects</a>{visibleCmsSections.includes("testimonials") && <a href="#testimonials">Testimonials</a>}<a href="#contact">Contact</a></nav><div className="footer-status"><span>Based in India</span><span><i className="sage-dot" /> Available for select collaborations</span></div><a className="back-top" href="#home" aria-label="Back to top"><ArrowDownRight size={17} /></a></footer>
    </div>
  );
}
