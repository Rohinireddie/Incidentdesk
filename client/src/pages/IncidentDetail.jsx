import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { STATUS_ACTION_LABEL, TRANSITIONS, formatDate } from '../format.js';
import { SeverityBadge, StatusBadge } from '../components/Badges.jsx';
import IncidentForm from '../components/IncidentForm.jsx';

export default function IncidentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getIncident(id).then((d) => setIncident(d.incident)).catch((e) => setError(e.message));
    api.users().then((d) => setUsers(d.users)).catch(() => {});
  }, [id]);

  // Run an API action, show any error, and replace the incident with the fresh server copy.
  const run = useCallback(async (fn) => {
    setBusy(true);
    setActionError('');
    try {
      const res = await fn();
      if (res?.incident) setIncident(res.incident);
      return true;
    } catch (e) {
      setActionError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  if (error) return <div className="alert alert-error">{error} <Link to="/incidents">Back to incidents</Link></div>;
  if (!incident) return <p className="muted center">Loading…</p>;

  const isReporter = incident.createdBy?.id === user.id;

  async function addNote(e) {
    e.preventDefault();
    if (!note.trim()) return;
    if (await run(() => api.addNote(id, note))) setNote('');
  }

  async function remove() {
    if (!window.confirm('Delete this incident permanently?')) return;
    setBusy(true);
    try {
      await api.deleteIncident(id);
      navigate('/incidents');
    } catch (e) {
      setActionError(e.message);
      setBusy(false);
    }
  }

  return (
    <>
      <p><Link to="/incidents">← All incidents</Link></p>

      <div className="card">
        {editing ? (
          <IncidentForm
            initial={incident}
            users={users}
            submitLabel="Save changes"
            onCancel={() => setEditing(false)}
            onSubmit={async (body) => {
              const { incident: updated } = await api.updateIncident(id, body);
              setIncident(updated);
              setEditing(false);
            }}
          />
        ) : (
          <>
            <div className="page-head">
              <h1>{incident.title}</h1>
              <div><SeverityBadge severity={incident.severity} /> <StatusBadge status={incident.status} /></div>
            </div>
            <p className="muted small">
              {incident.service} · reported by {incident.createdBy?.name} on {formatDate(incident.createdAt)}
              {incident.resolvedAt && <> · resolved {formatDate(incident.resolvedAt)}</>}
            </p>
            <p className="description">{incident.description || <span className="muted">No description.</span>}</p>
            <p><b>Assignee:</b> {incident.assignee?.name || <span className="muted">Unassigned</span>}</p>

            {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}

            <div className="actions">
              {TRANSITIONS[incident.status].map((next) => (
                <button key={next} className="btn btn-primary" disabled={busy} onClick={() => run(() => api.setStatus(id, next))}>
                  {STATUS_ACTION_LABEL[next]}
                </button>
              ))}
              <button className="btn" onClick={() => setEditing(true)}>Edit</button>
              {isReporter && <button className="btn btn-danger" disabled={busy} onClick={remove}>Delete</button>}
            </div>
          </>
        )}
      </div>

      <section className="card">
        <h2>Timeline</h2>
        <form className="note-form" onSubmit={addNote}>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Add a note (e.g. 'Rolled back deploy 42')" aria-label="New note" />
          <button className="btn btn-primary" disabled={busy || !note.trim()}>Add note</button>
        </form>
        <ol className="timeline">
          {incident.timeline.slice().reverse().map((t) => (
            <li key={t.id} className={`tl-${t.type}`}>
              <div className="small muted">{formatDate(t.createdAt)} · {t.authorName}</div>
              <div>{t.message}</div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
