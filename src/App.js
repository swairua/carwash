import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { StorageProvider } from "./contexts/StorageContext";
import { ModuleProvider } from "./contexts/ModuleContext";
import ModuleRoute from "./routes/ModuleRoute";
import AdminRoute from "./routes/adminRoute";
import { PERMISSIONS } from "./utils/access";
import LoginForm from "./components/LoginForm";
import AdminDashboard from "./components/AdminDashboard";
import Logs from "./components/Logs";
import Tenants from "./components/Tenants";
import NavBar from "./components/NavBar";
import NotFound from "./components/NotFound";
import { carwashRoutes } from "./modules/CarWashModule";
import { carpetRoutes } from "./modules/CarpetModule";

function App() {
  const basename =
    process.env.PUBLIC_URL && process.env.PUBLIC_URL !== "."
      ? process.env.PUBLIC_URL
      : window.location.pathname.startsWith("/carwash")
      ? "/carwash"
      : "/";

  return (
    <AuthProvider>
      <StorageProvider>
        <ModuleProvider>
          <Router basename={basename}>
            <NavBar />
            <main className="app-content">
              <Routes>
                <Route path="/" element={<LoginForm />} />
                {carwashRoutes}
                {carpetRoutes}
                <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                <Route path="/logs" element={<ModuleRoute permission={PERMISSIONS.ADMIN_VIEW}><Logs /></ModuleRoute>} />
                <Route path="/tenants" element={<ModuleRoute permission={PERMISSIONS.TENANTS_MANAGE}><Tenants /></ModuleRoute>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
          </Router>
        </ModuleProvider>
      </StorageProvider>
    </AuthProvider>
  );
}

export default App;
