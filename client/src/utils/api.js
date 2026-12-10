export function resolveApiBaseUrl() {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/$/, '');
  }
  if (typeof window !== 'undefined') {
    const { protocol, hostname } = window.location;
    if ((hostname === 'localhost' || hostname === '127.0.0.1') && protocol === 'http:') {
      return 'http://localhost:5000';
    }
    // Same-origin over HTTPS or LAN host (proxied by Vite / reverse proxy)
    return '';
  }
  return 'http://localhost:5000';
}

export const API_BASE_URL = resolveApiBaseUrl();

export function getAuthToken(reduxToken) {
  return reduxToken || localStorage.getItem('eventflow_token') || '';
}

export function getAuthConfig(reduxToken) {
  const token = getAuthToken(reduxToken);
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
}
