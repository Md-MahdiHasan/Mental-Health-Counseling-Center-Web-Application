import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Avatar, Logo } from './ui';
import NotificationBell from './NotificationBell';
import api from '../utils/api';
import { signOut } from '../redux/user/userSlice';

const I = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  cal: 'M7 3v3m10-3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  card: 'M3 7h18v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v3H3z',
  chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 10a7 7 0 0 1 14 0m1-10a3 3 0 1 0 0-6m2 16a6 6 0 0 0-3-5',
  file: 'M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm7 0v5h5M9 13h6m-6 4h6',
  star: 'M12 3l2.7 5.6 6.3.9-4.5 4.4 1 6.1L12 17l-5.5 3 1-6.1L3 9.5l6.3-.9z',
  clock: 'M12 7v5l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm9 3-4.3-4.3',
};
const Icon = ({ d }) => <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

const MENUS = {
  patient: [
    { to: '/patient', label: 'Overview', icon: I.home, end: true },
    { to: '/counselors', label: 'Book a session', icon: I.search },
    { to: '/patient/appointments', label: 'My appointments', icon: I.cal },
    { to: '/patient/records', label: 'My visit history', icon: I.file },
    { to: '/patient/payments', label: 'Payments', icon: I.card },
    { to: '/patient/messages', label: 'Messages', icon: I.chat },
    { to: '/patient/profile', label: 'Profile & security', icon: I.user },
  ],
  counselor: [
    { to: '/counselor', label: 'Overview', icon: I.home, end: true },
    { to: '/counselor/appointments', label: 'Appointments', icon: I.cal },
    { to: '/counselor/patients', label: 'Patient records', icon: I.file },
    { to: '/counselor/schedule', label: 'My schedule', icon: I.clock },
    { to: '/counselor/messages', label: 'Messages', icon: I.chat },
    { to: '/counselor/feedback', label: 'Feedback', icon: I.star },
    { to: '/counselor/profile', label: 'Profile & security', icon: I.user },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: I.home, end: true },
    { to: '/admin/appointments', label: 'Appointments', icon: I.cal },
    { to: '/admin/counselors', label: 'Counselors', icon: I.users },
    { to: '/admin/patients', label: 'Patients', icon: I.user },
    { to: '/admin/payments', label: 'Payments', icon: I.card },
    { to: '/admin/feedback', label: 'Feedback', icon: I.star },
    { to: '/admin/admins', label: 'Administrators', icon: I.shield },
    { to: '/admin/profile', label: 'Profile & security', icon: I.user },
  ],
};
const ROLE_LABEL = { patient: 'Patient', counselor: 'Counselor', admin: 'Administrator' };

export default function DashboardLayout() {
  const { currentUser } = useSelector((s) => s.user);
  const [open, setOpen] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const role = currentUser.roleName;

  const logout = async () => {
    await api.post('/auth/signout').catch(() => {});
    dispatch(signOut());
    navigate('/sign-in');
  };

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 p-3" aria-label={`${ROLE_LABEL[role]} menu`}>
      {MENUS[role].map((m) => (
        <NavLink key={m.to} to={m.to} end={m.end} onClick={() => setOpen(false)}
          className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
          <Icon d={m.icon} />{m.label}
        </NavLink>
      ))}
      <button type="button" onClick={logout} className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700">
        <Icon d="M15 17l5-5-5-5m5 5H9m3 9H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h7" />Sign out
      </button>
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      <a href="#main" className="skip-link">Skip to content</a>
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <Link to="/" className="border-b border-slate-100 px-5 py-4"><Logo /></Link>
        {nav}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <aside className="relative flex w-64 flex-col bg-white">
            <div className="border-b border-slate-100 px-5 py-4"><Logo /></div>
            {nav}
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
          <button type="button" className="btn-ghost lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
          <p className="hidden text-sm text-slate-500 sm:block">{ROLE_LABEL[role]} portal</p>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <Link to={`/${role}/profile`} className="flex items-center gap-2">
              <Avatar src={currentUser.image} name={currentUser.name} size={34} />
              <span className="hidden text-sm font-medium sm:block">{currentUser.name}</span>
            </Link>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
