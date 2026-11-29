import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { StorageProvider } from "./contexts/StorageContext";
import PrivateRoute from "./routes/privateRoute";
import AdminRoute from "./routes/adminRoute";
import LoginForm from "./components/LoginForm";
import Dashboard from "./components/Dashboard";
import VehicleForm from "./components/VehicleForm";
import VehicleList from "./components/VehicleList";
import CashFlowForm from "./components/CashFlowForm";
import CashFlowList from "./components/CashFlowList";
import ReportForm from "./components/ReportForm";
import ReportList from "./components/ReportList";
import AdminDashboard from "./components/AdminDashboard";
import WashEntry from "./components/WashEntry";
import Receipt from "./components/Receipt";
import DailySummary from "./components/DailySummary";
import DailyClosing from "./components/DailyClosing";
import CloudData from "./components/CloudData";
import NavBar from "./components/NavBar";
import NotFound from "./components/NotFound";

function App() {
  // Render SPA redirect fix: rewrites unknown paths to /index.html for React Router
  return (
    <AuthProvider>
      <StorageProvider>
        <Router>
          <NavBar />
          <main className="app-content">
          <Routes>
            <Route path="/" element={<LoginForm />} />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/wash"
              element={
                <PrivateRoute>
                  <WashEntry />
                </PrivateRoute>
              }
            />
            <Route
              path="/summary"
              element={
                <PrivateRoute>
                  <DailySummary />
                </PrivateRoute>
              }
            />
            <Route
              path="/closing"
              element={
                <PrivateRoute>
                  <DailyClosing />
                </PrivateRoute>
              }
            />
            <Route
              path="/cloud"
              element={
                <PrivateRoute>
                  <CloudData />
                </PrivateRoute>
              }
            />
            <Route
              path="/receipt/:id"
              element={
                <PrivateRoute>
                  <Receipt />
                </PrivateRoute>
              }
            />
            <Route
              path="/vehicles"
              element={
                <PrivateRoute>
                  <>
                    <VehicleForm />
                    <hr />
                    <VehicleList />
                  </>
                </PrivateRoute>
              }
            />
            <Route
              path="/cashflow"
              element={
                <PrivateRoute>
                  <>
                    <CashFlowForm />
                    <hr />
                    <CashFlowList />
                  </>
                </PrivateRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <PrivateRoute>
                  <>
                    <ReportForm />
                    <hr />
                    <ReportList />
                  </>
                </PrivateRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </main>
        </Router>
      </StorageProvider>
    </AuthProvider>
  );
}

export default App;
