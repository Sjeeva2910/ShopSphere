import { createContext, useContext, useEffect, useState } from 'react';
export const App = createContext();
export const useApp = () => useContext(App);
export const money = n => '₹' + Number(n).toFixed(2);

export async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('token');
  const r = await fetch('/api' + path, { method, body: body instanceof FormData ? body : body && JSON.stringify(body),
    headers: { ...(!(body instanceof FormData) && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) } });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && token) { localStorage.removeItem('token'); location.assign('/login'); }
  if (!r.ok) throw new Error(data.message || 'Cannot reach the server');
  return data;
}
export function Load({ path, children }) {
  const [state, set] = useState({}), [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    api(path).then(data => live && set({ path, data }), e => live && set({ path, error: e.message }));
    return () => { live = false; };
  }, [path, n]);
  if (state.path !== path) return <p>Loading…</p>;
  if (state.error) return <p className="error">{state.error}</p>;
  return children(state.data, () => setN(n + 1));
}
