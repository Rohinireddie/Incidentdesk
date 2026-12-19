import { useState } from 'react';
import { SEVERITIES } from '../format.js';

// Used for both creating and editing an incident.
export default function IncidentForm({ initial, users, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    title: initial?.title ?? '',
    service: initial?.service ?? '',
    severity: initial?.severity ?? 'medium',
    description: initial?.description ?? '',
    assignee: initial?.assignee?.id ?? '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  // Client-side checks give instant feedback; the server validates again.
  function validate() {
    const e = {};
    if (form.title.trim().length < 3) e.title = 'Title must be at least 3 characters';
    if (!form.service.trim()) e.service = 'Service is required';
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    const local = validate();
    setErrors(local);
    setFormError('');
    if (Object.keys(local).length) return;

    setSaving(true);
    try {
      await onSubmit({ ...form, assignee: form.assignee || null });
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {formError && <div className="alert alert-error" role="alert">{formError}</div>}

      <label>
        Title
        <input value={form.title} onChange={set('title')} maxLength={120} placeholder="e.g. Checkout API returning 502s" />
        {errors.title && <span className="field-error">{errors.title}</span>}
      </label>

      <div className="row">
        <label>
          Service
          <input value={form.service} onChange={set('service')} maxLength={60} placeholder="e.g. checkout-api" />
          {errors.service && <span className="field-error">{errors.service}</span>}
        </label>
        <label>
          Severity
          <select value={form.severity} onChange={set('severity')}>
            {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label>
          Assignee
          <select value={form.assignee} onChange={set('assignee')}>
            <option value="">Unassigned</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </label>
      </div>

      <label>
        Description
        <textarea rows={5} value={form.description} onChange={set('description')} maxLength={2000} placeholder="What is happening? What is the impact?" />
        {errors.description && <span className="field-error">{errors.description}</span>}
      </label>

      <div className="actions">
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : submitLabel}</button>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
