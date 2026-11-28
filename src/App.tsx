import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AuditorDashboardPage } from "./pages/AuditorDashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { ShuttleStatusPage } from "./pages/ShuttleStatusPage";
import { UserAdminPage } from "./pages/UserAdminPage";
import { WarehouseMapPage } from "./pages/WarehouseMapPage";
import type { UserRole } from "./types";

const RequireAuth: React.FC<{ children: React.ReactElement }> = ({
  children,
}) => {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="page-loading">Restoring session...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const RequireRole: React.FC<{
  roles: UserRole[];
  children: React.ReactElement;
}> = ({ roles, children }) => {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
};

const LoginRoute: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="page-loading">Loading...</div>;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <LoginPage />;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <Layout />
              </RequireAuth>
            }
          >
            <Route index element={<WarehouseMapPage />} />
            <Route path="shuttle" element={<ShuttleStatusPage />} />
            <Route
              path="auditor"
              element={
                <RequireRole roles={["AUDITOR", "ADMIN"]}>
                  <AuditorDashboardPage />
                </RequireRole>
              }
            />
            <Route
              path="admin/users"
              element={
                <RequireRole roles={["ADMIN"]}>
                  <UserAdminPage />
                </RequireRole>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
