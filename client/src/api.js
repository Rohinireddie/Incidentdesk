// Tiny fetch wrapper: adds the JWT, parses JSON, and turns API errors into ApiError objects.
const TOKEN_KEY = 'incidentdesk_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
  // { fieldName: "message" } for showing errors next to form inputs
  get fieldErrors() {
    return Object.fromEntries(this.details.map((d) => [d.field, d.message]));
  }
}

export async function request(path, { method = 'GET', body, params } = {}) {
  const url = new URL(`/api${path}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
    });
  }

  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the API running?');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && tokenStore.get()) {
      tokenStore.clear();
      window.dispatchEvent(new Event('auth:expired'));
    }
    throw new ApiError(res.status, data?.error?.message || 'Something went wrong', data?.error?.details);
  }
  return data;
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),
  users: () => request('/users'),
  stats: () => request('/incidents/stats'),
  listIncidents: (params) => request('/incidents', { params }),
  getIncident: (id) => request(`/incidents/${id}`),
  createIncident: (body) => request('/incidents', { method: 'POST', body }),
  updateIncident: (id, body) => request(`/incidents/${id}`, { method: 'PATCH', body }),
  setStatus: (id, status) => request(`/incidents/${id}/status`, { method: 'PATCH', body: { status } }),
  addNote: (id, message) => request(`/incidents/${id}/notes`, { method: 'POST', body: { message } }),
  deleteIncident: (id) => request(`/incidents/${id}`, { method: 'DELETE' }),
};
