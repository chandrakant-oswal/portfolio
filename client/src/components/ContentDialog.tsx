import { ArrowUpRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type ContentItem = {
  id: string;
  section: string;
  title: string;
  subtitle?: string | null;
  body?: string | null;
  data?: Record<string, unknown>;
};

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

function getContentImage(data?: Record<string, unknown>): string {
  return (
    getExternalUrl(data?.thumbnail_url) ||
    getExternalUrl(data?.image_url) ||
    getExternalUrl(data?.cover_image) ||
    getExternalUrl(data?.image)
  );
}

function formatDetailValue(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  if (Array.isArray(value))
    return value
      .map(item =>
        typeof item === "string" || typeof item === "number"
          ? String(item)
          : JSON.stringify(item)
      )
      .filter(Boolean)
      .join(", ");
  if (value && typeof value === "object") return JSON.stringify(value);
  return "";
}

export default function ContentDialog({
  item,
  onClose,
}: {
  item: ContentItem;
  onClose: () => void;
}) {
  const [closing, setClosing] = useState(false);
  const closeRef = useRef<() => void>(() => undefined);
  const timerRef = useRef<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const imageUrl = getContentImage(item.data);
  const summary = item.subtitle?.trim() || "";
  const description = item.body?.trim() || "";
  const isSkill = item.section === "skills";
  const hiddenFields = new Set([
    "thumbnail_url",
    "image_url",
    "cover_image",
    "image",
    "icon",
    "tone",
    "featured",
  ]);
  const details = isSkill
    ? []
    : Object.entries(item.data ?? {})
        .filter(([key]) => !hiddenFields.has(key))
        .map(([key, value]) => ({
          key,
          label: key
            .replace(/_/g, " ")
            .replace(/\b\w/g, letter => letter.toUpperCase()),
          value: formatDetailValue(value),
        }))
        .filter(entry => entry.value);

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
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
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

  return createPortal(
    <div
      className={`entry-dialog-backdrop${closing ? " is-closing" : ""}`}
      onClick={event => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        className={`entry-dialog${isSkill ? " entry-dialog-skill" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="entry-dialog-title"
      >
        <button
          ref={closeButtonRef}
          className="entry-dialog-close"
          type="button"
          onClick={close}
          aria-label="Close details"
        >
          <X size={17} />
        </button>
        {imageUrl && (
          <img
            className="entry-dialog-image"
            src={imageUrl}
            alt={`${item.title} image`}
          />
        )}
        <div className="entry-dialog-heading">
          <div>
            <p className="eyebrow">
              {isSkill
                ? "SKILL DETAILS"
                : `${item.section.toUpperCase()} DETAILS`}
            </p>
            <h2 id="entry-dialog-title">{item.title}</h2>
          </div>
        </div>
        {summary && <p className="entry-dialog-summary">{summary}</p>}
        {description && (
          <p className="entry-dialog-description">{description}</p>
        )}
        {details.length > 0 && (
          <dl className="entry-detail-list">
            {details.map(entry => {
              const url = entry.key.endsWith("_url")
                ? getExternalUrl(entry.value)
                : "";
              return (
                <div key={entry.key}>
                  <dt>{entry.label}</dt>
                  <dd>
                    {url ? (
                      <a href={url} target="_blank" rel="noreferrer">
                        Open link <ArrowUpRight size={13} />
                      </a>
                    ) : (
                      entry.value
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
      </section>
    </div>,
    document.body
  );
}
