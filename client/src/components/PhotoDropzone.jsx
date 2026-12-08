import React, { useEffect, useState } from 'react';
import { triggerToast } from '../utils/api';

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

export default function PhotoDropzone() {
  const [dragging, setDragging] = useState(false);
  const [fileInfo, setFileInfo] = useState(null);

  useEffect(() => {
    const input = document.getElementById('itemImage');
    if (!input) return;

    function syncFromInput() {
      const f = input.files && input.files[0];
      if (!f) {
        setFileInfo(null);
      } else {
        setFileInfo({ name: f.name, sizeKb: Math.max(1, Math.round(f.size / 1024)) });
      }
    }

    input.addEventListener('change', syncFromInput);
    return () => input.removeEventListener('change', syncFromInput);
  }, []);

  function applyFile(file) {
    if (!file) return;
    if (!ALLOWED.has(file.type)) {
      triggerToast('Photo must be a PNG, JPEG, GIF or WebP image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      triggerToast('Photo must be 2 MB or smaller.');
      return;
    }
    const input = document.getElementById('itemImage');
    if (!input) return;
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function clearFile(e) {
    e.stopPropagation();
    const input = document.getElementById('itemImage');
    if (!input) return;
    input.value = '';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    setFileInfo(null);
  }

  return (
    <div
      className={`ll-dropzone${dragging ? ' is-dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer?.files?.[0];
        if (f) applyFile(f);
      }}
      onClick={() => document.getElementById('itemImage')?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          document.getElementById('itemImage')?.click();
        }
      }}
    >
      {fileInfo ? (
        <div className="ll-dropzone-selected">
          <div>
            <strong>{fileInfo.name}</strong>
            <small>{fileInfo.sizeKb} KB · Ready to upload</small>
          </div>
          <button type="button" className="ll-dropzone-clear" onClick={clearFile}>
            Remove
          </button>
        </div>
      ) : (
        <div className="ll-dropzone-prompt">
          <span>⊕ Drag &amp; drop a photo here, or click to browse</span>
          <small>Optional · PNG, JPEG, GIF or WebP (max 2 MB)</small>
        </div>
      )}
    </div>
  );
}
