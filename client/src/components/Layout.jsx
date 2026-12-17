import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';

export default function Layout() {
  const { user, signOut } = useAuth();
  const [error, setError] = useState('');

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      setError('Could not sign out. Try again.');
    }
  };

  return (
    <>
      <header className="topbar">
        <NavLink to="/" className="brand">
          StockRoom
        </NavLink>
        <nav aria-label="Main">
          <NavLink to="/" end>
            Overview
          </NavLink>
          <NavLink to="/products">Products</NavLink>
        </nav>
        <div className="account">
          <span className="account-name">{user.name}</span>
          <button type="button" className="button-link" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </header>
      <main>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <Outlet />
      </main>
    </>
  );
}
