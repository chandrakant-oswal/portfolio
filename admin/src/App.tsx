import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClient, Session } from '@supabase/supabase-js';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Award,
  BookOpen,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  Clock3,
  Code2,
  Command,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  GraduationCap,
  GripVertical,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Quote,
  Search,
  Share2,
  Settings as SettingsIcon,
  ShieldCheck,
  Star,
  Sun,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import MediaField from './MediaField';
import SiteForm, { profileFields, settingsFields, socialFields } from './SiteForm';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const apiUrl = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8000';
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

const sections = [
  { id: 'projects', label: 'Projects', singular: 'Project', icon: FolderKanban },
  { id: 'skills', label: 'Skills', singular: 'Skill', icon: Code2 },
  { id: 'experience', label: 'Experience', singular: 'Experience', icon: BriefcaseBusiness },
  { id: 'education', label: 'Education', singular: 'Education', icon: GraduationCap },
  { id: 'achievements', label: 'Achievements', singular: 'Achievement', icon: Award },
  { id: 'blog', label: 'Blog', singular: 'Blog post', icon: BookOpen },
  { id: 'testimonials', label: 'Testimonials', singular: 'Testimonial', icon: Quote },
] as const;

type Section = typeof sections[number]['id'];
type Page = 'overview' | 'content' | 'profile' | 'social' | 'settings';
type Item = {
  id: string;
  section: Section;
  title: string;
  subtitle: string | null;
  body: string | null;
  data: Record<string, unknown>;
  sort_order: number;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
};
type ActivityEntry = { action: string; title: string; at: string };
type Draft = { editing: Item; dataText: string; projectUrl?: string };

const activityStorageKey = 'yuribuild-admin-activity';
const themeStorageKey = 'yuribuild-admin-theme';
const mediaBucket = 'portfolio-media';
const imageKeys = ['thumbnail_url', 'image_url', 'cover_image', 'image'];

const labelsBySection: Record<Section, { title: string; subtitle: string; body: string; image: string }> = {
  projects: { title: 'Title', subtitle: 'Subtitle / short summary', body: 'Description', image: 'Thumbnail image' },
  skills: { title: 'Skill', subtitle: 'Short summary', body: 'Description', image: 'Skill logo' },
  experience: { title: 'Role', subtitle: 'Company', body: 'Description', image: 'Company logo' },
  education: { title: 'Title', subtitle: 'Subtitle / short summary', body: 'Description', image: 'Institution logo' },
  achievements: { title: 'Title', subtitle: 'Subtitle / short summary', body: 'Description', image: 'Badge or certificate image' },
  blog: { title: 'Title', subtitle: 'Subtitle / short summary', body: 'Description', image: 'Cover image' },
  testimonials: { title: 'Client name', subtitle: 'Role and company', body: 'Review', image: 'Client photo' },
};

