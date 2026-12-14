import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch, getAuthUser, getIcon, invalidateAuthCache, triggerToast } from '../utils/api';

function overlapTokens(textA, textB) {
  const wordsA = String(textA || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);
  const wordsB = new Set(
    String(textB || '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2)
  );
  return wordsA.filter((w) => wordsB.has(w));
}

export default function AdminWorkbench() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [loginOpen, setLoginOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [overview, setOverview] = useState(null);
  const [claimStatus, setClaimStatus] = useState('pending');
  const [claims, setClaims] = useState([]);
  const [items, setItems] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [decidingId, setDecidingId] = useState(null);
  const [itemSearch, setItemSearch] = useState('');
  const [itemStatusFilter, setItemStatusFilter] = useState('all');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const loadDashboard = useCallback(async (status = claimStatus) => {
    setLoadingData(true);
    try {
      const [ov, cl, it] = await Promise.all([
        apiFetch('/admin/overview'),
        apiFetch(`/admin/claims?status=${encodeURIComponent(status)}`),
        apiFetch('/admin/items'),
      ]);
      setOverview(ov);
      setClaims(cl.claims || []);
      setItems(it.items || []);
    } catch (err) {
      triggerToast(err.message);
    } finally {
      setLoadingData(false);
    }
  }, [claimStatus]);

  useEffect(() => {
    let active = true;
    async function init() {
      const u = await getAuthUser(true);
      if (!active) return;
      setUser(u);
      setAuthReady(true);

      const topBtn = document.getElementById('authButton');
      if (topBtn) {
        if (u && u.role === 'admin') {
          if (topBtn.lastElementChild) topBtn.lastElementChild.textContent = 'Sign out';
          topBtn.onclick = async () => {
            await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
            invalidateAuthCache();
            window.location.reload();
          };
        } else {
          if (topBtn.lastElementChild) topBtn.lastElementChild.textContent = 'Admin sign in';
          topBtn.onclick = () => setLoginOpen(true);
        }
      }

      if (u && u.role === 'admin') {
        loadDashboard('pending');
      } else if (u) {
        triggerToast('Signed in as a student. Use an administrator account to continue.');
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [loadDashboard]);

  async function handleClaimStatusChange(nextStatus) {
    setClaimStatus(nextStatus);
    if (user && user.role === 'admin') {
      setLoadingData(true);
      try {
        const res = await apiFetch(`/admin/claims?status=${encodeURIComponent(nextStatus)}`);
        setClaims(res.claims || []);
      } catch (err) {
        triggerToast(err.message);
      } finally {
        setLoadingData(false);
      }
    }
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setLoginBusy(true);
    try {
      const r = await apiFetch('/auth/login', {
        method: 'POST',
        body: { email: loginEmail, password: loginPassword },
      });
      if (!r.user || r.user.role !== 'admin') {
        await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
        triggerToast('That account is not an administrator.');
        setLoginBusy(false);
        return;
      }
      invalidateAuthCache();
      window.location.reload();
    } catch (err) {
      triggerToast(err.message);
      setLoginBusy(false);
    }
  }

  async function handleDecision(claimId, decision) {
    setDecidingId(claimId);
    try {
      await apiFetch(`/admin/claims/${claimId}/decision`, {
        method: 'POST',
        body: { decision },
      });
      triggerToast(
        decision === 'approve'
          ? 'Claim approved. The claimant has been notified with collection instructions.'
          : 'Claim rejected. The claimant has been notified.'
      );
      await loadDashboard(claimStatus);
    } catch (err) {
      triggerToast(err.message);
    } finally {
      setDecidingId(null);
    }
  }

  async function confirmDelete() {
    if (!confirmDeleteItem) return;
    setDeletingBusy(true);
    try {
      await apiFetch(`/admin/items/${confirmDeleteItem.id}`, { method: 'DELETE' });
      triggerToast('Report removed.');
      setConfirmDeleteItem(null);
      await loadDashboard(claimStatus);
    } catch (err) {
      triggerToast(err.message);
    } finally {
      setDeletingBusy(false);
    }
  }

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return items.filter((i) => {
      if (itemStatusFilter !== 'all' && i.status !== itemStatusFilter) return false;
      if (q) {
        const hay = `${i.name} ${i.zone} ${i.category} ${i.ownerEmail}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, itemSearch, itemStatusFilter]);

  if (!authReady) {
    return (
      <section className="admin-gate">
        <p className="eyebrow">
          <span /> LOSTLINK ADMIN
        </p>
        <h1>Verifying session...</h1>
      </section>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <>
        <section className="admin-gate">
          <p className="eyebrow">
            <span /> LOSTLINK ADMIN
          </p>
          <h1>
            Keep the community
            <br />
            <em>safe and useful.</em>
          </h1>
          <p>Sign in with an administrator account to review verification claims and regulate reports.</p>
          <button type="button" className="btn btn-dark" onClick={() => setLoginOpen(true)}>
            Admin sign in <b>→</b>
          </button>
        </section>

        {loginOpen && (
          <div className="modal show" onClick={() => setLoginOpen(false)}>
            <div className="modal-card auth-card" onClick={(e) => e.stopPropagation()}>
              <button type="button" className="close" onClick={() => setLoginOpen(false)}>
                ×
              </button>
              <p className="eyebrow">
                <span /> LOSTLINK ADMIN
              </p>
              <h2>Administrator access</h2>
              <p>Sign in with an administrator account.</p>
              <form onSubmit={handleLoginSubmit}>
                <label>
                  Email
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@chitkara.edu.in"
                    autoComplete="username"
                  />
                  <small />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                  <small />
                </label>
                <button type="submit" className="btn btn-dark" disabled={loginBusy}>
                  {loginBusy ? 'Signing in...' : 'Admin sign in →'}
                </button>
              </form>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-head">
        <div>
          <p className="eyebrow">
            <span /> LOSTLINK ADMIN WORKBENCH
          </p>
          <h1>Hello, {user.name}.</h1>
          <p>Moderate campus reports and review ownership verification claims side-by-side.</p>
        </div>
        <button type="button" className="btn btn-light" onClick={() => loadDashboard(claimStatus)} disabled={loadingData}>
          {loadingData ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </div>

      <div className="admin-stats">
        <div className="stat">
          <span>Active reports</span>
          <b>{overview ? overview.activeReports : '—'}</b>
        </div>
        <div className="stat">
          <span>Returned items</span>
          <b>{overview ? overview.returnedItems : '—'}</b>
        </div>
        <div className="stat">
          <span>Possible matches</span>
          <b>{overview ? overview.possibleMatches : '—'}</b>
        </div>
        <div className="stat">
          <span>Claims to review</span>
          <b>{overview ? overview.pendingClaims : '—'}</b>
        </div>
      </div>

      <section className="moderation">
        <div className="ll-admin-section-head">
          <h2>Claim verification queue</h2>
          <div className="ll-status-tabs">
            {['pending', 'approved', 'rejected'].map((st) => (
              <button
                key={st}
                type="button"
                className={`ll-tab-pill${claimStatus === st ? ' active' : ''}`}
                onClick={() => handleClaimStatusChange(st)}
              >
                {st.charAt(0).toUpperCase() + st.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {claims.length > 0 ? (
          claims.map((c) => {
            const item = c.item || {};
            const ans = c.answers || {};
            const privateHits = overlapTokens(ans.privateFeature, item.privateDetail);
            const descHits = overlapTokens(ans.descriptionWord, item.description);
            const colourMatch =
              ans.colour &&
              item.colour &&
              (ans.colour.toLowerCase().includes(item.colour.toLowerCase()) ||
                item.colour.toLowerCase().includes(ans.colour.toLowerCase()));
            const zoneMatch =
              ans.location &&
              item.zone &&
              ans.location.toLowerCase().includes(item.zone.toLowerCase());

            return (
              <div key={c.id} className="claim-review">
                <div className="claim-review-main">
                  <div className="claim-review-title">
                    <span className="moderation-icon">{getIcon(item.category)}</span>
                    <div>
                      <b>{item.name || 'Removed item'}</b>
                      <small>
                        {(item.type || '').toUpperCase()} · {item.status} · Claim status: {c.status.toUpperCase()}
                      </small>
                    </div>
                  </div>

                  <div className="admin-claim-grid">
                    <div className="admin-claim-section">
                      <h4>Claimant details</h4>
                      <p>
                        <span>Name</span>
                        <b>{c.claimant?.name || 'Unknown'}</b>
                      </p>
                      <p>
                        <span>Email</span>
                        <b>{c.claimant?.email || 'Not provided'}</b>
                      </p>
                      <p>
                        <span>Submitted</span>
                        <b>{new Date(c.createdAt).toLocaleString()}</b>
                      </p>
                    </div>

                    <div className="admin-claim-section">
                      <h4>Claimant answers</h4>
                      <p>
                        <span>
                          Colour {colourMatch && <em className="ll-match-badge">Match</em>}
                        </span>
                        <b>{ans.colour || 'Not provided'}</b>
                      </p>
                      <p>
                        <span>
                          Found location {zoneMatch && <em className="ll-match-badge">Match</em>}
                        </span>
                        <b>{ans.location || 'Not provided'}</b>
                      </p>
                      <p>
                        <span>
                          Private feature{' '}
                          {privateHits.length > 0 && <em className="ll-match-badge">Keyword match</em>}
                        </span>
                        <b>{ans.privateFeature || 'Not provided'}</b>
                      </p>
                      <p>
                        <span>
                          Description word{' '}
                          {descHits.length > 0 && <em className="ll-match-badge">Keyword match</em>}
                        </span>
                        <b>{ans.descriptionWord || 'Not provided'}</b>
                      </p>
                    </div>

                    <div className="admin-claim-section finder-private">
                      <h4>Finder&apos;s original details</h4>
                      <p>
                        <span>Finder</span>
                        <b>{item.finder?.email || 'Not provided'}</b>
                      </p>
                      <p>
                        <span>Original colour</span>
                        <b>{item.colour || 'Not provided'}</b>
                      </p>
                      <p>
                        <span>Reported zone</span>
                        <b>{item.zone || 'Not provided'}</b>
                      </p>
                      <p>
                        <span>Private detail</span>
                        <b>{item.privateDetail || 'None provided'}</b>
                      </p>
                      <p>
                        <span>Description</span>
                        <b>{item.description || 'Not provided'}</b>
                      </p>
                    </div>
                  </div>
                </div>

                {c.status === 'pending' && (
                  <div className="claim-actions">
                    <button
                      type="button"
                      className="approve-claim"
                      disabled={decidingId === c.id}
                      onClick={() => handleDecision(c.id, 'approve')}
                    >
                      {decidingId === c.id ? 'Processing...' : 'Approve & return'}
                    </button>
                    <button
                      type="button"
                      className="reject-claim"
                      disabled={decidingId === c.id}
                      onClick={() => handleDecision(c.id, 'reject')}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <p className="empty-map-state">No {claimStatus} claims right now.</p>
        )}
      </section>

      <section className="moderation">
        <div className="ll-admin-section-head">
          <h2>Report visibility ({filteredItems.length})</h2>
          <div className="ll-admin-filters">
            <input
              type="text"
              className="ll-admin-search"
              value={itemSearch}
              onChange={(e) => setItemSearch(e.target.value)}
              placeholder="Filter by item, zone, or email..."
            />
            <select
              className="ll-select"
              value={itemStatusFilter}
              onChange={(e) => setItemStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="Open">Open</option>
              <option value="Possible match">Possible match</option>
              <option value="Returned">Returned</option>
            </select>
          </div>
        </div>

        {filteredItems.length > 0 ? (
          filteredItems.map((i) => (
            <div key={i.id} className="moderation-row">
              <span className="moderation-icon">{getIcon(i.category)}</span>
              <div className="moderation-info">
                <b>{i.name}</b>
                <small>
                  {i.type.toUpperCase()} · {i.status} · {i.zone} · {i.ownerEmail}
                </small>
              </div>
              <div className="ll-row-actions">
                <a className="ll-view-link" href={`item.html?id=${i.id}`}>
                  Inspect
                </a>
                <button
                  type="button"
                  className="visibility"
                  onClick={() => setConfirmDeleteItem(i)}
                >
                  Remove item
                </button>
              </div>
            </div>
          ))
        ) : (
          <p className="empty-map-state">No reports match your filter.</p>
        )}
      </section>

      {confirmDeleteItem && (
        <div className="modal show" onClick={() => setConfirmDeleteItem(null)}>
          <div className="modal-card ll-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="close" onClick={() => setConfirmDeleteItem(null)}>
              ×
            </button>
            <p className="eyebrow">
              <span /> MODERATION CONFIRMATION
            </p>
            <h2>Remove &ldquo;{confirmDeleteItem.name}&rdquo;?</h2>
            <p>
              This permanently removes the report from {confirmDeleteItem.zone} along with any associated claims
              and match records.
            </p>
            <div className="ll-preview-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => setConfirmDeleteItem(null)}
                disabled={deletingBusy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-dark ll-danger-btn"
                onClick={confirmDelete}
                disabled={deletingBusy}
              >
                {deletingBusy ? 'Removing...' : 'Confirm delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
