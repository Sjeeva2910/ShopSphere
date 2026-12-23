import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { App, api, useApp } from './lib';
import { Home, Products, Details, Login, Register } from './shop';
import { Cart, Checkout, Orders, Order, Profile } from './account';
import { Dashboard, AdminProducts, AdminCategories, AdminOrders, AdminUsers } from './admin';
import './style.css';

function Private({ children }) {
  const { user } = useApp(), from = useLocation().pathname;
  return user ? children : <Navigate to="/login" state={{ from }} replace />;
}
const PAGES = [['', 'Dashboard', Dashboard], ['/products', 'Manage products', AdminProducts], ['/categories', 'Categories', AdminCategories],
  ['/orders', 'Manage orders', AdminOrders], ['/users', 'Users', AdminUsers]];
function Root() {
  const [user, setUser] = useState(), [note, setNote] = useState('');
  useEffect(() => { localStorage.getItem('token') ? api('/auth/me').then(setUser, () => setUser(null)) : setUser(null); }, []);
  const notify = m => { setNote(m); setTimeout(() => setNote(''), 3000); };
  const login = d => { localStorage.setItem('token', d.token); setUser(d.user); };
  const logout = () => { localStorage.removeItem('token'); setUser(null); };
  if (user === undefined) return <p>Loading…</p>;
  const guard = el => <Private>{el}</Private>;
  return (
    <App.Provider value={{ user, login, logout, notify }}>
      <BrowserRouter>
        <nav><Link to="/" className="brand">ShopSphere</Link><Link to="/products">Products</Link>
          {user ? <><Link to="/cart">Cart</Link><Link to="/orders">My Orders</Link><Link to="/profile">{user.name}</Link>
            {user.role === 'admin' && PAGES.map(([p, label]) => <Link key={p} to={'/admin' + p}>{label}</Link>)}</>
            : <><Link to="/login">Login</Link><Link to="/register">Register</Link></>}</nav>
        {note && <div className="toast" role="status">{note}</div>}
        <main><Routes>
          <Route path="/" element={<Home />} /><Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<Details />} />
          <Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} />
          <Route path="/cart" element={guard(<Cart />)} /><Route path="/checkout" element={guard(<Checkout />)} />
          <Route path="/orders" element={guard(<Orders />)} /><Route path="/orders/:id" element={guard(<Order />)} />
          <Route path="/profile" element={guard(<Profile />)} />
          {PAGES.map(([p, , Page]) => <Route key={p} path={'/admin' + p}
            element={guard(user?.role === 'admin' ? <Page /> : <h2>Admins only</h2>)} />)}
          <Route path="*" element={<h2>Page not found</h2>} />
        </Routes></main>
      </BrowserRouter>
    </App.Provider>
  );
}
createRoot(document.getElementById('root')).render(<Root />);
