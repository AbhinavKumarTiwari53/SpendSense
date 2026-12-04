import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UiIcon } from './UiIcon';

const links = [
  { to: '/', icon: 'home', label: 'Dashboard', end: true },
  { to: '/ledger', icon: 'book', label: 'Ledger' },
  { to: '/categories', icon: 'tag', label: 'Categories' },
  { to: '/people', icon: 'users', label: 'People' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <UiIcon name="wallet" /> SpendSense
      </div>
      <nav className="sidebar-nav">
        {links.map(l => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <span className="icon"><UiIcon name={l.icon} /></span>
            {l.label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="sidebar-user">
          {user?.displayName || user?.email}
        </div>
        <button className="sidebar-logout" onClick={handleLogout}>
          <UiIcon name="logOut" /> Sign out
        </button>
      </div>
    </aside>
  );
}
