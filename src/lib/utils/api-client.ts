export class ApiError extends Error {
  status: number
  code?: string
  details?: any

  constructor(message: string, status: number, code?: string, details?: any) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

/**
 * Reads must finish within this window, otherwise the UI would sit on a loader
 * forever. Mutations have no default limit: AI generation legitimately runs for
 * minutes. Pass your own `signal` to override.
 */
export const READ_TIMEOUT_MS = 20_000

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const isRead = !options?.method || options.method === 'GET'
  const signal = options?.signal ?? (isRead ? AbortSignal.timeout(READ_TIMEOUT_MS) : undefined)

  let res: Response
  let text: string
  try {
    res = await fetch(url, { ...options, signal })
    text = await res.text()
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      throw new ApiError('The server took too long to respond. Please try again.', 0, 'TIMEOUT')
    }
    throw err
  }

  let json: any = null
  
  if (text) {
    try {
      json = JSON.parse(text)
    } catch {
      // Ignore parse failure, will handle text or status fallback
    }
  }

  if (!res.ok) {
    const errorMsg = json?.error || `Request failed with status ${res.status}`
    const errorCode = json?.code || 'HTTP_ERROR'
    throw new ApiError(errorMsg, res.status, errorCode, json?.details)
  }

  if (json && typeof json === 'object') {
    if (json.success === false) {
      const errorMsg = json.error || 'Operation failed'
      const errorCode = json.code || 'API_ERROR'
      throw new ApiError(errorMsg, res.status, errorCode, json.details)
    }
    
    // If standard API shape has a data field, return it directly
    if ('success' in json && 'data' in json) {
      return json.data as T
    }

    return json as T
  }

  return text as unknown as T
}

/**
 * Retry policy for queries: retry once for network and server errors, never for
 * 4xx responses or timeouts, where a retry only delays the error message.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false
  if (error instanceof ApiError) return error.code !== 'TIMEOUT' && error.status >= 500
  return true
}

export const api = {
  get: <T>(url: string, options?: RequestInit) => apiFetch<T>(url, { ...options, method: 'GET' }),
  post: <T>(url: string, body?: any, options?: RequestInit) => 
    apiFetch<T>(url, { 
      ...options, 
      method: 'POST', 
      headers: { 'Content-Type': 'application/json', ...options?.headers },
      body: body !== undefined ? JSON.stringify(body) : undefined 
    }),
  put: <T>(url: string, body?: any, options?: RequestInit) => 
    apiFetch<T>(url, { 
      ...options, 
      method: 'PUT', 
      headers: { 'Content-Type': 'application/json', ...options?.headers },
      body: body !== undefined ? JSON.stringify(body) : undefined 
    }),
  delete: <T>(url: string, options?: RequestInit) => apiFetch<T>(url, { ...options, method: 'DELETE' }),
}
