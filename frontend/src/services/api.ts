const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8765').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); this.name = 'ApiError' }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers: { Accept: 'application/json', ...init?.headers } })
  if (!response.ok) {
    let message = `GeoLibre request failed (${response.status})`
    try { const body = await response.json() as { detail?: string | { message?: string } }; message = typeof body.detail === 'string' ? body.detail : body.detail?.message || message } catch { /* response was not JSON */ }
    throw new ApiError(response.status, message)
  }
  return response.json() as Promise<T>
}

export { API_BASE_URL }
