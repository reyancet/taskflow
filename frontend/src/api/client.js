const rawBase =
  import.meta.env.VITE_API_BASE_URL !== undefined
    ? import.meta.env.VITE_API_BASE_URL
    : import.meta.env.DEV
      ? 'http://localhost:5000'
      : '';
const API_BASE_URL = rawBase.trim().replace(/\/+$/, '');

export const TOKEN_STORAGE_KEY = 'taskflow_token';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const authToken = token ?? localStorage.getItem(TOKEN_STORAGE_KEY);
  const headers = {
    'Content-Type': 'application/json',
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the TaskFlow server. Check that the backend is running.',
      0
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && authToken) {
      window.dispatchEvent(new CustomEvent('taskflow:unauthorized'));
    }
    throw new ApiError(
      data.error || `Request failed with status ${response.status}`,
      response.status,
      data.details
    );
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    apiRequest('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) =>
    apiRequest('/api/auth/login', { method: 'POST', body: payload }),
  me: (token) => apiRequest('/api/auth/me', { token }),
};

export const projectsApi = {
  list: () => apiRequest('/api/projects'),
  get: (id) => apiRequest(`/api/projects/${id}`),
  create: (payload) =>
    apiRequest('/api/projects', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/projects/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => apiRequest(`/api/projects/${id}`, { method: 'DELETE' }),
};

export const tasksApi = {
  list: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.projectId) params.set('projectId', filters.projectId);
    if (filters.status) params.set('status', filters.status);
    if (filters.priority) params.set('priority', filters.priority);
    if (filters.q && filters.q.trim()) params.set('q', filters.q.trim());

    const qs = params.toString();
    return apiRequest(`/api/tasks${qs ? `?${qs}` : ''}`);
  },
  get: (id) => apiRequest(`/api/tasks/${id}`),
  create: (payload) =>
    apiRequest('/api/tasks', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/tasks/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => apiRequest(`/api/tasks/${id}`, { method: 'DELETE' }),
};

export const dashboardApi = {
  summary: () => apiRequest('/api/dashboard/summary'),
};
