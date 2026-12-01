import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, NavLink } from 'react-router-dom';
import { Logo, Avatar } from './ui';
import { roleHome } from '../utils/format';

const links = [
  { to: '/', label: 'Home' },
  { to: '/counselors', label: 'Find a Counselor' },
  { to: '/about', label: 'About' },
];

export default function Navbar() {
  const { currentUser } = useSelector((s) => s.user);
  const [open, setOpen] = useState(false);
  const cls = ({ isActive }) => `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900'}`;
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <a href="#main" className="skip-link">Skip to content</a>
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3" aria-label="Main">
        <Link to="/" aria-label="Serenade Space home"><Logo /></Link>
        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => <NavLink key={l.to} to={l.to} end className={cls}>{l.label}</NavLink>)}
        </div>
        <div className="hidden items-center gap-2 md:flex">
          {currentUser ? (
            <Link to={roleHome(currentUser.roleName)} className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 hover:bg-slate-50">
              <Avatar src={currentUser.image} name={currentUser.name} size={30} />
              <span className="text-sm font-medium">My dashboard</span>
            </Link>
          ) : (
            <>
              <Link to="/sign-in" className="btn-ghost">Sign in</Link>
              <Link to="/sign-up" className="btn-primary">Get started</Link>
            </>
          )}
        </div>
        <button type="button" className="btn-ghost md:hidden" aria-expanded={open} aria-label="Toggle menu" onClick={() => setOpen(!open)}>☰</button>
      </nav>
      {open && (
        <div className="border-t border-slate-100 px-4 pb-4 md:hidden">
          {links.map((l) => <NavLink key={l.to} to={l.to} end className={(p) => `block ${cls(p)}`} onClick={() => setOpen(false)}>{l.label}</NavLink>)}
          {currentUser
            ? <Link to={roleHome(currentUser.roleName)} className="btn-primary mt-2 w-full" onClick={() => setOpen(false)}>My dashboard</Link>
            : <div className="mt-2 flex gap-2"><Link to="/sign-in" className="btn-secondary flex-1" onClick={() => setOpen(false)}>Sign in</Link><Link to="/sign-up" className="btn-primary flex-1" onClick={() => setOpen(false)}>Get started</Link></div>}
        </div>
      )}
    </header>
  );
}
