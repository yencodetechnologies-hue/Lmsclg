// API configuration.
// • VITE_API_BASE_URL empty  → demo mode: data is generated and kept in this browser (localStorage).
// • VITE_API_BASE_URL set    → full-stack mode: data comes from the Express + MongoDB backend.
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
export const USE_API = !!API_BASE_URL
export const USE_DEMO_DATA = !USE_API

const SESSION_KEY = 'yencode.session'
export const getToken = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY) ?? 'null')?.token } catch { return null } }

export async function apiRequest(path, { method = 'GET', body, token = getToken() } = {}) {
  let res
  try {
    res = await fetch(`${API_BASE_URL}${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined })
  } catch { throw new Error('Cannot reach the server. Check your connection.') }
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && token) window.dispatchEvent(new CustomEvent('yencode:unauthorized'))
  if (!res.ok) { const e = new Error(data.message ?? `Request failed (${res.status})`); e.status = res.status; throw e }
  return data
}
