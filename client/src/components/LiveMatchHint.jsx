import React, { useEffect, useMemo, useState } from 'react';
import { apiFetch, computeMatchBreakdown, formatShortDate } from '../utils/api';

export default function LiveMatchHint({ reportType = 'lost' }) {
  const oppositeType = reportType === 'lost' ? 'found' : 'lost';
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState({
    type: reportType,
    name: '',
    category: '',
    colour: '',
    zone: '',
    date: '',
    description: '',
  });

  useEffect(() => {
    let active = true;
    apiFetch(`/items?type=${oppositeType}`)
      .then((res) => {
        if (active) setCandidates(res.items || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [oppositeType]);

  useEffect(() => {
    function readForm() {
      const name = document.getElementById('itemName')?.value || '';
      const category = document.getElementById('category')?.value || '';
      const colour = document.getElementById('colour')?.value || '';
      const zone = document.getElementById('zone')?.value || '';
      const date = document.getElementById('date')?.value || '';
      const description = document.getElementById('description')?.value || '';
      setDraft({ type: reportType, name, category, colour, zone, date, description });
    }

    readForm();
    const form = document.getElementById('reportForm');
    if (!form) return;
    form.addEventListener('input', readForm);
    form.addEventListener('change', readForm);
    return () => {
      form.removeEventListener('input', readForm);
      form.removeEventListener('change', readForm);
    };
  }, [reportType]);

  const topHints = useMemo(() => {
    const hasSignal =
      draft.name.trim().length >= 2 || draft.category !== '' || draft.zone !== '' || draft.colour.trim().length >= 2;
    if (!hasSignal || candidates.length === 0) return [];

    return candidates
      .map((cand) => {
        const b = computeMatchBreakdown(draft, cand);
        const total = Math.min(100, b.category + b.zone + b.colour + b.date + b.text);
        return { cand, total, breakdown: b };
      })
      .filter((x) => x.total >= 15)
      .sort((a, b) => b.total - a.total)
      .slice(0, 3);
  }, [candidates, draft]);

  if (loading) {
    return null;
  }

  return (
    <div className="ll-hint-box">
      <div className="ll-hint-head">
        <span className="ll-live-dot" />
        <strong>
          Live {oppositeType} check ({candidates.length} active)
        </strong>
      </div>

      {topHints.length > 0 ? (
        <div className="ll-hint-list">
          <p className="ll-hint-note">
            Could one of these already be your item? Inspect before posting:
          </p>
          {topHints.map(({ cand, total }) => (
            <a key={cand.id} href={`item.html?id=${cand.id}`} className="ll-hint-card" target="_blank" rel="noreferrer">
              <div className="ll-hint-top">
                <b>{cand.name}</b>
                <span className="ll-score-pill">{total}%</span>
              </div>
              <small>
                {cand.zone} · {cand.colour} · {formatShortDate(cand.date)}
              </small>
            </a>
          ))}
        </div>
      ) : (
        <p className="ll-hint-empty">
          Start entering item name, category, or campus zone — matching {oppositeType} reports appear here automatically.
        </p>
      )}
    </div>
  );
}
