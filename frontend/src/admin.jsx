import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, Load, money, useApp } from './lib';

function useAct() {
  const { notify } = useApp();
  return async (work, done, after) => {
    try { await work(); notify(done); after?.(); } catch (e) { notify(e.message); }
  };
}
const Table = ({ heads, children }) => <div className="scroll"><table>
  <thead><tr>{heads.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;

export const Dashboard = () => <><h2>Dashboard</h2><Load path="/admin/stats">{s => <>
  <div className="grid">{[['Products', s.products], ['Users', s.users], ['Orders', s.orders], ['Revenue', money(s.revenue)]]
    .map(([k, v]) => <div className="card" key={k}><small>{k}</small><h3>{v}</h3></div>)}</div>
  <h3>Recent orders</h3>{s.recent.length ? s.recent.map(o => <Link className="line" key={o.id} to={'/orders/' + o.id}>
    <span>Order #{o.id}: {o.customer_name}</span><span>{o.status}</span><b>{money(o.total)}</b></Link>) : <p>No orders yet.</p>}
</>}</Load></>;

function ProductForm({ product, categories, done }) {
  const act = useAct(), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true);
    const form = e.target, data = new FormData(form);
    if (!form.image.files.length) data.delete('image');
    await act(() => api('/products' + (product.id ? '/' + product.id : ''), product.id ? 'PUT' : 'POST', data),
      'Product saved', () => { form.reset(); done(); });
    setBusy(false);
  }
  return <form onSubmit={submit}><h3>{product.id ? 'Edit product' : 'Add product'}</h3>
    <input name="name" aria-label="Name" placeholder="Name" defaultValue={product.name} required maxLength="150" />
    <textarea name="description" aria-label="Description" placeholder="Description" defaultValue={product.description} required maxLength="2000" />
    <input name="price" aria-label="Price" type="number" min="0.01" step="0.01" placeholder="Price" defaultValue={product.price} required />
    <input name="stock" aria-label="Stock" type="number" min="0" step="1" placeholder="Stock" defaultValue={product.stock} required />
    <select name="category_id" aria-label="Category" defaultValue={product.category_id} required>
      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    <input name="image" aria-label="Image" type="file" accept="image/jpeg,image/png,image/webp" />
    <button disabled={busy}>Save product</button></form>;
}
export function AdminProducts() {
  const [edit, setEdit] = useState({}), act = useAct();
  return <><h2>Manage products</h2><Load path="/categories">{cs => <Load path="/products">{(items, reload) => <>
    <ProductForm key={edit.id || 'new'} product={edit} categories={cs} done={() => { setEdit({}); reload(); }} />
    {edit.id && <button onClick={() => setEdit({})}>Cancel edit</button>}
    <Table heads={['Name', 'Price', 'Stock', 'Actions']}>{items.map(p => <tr key={p.id}><td>{p.name}</td><td>{money(p.price)}</td><td>{p.stock}</td>
      <td><button onClick={() => { setEdit(p); window.scrollTo(0, 0); }}>Edit</button> <button onClick={() =>
        window.confirm(`Delete ${p.name}?`) && act(() => api('/products/' + p.id, 'DELETE'), 'Product deleted', reload)}>Delete</button></td></tr>)}</Table>
  </>}</Load>}</Load></>;
}
export function AdminCategories() {
  const act = useAct();
  return <><h2>Manage categories</h2><Load path="/categories">{(cs, reload) => {
    const save = (e, id) => {
      e.preventDefault(); const form = e.target;
      act(() => api('/categories' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', { name: form.name.value }), 'Category saved', () => { form.reset(); reload(); });
    };
    return <><form className="row" onSubmit={e => save(e)}><input name="name" aria-label="New category" placeholder="New category" required maxLength="80" /><button>Add category</button></form>
      {cs.map(c => <form className="row" key={c.id} onSubmit={e => save(e, c.id)}>
        <input name="name" aria-label="Category name" defaultValue={c.name} required maxLength="80" /><button>Rename</button>
        <button type="button" onClick={() => window.confirm(`Delete ${c.name}?`) && act(() => api('/categories/' + c.id, 'DELETE'), 'Category deleted', reload)}>Delete</button></form>)}</>;
  }}</Load></>;
}
const NEXT = { Pending: ['Confirmed', 'Cancelled'], Confirmed: ['Shipped', 'Cancelled'], Shipped: ['Delivered'] };
export function AdminOrders() {
  const act = useAct();
  return <><h2>Manage orders</h2><Load path="/admin/orders">{(orders, reload) => <Table heads={['Order', 'Customer', 'Total', 'Status', 'Change to']}>
    {orders.map(o => <tr key={o.id}><td><Link to={'/orders/' + o.id}>#{o.id}</Link></td><td>{o.email}</td><td>{money(o.total)}</td><td>{o.status}</td>
      <td>{NEXT[o.status]?.map(s => <button key={s} onClick={() => act(() => api(`/admin/orders/${o.id}/status`, 'PUT', { status: s }), 'Status updated', reload)}>{s}</button>)}</td></tr>)}
  </Table>}</Load></>;
}
export const AdminUsers = () => <><h2>Users</h2><Load path="/admin/users">{users => <Table heads={['Name', 'Email', 'Role']}>
  {users.map(u => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td></tr>)}</Table>}</Load></>;
