import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Loader from './components/Loader';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import CreateIncident from './pages/CreateIncident';
import IncidentList from './pages/IncidentList';
import IncidentDetails from './pages/IncidentDetails';
import EngineerWorkspace from './pages/EngineerWorkspace';
import AdminPanel from './pages/AdminPanel';
import NotFound from './pages/NotFound';

const HOME = { employee: '/incidents', engineer: '/workspace', admin: '/admin' };

// "/" sends each role to its own starting page
function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Loader />;
  return <Navigate to={user ? HOME[user.role] : '/login'} replace />;
}

// Login and register pages are pointless when already logged in
function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loader />;
  return user ? <Navigate to={HOME[user.role]} replace /> : children;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />

          <Route path="/incidents" element={
            <ProtectedRoute roles={['employee', 'admin']}><IncidentList /></ProtectedRoute>
          } />
          <Route path="/incidents/new" element={
            <ProtectedRoute roles={['employee']}><CreateIncident /></ProtectedRoute>
          } />
          <Route path="/incidents/:id" element={
            <ProtectedRoute><IncidentDetails /></ProtectedRoute>
          } />
          <Route path="/workspace" element={
            <ProtectedRoute roles={['engineer']}><EngineerWorkspace /></ProtectedRoute>
          } />
          <Route path="/admin" element={
            <ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>
          } />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}
