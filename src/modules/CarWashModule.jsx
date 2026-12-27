import React from "react";
import { Route } from "react-router-dom";
import ModuleRoute from "../routes/ModuleRoute";
import { PERMISSIONS } from "../utils/access";
import Dashboard from "../components/Dashboard";
import VehicleForm from "../components/VehicleForm";
import VehicleList from "../components/VehicleList";
import CashFlowForm from "../components/CashFlowForm";
import CashFlowList from "../components/CashFlowList";
import ReportForm from "../components/ReportForm";
import ReportList from "../components/ReportList";
import WashEntry from "../components/WashEntry";
import Receipt from "../components/Receipt";
import DailySummary from "../components/DailySummary";
import DailyClosing from "../components/DailyClosing";
import History from "../components/History";

// Car Wash module routes - isolated per tenant with activeModule 'carwash' or 'both'.
export const carwashRoutes = [
  <Route key="/dashboard" path="/dashboard" element={<ModuleRoute permission={PERMISSIONS.DASHBOARD_VIEW} module="carwash"><Dashboard /></ModuleRoute>} />,
  <Route key="/wash" path="/wash" element={<ModuleRoute permission={PERMISSIONS.WASH_USE} module="carwash"><WashEntry /></ModuleRoute>} />,
  <Route key="/summary" path="/summary" element={<ModuleRoute permission={PERMISSIONS.DASHBOARD_VIEW} module="carwash"><DailySummary /></ModuleRoute>} />,
  <Route key="/closing" path="/closing" element={<ModuleRoute permission={PERMISSIONS.CASHFLOW_VIEW} module="carwash"><DailyClosing /></ModuleRoute>} />,
  <Route key="/receipt" path="/receipt/:id" element={<ModuleRoute permission={PERMISSIONS.RECEIPTS_VIEW} module="carwash"><Receipt /></ModuleRoute>} />,
  <Route key="/vehicles" path="/vehicles" element={<ModuleRoute permission={PERMISSIONS.VEHICLES_VIEW} module="carwash"><><VehicleForm /><hr /><VehicleList /></></ModuleRoute>} />,
  <Route key="/cashflow" path="/cashflow" element={<ModuleRoute permission={PERMISSIONS.CASHFLOW_VIEW} module="carwash"><><CashFlowForm /><hr /><CashFlowList /></></ModuleRoute>} />,
  <Route key="/reports" path="/reports" element={<ModuleRoute permission={PERMISSIONS.REPORTS_VIEW} module="carwash"><><ReportForm /><hr /><ReportList /></></ModuleRoute>} />,
  <Route key="/history" path="/history" element={<ModuleRoute permission={PERMISSIONS.REPORTS_VIEW} module="carwash"><History /></ModuleRoute>} />,
];
