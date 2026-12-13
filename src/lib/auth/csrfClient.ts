/**
 * Client-side CSRF Token resolver with multi-layer fallback:
 * 1. Read 'nexilanka_admin_csrf' from document.cookie
 * 2. Fallback to querying '/api/admin/auth/me' if cookie is absent
 */
export async function getClientCsrfToken(): Promise<string> {
  if (typeof document !== 'undefined') {
    const cookies = document.cookie.split(';');
    const csrfCookie = cookies.find((c) => c.trim().startsWith('nexilanka_admin_csrf='));
    if (csrfCookie) {
      const val = csrfCookie.split('=')[1]?.trim();
      if (val) return val;
    }
  }

  try {
    const res = await fetch('/api/admin/auth/me');
    if (res.ok) {
      const data = await res.json();
      if (data?.csrfToken) {
        return data.csrfToken;
      }
    }
  } catch {
    // Non-fatal, fallback to empty string
  }

  return '';
}
