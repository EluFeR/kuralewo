import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "../components/layout/Layout";
import Dashboard from "../pages/Dashboard";
import Citizens from "../pages/Citizens";
import Collectors from "../pages/Collectors";
import Analytics from "../pages/Analytics";
import AdminLogin from "../pages/AdminLogin";
import AdminSignup from "../pages/AdminSignup";

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/signup" replace />} />
      <Route path="/signup" element={<AdminSignup />} />
      <Route path="/login" element={<AdminLogin />} />

      <Route
        path="/dashboard"
        element={
          <Layout>
            <Dashboard />
          </Layout>
        }
      />
      <Route
        path="/citizens"
        element={
          <Layout>
            <Citizens />
          </Layout>
        }
      />
      <Route
        path="/collectors"
        element={
          <Layout>
            <Collectors />
          </Layout>
        }
      />
      <Route
        path="/analytics"
        element={
          <Layout>
            <Analytics />
          </Layout>
        }
      />
    </Routes>
  );
}

export default AppRoutes;