async function uploadMedia(file: File, folder: string): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const isPdf = file.type === 'application/pdf';
  if (!isPdf && !file.type.startsWith('image/')) throw new Error('Only images or PDF files can be uploaded.');
  const limitMb = isPdf ? 10 : 5;
  if (file.size > limitMb * 1024 * 1024) throw new Error(`This file is too large. The limit is ${limitMb} MB.`);
  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '') || 'file';
  const path = `${folder}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from(mediaBucket).upload(path, file, { cacheControl: '31536000', contentType: file.type });
  if (error) {
    if (/bucket not found/i.test(error.message)) throw new Error('Storage bucket “portfolio-media” is missing. Run supabase-setup.sql in the Supabase SQL Editor first.');
    if (/row-level security|policy/i.test(error.message)) throw new Error('Upload blocked by storage policy. Replace every YOUR_ADMIN_EMAIL in supabase-setup.sql with your Supabase sign-in email, run the script, then sign out and back in.');
    throw new Error(error.message);
  }
  return supabase.storage.from(mediaBucket).getPublicUrl(path).data.publicUrl;
}

function getTechnologies(item: Item): string[] {
  const technologies = item.data?.technologies;
  return Array.isArray(technologies)
    ? technologies.filter((value): value is string => typeof value === 'string')
    : [];
}

function getImageUrl(item: Item): string | undefined {
  const value = item.data?.thumbnail_url ?? item.data?.image_url ?? item.data?.cover_image ?? item.data?.image;
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const url = value.trim();
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? url : undefined;
  } catch {
    return undefined;
  }
}

function getExternalUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function formatDate(value?: string): string {
  if (!value) return 'Not updated yet';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not updated yet'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

function readActivity(): ActivityEntry[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(activityStorageKey) || '[]');
    return Array.isArray(value) ? value as ActivityEntry[] : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [page, setPage] = useState<Page>('overview');
  const [active, setActive] = useState<Section>('projects');
  const [items, setItems] = useState<Item[]>([]);
  const [editing, setEditing] = useState<Item | null>(null);
  const [dataText, setDataText] = useState('{}');
  const [projectUrl, setProjectUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [technologyFilter, setTechnologyFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<Item[] | null>(null);
  const [previewItem, setPreviewItem] = useState<Item | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem(themeStorageKey) === 'dark');
  const [activity, setActivity] = useState<ActivityEntry[]>(readActivity);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const commandRef = useRef<HTMLInputElement>(null);
  const initialDraftRef = useRef('');
  const editorKeyRef = useRef('');

  const section = useMemo(() => sections.find((entry) => entry.id === active)!, [active]);
  const searchText = search.trim().toLowerCase();
  const technologies = useMemo(
    () => Array.from(new Set(items.filter((item) => item.section === active).flatMap(getTechnologies))).sort(),
    [active, items],
  );
  const sectionItems = useMemo(() => items
    .filter((item) => item.section === active)
    .sort((left, right) => left.sort_order - right.sort_order),
  [active, items]);
  const visibleItems = useMemo(() => sectionItems.filter((item) => {
    const matchesText = !searchText || [
      item.title,
      item.subtitle || '',
      item.body || '',
      ...getTechnologies(item),
    ].join(' ').toLowerCase().includes(searchText);
    const matchesStatus = statusFilter === 'all'
      || (statusFilter === 'published' ? item.is_published : !item.is_published);
    const matchesTechnology = !technologyFilter || getTechnologies(item).includes(technologyFilter);
    return matchesText && matchesStatus && matchesTechnology;
  }), [sectionItems, searchText, statusFilter, technologyFilter]);
  const selectedItems = sectionItems.filter((item) => selectedIds.has(item.id));
  const hasActiveFilters = Boolean(searchText || technologyFilter || statusFilter !== 'all');
  const commandResults = useMemo(() => {
    const query = commandQuery.trim().toLowerCase();
    return items.filter((item) => !query || [
      item.title,
      item.section,
      item.subtitle || '',
      ...getTechnologies(item),
    ].join(' ').toLowerCase().includes(query)).slice(0, 8);
  }, [commandQuery, items]);

  const showToast = useCallback((message: string) => setToast(message), []);

  const recordActivity = useCallback((action: string, title: string) => {
    const next = [{ action, title, at: new Date().toISOString() }, ...readActivity()].slice(0, 12);
    localStorage.setItem(activityStorageKey, JSON.stringify(next));
    setActivity(next);
  }, []);

  const request = useCallback(async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    if (!session) throw new Error('Sign in again to continue.');
    const response = await fetch(`${apiUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
        ...init.headers,
      },
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Request failed. Please try again.' }));
      throw new Error(error.detail || 'Request failed. Please try again.');
    }
    return response.json() as Promise<T>;
  }, [session]);

  const loadItems = useCallback(async () => {
    const result = await request<{ items: Item[] }>('/api/admin/content');
    setItems(result.items || []);
    setSelectedIds(new Set());
  }, [request]);

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    setLoading(true);
    void loadItems().catch((error: unknown) => showToast((error as Error).message))
      .finally(() => setLoading(false));
  }, [loadItems, session, showToast]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    localStorage.setItem(themeStorageKey, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    if (!editing) return;
    const draft: Draft = { editing, dataText, projectUrl };
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(editorKeyRef.current, JSON.stringify(draft));
      } catch {
        showToast('Could not save this draft in this browser.');
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [dataText, editing, projectUrl, showToast]);

  useEffect(() => {
    const isDirty = () => Boolean(editing)
      && JSON.stringify({ editing, dataText, projectUrl }) !== initialDraftRef.current;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isDirty()) return;
      event.preventDefault();
      event.returnValue = '';
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.matches('input, textarea, select, [contenteditable="true"]');
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(true);
        setCommandQuery('');
        return;
      }
      if (event.key === 'Escape') {
        if (commandOpen) setCommandOpen(false);
        else if (previewItem) setPreviewItem(null);
        else if (deleteTarget) setDeleteTarget(null);
        else if (editing) closeEditor();
        return;
      }
      if (typing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === '/') {
        event.preventDefault();
        setPage('content');
        window.setTimeout(() => searchRef.current?.focus(), 0);
      } else if (event.key.toLowerCase() === 'n' && page === 'content' && !editing) {
        openEditor();
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('keydown', onKeyDown);
    };
  });

  useEffect(() => {
    if (commandOpen) commandRef.current?.focus();
  }, [commandOpen]);

  function isEditorDirty(): boolean {
    return Boolean(editing) && JSON.stringify({ editing, dataText, projectUrl }) !== initialDraftRef.current;
  }

  function closeEditor(): boolean {
    if (isEditorDirty() && !window.confirm('Discard your unsaved changes?')) return false;
    sessionStorage.removeItem(editorKeyRef.current);
    setEditing(null);
    return true;
  }

  function setSection(next: Section) {
    if (editing && !closeEditor()) return;
    setActive(next);
    setSelectedIds(new Set());
    setPage('content');
    setSearch('');
    setStatusFilter('all');
    setTechnologyFilter('');
    setMobileNavOpen(false);
  }

  function startEditing(item: Item) {
    const key = `yuribuild-admin-draft-${item.id || `new-${active}`}`;
    let draft: Draft | undefined;
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) draft = JSON.parse(saved) as Draft;
    } catch {
      sessionStorage.removeItem(key);
    }
    const nextItem = draft?.editing || item;
    const nextData = draft?.dataText || JSON.stringify(item.data || {}, null, 2);
    const nextProjectUrl = draft?.projectUrl ?? (typeof nextItem.data?.demo_url === 'string' ? nextItem.data.demo_url : '');
    editorKeyRef.current = key;
    setEditing(nextItem);
    setDataText(nextData);
    setProjectUrl(nextProjectUrl);
    initialDraftRef.current = JSON.stringify({ editing: nextItem, dataText: nextData, projectUrl: nextProjectUrl });
  }

  function openEditor() {
    startEditing({
      id: '',
      section: active,
      title: '',
      subtitle: '',
      body: '',
      data: {},
      sort_order: sectionItems.reduce((highest, item) => Math.max(highest, item.sort_order), -1) + 1,
      is_published: false,
    });
  }

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase) {
      showToast('Add the Supabase environment variables before signing in.');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) showToast(error.message);
    } catch (error) {
      showToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setLoading(true);
    try {
      const parsedData = JSON.parse(dataText) as Record<string, unknown>;
      if (!parsedData || Array.isArray(parsedData) || typeof parsedData !== 'object') {
        throw new Error('Extra data must be a JSON object.');
      }
      if (editing.section === 'projects') {
        const normalizedProjectUrl = projectUrl.trim();
        if (normalizedProjectUrl && !getExternalUrl(normalizedProjectUrl)) {
          throw new Error('Project URL must start with http:// or https://.');
        }
        if (normalizedProjectUrl) parsedData.demo_url = normalizedProjectUrl;
        else delete parsedData.demo_url;
      }
      if (editing.section === 'skills' && (
        typeof parsedData.category !== 'string'
        || !['languages', 'backend', 'tools'].includes(parsedData.category)
      )) {
        throw new Error('Choose a Skills category: Languages, Backend, or Tools.');
      }
      const payload = {
        section: editing.section,
        title: editing.title.trim(),
        subtitle: editing.subtitle,
        body: editing.body,
        data: parsedData,
        sort_order: Number(editing.sort_order),
        is_published: editing.is_published,
      };
      await request<Item>(editing.id
        ? `/api/admin/content/${editing.id}`
        : '/api/admin/content', {
        method: editing.id ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      const savedTitle = payload.title;
      sessionStorage.removeItem(editorKeyRef.current);
      setEditing(null);
      recordActivity(editing.id ? 'Updated' : 'Created', savedTitle);
      showToast('Changes saved.');
      await loadItems();
    } catch (error) {
      showToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function patchItem(item: Item, patch: Partial<Item>, successMessage: string) {
    setLoading(true);
    try {
      await request<Item>(`/api/admin/content/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ ...item, ...patch }),
      });
      recordActivity(successMessage, item.title);
      showToast(`${successMessage} “${item.title}”.`);
      await loadItems();
    } catch (error) {
      showToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget?.length) return;
    setLoading(true);
    try {
      for (const item of deleteTarget) {
        await request(`/api/admin/content/${item.id}`, { method: 'DELETE' });
        recordActivity('Deleted', item.title);
      }
      showToast(deleteTarget.length === 1 ? 'Entry deleted.' : `${deleteTarget.length} entries deleted.`);
      setDeleteTarget(null);
      await loadItems();
    } catch (error) {
      showToast((error as Error).message);
      await loadItems();
    } finally {
      setLoading(false);
    }
  }

  async function bulkPublish(published: boolean) {
    const targets = selectedItems;
    if (!targets.length) return;
    setLoading(true);
    try {
      for (const item of targets) {
        await request<Item>(`/api/admin/content/${item.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ ...item, is_published: published }),
        });
        recordActivity(published ? 'Published' : 'Unpublished', item.title);
      }
      showToast(`${targets.length} ${targets.length === 1 ? 'entry' : 'entries'} ${published ? 'published' : 'unpublished'}.`);
      await loadItems();
    } catch (error) {
      showToast((error as Error).message);
      await loadItems();
    } finally {
      setLoading(false);
    }
  }

  async function reorder(itemId: string, targetId: string) {
    if (itemId === targetId || hasActiveFilters) return;
    const nextItems = [...sectionItems];
    const from = nextItems.findIndex((item) => item.id === itemId);
    const to = nextItems.findIndex((item) => item.id === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = nextItems.splice(from, 1);
    nextItems.splice(to, 0, moved);
    setItems((current) => [
      ...current.filter((item) => item.section !== active),
      ...nextItems.map((item, index) => ({ ...item, sort_order: index })),
    ]);
    setLoading(true);
    try {
      for (const [index, item] of nextItems.entries()) {
        if (item.sort_order === index) continue;
        await request<Item>(`/api/admin/content/${item.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ ...item, sort_order: index }),
        });
      }
      recordActivity('Reordered', section.label);
      showToast('Display order updated.');
      await loadItems();
    } catch (error) {
      showToast(`Could not save the new order: ${(error as Error).message}`);
      await loadItems();
    } finally {
      setLoading(false);
      setDraggedId(null);
    }
  }

  function toggleSelected(itemId: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  }

  function toggleAllVisible() {
    setSelectedIds((current) => {
      const next = new Set(current);
      const allSelected = visibleItems.length > 0 && visibleItems.every((item) => next.has(item.id));
      visibleItems.forEach((item) => allSelected ? next.delete(item.id) : next.add(item.id));
      return next;
    });
  }

  function exportBackup() {
    const file = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), items }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `portfolio-content-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    showToast('Content backup downloaded.');
  }

  function openCommandItem(item: Item) {
    setActive(item.section);
    setPage('content');
    setCommandOpen(false);
    setCommandQuery('');
    startEditing(item);
  }

  function openPage(next: Page) {
    if (editing && !closeEditor()) return;
    setPage(next);
    setMobileNavOpen(false);
  }

  function readDataObject(): Record<string, unknown> | null {
    try {
      const value: unknown = JSON.parse(dataText);
      return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
    } catch {
      return null;
    }
  }

  function setDataKey(key: string, value: unknown) {
    const current = readDataObject();
    if (!current) { showToast('Fix the Extra data JSON first, then try again.'); return; }
    if (value === '' || value == null) delete current[key];
    else current[key] = value;
    setDataText(JSON.stringify(current, null, 2));
  }

  function setImage(url: string) {
    const current = readDataObject();
    if (!current) { showToast('Fix the Extra data JSON first, then try again.'); return; }
    const filled = imageKeys.find((key) => typeof current[key] === 'string' && current[key]);
    const key = filled || (editing?.section === 'projects' ? 'thumbnail_url' : 'image_url');
    imageKeys.forEach((other) => { if (other !== key) delete current[other]; });
    if (url) current[key] = url;
    else delete current[key];
    setDataText(JSON.stringify(current, null, 2));
  }

  const dataObject = readDataObject();
  const currentImage = (() => {
    const key = imageKeys.find((entry) => typeof dataObject?.[entry] === 'string' && dataObject[entry]);
    return key ? dataObject![key] as string : '';
  })();
  const experienceDuration = typeof dataObject?.duration === 'string' ? dataObject.duration : '';
  const experienceHighlights = Array.isArray(dataObject?.highlights)
    ? dataObject.highlights.filter((entry): entry is string => typeof entry === 'string').join('\n')
    : '';
  const experienceTags = Array.isArray(dataObject?.tags)
    ? dataObject.tags.filter((entry): entry is string => typeof entry === 'string').join('\n')
    : '';
  const educationCoursework = Array.isArray(dataObject?.coursework)
    ? dataObject.coursework.filter((entry): entry is string => typeof entry === 'string').join('\n')
    : '';
  const writingExcerpt = typeof dataObject?.excerpt === 'string' ? dataObject.excerpt : '';
  const writingReadTime = typeof dataObject?.read_time === 'string' ? dataObject.read_time : '';
  const fieldLabels = labelsBySection[editing?.section ?? active];

  const projectCount = items.filter((item) => item.section === 'projects').length;
  const blogCount = items.filter((item) => item.section === 'blog').length;
  const draftCount = items.filter((item) => !item.is_published).length;
  const recentItems = [...items].sort((a, b) => {
    const left = new Date(a.updated_at || a.created_at || 0).getTime();
    const right = new Date(b.updated_at || b.created_at || 0).getTime();
    return right - left;
  }).slice(0, 5);

  if (!session) return (
    <main className="login-wrap">
      <form className="login-card" onSubmit={signIn}>
        <div className="brand">Yuri<span>.</span><small> / ADMIN</small></div>
        <p className="eyebrow">PRIVATE WORKSPACE</p>
        <h1>Sign in to manage<br /><em>your portfolio.</em></h1>
        <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        <button className="primary" disabled={loading}>Sign in <span>↗</span></button>
        {toast && <p className="notice" role="status">{toast}</p>}
        <p className="hint">Access is restricted to the administrator account configured on the API.</p>
      </form>
    </main>
  );

  return (
    <div className={`admin-shell ${collapsed ? 'is-collapsed' : ''} ${mobileNavOpen ? 'mobile-nav-open' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setPage('overview'); }}>
            Yuri<span>.</span><small> / ADMIN</small>
          </a>
          <button className="icon-button collapse-button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed((value) => !value)}>
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
          <button className="icon-button mobile-menu-button" aria-label="Toggle navigation" onClick={() => setMobileNavOpen((value) => !value)}>
            {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
        <p className="nav-caption">WORKSPACE</p>
        <button className={`nav-item ${page === 'overview' ? 'active' : ''}`} onClick={() => { setPage('overview'); setMobileNavOpen(false); }} title="Overview">
          <LayoutDashboard size={17} /><span>Overview</span>
        </button>
        <p className="nav-caption">CONTENT</p>
        {sections.map((entry) => (
          <button key={entry.id} className={`nav-item ${page === 'content' && active === entry.id ? 'active' : ''}`} onClick={() => setSection(entry.id)} title={entry.label}>
            <entry.icon size={17} /><span>{entry.label}</span>
          </button>
        ))}
        <p className="nav-caption">SITE</p>
        <button className={`nav-item ${page === 'profile' ? 'active' : ''}`} onClick={() => openPage('profile')} title="Profile / About"><UserRound size={17} /><span>Profile / About</span></button>
        <button className={`nav-item ${page === 'social' ? 'active' : ''}`} onClick={() => openPage('social')} title="Social links & Resume"><Share2 size={17} /><span>Social links</span></button>
        <button className={`nav-item ${page === 'settings' ? 'active' : ''}`} onClick={() => openPage('settings')} title="Settings"><SettingsIcon size={17} /><span>Settings</span></button>
        <div className="sidebar-bottom">
          <p className="session-state"><span className="online-dot" />Private admin session</p>
          <p className="session-time"><Clock3 size={13} /> {session.user.last_sign_in_at ? `Last sign-in ${formatDate(session.user.last_sign_in_at)}` : 'Signed in securely'}</p>
          <button className="nav-item signout-button" onClick={() => supabase?.auth.signOut()} title="Sign out"><LogOut size={17} /><span>Sign out</span></button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="mobile-menu-trigger icon-button" aria-label="Open navigation" onClick={() => setMobileNavOpen((value) => !value)}><Menu size={19} /></button>
          <div className="heading">
            <p className="eyebrow">{page === 'overview' ? 'YOUR WORKSPACE' : page === 'profile' || page === 'social' || page === 'settings' ? 'SITE' : `CONTENT MANAGEMENT / ${section.label.toUpperCase()}`}</p>
            <h1>{page === 'overview' ? 'Overview' : page === 'profile' ? 'Profile / About' : page === 'social' ? 'Social links & Resume' : page === 'settings' ? 'Settings' : section.label}</h1>
          </div>
          <div className="topbar-actions">
            <button className="command-trigger" onClick={() => { setCommandOpen(true); setCommandQuery(''); }}>
              <Search size={16} /><span>Search anything</span><kbd><Command size={12} /> K</kbd>
            </button>
            <div className="account-wrap">
              <button className="user-pill" onClick={() => setAccountOpen((value) => !value)} aria-expanded={accountOpen}>
                <ShieldCheck size={15} /> Administrator <ChevronDown size={14} />
              </button>
              {accountOpen && <div className="account-menu">
                <div className="account-details"><strong>{session.user.email}</strong><span>Single administrator account</span></div>
                <button onClick={() => setDarkMode((value) => !value)}>{darkMode ? <Sun size={15} /> : <Moon size={15} />}{darkMode ? 'Light mode' : 'Dark mode'}</button>
                <button onClick={exportBackup}><Download size={15} /> Export JSON backup</button>
                <button onClick={() => supabase?.auth.signOut()}><LogOut size={15} /> Sign out</button>
              </div>}
            </div>
          </div>
        </header>

        <section className="content-area">
          {page === 'overview' ? (
            <div className="overview-page">
              <div className="welcome-row">
                <div><p className="eyebrow">CONTENT SNAPSHOT</p><h2>A clear view of your portfolio.</h2><p>Review your published work and pick up where you left off.</p></div>
                <button className="secondary" onClick={exportBackup}><Download size={15} /> Export backup</button>
              </div>
              <div className="stats-grid">
                <article className="stat-card"><span>All entries</span><strong>{items.length}</strong><small>Across every content section</small></article>
                <article className="stat-card"><span>Projects</span><strong>{projectCount}</strong><small>Portfolio project entries</small></article>
                <article className="stat-card"><span>Blog posts</span><strong>{blogCount}</strong><small>Writing entries</small></article>
                <article className="stat-card"><span>Drafts</span><strong>{draftCount}</strong><small>Not visible on the public site</small></article>
              </div>
              <div className="overview-columns">
                <section className="panel recent-panel">
                  <div className="panel-heading"><div><p className="eyebrow">RECENT CONTENT</p><h2>Recently updated</h2></div><button className="text-button" onClick={() => { setPage('content'); setActive('projects'); }}>Manage content <ArrowUpRight size={14} /></button></div>
                  {recentItems.length ? <div className="recent-list">{recentItems.map((item) => <button key={item.id} className="recent-row" onClick={() => { setActive(item.section); setPage('content'); startEditing(item); }}>
                    <span className="recent-icon"><Activity size={16} /></span><span className="recent-copy"><strong>{item.title}</strong><small>{sections.find((entry) => entry.id === item.section)?.label} · {formatDate(item.updated_at || item.created_at)}</small></span><span className={`status ${item.is_published ? 'published' : 'draft'}`}>{item.is_published ? 'Published' : 'Draft'}</span>
                  </button>)}</div> : <p className="empty-copy">Your content updates will appear here.</p>}
                </section>
                <section className="panel activity-panel">
                  <div className="panel-heading"><div><p className="eyebrow">THIS BROWSER</p><h2>Activity log</h2></div><Clock3 size={17} /></div>
                  {activity.length ? <div className="activity-list">{activity.slice(0, 6).map((entry, index) => <div className="activity-row" key={`${entry.at}-${index}`}><span className="activity-dot" /><div><strong>{entry.action} “{entry.title}”</strong><small>{formatDate(entry.at)} · local activity</small></div></div>)}</div> : <p className="empty-copy">Changes you make in this browser will appear here.</p>}
                </section>
              </div>
              <div className="capability-note"><ShieldCheck size={17} /><p><strong>Connected features:</strong> content editing, image uploads, profile / about, social links, resume, testimonials and site settings. The contact inbox still needs backend support.</p></div>
            </div>
          ) : page === 'profile' ? (
            <SiteForm key="profile" storageKey="profile" title="Profile / About" intro="Your name, headline, location, email, photo and bio." fields={profileFields} client={supabase} upload={uploadMedia} showToast={showToast} onSaved={() => recordActivity('Updated', 'Profile / About')} />
          ) : page === 'social' ? (
            <SiteForm key="social" storageKey="profile" title="Social links & Resume" intro="Update the resume PDF and public links shown on your portfolio." fields={socialFields} client={supabase} upload={uploadMedia} showToast={showToast} onSaved={() => recordActivity('Updated', 'Social links & Resume')} />
          ) : page === 'settings' ? (
            <SiteForm key="settings" storageKey="settings" title="Site settings" intro="Site title, logo, favicon and the SEO defaults used across your pages." fields={settingsFields} client={supabase} upload={uploadMedia} showToast={showToast} onSaved={() => recordActivity('Updated', 'Site settings')} />
          ) : (
            <>
              <div className="toolbar">
                <div><strong>{visibleItems.length} {visibleItems.length === 1 ? 'entry' : 'entries'}</strong><p>Manage what appears on your public portfolio.</p></div>
                <button className="primary add" onClick={openEditor}><Plus size={16} /> Add {section.singular}</button>
              </div>
              <div className="filter-bar">
                <label className="search-field"><Search size={16} /><input ref={searchRef} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, description, or tech stack" /><kbd>/</kbd></label>
                <select aria-label="Filter by publish status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
                  <option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option>
                </select>
                {technologies.length > 0 && <select aria-label="Filter by technology" value={technologyFilter} onChange={(event) => setTechnologyFilter(event.target.value)}>
                  <option value="">All technologies</option>{technologies.map((technology) => <option key={technology} value={technology}>{technology}</option>)}
                </select>}
              </div>
              {selectedItems.length > 0 && <div className="bulk-toolbar">
                <span>{selectedItems.length} selected</span>
                <button disabled={loading} onClick={() => void bulkPublish(true)}><Eye size={15} /> Publish</button>
                <button disabled={loading} onClick={() => void bulkPublish(false)}><EyeOff size={15} /> Unpublish</button>
                <button disabled={loading} className="danger-action" onClick={() => setDeleteTarget(selectedItems)}><Trash2 size={15} /> Delete</button>
                <button className="clear-selection" onClick={() => setSelectedIds(new Set())}>Clear</button>
              </div>}
              {loading ? <p className="empty">Loading content…</p> : visibleItems.length === 0 ? (
                <div className="empty-card">
                  <ImageIcon size={25} /><h2>{sectionItems.length ? 'No matching entries' : `No ${section.label.toLowerCase()} yet`}</h2>
                  <p>{sectionItems.length ? 'Try another search or clear the selected filters.' : `Add your first ${section.singular.toLowerCase()} to get started.`}</p>
                  {sectionItems.length ? <button className="secondary" onClick={() => { setSearch(''); setStatusFilter('all'); setTechnologyFilter(''); }}>Clear filters</button> : <button className="secondary" onClick={openEditor}><Plus size={15} /> Add {section.singular}</button>}
                </div>
              ) : (
                <div className="table-wrap">
                  <div className="table-head"><label className="select-cell"><input type="checkbox" disabled={loading} checked={visibleItems.length > 0 && visibleItems.every((item) => selectedIds.has(item.id))} onChange={toggleAllVisible} aria-label="Select all visible entries" /></label><span>CONTENT</span><span>STATUS</span><span>LAST UPDATED</span><span className="actions-heading">ACTIONS</span></div>
                  <div className="items">
                    {visibleItems.map((item) => {
                      const itemIndex = sectionItems.findIndex((entry) => entry.id === item.id);
                      const imageUrl = getImageUrl(item);
                      const liveUrl = getExternalUrl(item.data?.demo_url);
                      const featured = item.data?.featured === true;
                      return <article
                        className={`item ${draggedId === item.id ? 'is-dragging' : ''}`}
                        key={item.id}
                        draggable={!hasActiveFilters && !loading}
                        onDragStart={() => setDraggedId(item.id)}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => { event.preventDefault(); if (draggedId) void reorder(draggedId, item.id); }}
                        onDragEnd={() => setDraggedId(null)}
                      >
                        <label className="select-cell row-select"><input type="checkbox" disabled={loading} checked={selectedIds.has(item.id)} onChange={() => toggleSelected(item.id)} aria-label={`Select ${item.title}`} /></label>
                        <div className="item-main">
                          {!hasActiveFilters && <GripVertical className="drag-handle" size={15} aria-hidden="true" />}
                          {imageUrl ? <img className="item-thumbnail" src={imageUrl} alt="" loading="lazy" /> : <div className="item-thumbnail thumbnail-placeholder"><ImageIcon size={17} /></div>}
                          <span className="item-order">{String(itemIndex + 1).padStart(2, '0')}</span>
                          <div className="item-copy">
                            <div className="item-title"><h3>{item.title}</h3>
                              {active === 'projects' && <button disabled={loading} className={`featured-toggle ${featured ? 'is-featured' : ''}`} title={featured ? 'Remove from featured projects' : 'Feature on the public portfolio'} aria-label={featured ? `Unfeature ${item.title}` : `Feature ${item.title}`} onClick={() => void patchItem(item, { data: { ...item.data, featured: !featured } }, featured ? 'Unfeatured' : 'Featured')}><Star size={15} fill={featured ? 'currentColor' : 'none'} /></button>}
                            </div>
                            <p>{item.subtitle || item.body || 'No description added'}</p>
                            {getTechnologies(item).length > 0 && <div className="tech-tags">{getTechnologies(item).slice(0, 5).map((technology) => <span key={technology}>{technology}</span>)}{getTechnologies(item).length > 5 && <span>+{getTechnologies(item).length - 5}</span>}</div>}
                          </div>
                        </div>
                        <div className="row-status"><button disabled={loading} className={`status status-toggle ${item.is_published ? 'published' : 'draft'}`} title={item.is_published ? 'Click to unpublish' : 'Click to publish'} aria-label={item.is_published ? `Unpublish ${item.title}` : `Publish ${item.title}`} onClick={() => void patchItem(item, { is_published: !item.is_published }, item.is_published ? 'Unpublished' : 'Published')}>{item.is_published ? <><Eye size={13} /> Published</> : <><EyeOff size={13} /> Draft</>}</button></div>
                        <time className="updated-date" dateTime={item.updated_at || item.created_at}>{formatDate(item.updated_at || item.created_at)}</time>
                        <div className="item-actions">
                          <button title="Move up" aria-label={`Move ${item.title} up`} disabled={hasActiveFilters || itemIndex === 0 || loading} onClick={() => { if (itemIndex > 0) void reorder(item.id, sectionItems[itemIndex - 1].id); }}><ArrowUp size={15} /></button>
                          <button title="Move down" aria-label={`Move ${item.title} down`} disabled={hasActiveFilters || itemIndex === sectionItems.length - 1 || loading} onClick={() => { if (itemIndex >= 0 && itemIndex < sectionItems.length - 1) void reorder(item.id, sectionItems[itemIndex + 1].id); }}><ArrowDown size={15} /></button>
                          <button title="Preview entry" aria-label={`Preview ${item.title}`} onClick={() => setPreviewItem(item)}><Eye size={15} /></button>
                          {liveUrl && <a className="icon-link" title="Open live project" aria-label={`Open ${item.title} live demo`} href={liveUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} /></a>}
                          <button className="edit-action" disabled={loading} onClick={() => startEditing(item)}>Edit</button>
                          <button disabled={loading} title="Delete entry" aria-label={`Delete ${item.title}`} onClick={() => setDeleteTarget([item])}><Trash2 size={15} /></button>
                        </div>
                      </article>;
                    })}
                  </div>
                  <p className="reorder-hint">{hasActiveFilters ? 'Clear filters to change the display order.' : 'Drag entries or use the arrow buttons to reorder.'}</p>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {toast && <div className="toast" role="status"><Check size={16} />{toast}<button aria-label="Dismiss notification" onClick={() => setToast('')}><X size={15} /></button></div>}

      {editing && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeEditor(); }}>
        <form className="editor" onSubmit={save}>
          <header><div><p className="eyebrow">CONTENT EDITOR</p><h2>{editing.id ? 'Edit' : 'New'} {section.singular}</h2></div><button type="button" className="icon-button close" onClick={closeEditor} aria-label="Close editor"><X size={19} /></button></header>
          <label>{fieldLabels.title}<input value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} required maxLength={160} /></label>
          <label>{fieldLabels.subtitle}<input value={editing.subtitle || ''} onChange={(event) => setEditing({ ...editing, subtitle: event.target.value })} /></label>
          <label>{fieldLabels.body}<textarea rows={5} value={editing.body || ''} onChange={(event) => setEditing({ ...editing, body: event.target.value })} /></label>
          <MediaField label={fieldLabels.image} value={currentImage} onChange={setImage} upload={uploadMedia} folder={editing.section} onError={showToast} hint="PNG, JPG, WebP, SVG or GIF · up to 5 MB" />
          {editing.section === 'skills' && <label>Category<select value={typeof dataObject?.category === 'string' ? dataObject.category : ''} onChange={(event) => setDataKey('category', event.target.value)} required><option value="">Choose a category</option><option value="languages">Languages</option><option value="backend">Backend</option><option value="tools">AI &amp; Tools</option></select><small>Skills are grouped by category on the public portfolio.</small></label>}
          {editing.section === 'experience' && <>
            <label>Duration<input value={experienceDuration} onChange={(event) => setDataKey('duration', event.target.value)} placeholder="Jan 2024 - Present" /></label>
            <label>Highlights<textarea rows={4} value={experienceHighlights} onChange={(event) => setDataKey('highlights', event.target.value.trim() ? event.target.value.split(/\r?\n/).map((highlight) => highlight.trim()).filter(Boolean) : '')} placeholder={'Built an internal automation tool\nReduced processing time by 40%'} /><small>Enter one highlight per line.</small></label>
            <label>Tags<textarea rows={2} value={experienceTags} onChange={(event) => setDataKey('tags', event.target.value.trim() ? event.target.value.split(/\r?\n/).map((tag) => tag.trim()).filter(Boolean) : '')} placeholder={'Python\nAutomation\nAPI design'} /><small>Enter one tag per line.</small></label>
          </>}
          {editing.section === 'education' && <label>Coursework<textarea rows={3} value={educationCoursework} onChange={(event) => setDataKey('coursework', event.target.value.trim() ? event.target.value.split(/\r?\n/).map((course) => course.trim()).filter(Boolean) : '')} placeholder={'Database systems\nSoftware engineering'} /><small>Enter one course or focus area per line.</small></label>}
          {editing.section === 'blog' && <>
            <label>Excerpt<textarea rows={3} value={writingExcerpt} onChange={(event) => setDataKey('excerpt', event.target.value)} placeholder="A concise preview shown on the portfolio card." /><small>The public card truncates this to two lines.</small></label>
            <label>Read time<input value={writingReadTime} onChange={(event) => setDataKey('read_time', event.target.value)} placeholder="4 min read" maxLength={40} /></label>
          </>}
          {editing.section === 'testimonials' && <label>Rating<select value={String(dataObject?.rating ?? '')} onChange={(event) => setDataKey('rating', event.target.value ? Number(event.target.value) : '')}><option value="">No rating</option>{[5, 4, 3, 2, 1].map((star) => <option key={star} value={star}>{star} {star === 1 ? 'star' : 'stars'}</option>)}</select></label>}
          {editing.section === 'projects' && <label>Project URL<input type="url" value={projectUrl} onChange={(event) => setProjectUrl(event.target.value)} placeholder="https://example.com" /><small>Visitors can open this project from its card on the public website.</small></label>}
          <label>Extra data (JSON)<textarea rows={5} value={dataText} onChange={(event) => setDataText(event.target.value)} spellCheck={false} /><small>Projects support technologies, image_url, demo_url, github_url, and featured. Milestone-specific fields are also stored in this object and synced to their typed database columns.</small></label>
          <div className="form-row"><label>Display order<input type="number" value={editing.sort_order} onChange={(event) => setEditing({ ...editing, sort_order: Number(event.target.value) })} /><small>Tip: drag entries in the list to reorder.</small></label><label className="check"><input type="checkbox" checked={editing.is_published} onChange={(event) => setEditing({ ...editing, is_published: event.target.checked })} /> Published on website</label></div>
          <footer><button type="button" className="secondary" onClick={() => { setPreviewItem(editing); }}>Preview</button><span className="autosave-note">Draft saved in this browser</span><button type="button" className="secondary" onClick={closeEditor}>Cancel</button><button className="primary" disabled={loading}><Check size={15} /> Save entry</button></footer>
        </form>
      </div>}

      {previewItem && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreviewItem(null); }}>
        <section className="preview-modal" role="dialog" aria-modal="true" aria-labelledby="preview-title">
          <header><div><p className="eyebrow">CONTENT PREVIEW · ADMIN ONLY</p><h2 id="preview-title">{previewItem.title || 'Untitled entry'}</h2></div><button className="icon-button close" aria-label="Close preview" onClick={() => setPreviewItem(null)}><X size={19} /></button></header>
          {getImageUrl(previewItem) && <img className="preview-image" src={getImageUrl(previewItem)} alt="" />}
          {previewItem.subtitle && <p className="preview-subtitle">{previewItem.subtitle}</p>}
          {previewItem.body && <p className="preview-body">{previewItem.body}</p>}
          {getTechnologies(previewItem).length > 0 && <div className="tech-tags">{getTechnologies(previewItem).map((tag) => <span key={tag}>{tag}</span>)}</div>}
          <p className="preview-disclaimer">This is an admin preview. Drafts are not published to the public site.</p>
        </section>
      </div>}

      {deleteTarget && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null); }}>
        <section className="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description">
          <div className="confirm-icon"><Trash2 size={20} /></div><h2 id="delete-title">Delete {deleteTarget.length === 1 ? 'this entry' : `${deleteTarget.length} entries`}?</h2>
          <p id="delete-description">{deleteTarget.length === 1 ? `“${deleteTarget[0].title}” will be permanently removed.` : 'The selected entries will be permanently removed.'} This cannot be undone.</p>
          <div className="confirm-actions"><button className="secondary" onClick={() => setDeleteTarget(null)}>Cancel</button><button className="danger-button" disabled={loading} onClick={() => void confirmDelete()}><Trash2 size={15} /> Delete</button></div>
        </section>
      </div>}

      {commandOpen && <div className="modal-backdrop command-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCommandOpen(false); }}>
        <section className="command-modal" role="dialog" aria-modal="true" aria-label="Global search">
          <label className="command-search"><Search size={18} /><input ref={commandRef} value={commandQuery} onChange={(event) => setCommandQuery(event.target.value)} placeholder="Search content and sections…" /><kbd>ESC</kbd></label>
          <div className="command-results">
            <button onClick={() => { setPage('overview'); setCommandOpen(false); }}><LayoutDashboard size={16} /><span>Go to overview</span><small>Workspace</small></button>
            <button onClick={() => { openPage('profile'); setCommandOpen(false); }}><UserRound size={16} /><span>Open Profile / About</span><small>Site</small></button>
            <button onClick={() => { openPage('social'); setCommandOpen(false); }}><Share2 size={16} /><span>Open Social links & Resume</span><small>Site</small></button>
            <button onClick={() => { openPage('settings'); setCommandOpen(false); }}><SettingsIcon size={16} /><span>Open Settings</span><small>Site</small></button>
            {sections.map((entry) => <button key={entry.id} onClick={() => { setSection(entry.id); setCommandOpen(false); }}><entry.icon size={16} /><span>Open {entry.label}</span><small>Section</small></button>)}
            {commandResults.map((item) => <button key={item.id} onClick={() => { if (!editing || closeEditor()) openCommandItem(item); }}><Search size={15} /><span>{item.title}</span><small>{sections.find((entry) => entry.id === item.section)?.label}</small></button>)}
            {commandResults.length === 0 && commandQuery && <p className="command-empty">No content matches “{commandQuery}”.</p>}
          </div>
        </section>
      </div>}
    </div>
  );
}
