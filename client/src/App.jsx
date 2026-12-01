import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DashboardLayout from './components/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { setUnauthorizedHandler } from './utils/api';
import { signOut } from './redux/user/userSlice';

import Home from './pages/public/Home';
import About from './pages/public/About';
import Counselors from './pages/public/Counselors';
import CounselorDetail from './pages/public/CounselorDetail';
import SignIn from './pages/public/SignIn';
import SignUp from './pages/public/SignUp';
import CounselorApply from './pages/public/CounselorApply';
import ForgotPassword from './pages/public/ForgotPassword';
import NotFound from './pages/public/NotFound';

import PatientDashboard from './pages/patient/Dashboard';
import PatientAppointments from './pages/patient/Appointments';
import PatientPayments from './pages/patient/Payments';
import PatientRecords from './pages/patient/Records';

import CounselorDashboard from './pages/counselor/Dashboard';
import CounselorAppointments from './pages/counselor/Appointments';
import CounselorPatients from './pages/counselor/Patients';
import CounselorPatientDetail from './pages/counselor/PatientDetail';
import CounselorSchedule from './pages/counselor/Schedule';
import CounselorFeedback from './pages/counselor/Feedback';

import AdminDashboard from './pages/admin/Dashboard';
import AdminAppointments from './pages/admin/Appointments';
import AdminCounselors from './pages/admin/Counselors';
import AdminAddCounselor from './pages/admin/AddCounselor';
import AdminPatients from './pages/admin/Patients';
import AdminPayments from './pages/admin/Payments';
import AdminFeedback from './pages/admin/Feedback';
import AdminAdmins from './pages/admin/Admins';

import Messages from './pages/shared/Messages';
import Profile from './pages/shared/Profile';

const PublicLayout = () => (
  <div className="flex min-h-screen flex-col">
    <Navbar />
    <main id="main" className="flex-1"><Outlet /></main>
    <Footer />
  </div>
);

export default function App() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      dispatch(signOut());
      toast.info('Please sign in again.', { toastId: 'session' });
      navigate('/sign-in');
    });
  }, [dispatch, navigate]);

  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/counselors" element={<Counselors />} />
        <Route path="/counselors/:id" element={<CounselorDetail />} />
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/sign-up" element={<SignUp />} />
        <Route path="/counselor-apply" element={<CounselorApply />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route element={<ProtectedRoute role="patient" />}>
        <Route path="/patient" element={<DashboardLayout />}>
          <Route index element={<PatientDashboard />} />
          <Route path="appointments" element={<PatientAppointments />} />
          <Route path="records" element={<PatientRecords />} />
          <Route path="payments" element={<PatientPayments />} />
          <Route path="messages" element={<Messages />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="counselor" />}>
        <Route path="/counselor" element={<DashboardLayout />}>
          <Route index element={<CounselorDashboard />} />
          <Route path="appointments" element={<CounselorAppointments />} />
          <Route path="patients" element={<CounselorPatients />} />
          <Route path="patients/:id" element={<CounselorPatientDetail />} />
          <Route path="schedule" element={<CounselorSchedule />} />
          <Route path="messages" element={<Messages />} />
          <Route path="feedback" element={<CounselorFeedback />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="admin" />}>
        <Route path="/admin" element={<DashboardLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="appointments" element={<AdminAppointments />} />
          <Route path="counselors" element={<AdminCounselors />} />
          <Route path="counselors/new" element={<AdminAddCounselor />} />
          <Route path="patients" element={<AdminPatients />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="feedback" element={<AdminFeedback />} />
          <Route path="admins" element={<AdminAdmins />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>
    </Routes>
  );
}
