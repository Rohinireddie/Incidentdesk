import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { SEVERITIES, STATUSES, formatDate, formatDuration } from '../format.js';
import { SeverityBadge, StatusBadge } from '../components/Badges.jsx';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.stats(), api.listIncidents({ sort: 'severity', limit: 5, status: 'open' })])
      .then(([s, r]) => { setStats(s); setRecent(r.items); })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!stats) return <p className="muted center">Loading dashboard…</p>;

  const activeTotal = stats.byStatus.open + stats.byStatus.investigating;
  const maxSev = Math.max(1, ...Object.values(stats.activeBySeverity));

  return (
    <>
      <h1>Dashboard</h1>

      <div className="stat-grid">
        <div className="card stat"><span className="stat-num">{activeTotal}</span><span className="muted">Active incidents</span></div>
        {STATUSES.map((s) => (
          <div className="card stat" key={s}>
            <span className="stat-num">{stats.byStatus[s]}</span>
            <span className="muted" style={{ textTransform: 'capitalize' }}>{s}</span>
          </div>
        ))}
        <div className="card stat"><span className="stat-num">{formatDuration(stats.avgResolutionMinutes)}</span><span className="muted">Avg. time to resolve</span></div>
      </div>

      <div className="two-col">
        <section className="card">
          <h2>Active incidents by severity</h2>
          {SEVERITIES.slice().reverse().map((sev) => (
            <div className="bar-row" key={sev}>
              <SeverityBadge severity={sev} />
              <div className="bar-track"><div className={`bar-fill sev-${sev}`} style={{ width: `${(stats.activeBySeverity[sev] / maxSev) * 100}%` }} /></div>
              <b>{stats.activeBySeverity[sev]}</b>
            </div>
          ))}
        </section>

        <section className="card">
          <h2>Open incidents needing attention</h2>
          {recent.length === 0 ? <p className="muted">Nothing open. 🎉</p> : (
            <ul className="plain-list">
              {recent.map((i) => (
                <li key={i.id}>
                  <Link to={`/incidents/${i.id}`}>{i.title}</Link>
                  <div className="muted small">{i.service} · {formatDate(i.createdAt)}</div>
                  <div><SeverityBadge severity={i.severity} /> <StatusBadge status={i.status} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
