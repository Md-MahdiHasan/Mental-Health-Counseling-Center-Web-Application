export default function About() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-3xl font-bold">About Serenade Space</h1>
      <p className="mt-4 text-slate-600">Many mental health centers still rely on disjointed systems for patient management, appointment scheduling and record keeping. Patients wait too long for appointments and have little contact with their counselor between sessions; counselors struggle to keep records and schedules in order; and administrators manage everything in spreadsheets.</p>
      <p className="mt-4 text-slate-600">Serenade Space brings patients, counselors and administrators onto one secure platform. It centralizes patient management, automates appointment requests and approvals, and keeps visit records and payments in one place, with role-based access so that sensitive information is only seen by the people who need it.</p>
      <h2 className="mt-10 text-xl font-semibold">Privacy and security</h2>
      <ul className="mt-3 list-disc space-y-2 pl-6 text-slate-600">
        <li>Passwords are hashed with bcrypt; sessions use HTTP-only cookies.</li>
        <li>Clinical session notes and patient history are encrypted in the database (AES-256-GCM).</li>
        <li>Role-based access control: counselors only see their own patients, and administrators see administrative data, not clinical notes.</li>
        <li>Optional two-factor authentication with a one-time email code.</li>
        <li>Card numbers are never stored; only the last four digits are kept for your receipt.</li>
      </ul>
      <h2 className="mt-10 text-xl font-semibold">The team</h2>
      <p className="mt-3 text-slate-600">Built as a CSE299 Junior Project by Al-Amin Rabbi, Md Mahdi Hasan and Karima Akter Kanu, supervised by Ms. Silvia Ahmed (SvA).</p>
    </div>
  );
}
