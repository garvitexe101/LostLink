import React, { useEffect, useState } from 'react';
import { apiFetch, getAuthUser, triggerToast } from '../utils/api';

export default function LostResponseBox({ item }) {
  const [zones, setZones] = useState([]);
  const [deposits, setDeposits] = useState(['With finder', 'Security Office', 'Reception']);
  const [zone, setZone] = useState(item?.zone || '');
  const [deposit, setDeposit] = useState('Security Office');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [privateDetail, setPrivateDetail] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(() =>
    item?.myFoundReport
      ? { id: item.myFoundReport.id, score: item.myFoundReport.score }
      : null
  );

  useEffect(() => {
    let active = true;
    apiFetch('/meta')
      .then((m) => {
        if (!active) return;
        if (Array.isArray(m.zones) && m.zones.length) {
          setZones(m.zones.map((z) => z.name));
        }
        if (Array.isArray(m.deposits) && m.deposits.length) {
          setDeposits(m.deposits);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!item || item.type !== 'lost' || item.status === 'Returned' || item.mine) {
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const u = await getAuthUser();
    if (!u) {
      triggerToast('Please sign in first so we can link your found report.');
      const next = encodeURIComponent(`item.html?id=${item.id}`);
      setTimeout(() => {
        window.location.href = `signin.html?next=${next}`;
      }, 650);
      return;
    }

    if (!zone) {
      triggerToast('Choose where you found the item.');
      return;
    }
    if (!note.trim() || note.trim().length < 3) {
      triggerToast('Please enter a short note describing where/how you found it.');
      return;
    }

    setBusy(true);
    try {
      const res = await apiFetch(`/items/${encodeURIComponent(item.id)}/found`, {
        method: 'POST',
        body: {
          zone,
          deposit,
          date,
          note: note.trim(),
          privateDetail: privateDetail.trim(),
        },
      });
      setSubmitted({ id: res.item.id, score: res.matchScore });
      triggerToast(`Thank you! Found report linked (${res.matchScore}% match) and owner notified.`);
    } catch (err) {
      triggerToast(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="claim-box ll-lost-response-box">
      <p className="eyebrow">
        <span /> FOUND SIGHTING · HELP RETURN THIS ITEM
      </p>
      <h2>Did you find this item?</h2>
      <p>
        Let the owner know where you found &ldquo;{item.name}&rdquo; or where it can be collected. A linked
        found report and instant match alert will be sent to the owner.
      </p>

      {submitted ? (
        <div className="ll-found-confirmed">
          <p className="alert-row">
            ✓ Your found report has been linked{submitted.score ? ` (${submitted.score}% match)` : ''} and the
            owner has been notified.
          </p>
          <div className="ll-found-confirmed-actions">
            <a className="btn btn-dark" href={`item.html?id=${submitted.id}`}>
              View your found report →
            </a>
            <a className="btn btn-light" href="profile.html">
              Go to My profile
            </a>
          </div>
        </div>
      ) : (
        <form className="ll-lost-found-form" onSubmit={handleSubmit}>
          <div className="ll-lost-form-row">
            <label>
              Where did you find it? *
              <select value={zone} onChange={(e) => setZone(e.target.value)} required>
                <option value="">Choose campus zone</option>
                {(zones.length ? zones : [item.zone].filter(Boolean)).map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Where is it now? *
              <select value={deposit} onChange={(e) => setDeposit(e.target.value)} required>
                {deposits.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label>
            Date found *
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>

          <label>
            Details for the owner *
            <textarea
              maxLength={280}
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={`e.g. Found near ${item.zone || 'campus'} entrance and handed to Security Office.`}
            />
          </label>

          <label className="ll-private-optional">
            Optional private verification detail
            <input
              type="text"
              maxLength={100}
              value={privateDetail}
              onChange={(e) => setPrivateDetail(e.target.value)}
              placeholder="e.g. Kept hidden so the rightful owner can verify it"
            />
          </label>

          <button type="submit" className="btn btn-dark" disabled={busy}>
            {busy ? 'Notifying owner...' : 'I found this item · Notify owner →'}
          </button>
        </form>
      )}
    </section>
  );
}
