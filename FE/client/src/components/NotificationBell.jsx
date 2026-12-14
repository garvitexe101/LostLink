import React, { useEffect, useRef, useState } from 'react';
import { apiFetch, formatDateTime, getAuthUser, triggerToast } from '../utils/api';

export default function NotificationBell() {
  const [user, setUser] = useState(null);
  const [checkedAuth, setCheckedAuth] = useState(false);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('all'); // 'all' | 'matches' | 'claims'
  const [notifications, setNotifications] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const u = await getAuthUser();
      if (!active) return;
      setUser(u);
      setCheckedAuth(true);
      if (u) {
        setLoading(true);
        try {
          const [notifRes, matchRes] = await Promise.all([
            apiFetch('/notifications').catch(() => ({ notifications: [] })),
            apiFetch('/matches/mine').catch(() => ({ matches: [] })),
          ]);
          if (!active) return;
          setNotifications(notifRes.notifications || []);
          setMatches(matchRes.matches || []);
        } finally {
          if (active) setLoading(false);
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function onDocClick(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (!checkedAuth || !user) {
    return null;
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredNotices = notifications.filter((n) => {
    if (tab === 'all') return true;
    if (tab === 'matches') return n.type === 'match';
    if (tab === 'claims') return n.type === 'claim-approved' || n.type === 'claim-rejected' || n.type === 'info';
    return true;
  });

  async function markAllRead() {
    try {
      await apiFetch('/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      triggerToast('All notifications marked as read.');
    } catch (err) {
      triggerToast(err.message);
    }
  }

  return (
    <div className="ll-bell-wrap" ref={rootRef}>
      <button
        type="button"
        className={`ll-bell-btn${unreadCount > 0 ? ' has-unread' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        title="Notifications & Match Alerts"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && <span className="ll-bell-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>

      {open && (
        <div className="ll-bell-drawer" role="dialog" aria-label="Notification drawer">
          <div className="ll-bell-head">
            <div>
              <strong>Alerts &amp; Matches</strong>
              <span>{unreadCount ? `${unreadCount} unread` : 'All caught up'}</span>
            </div>
            {unreadCount > 0 && (
              <button type="button" className="ll-link-btn" onClick={markAllRead}>
                Mark all read
              </button>
            )}
          </div>

          <div className="ll-bell-tabs">
            <button type="button" className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>
              All ({notifications.length})
            </button>
            <button type="button" className={tab === 'matches' ? 'active' : ''} onClick={() => setTab('matches')}>
              Matches ({matches.length})
            </button>
            <button type="button" className={tab === 'claims' ? 'active' : ''} onClick={() => setTab('claims')}>
              Claims
            </button>
          </div>

          <div className="ll-bell-body">
            {loading && <div className="ll-bell-empty">Loading updates...</div>}

            {!loading && tab === 'matches' && (
              matches.length > 0 ? (
                matches.slice(0, 6).map((m, idx) => (
                  <a
                    key={`${m.mine?.id}-${m.other?.id}-${idx}`}
                    href={`item.html?id=${m.other?.id}`}
                    className="ll-bell-item"
                  >
                    <div className="ll-bell-item-top">
                      <span className="ll-score-pill">{m.score}% match</span>
                      <small>{m.other?.zone}</small>
                    </div>
                    <strong>
                      {m.mine?.name} ↔ {m.other?.name}
                    </strong>
                    <p>{Array.isArray(m.reasons) ? m.reasons.join(' · ') : ''}</p>
                  </a>
                ))
              ) : (
                <div className="ll-bell-empty">No active matches detected yet.</div>
              )
            )}

            {!loading && tab !== 'matches' && (
              filteredNotices.length > 0 ? (
                filteredNotices.slice(0, 10).map((n) => (
                  <a
                    key={n.id}
                    href={user.role === 'admin' && n.type === 'info' ? 'admin.html' : 'profile.html'}
                    className={`ll-bell-item${n.read ? ' is-read' : ' is-unread'}`}
                  >
                    <div className="ll-bell-item-top">
                      <span className={`ll-notice-tag tag-${n.type}`}>{n.type.replace('-', ' ')}</span>
                      <small>{formatDateTime(n.createdAt)}</small>
                    </div>
                    <strong>{n.title}</strong>
                    <p>{n.message}</p>
                  </a>
                ))
              ) : (
                <div className="ll-bell-empty">No updates in this category yet.</div>
              )
            )}
          </div>

          <div className="ll-bell-foot">
            <a href="profile.html" onClick={() => setOpen(false)}>
              Open full notification centre →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
