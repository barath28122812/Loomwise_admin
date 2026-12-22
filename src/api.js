import { isMockApiPath, mockApiFetch } from './services/mockApi';

export async function apiFetch(path, options = {}) {
  if (import.meta.env.VITE_USE_MOCK === 'true' && isMockApiPath(path)) {
    return mockApiFetch(path, options);
  }

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  if (res.status === 401) {
    window.dispatchEvent(new CustomEvent('loomwise:unauthorized'));
  }

  return res;
}
