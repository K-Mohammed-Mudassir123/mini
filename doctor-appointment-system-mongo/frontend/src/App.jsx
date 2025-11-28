import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import axios from 'axios';

// Import pages
import DoctorSignup from './pages/DoctorSignup';
import DoctorProfile from './pages/DoctorProfile';
import DoctorList from './pages/DoctorList';
import BookAppointment from './pages/BookAppointment';
import AdminQueue from './pages/AdminQueue';
import Login from './pages/Login';
import Register from './pages/Register';
import DoctorAvailabilityManager from './pages/DoctorAvailabilityManager';
import AppointmentsList from './pages/AppointmentsList';
import AppointmentHistory from './pages/AppointmentHistory';
import QRScanner from './pages/QRScanner';
import DoctorHome from './pages/DoctorHome';
import DoctorAppointmentGrid from './pages/DoctorAppointmentGrid';
import BottomNav from './components/BottomNav';
import DoctorBottomNav from './components/DoctorBottomNav';

// Set base URL for axios

const apiUrl = import.meta.env.VITE_API_URL;
if (apiUrl) {
  // Remove /api suffix if present to avoid double /api in requests
  axios.defaults.baseURL = apiUrl.endsWith('/api') ? apiUrl.slice(0, -4) : apiUrl;
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if user is logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // Verify token and get user data
      axios.get('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(response => {
          setUser(response.data.user);
          setLoading(false);
        })
        .catch(() => {
          localStorage.removeItem('token');
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  // Login function
  const handleLogin = (token, userData) => {
    localStorage.setItem('token', token);
    setUser(userData);
  };

  // Logout function
  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  // Protected route component
  const ProtectedRoute = ({ children, allowedRoles }) => {
    if (loading) return <div>Loading...</div>;

    if (!user) {
      return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return <Navigate to="/" replace />;
    }

    return children;
  };

  // Navigation component
  const Navigation = () => (
    <nav className="bg-blue-600 text-white p-4">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="text-xl font-bold">Doctor Appointment System</Link>
        <div className="space-x-4">
          {user ? (
            <>
              {user.role === 'patient' && (
                <Link to="/doctors" className="hover:underline">Doctors</Link>
              )}
              {user.role === 'patient' && (
                <Link to="/qr-scanner" className="hover:underline">Scan QR Code</Link>
              )}
              {user.role === 'patient' && (
                <Link to="/appointments" className="hover:underline">My Appointments</Link>
              )}
              {user.role === 'admin' && (
                <Link to="/admin/queue" className="hover:underline">Admin Queue</Link>
              )}
              <button onClick={handleLogout} className="bg-white text-blue-600 px-3 py-1 rounded">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:underline">Login</Link>
              <Link to="/register" className="hover:underline">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );

  if (loading) {
    return <div className="flex justify-center items-center h-screen">Loading...</div>;
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <main className="container mx-auto p-4">
          <Routes>
            <Route path="/" element={
              <div className="text-center py-10">
                <h1 className="text-3xl font-bold text-blue-600 mb-4">Welcome to Doctor Appointment System</h1>
                <p className="text-gray-600">Book appointments with verified doctors</p>
              </div>
            } />
            <Route path="/login" element={<Login onLogin={handleLogin} />} />
            <Route path="/register" element={<Register onLogin={handleLogin} />} />
            <Route path="/doctor-home" element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <DoctorHome />
              </ProtectedRoute>
            } />
            <Route path="/doctors" element={
              <ProtectedRoute>
                <DoctorList />
              </ProtectedRoute>
            } />
            <Route path="/doctors/signup" element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <DoctorSignup />
              </ProtectedRoute>
            } />
            <Route path="/availability" element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <DoctorAvailabilityManager doctorId={user?.associated_id} />
              </ProtectedRoute>
            } />
            <Route path="/appointments" element={
              <ProtectedRoute allowedRoles={['doctor', 'patient']}>
                {user?.role === 'doctor' ? (
                  <DoctorAppointmentGrid />
                ) : (
                  <AppointmentsList
                    userRole={user?.role}
                    userId={user?.associated_id}
                  />
                )}
              </ProtectedRoute>
            } />
            <Route path="/history" element={
              <ProtectedRoute allowedRoles={['patient', 'doctor']}>
                <AppointmentHistory
                  userRole={user?.role}
                  userId={user?.associated_id}
                />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <DoctorProfile />
              </ProtectedRoute>
            } />
            <Route path="/appointments/book/:doctorId" element={
              <ProtectedRoute allowedRoles={['patient']}>
                <BookAppointment />
              </ProtectedRoute>
            } />
            <Route path="/admin/queue" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminQueue />
              </ProtectedRoute>
            } />
            <Route path="/qr-scanner" element={
              <ProtectedRoute allowedRoles={['patient']}>
                <QRScanner />
              </ProtectedRoute>
            } />
          </Routes>
        </main>
        {/* Show bottom navigation based on user role */}
        {user && user.role === 'patient' && <BottomNav />}
        {user && user.role === 'doctor' && <DoctorBottomNav />}
      </div>
    </Router>
  );
}

export default App;