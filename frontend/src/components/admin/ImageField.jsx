import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { uploadImage } from '../../api/adminApi';
import { getErrorMessage } from '../../api/axiosClient';
import ImageWithFallback from '../common/ImageWithFallback';

const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Lets staff add images either by uploading a file (JPG, PNG, WebP, up to 2 MB)
 * or by pasting an image URL. `multiple` keeps a list; otherwise a single image.
 */
export default function ImageField({ label, value, onChange, multiple = false, max = 10, error }) {
  const images = multiple ? value || [] : value ? [value] : [];
  const [url, setUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef(null);
  const canAdd = multiple ? images.length < max : images.length === 0;

  const add = (newUrl) => onChange(multiple ? [...images, newUrl] : newUrl);
  const remove = (index) => onChange(multiple ? images.filter((_, i) => i !== index) : '');

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow choosing the same file again
    if (!file) return;
    if (file.size > MAX_BYTES) {
      toast.error('Images must be 2 MB or smaller.');
      return;
    }
    setUploading(true);
    try {
      add(await uploadImage(file));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  function addUrl() {
    const trimmed = url.trim();
    if (!/^https?:\/\/\S+$/i.test(trimmed)) {
      toast.error('Enter a full image URL starting with https://');
      return;
    }
    add(trimmed);
    setUrl('');
  }

  return (
    <div>
      <p className="label">{label}</p>
      {images.length > 0 && (
        <ul className="mb-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {images.map((src, index) => (
            <li key={`${src}-${index}`} className="relative">
              <ImageWithFallback src={src} alt={`Image ${index + 1}`} className="aspect-[4/3] w-full rounded-md" />
              <button type="button" onClick={() => remove(index)} aria-label={`Remove image ${index + 1}`}
                className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-chili hover:bg-white">
                <X className="h-3.5 w-3.5" />
              </button>
              {multiple && index === 0 && <span className="absolute bottom-1 left-1 rounded bg-ink/80 px-1.5 text-[10px] text-white">Cover</span>}
            </li>
          ))}
        </ul>
      )}
      {canAdd && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" className="btn btn-outline shrink-0" onClick={() => fileInput.current?.click()} disabled={uploading}>
            <ImagePlus className="h-4 w-4" aria-hidden="true" /> {uploading ? 'Uploading…' : 'Upload image'}
          </button>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFile} />
          <div className="flex flex-1 gap-2">
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="or paste an image URL" aria-label="Image URL"
              className="field" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addUrl(); } }} />
            <button type="button" className="btn btn-outline shrink-0" onClick={addUrl}>Add</button>
          </div>
        </div>
      )}
      {error && <p className="mt-1 text-xs text-chili">{error}</p>}
    </div>
  );
}
