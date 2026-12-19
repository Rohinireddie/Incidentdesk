export const SEVERITIES = ['low', 'medium', 'high', 'critical'];
export const STATUSES = ['open', 'investigating', 'resolved'];

// Mirrors the server's workflow rules (the server is still the source of truth).
export const TRANSITIONS = {
  open: ['investigating', 'resolved'],
  investigating: ['open', 'resolved'],
  resolved: ['open'],
};

export const STATUS_ACTION_LABEL = {
  open: 'Reopen',
  investigating: 'Start investigating',
  resolved: 'Mark resolved',
};

export function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatDuration(minutes) {
  if (minutes === null || minutes === undefined) return 'n/a';
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
