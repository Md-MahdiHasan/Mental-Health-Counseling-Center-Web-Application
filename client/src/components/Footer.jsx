import { Link } from 'react-router-dom';
import { Logo } from './ui';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-slate-500">A serene mind is just a conversation away. One place for patients, counselors and the center team.</p>
        </div>
        <div>
          <p className="font-semibold text-slate-700">Explore</p>
          <ul className="mt-2 space-y-1 text-sm text-slate-500">
            <li><Link to="/counselors" className="hover:text-brand-700">Find a counselor</Link></li>
            <li><Link to="/counselor-apply" className="hover:text-brand-700">Join as a counselor</Link></li>
            <li><Link to="/about" className="hover:text-brand-700">About the center</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-slate-700">In crisis?</p>
          <p className="mt-2 text-sm text-slate-500">If you are in immediate danger, call <strong>999</strong> (Bangladesh national emergency) or go to the nearest hospital. Kaan Pete Roi emotional support: <strong>09612-119911</strong>.</p>
        </div>
      </div>
      <p className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">© {new Date().getFullYear()} Serenade Space · CSE299 Junior Project</p>
    </footer>
  );
}
