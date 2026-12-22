import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { Layout, ProtectedRoute } from "./components/layout/Layout.jsx";

import Login     from "./components/pages/Login.jsx";
import Dashboard from "./components/pages/Dashboard.jsx";
import Orders    from "./components/pages/Orders.jsx";
import Leads     from "./components/pages/Leads.jsx";
import Projects  from "./components/pages/Projects.jsx";
import Settings  from "./components/pages/Settings.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index            element={<Dashboard />} />
            <Route path="orders"    element={<Orders />} />
            <Route path="leads"     element={<Leads />} />
            <Route path="projects"  element={<Projects />} />
            <Route path="settings"  element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
