import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

function useCountUp(target, duration = 650) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const end = Number(target) || 0;
    if (end === 0) {
      setVal(0);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(end * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

export default function LiveTrustStrip() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadStats() {
      try {
        const res = await apiFetch('/stats');
        if (active) setStats(res);
      } catch {
        // Graceful fallback if /api/stats isn't reached
        try {
          const [itemsRes, retRes, mapRes] = await Promise.all([
            apiFetch('/items'),
            apiFetch('/items/returned'),
            apiFetch('/map'),
          ]);
          const activeList = itemsRes.items || [];
          const retList = retRes.items || [];
          if (active) {
            setStats({
              activeReports: activeList.length,
              returnedItems: retList.length,
              possibleMatches: activeList.filter((i) => i.status === 'Possible match').length,
              zonesCount: (mapRes.zones || []).length || 10,
            });
          }
        } catch {
          if (active) {
            setStats({ activeReports: 0, returnedItems: 0, possibleMatches: 0, zonesCount: 10 });
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  const activeCount = useCountUp(stats?.activeReports ?? 0);
  const returnedCount = useCountUp(stats?.returnedItems ?? 0);
  const matchCount = useCountUp(stats?.possibleMatches ?? 0);
  const zonesCount = useCountUp(stats?.zonesCount ?? 10);

  return (
    <div className="ll-trust-react">
      <div className="ll-trust-metrics">
        <a href="browse.html" className="ll-trust-stat">
          <b>{loading ? '—' : activeCount}</b>
          <span>active reports</span>
        </a>
        <a href="browse.html?type=found" className="ll-trust-stat">
          <b>{loading ? '—' : returnedCount}</b>
          <span>items returned</span>
        </a>
        <a href="browse.html?status=match" className="ll-trust-stat">
          <b>{loading ? '—' : matchCount}</b>
          <span>possible matches</span>
        </a>
        <a href="map.html" className="ll-trust-stat">
          <b>{loading ? '—' : zonesCount}</b>
          <span>campus zones live</span>
        </a>
      </div>
      <div className="ll-trust-badge">
        <span className="ll-live-dot" />
        <p>Live campus telemetry · Built around privacy, verification &amp; trust.</p>
      </div>
    </div>
  );
}
