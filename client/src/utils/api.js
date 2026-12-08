const API_BASE = () => (typeof window !== 'undefined' && window.API_BASE_URL ? window.API_BASE_URL.replace(/\/$/, '') : '');

export async function apiFetch(path, { method = 'GET', body } = {}) {
  const base = API_BASE();
  const res = await fetch(`${base}/api${path}`, {
    method,
    credentials: base ? 'include' : 'same-origin',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error((data && data.error) || 'Request failed. Please try again.');
    err.status = res.status;
    err.code = data && data.code;
    throw err;
  }
  return data;
}

let cachedUserPromise = null;

export function getAuthUser(forceRefresh = false) {
  if (!forceRefresh && cachedUserPromise) {
    return cachedUserPromise;
  }
  cachedUserPromise = apiFetch('/auth/me')
    .then((r) => r.user || null)
    .catch(() => null);
  return cachedUserPromise;
}

export function invalidateAuthCache() {
  cachedUserPromise = null;
}

export function triggerToast(message) {
  if (typeof window !== 'undefined' && typeof window.toast === 'function') {
    window.toast(message);
    return;
  }
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3000);
}

export const CATEGORY_ICONS = {
  Electronics: '◖◗',
  'ID / Card': '▤',
  Bags: '▣',
  Keys: '⚿',
  Clothing: '◒',
  Books: '▧',
  Other: '◉',
};

export const ART_CLASSES = {
  Electronics: 'art-1',
  'ID / Card': 'art-3',
  Bags: 'art-2',
  Keys: 'art-4',
  Other: 'art-2',
};

export function getIcon(category) {
  return CATEGORY_ICONS[category] || '◉';
}

export function getArtClass(category) {
  return ART_CLASSES[category] || 'art-4';
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T12:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return String(isoStr);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const STOP_WORDS = new Set(
  (
    'the and with for was were this that have has had from near has its are not but you your our their ' +
    'found lost item small large some very into onto over under inside outside along black white blue brown red'
  ).split(' ')
);

export function tokenizeText(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
  );
}

/**
 * Mirrors backend/matching.js weights so React visualizers can show
 * per-signal breakdown bars (Category 25, Zone 25, Colour 15, Date 15, Text 20).
 */
export function computeMatchBreakdown(itemA, itemB) {
  if (!itemA || !itemB) {
    return {
      category: 0,
      zone: 0,
      colour: 0,
      date: 0,
      text: 0,
      sharedKeywords: [],
    };
  }

  const lost = itemA.type === 'lost' ? itemA : itemB;
  const found = itemA.type === 'found' ? itemA : itemB;

  const category = lost.category && lost.category === found.category ? 25 : 0;
  const zone = lost.zone && lost.zone === found.zone ? 25 : 0;

  let colour = 0;
  const c1 = String(lost.colour || '').trim().toLowerCase();
  const c2 = String(found.colour || '').trim().toLowerCase();
  if (c1 && c2) {
    if (c1 === c2 || c1.includes(c2) || c2.includes(c1)) {
      colour = 15;
    } else {
      const w1 = c1.split(/[^a-z0-9]+/).filter((w) => w.length > 2);
      const w2 = new Set(c2.split(/[^a-z0-9]+/).filter((w) => w.length > 2));
      if (w1.some((w) => w2.has(w))) {
        colour = 15;
      } else if (/multi|rainbow|pattern/i.test(c1) || /multi|rainbow|pattern/i.test(c2)) {
        colour = 5;
      }
    }
  }

  let date = 0;
  if (lost.date && found.date) {
    const gap = Math.round((Date.parse(found.date) - Date.parse(lost.date)) / 86400000);
    if (!Number.isNaN(gap) && gap >= -1) {
      if (gap <= 1) date = 15;
      else if (gap <= 3) date = 10;
      else if (gap <= 7) date = 5;
    }
  }

  const aTokens = tokenizeText(`${lost.name || ''} ${lost.description || ''}`);
  const bTokens = tokenizeText(`${found.name || ''} ${found.description || ''}`);
  const sharedKeywords = [];
  if (aTokens.size && bTokens.size) {
    aTokens.forEach((t) => {
      if (bTokens.has(t)) sharedKeywords.push(t);
    });
  }
  const text =
    sharedKeywords.length && aTokens.size && bTokens.size
      ? Math.round((sharedKeywords.length / Math.min(aTokens.size, bTokens.size)) * 20)
      : 0;

  return {
    category,
    zone,
    colour,
    date,
    text,
    sharedKeywords,
  };
}
