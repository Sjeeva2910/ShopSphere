import { useState } from 'react';
import { Link, useNavigate, useParams, useLocation, Navigate } from 'react-router-dom';
import { api, Load, money, useApp } from './lib';

const Grid = ({ items }) => items.length ? <div className="grid">{items.map(p =>
  <Link className="card" key={p.id} to={'/products/' + p.id}>
    {p.image_url && <img src={p.image_url} alt={p.name} />}
    <h3>{p.name}</h3><small>{p.category}</small><b>{money(p.price)}</b>
    <small>{p.stock ? p.stock + ' in stock' : 'Out of stock'}</small></Link>)}</div> : <p>No products found.</p>;

export const Home = () => <><header><h1>Shop smarter at ShopSphere</h1><p>Pay with cash on delivery.</p><Link className="button" to="/products">Browse products</Link></header>
  <h2>New arrivals</h2><Load path="/products">{d => <Grid items={d.slice(0, 4)} />}</Load></>;

export function Products() {
  const [q, set] = useState({ search: '', category: '', sort: '' });
  const field = k => ({ value: q[k], 'aria-label': k, onChange: e => set({ ...q, [k]: e.target.value }) });
  return <><h2>Products</h2><div className="row">
    <input placeholder="Search by name" {...field('search')} />
    <Load path="/categories">{cs => <select {...field('category')}><option value="">All categories</option>{cs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Load>
    <select {...field('sort')}><option value="">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select>
  </div><Load path={'/products?' + new URLSearchParams(q)}>{d => <Grid items={d} />}</Load></>;
}
export function Details() {
  const { id } = useParams(), { user, notify } = useApp(), go = useNavigate(), [busy, setBusy] = useState(false);
  async function add() {
    if (!user) return go('/login', { state: { from: '/products/' + id } });
    setBusy(true);
    try { await api('/cart', 'POST', { product_id: +id, quantity: 1 }); notify('Added to cart'); }
    catch (e) { notify(e.message); }
    setBusy(false);
  }
  return <Load path={'/products/' + id}>{p => <div className="details">
    {p.image_url && <img src={p.image_url} alt={p.name} />}
    <div><h2>{p.name}</h2><small>{p.category}</small><p>{p.description}</p><h3>{money(p.price)}</h3>
      <p>{p.stock ? p.stock + ' in stock' : 'Out of stock'}</p><button onClick={add} disabled={busy || !p.stock}>Add to cart</button></div></div>}</Load>;
}
function AuthForm({ register }) {
  const { user, login } = useApp(), from = useLocation().state?.from || '/', [error, setError] = useState(''), [busy, setBusy] = useState(false);
  if (user) return <Navigate to={from} replace />;
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { login(await api('/auth/' + (register ? 'register' : 'login'), 'POST', Object.fromEntries(new FormData(e.target)))); }
    catch (x) { setError(x.message); setBusy(false); }
  }
  return <form onSubmit={submit}><h2>{register ? 'Register' : 'Login'}</h2>
    {register && <input name="name" placeholder="Name" required maxLength="100" />}
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" placeholder="Password" required minLength={register ? 8 : 1} maxLength="72" />
    {error && <p className="error">{error}</p>}<button disabled={busy}>{busy ? 'Please wait…' : 'Submit'}</button></form>;
}
export const Login = () => <AuthForm key="l" />;
export const Register = () => <AuthForm key="r" register />;
