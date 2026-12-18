import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout/Layout';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import Dashboard from './pages/Dashboard/Dashboard';
import Projects from './pages/Projects/Projects';
import ProjectDetail from './pages/Projects/ProjectDetail';
import Designer from './pages/Designer/DesignerPage';
import Plants from './pages/Plants/Plants';
import Estimator from './pages/Estimator/Estimator';
import Profile from './pages/Profile/Profile';
import Maintenance from './pages/Maintenance/Maintenance';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="plants" element={<Plants />} />
        <Route path="estimator/:id" element={<Estimator />} />
        <Route path="profile" element={<Profile />} />
        <Route path="maintenance" element={<Maintenance />} />
      </Route>
      <Route
        path="/designer/:id"
        element={
          <ProtectedRoute>
            <Designer />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
