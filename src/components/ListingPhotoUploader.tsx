import { useRef, useState } from 'react';
import { Crown, ImagePlus, Star, Trash2, UploadCloud } from 'lucide-react';
import {
  deleteListingPhoto,
  FREE_MAX_PHOTOS,
  getListingPhotoUrl,
  uploadListingPhoto,
} from '../lib/storage';

interface ListingPhotoUploaderProps {
  businessId: string;
  isPaidPartner: boolean;
  photoPaths: string[];
  onChange: (nextPaths: string[]) => void;
  onGoToUpgrade?: () => void;
}

export function ListingPhotoUploader({
  businessId,
  isPaidPartner,
  photoPaths,
  onChange,
  onGoToUpgrade,
}: ListingPhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [error, setError] = useState('');

  const limitReached = !isPaidPartner && photoPaths.length >= FREE_MAX_PHOTOS;

  async function processFiles(files: File[]) {
    if (files.length === 0) return;
    setError('');

    let queue = files;
    if (!isPaidPartner) {
      const remaining = FREE_MAX_PHOTOS - photoPaths.length;
      if (remaining <= 0) {
        setError(
          `Free plan allows up to ${FREE_MAX_PHOTOS} photos per product. Upgrade to Priority Paid Listing for unlimited photos.`,
        );
        return;
      }
      if (files.length > remaining) {
        setError(
          `Free plan allows up to ${FREE_MAX_PHOTOS} photos per product. Only the first ${remaining} image${remaining === 1 ? '' : 's'} will be uploaded.`,
        );
        queue = files.slice(0, remaining);
      }
    }

    setUploadingCount(queue.length);
    const uploaded: string[] = [];
    const failures: string[] = [];

    for (const file of queue) {
      try {
        const path = await uploadListingPhoto(businessId, file);
        uploaded.push(path);
      } catch (err) {
        failures.push(err instanceof Error ? err.message : `Failed to upload ${file.name}`);
      }
    }

    setUploadingCount(0);
    if (uploaded.length > 0) {
      onChange([...photoPaths, ...uploaded]);
    }
    if (failures.length > 0) {
      setError(failures.join(' '));
    }
  }

  function handleSetCover(index: number) {
    if (index === 0) return;
    const copy = [...photoPaths];
    const [picked] = copy.splice(index, 1);
    copy.unshift(picked);
    onChange(copy);
  }

  function handleRemove(index: number) {
    const target = photoPaths[index];
    const next = photoPaths.filter((_, i) => i !== index);
    onChange(next);
    if (target) void deleteListingPhoto(target);
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {/* Header Row with Quota Badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <label className="fti-label" style={{ marginBottom: 1 }}>
            Product Photos
          </label>
          <div style={{ fontSize: 11.5, color: 'var(--fti-muted)' }}>
            Stored securely on Supabase Storage. If skipped, a category stock image is shown automatically.
          </div>
        </div>

        {isPaidPartner ? (
          <span
            className="fti-badge"
            style={{
              background: '#FEF3C7',
              color: '#92400E',
              border: '1px solid rgba(217,119,6,0.35)',
              fontSize: 11.5,
              padding: '4px 10px',
            }}
          >
            <Crown size={13} />
            Priority Paid · Unlimited Photos ({photoPaths.length})
          </span>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span
              className={limitReached ? 'fti-badge fti-badge-amber' : 'fti-badge fti-badge-blue'}
              style={{ fontSize: 11.5, padding: '4px 10px' }}
            >
              Free Plan · {photoPaths.length} / {FREE_MAX_PHOTOS} Photos
            </span>
            {onGoToUpgrade && (
              <button
                type="button"
                onClick={onGoToUpgrade}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--fti-blue)',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: '2px 4px',
                }}
              >
                Upgrade for Unlimited →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          if (!limitReached) inputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (!limitReached && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!limitReached) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!limitReached) {
            void processFiles(Array.from(e.dataTransfer.files ?? []));
          }
        }}
        style={{
          border: `1.5px dashed ${dragging ? 'var(--fti-blue)' : limitReached ? '#F59E0B' : '#CBD5E1'}`,
          background: dragging ? 'var(--fti-blue-light)' : limitReached ? '#FFFBEB' : '#F8FAFC',
          borderRadius: 12,
          padding: '16px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          cursor: limitReached ? 'not-allowed' : 'pointer',
          transition: 'all 160ms ease',
        }}
      >
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 11,
            background: limitReached ? '#FEF3C7' : '#FFFFFF',
            border: '1px solid var(--fti-line)',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          {uploadingCount > 0 ? (
            <UploadCloud size={20} color="var(--fti-blue)" />
          ) : (
            <ImagePlus size={20} color={limitReached ? '#B45309' : 'var(--fti-blue)'} />
          )}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--fti-ink)' }}>
            {uploadingCount > 0
              ? `Uploading ${uploadingCount} photo${uploadingCount === 1 ? '' : 's'}...`
              : limitReached
                ? `Free plan limit reached (${FREE_MAX_PHOTOS}/${FREE_MAX_PHOTOS} photos)`
                : 'Click or drag photos here to upload'}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--fti-muted)', marginTop: 2 }}>
            {limitReached
              ? 'Remove a photo to replace it, or upgrade to Priority Paid for unlimited uploads.'
              : 'JPG, PNG, or WebP · Max 5 MB per photo · First photo is used as the cover'}
          </div>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          style={{ display: 'none' }}
          onChange={(e) => {
            const list = Array.from(e.target.files ?? []);
            e.target.value = '';
            void processFiles(list);
          }}
        />
      </div>

      {error && (
        <div
          style={{
            background: 'var(--fti-red-light)',
            border: '1px solid var(--fti-red-border)',
            color: 'var(--fti-red)',
            padding: '9px 12px',
            borderRadius: 9,
            fontSize: 12.5,
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {/* Uploaded Thumbnail Grid */}
      {photoPaths.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
            gap: 10,
          }}
        >
          {photoPaths.map((path, idx) => (
            <div
              key={path}
              style={{
                position: 'relative',
                borderRadius: 11,
                overflow: 'hidden',
                border: idx === 0 ? '2px solid var(--fti-blue)' : '1px solid var(--fti-line)',
                background: '#F1F5F9',
                aspectRatio: '4 / 3',
              }}
            >
              <img
                src={getListingPhotoUrl(path)}
                alt={`Product photo ${idx + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              {idx === 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 6,
                    left: 6,
                    background: 'var(--fti-blue)',
                    color: '#FFFFFF',
                    fontSize: 10,
                    fontWeight: 800,
                    padding: '2px 7px',
                    borderRadius: 999,
                  }}
                >
                  Cover
                </span>
              )}
              <div
                style={{
                  position: 'absolute',
                  right: 5,
                  bottom: 5,
                  display: 'flex',
                  gap: 4,
                }}
              >
                {idx > 0 && (
                  <button
                    type="button"
                    onClick={() => handleSetCover(idx)}
                    title="Set as cover photo"
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      border: 'none',
                      background: 'rgba(11,34,65,0.78)',
                      color: '#FCD34D',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <Star size={12} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  title="Remove photo"
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 6,
                    border: 'none',
                    background: 'rgba(198,40,40,0.9)',
                    color: '#FFFFFF',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
