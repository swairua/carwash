import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { StorageProvider } from "./contexts/StorageContext";
import PrivateRoute from "./routes/privateRoute";
import LoginForm from "./components/LoginForm";
import Dashboard from "./components/Dashboard";
import VehicleForm from "./components/VehicleForm";
import VehicleList from "./components/VehicleList";
import CashFlowForm from "./components/CashFlowForm";
import CashFlowList from "./components/CashFlowList";
import ReportForm from "./components/ReportForm";
import ReportList from "./components/ReportList";

function App() {
  return (
    <>
      <AuthProvider>
        <StorageProvider>
          <Router>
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
              path="/vehicles"
              element={
                <PrivateRoute>
                  <VehicleForm />
                  <hr />
                  <VehicleList />
                </PrivateRoute>
              }
            />
            <Route
              path="/cashflow"
              element={
                <PrivateRoute>
                  <CashFlowForm />
                  <hr />
                  <CashFlowList />
                </PrivateRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <PrivateRoute>
                  <ReportForm />
                  <hr />
                  <ReportList />
                </PrivateRoute>
              }
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Router>
        </StorageProvider>
      </AuthProvider>
    </>
  );
}

export default App;