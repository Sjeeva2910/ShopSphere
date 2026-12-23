import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, Load, money, useApp } from './lib';

export function Cart() {
  const { notify } = useApp(), [busy, setBusy] = useState(false);
  return <><h2>Shopping cart</h2><Load path="/cart">{({ items, total }, reload) => {
    const change = async (id, method, body) => {
      setBusy(true);
      try { await api('/cart/' + id, method, body); notify('Cart updated'); } catch (e) { notify(e.message); }
      reload(); setBusy(false);
    };
    if (!items.length) return <p>Your cart is empty. <Link to="/products">Start shopping</Link></p>;
    return <>{items.map(i => <div className="line" key={i.product_id}><span>{i.name}</span>
      <button aria-label="Decrease" disabled={busy || i.quantity < 2} onClick={() => change(i.product_id, 'PUT', { quantity: i.quantity - 1 })}>−</button>{i.quantity}
      <button aria-label="Increase" disabled={busy || i.quantity >= i.stock} onClick={() => change(i.product_id, 'PUT', { quantity: i.quantity + 1 })}>+</button>
      <b>{money(i.subtotal)}</b><button disabled={busy} onClick={() => change(i.product_id, 'DELETE')}>Remove</button></div>)}
      <h3>Total: {money(total)}</h3><Link className="button" to="/checkout">Checkout</Link></>;
  }}</Load></>;
}
export function Checkout() {
  const go = useNavigate(), { notify, user } = useApp(), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { const o = await api('/orders', 'POST', Object.fromEntries(new FormData(e.target))); notify('Order placed'); go('/orders/' + o.id); }
    catch (x) { setError(x.message); setBusy(false); }
  }
  return <Load path="/cart">{({ items, total }) => !items.length ? <p>Your cart is empty.</p> : <form onSubmit={submit}>
    <h2>Checkout</h2>{items.map(i => <p key={i.product_id}>{i.name} × {i.quantity}: {money(i.subtotal)}</p>)}<h3>Total: {money(total)} (Cash on Delivery)</h3>
    <input name="customer_name" placeholder="Name" defaultValue={user.name} required maxLength="100" />
    <textarea name="address" placeholder="Delivery address" required maxLength="500" />
    <input name="phone" placeholder="10-digit phone" required pattern="\d{10}" />
    {error && <p className="error">{error}</p>}<button disabled={busy}>Place order</button></form>}</Load>;
}
export const Orders = () => <><h2>My orders</h2><Load path="/orders">{d => d.length ? d.map(o =>
  <Link className="line" key={o.id} to={'/orders/' + o.id}><span>Order #{o.id}</span><span>{new Date(o.created_at).toLocaleDateString()}</span><span>{o.status}</span><b>{money(o.total)}</b></Link>)
  : <p>No orders yet.</p>}</Load></>;
export function Order() {
  const { id } = useParams();
  return <Load path={'/orders/' + id}>{(o, reload) => <><h2>Order #{o.id}</h2><p>Status: <b>{o.status}</b> <button onClick={reload}>Refresh</button></p>
    <p>{o.customer_name}, {o.address}, {o.phone}</p>{o.items.map(i => <div className="line" key={i.id}><span>{i.product_name} × {i.quantity}</span><b>{money(i.price * i.quantity)}</b></div>)}
    <h3>Total: {money(o.total)}</h3></>}</Load>;
}
export function Profile() {
  const { user, logout } = useApp();
  return <><h2>My profile</h2><p>{user.name}</p><p>{user.email}</p><p>Role: {user.role}</p><button onClick={logout}>Logout</button></>;
}
