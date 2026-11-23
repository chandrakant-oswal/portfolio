import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Check } from 'lucide-react';
import MediaField from './MediaField';

export type SiteField = {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'url' | 'image' | 'pdf';
  group: string;
  hint?: string;
  limit?: number;
};

export const profileFields: SiteField[] = [
  { key: 'full_name', label: 'Full name', type: 'text', group: 'Identity' },
  { key: 'headline', label: 'Headline', type: 'text', group: 'Identity', hint: 'One line under your name, e.g. “Full-stack developer”.' },
  { key: 'location', label: 'Location', type: 'text', group: 'Identity' },
  { key: 'email', label: 'Public email', type: 'text', group: 'Identity' },
  { key: 'photo_url', label: 'Profile photo', type: 'image', group: 'About', hint: 'PNG, JPG or WebP · up to 5 MB' },
  { key: 'bio', label: 'Bio', type: 'textarea', group: 'About' },
];

export const socialFields: SiteField[] = [
  { key: 'resume_url', label: 'Resume (PDF)', type: 'pdf', group: 'Resume', hint: 'PDF · up to 10 MB' },
  { key: 'github_url', label: 'GitHub', type: 'url', group: 'Social links' },
  { key: 'projects_url', label: 'All projects page', type: 'url', group: 'Social links', hint: 'Optional link to your GitHub repositories or a separate projects page.' },
  { key: 'linkedin_url', label: 'LinkedIn', type: 'url', group: 'Social links' },
  { key: 'twitter_url', label: 'X / Twitter', type: 'url', group: 'Social links' },
  { key: 'instagram_url', label: 'Instagram', type: 'url', group: 'Social links' },
  { key: 'youtube_url', label: 'YouTube', type: 'url', group: 'Social links' },
  { key: 'website_url', label: 'Website', type: 'url', group: 'Social links' },
];

export const settingsFields: SiteField[] = [
  { key: 'site_title', label: 'Site title', type: 'text', group: 'Site' },
  { key: 'tagline', label: 'Tagline', type: 'text', group: 'Site' },
  { key: 'logo_url', label: 'Logo', type: 'image', group: 'Site', hint: 'SVG or PNG with a transparent background works best.' },
  { key: 'favicon_url', label: 'Favicon', type: 'image', group: 'Site', hint: 'Square PNG, ICO or SVG, at least 64 × 64.' },
  { key: 'seo_title', label: 'Default SEO title', type: 'text', group: 'SEO defaults', limit: 60 },
  { key: 'seo_description', label: 'Default SEO description', type: 'textarea', group: 'SEO defaults', limit: 160 },
  { key: 'seo_keywords', label: 'Keywords', type: 'text', group: 'SEO defaults', hint: 'Separate with commas.' },
  { key: 'og_image_url', label: 'Social share image', type: 'image', group: 'SEO defaults', hint: 'Shown when your link is shared. 1200 × 630 works best.' },
];

type Props = {
  storageKey: string;
  title: string;
  intro: string;
  fields: SiteField[];
  client: SupabaseClient | null;
  upload: (file: File, folder: string) => Promise<string>;
  showToast: (message: string) => void;
  onSaved?: () => void;
};

function validLink(value: string): boolean {
  if (!value) return true;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export default function SiteForm({ storageKey, title, intro, fields, client, upload, showToast, onSaved }: Props) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [storedValue, setStoredValue] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      if (!client) { setLoading(false); return; }
      const { data, error } = await client.from('site_settings').select('value').eq('key', storageKey).maybeSingle();
      if (cancelled) return;
      if (error) {
        showToast(error.message.includes('site_settings')
          ? 'The site_settings table is missing. Run supabase-setup.sql in Supabase first.'
          : error.message);
      }
      const stored = (data?.value ?? {}) as Record<string, unknown>;
      setStoredValue(stored);
      setValues(Object.fromEntries(fields.map((field) => [
        field.key,
        typeof stored[field.key] === 'string' ? stored[field.key] as string : '',
      ])));
      setDirty(false);
      setLoading(false);
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, storageKey]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function setValue(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setDirty(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!client) { showToast('Supabase is not configured.'); return; }
    const cleaned = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]));
    const badLink = fields.find((field) => field.type !== 'text' && field.type !== 'textarea' && !validLink(cleaned[field.key] || ''));
    if (badLink) { showToast(`${badLink.label} must be a link starting with http:// or https://.`); return; }
    setSaving(true);
    const updatedValue = { ...storedValue, ...cleaned };
    const { error } = await client.from('site_settings').upsert({ key: storageKey, value: updatedValue, updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) { showToast(error.message); return; }
    setStoredValue(updatedValue);
    setValues(cleaned);
    setDirty(false);
    showToast('Changes saved.');
    onSaved?.();
  }

  if (loading) return <p className="empty">Loading…</p>;

  let lastGroup = '';
  return (
    <form className="site-form" onSubmit={save}>
      <div className="site-form-intro"><h2>{title}</h2><p>{intro}</p></div>
      {fields.map((field) => {
        const heading = field.group !== lastGroup ? <h3 className="site-group">{field.group}</h3> : null;
        lastGroup = field.group;
        const value = values[field.key] || '';
        return (
          <div key={field.key}>
            {heading}
            {field.type === 'image' || field.type === 'pdf'
              ? <MediaField label={field.label} value={value} onChange={(url) => setValue(field.key, url)} upload={upload} folder={storageKey} onError={showToast} kind={field.type === 'pdf' ? 'pdf' : 'image'} hint={field.hint} />
              : <label className="site-field">{field.label}
                {field.type === 'textarea'
                  ? <textarea rows={5} value={value} onChange={(event) => setValue(field.key, event.target.value)} />
                  : <input type={field.type === 'url' ? 'url' : 'text'} value={value} placeholder={field.type === 'url' ? 'https://' : ''} onChange={(event) => setValue(field.key, event.target.value)} />}
                {(field.hint || field.limit) && <small>{field.hint}{field.hint && field.limit ? ' · ' : ''}{field.limit ? `${value.length}/${field.limit} characters` : ''}</small>}
              </label>}
          </div>
        );
      })}
      <div className="site-form-footer">
        <span className="autosave-note">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
        <button className="primary" disabled={saving || !dirty}><Check size={15} /> {saving ? 'Saving…' : 'Save changes'}</button>
      </div>
    </form>
  );
}
