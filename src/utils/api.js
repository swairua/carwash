export const API_BASE = (process.env.REACT_APP_API_BASE || '').replace(/\/+$/, '');
export const hasApi = () => false;
export async function apiFetch() { throw new Error('Local API removed. Firebase only.'); }
