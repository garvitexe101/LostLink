import React, { useState } from 'react';
import { computeMatchBreakdown, formatShortDate, getIcon } from '../utils/api';

function ScoreGauge({ score }) {
  const pct = Math.max(0, Math.min(100, Number(score) || 0));
  const r = 20;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  const strong = pct >= 70;

  return (
    <div className={`ll-gauge ${strong ? 'is-strong' : 'is-moderate'}`}>
      <svg width="52" height="52" viewBox="0 0 52 52">
        <circle className="ll-gauge-bg" cx="26" cy="26" r={r} />
        <circle
          className="ll-gauge-fill"
          cx="26"
          cy="26"
          r={r}
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      <span>{pct}%</span>
    </div>
  );
}

function SignalBars({ breakdown }) {
  const signals = [
    { label: 'Category', value: breakdown.category, max: 25 },
    { label: 'Campus Zone', value: breakdown.zone, max: 25 },
    { label: 'Colour', value: breakdown.colour, max: 15 },
    { label: 'Date', value: breakdown.date, max: 15 },
    { label: 'Keywords', value: breakdown.text, max: 20 },
  ];

  return (
    <div className="ll-signal-bars">
      {signals.map((s) => (
        <div key={s.label} className="ll-signal-row">
          <div className="ll-signal-label">
            <span>{s.label}</span>
            <small>
              {s.value}/{s.max}
            </small>
          </div>
          <div className="ll-signal-track">
            <div
              className={`ll-signal-fill${s.value > 0 ? ' is-hit' : ''}`}
              style={{ width: `${Math.round((s.value / s.max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MatchScoreVisualizer({ matches = [], baseItem = null, emptyMessage }) {
  const [selectedMatch, setSelectedMatch] = useState(null);

  if (!matches || matches.length === 0) {
    return (
      <p className="empty-map-state">
        {emptyMessage || 'No matches yet. We will notify you if a similar report appears.'}
      </p>
    );
  }

  return (
    <div className="ll-match-visualizer">
      <div className="ll-match-cards">
        {matches.map((m, idx) => {
          const mine = m.mine || baseItem;
          const other = m.other || m.item;
          if (!other) return null;

          const breakdown = computeMatchBreakdown(mine, other);
          const reasons = Array.isArray(m.reasons) ? m.reasons : [];

          return (
            <div key={`${other.id}-${idx}`} className="ll-match-card">
              <div className="ll-match-top">
                <ScoreGauge score={m.score} />
                <div className="ll-match-summary">
                  <div className="ll-match-title-row">
                    <span className={`status ${other.type}`}>{other.type.toUpperCase()}</span>
                    <strong>{other.name}</strong>
                  </div>
                  <small>
                    {mine ? `Matched against your ${mine.type} "${mine.name}" · ` : ''}
                    {other.zone} · {formatShortDate(other.date)} · {other.colour}
                  </small>
                  <div className="ll-reason-chips">
                    {reasons.map((r, rIdx) => (
                      <span key={rIdx} className="ll-reason-chip">
                        ✓ {r}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <SignalBars breakdown={breakdown} />

              <div className="ll-match-actions">
                <button
                  type="button"
                  className="ll-compare-btn"
                  onClick={() => setSelectedMatch({ mine, other, score: m.score, reasons, breakdown })}
                >
                  Compare side-by-side
                </button>
                <a className="claim-link" href={`item.html?id=${other.id}`}>
                  {other.type === 'found' ? 'Inspect & claim →' : 'View report →'}
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {selectedMatch && (
        <div className="modal show" onClick={() => setSelectedMatch(null)}>
          <div className="modal-card ll-compare-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="close" onClick={() => setSelectedMatch(null)}>
              ×
            </button>
            <p className="eyebrow">
              <span /> {selectedMatch.score}% MATCH BREAKDOWN
            </p>
            <h2>Rule-based scoring comparison</h2>

            <div className="ll-compare-grid">
              <div className="ll-compare-col">
                <span className={`status ${selectedMatch.mine?.type || 'lost'}`}>
                  YOUR {(selectedMatch.mine?.type || 'report').toUpperCase()}
                </span>
                <h3>
                  {getIcon(selectedMatch.mine?.category)} {selectedMatch.mine?.name}
                </h3>
                <p>
                  <b>Zone:</b> {selectedMatch.mine?.zone}
                </p>
                <p>
                  <b>Colour:</b> {selectedMatch.mine?.colour}
                </p>
                <p>
                  <b>Date:</b> {selectedMatch.mine?.date}
                </p>
                <p>
                  <b>Notes:</b> {selectedMatch.mine?.description}
                </p>
              </div>

              <div className="ll-compare-col">
                <span className={`status ${selectedMatch.other?.type || 'found'}`}>
                  MATCHING {(selectedMatch.other?.type || 'report').toUpperCase()}
                </span>
                <h3>
                  {getIcon(selectedMatch.other?.category)} {selectedMatch.other?.name}
                </h3>
                <p>
                  <b>Zone:</b> {selectedMatch.other?.zone}
                </p>
                <p>
                  <b>Colour:</b> {selectedMatch.other?.colour}
                </p>
                <p>
                  <b>Date:</b> {selectedMatch.other?.date}
                </p>
                <p>
                  <b>Notes:</b> {selectedMatch.other?.description}
                </p>
              </div>
            </div>

            <SignalBars breakdown={selectedMatch.breakdown} />

            {selectedMatch.breakdown.sharedKeywords.length > 0 && (
              <p className="ll-shared-words">
                Shared keywords: <b>{selectedMatch.breakdown.sharedKeywords.join(', ')}</b>
              </p>
            )}

            <div className="ll-preview-actions">
              <a className="btn btn-dark" href={`item.html?id=${selectedMatch.other?.id}`}>
                Open {selectedMatch.other?.name} →
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
