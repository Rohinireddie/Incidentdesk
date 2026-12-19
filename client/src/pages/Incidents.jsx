import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { SEVERITIES, STATUSES, formatDate } from '../format.js';
import { SeverityBadge, StatusBadge } from '../components/Badges.jsx';
import Pagination from '../components/Pagination.jsx';

export default function Incidents() {
  const [filters, setFilters] = useState({ q: '', status: '', severity: '', sort: 'newest' });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Debounce the search box so we do not call the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => { setFilters((f) => ({ ...f, q: search })); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let ignore = false; // avoids showing results from an outdated request
    setLoading(true);
    api.listIncidents({ ...filters, page, limit: 8 })
      .then((d) => { if (!ignore) { setData(d); setError(''); } })
      .catch((e) => { if (!ignore) setError(e.message); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [filters, page]);

  const setFilter = (k) => (e) => { setFilters((f) => ({ ...f, [k]: e.target.value })); setPage(1); };

  return (
    <>
      <div className="page-head">
        <h1>Incidents</h1>
        <Link className="btn btn-primary" to="/incidents/new">+ New incident</Link>
      </div>

      <div className="card filters">
        <input placeholder="Search title, description or service…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search" />
        <select value={filters.status} onChange={setFilter('status')} aria-label="Status filter">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filters.severity} onChange={setFilter('severity')} aria-label="Severity filter">
          <option value="">All severities</option>
          {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filters.sort} onChange={setFilter('sort')} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="severity">Highest severity</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && !data && <p className="muted center">Loading…</p>}

      {data && (
        <>
          {data.items.length === 0 ? (
            <div className="card center muted">No incidents match your filters.</div>
          ) : (
            <div className="card table-wrap" style={{ opacity: loading ? 0.6 : 1 }}>
              <table>
                <thead>
                  <tr><th>Title</th><th>Service</th><th>Severity</th><th>Status</th><th>Assignee</th><th>Opened</th></tr>
                </thead>
                <tbody>
                  {data.items.map((i) => (
                    <tr key={i.id}>
                      <td><Link to={`/incidents/${i.id}`}>{i.title}</Link></td>
                      <td>{i.service}</td>
                      <td><SeverityBadge severity={i.severity} /></td>
                      <td><StatusBadge status={i.status} /></td>
                      <td>{i.assignee?.name || <span className="muted">Unassigned</span>}</td>
                      <td className="small">{formatDate(i.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="muted small">{data.total} incident{data.total === 1 ? '' : 's'}</p>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}
