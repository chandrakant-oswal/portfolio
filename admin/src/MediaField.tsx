import { useRef, useState } from 'react';
import { FileText, Image as ImageIcon, Trash2, Upload } from 'lucide-react';

type Props = {
  label: string;
  value: string;
  onChange: (url: string) => void;
  upload: (file: File, folder: string) => Promise<string>;
  folder: string;
  onError: (message: string) => void;
  kind?: 'image' | 'pdf';
  hint?: string;
};

const imageTypes = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/x-icon,image/vnd.microsoft.icon';

export default function MediaField({ label, value, onChange, upload, folder, onError, kind = 'image', hint }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      onChange(await upload(file, folder));
    } catch (error) {
      onError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="media-field">
      <span className="media-label">{label}</span>
      <div className="media-body">
        {kind === 'image' && value
          ? <img className="media-preview" src={value} alt="" />
          : <div className="media-preview media-empty">{kind === 'pdf' ? <FileText size={20} /> : <ImageIcon size={20} />}</div>}
        <div className="media-controls">
          <div className="media-buttons">
            <button type="button" className="secondary" disabled={busy} onClick={() => inputRef.current?.click()}>
              <Upload size={14} /> {busy ? 'Uploading…' : value ? 'Replace file' : 'Upload file'}
            </button>
            {value && <button type="button" className="secondary" disabled={busy} onClick={() => onChange('')}><Trash2 size={14} /> Remove</button>}
            {kind === 'pdf' && value && <a className="media-link" href={value} target="_blank" rel="noreferrer">Open file</a>}
          </div>
          <input type="url" value={value} placeholder="Or paste a link" onChange={(event) => onChange(event.target.value)} aria-label={`${label} link`} />
          {hint && <small>{hint}</small>}
        </div>
      </div>
      <input ref={inputRef} type="file" hidden accept={kind === 'pdf' ? 'application/pdf' : imageTypes} onChange={pick} />
    </div>
  );
}
