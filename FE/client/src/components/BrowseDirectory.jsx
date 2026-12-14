import React, { useEffect, useMemo, useState } from 'react';
import { apiFetch, formatShortDate, getArtClass, getIcon, triggerToast } from '../utils/api';

const PRIMARY_CATEGORIES = ['Electronics', 'ID / Card', 'Bags', 'Keys', 'Clothing', 'Books', 'Other'];

export default function BrowseDirectory() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);

  const [items, setItems] = useState([]);
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(params.get('q') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(params.get('q') || '');
  const [category, setCategory] = useState(params.get('category') || 'all');
  const [typeFilter, setTypeFilter] = useState(params.get('type') || 'all');
  const [statusFilter, setStatusFilter] = useState(params.get('status') || 'all');
  const [zoneFilter, setZoneFilter] = useState(params.get('zone') || 'all');
  const [sortBy, setSortBy] = useState('newest');
  const [previewItem, setPreviewItem] = useState(null);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 180);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [itemsRes, metaRes] = await Promise.all([
          apiFetch('/items'),
          apiFetch('/meta').catch(() => ({ zones: [] })),
        ]);
        if (!active) return;
        setItems(itemsRes.items || []);
        setZones((metaRes.zones || []).map((z) => z.name));
      } catch (err) {
        triggerToast(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') setPreviewItem(null);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const counts = useMemo(() => {
    return {
      all: items.length,
      Electronics: items.filter((i) => i.category === 'Electronics').length,
      'ID / Card': items.filter((i) => i.category === 'ID / Card').length,
      Bags: items.filter((i) => i.category === 'Bags').length,
      Keys: items.filter((i) => i.category === 'Keys').length,
      Clothing: items.filter((i) => i.category === 'Clothing').length,
      Books: items.filter((i) => i.category === 'Books').length,
      Other: items.filter((i) => i.category === 'Other').length,
      possibleMatch: items.filter((i) => i.status === 'Possible match').length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const out = items.filter((i) => {
      if (category !== 'all' && i.category !== category) return false;
      if (typeFilter !== 'all' && i.type !== typeFilter) return false;
      if (statusFilter === 'match' && i.status !== 'Possible match') return false;
      if (zoneFilter !== 'all' && i.zone !== zoneFilter) return false;
      if (q) {
        const hay = `${i.name} ${i.zone} ${i.colour} ${i.description} ${i.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'oldest') {
      return [...out].sort((a, b) => new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date));
    }
    if (sortBy === 'name') {
      return [...out].sort((a, b) => String(a.name).localeCompare(String(b.name)));
    }
    return [...out].sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
  }, [items, debouncedSearch, category, typeFilter, statusFilter, zoneFilter, sortBy]);

  const hasActiveFilters =
    search.trim() !== '' ||
    category !== 'all' ||
    typeFilter !== 'all' ||
    statusFilter !== 'all' ||
    zoneFilter !== 'all';

  function resetFilters() {
    setSearch('');
    setDebouncedSearch('');
    setCategory('all');
    setTypeFilter('all');
    setStatusFilter('all');
    setZoneFilter('all');
    setSortBy('newest');
  }

  const apiBase = (window.API_BASE_URL || '').replace(/\/$/, '');

  return (
    <div className="ll-browse-shell">
      <section className="browse-hero">
        <p className="eyebrow">
          <span /> ITEM DIRECTORY
        </p>
        <h1>
          What has been
          <br />
          <em>reported?</em>
        </h1>
        <p>
          Browse active lost and found reports across Chitkara University. Filter by category, campus zone,
          or matching status.
        </p>
        <div className="search-wrap">
          <span>⌕</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search item name, colour, keyword or zone..."
            aria-label="Search reports"
          />
          {search && (
            <button type="button" className="ll-search-clear" onClick={() => setSearch('')} aria-label="Clear search">
              ×
            </button>
          )}
          <button type="button" onClick={() => setDebouncedSearch(search)}>
            Search
          </button>
        </div>
      </section>

      <section className="category-section">
        <div className="category-heading">
          <div>
            <p className="eyebrow">
              <span /> BROWSE BY CATEGORY
            </p>
            <h2>Find your category</h2>
          </div>
          <span>
            {loading ? 'Loading reports...' : `${filtered.length} of ${items.length} active reports`}
          </span>
        </div>

        <div className="category-tabs ll-category-tabs">
          <button
            type="button"
            className={`category-tab${category === 'all' ? ' active' : ''}`}
            onClick={() => setCategory('all')}
          >
            <b>◉</b>
            <span>All items</span>
            <small>{counts.all}</small>
          </button>
          {PRIMARY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`category-tab${category === cat ? ' active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              <b>{getIcon(cat)}</b>
              <span>{cat === 'ID / Card' ? 'ID & Cards' : cat}</span>
              <small>{counts[cat] || 0}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="browse-results">
        <div className="results-title ll-results-bar">
          <div>
            <h2>
              {category === 'all' ? 'All' : category}{' '}
              {typeFilter === 'all' ? 'active reports' : `${typeFilter} reports`}
            </h2>
            {hasActiveFilters && (
              <div className="ll-active-chips">
                {category !== 'all' && (
                  <button type="button" className="ll-filter-chip" onClick={() => setCategory('all')}>
                    {category} ×
                  </button>
                )}
                {typeFilter !== 'all' && (
                  <button type="button" className="ll-filter-chip" onClick={() => setTypeFilter('all')}>
                    Type: {typeFilter} ×
                  </button>
                )}
                {statusFilter === 'match' && (
                  <button type="button" className="ll-filter-chip" onClick={() => setStatusFilter('all')}>
                    Possible match ×
                  </button>
                )}
                {zoneFilter !== 'all' && (
                  <button type="button" className="ll-filter-chip" onClick={() => setZoneFilter('all')}>
                    {zoneFilter} ×
                  </button>
                )}
                <button type="button" className="ll-reset-link" onClick={resetFilters}>
                  Reset all
                </button>
              </div>
            )}
          </div>

          <div className="ll-controls-right">
            <div className="ll-type-group">
              <button
                type="button"
                className={`type-filter${typeFilter === 'all' && statusFilter === 'all' ? ' active' : ''}`}
                onClick={() => {
                  setTypeFilter('all');
                  setStatusFilter('all');
                }}
              >
                All
              </button>
              <button
                type="button"
                className={`type-filter${typeFilter === 'found' ? ' active' : ''}`}
                onClick={() => setTypeFilter('found')}
              >
                Found
              </button>
              <button
                type="button"
                className={`type-filter${typeFilter === 'lost' ? ' active' : ''}`}
                onClick={() => setTypeFilter('lost')}
              >
                Lost
              </button>
              <button
                type="button"
                className={`type-filter${statusFilter === 'match' ? ' active' : ''}`}
                onClick={() => setStatusFilter((s) => (s === 'match' ? 'all' : 'match'))}
              >
                Possible match ({counts.possibleMatch})
              </button>
            </div>

            <select
              className="ll-select"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              aria-label="Filter by campus zone"
            >
              <option value="all">All campus zones</option>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>

            <select
              className="ll-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort reports"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="item-grid browse-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="ll-skeleton-card">
                <div className="ll-skeleton-art" />
                <div className="ll-skeleton-line short" />
                <div className="ll-skeleton-line" />
                <div className="ll-skeleton-line medium" />
              </div>
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="item-grid browse-grid">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="item-card ll-react-card"
                tabIndex={0}
                onClick={() => {
                  window.location.href = `item.html?id=${item.id}`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') window.location.href = `item.html?id=${item.id}`;
                }}
              >
                <div className={`item-art ${getArtClass(item.category)}${item.hasImage ? ' has-img' : ''}`}>
                  {item.hasImage ? (
                    <img
                      src={`${apiBase}/api/items/${item.id}/image`}
                      alt={item.name}
                      loading="lazy"
                    />
                  ) : (
                    getIcon(item.category)
                  )}
                  {item.status === 'Possible match' && (
                    <span className="ll-card-match-tag">Possible match</span>
                  )}
                </div>
                <div className="item-body">
                  <div className="ll-card-badges">
                    <span className={`status ${item.type}`}>{item.type.toUpperCase()}</span>
                    <span className="ll-colour-tag">{item.colour}</span>
                  </div>
                  <div className="item-title">{item.name}</div>
                  <div className="item-meta">
                    ⌖ {item.zone}
                    <br />
                    ◷ {formatShortDate(item.date)}
                  </div>
                  <div className="ll-card-footer">
                    <span className="claim-link">
                      {item.type === 'found' ? 'View & claim →' : 'View report →'}
                    </span>
                    <button
                      type="button"
                      className="ll-quick-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewItem(item);
                      }}
                    >
                      Quick view
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state ll-empty-box">
            <p>No reports match those filters.</p>
            {hasActiveFilters && (
              <button type="button" className="btn btn-light" onClick={resetFilters}>
                Clear all filters
              </button>
            )}
          </div>
        )}
      </section>

      {previewItem && (
        <div className="modal show" onClick={() => setPreviewItem(null)}>
          <div className="modal-card ll-preview-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="close" onClick={() => setPreviewItem(null)} aria-label="Close preview">
              ×
            </button>
            <p className="eyebrow">
              <span /> {previewItem.type.toUpperCase()} · {previewItem.category}
            </p>
            <h2>{previewItem.name}</h2>
            <p className="ll-preview-desc">{previewItem.description}</p>
            <div className="ll-preview-meta">
              <div>
                <small>COLOUR</small>
                <b>{previewItem.colour}</b>
              </div>
              <div>
                <small>CAMPUS ZONE</small>
                <b>{previewItem.zone}</b>
              </div>
              <div>
                <small>DATE</small>
                <b>{previewItem.date}</b>
              </div>
              <div>
                <small>STATUS</small>
                <b>{previewItem.status}</b>
              </div>
            </div>
            <div className="ll-preview-actions">
              <a className="btn btn-dark" href={`item.html?id=${previewItem.id}`}>
                {previewItem.type === 'found' ? 'Open full report & claim →' : 'Open full report →'}
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
