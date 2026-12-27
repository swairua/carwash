import React from "react";
import { Route } from "react-router-dom";
import ModuleRoute from "../routes/ModuleRoute";
import { PERMISSIONS } from "../utils/access";
import CarpetBook from "../components/CarpetBook";
import CarpetMy from "../components/CarpetMy";
import CarpetJobs from "../components/CarpetJobs";
import CarpetSettings from "../components/CarpetSettings";
import CarpetInbox from "../components/CarpetInbox";
import CarpetNotifications from "../components/CarpetNotifications";

// Carpet Cleaning module routes - isolated per tenant with activeModule 'carpet' or 'both'.
export const carpetRoutes = [
  <Route key="/carpet/book" path="/carpet/book" element={<ModuleRoute permission={PERMISSIONS.CARPET_CREATE} module="carpet"><CarpetBook /></ModuleRoute>} />,
  <Route key="/carpet/my" path="/carpet/my" element={<ModuleRoute permission={PERMISSIONS.CARPET_VIEW} module="carpet"><CarpetMy /></ModuleRoute>} />,
  <Route key="/carpet/jobs" path="/carpet/jobs" element={<ModuleRoute permission={PERMISSIONS.CARPET_MANAGE} module="carpet"><CarpetJobs /></ModuleRoute>} />,
  <Route key="/carpet/settings" path="/carpet/settings" element={<ModuleRoute permission={PERMISSIONS.CARPET_SETTINGS} module="carpet"><CarpetSettings /></ModuleRoute>} />,
  <Route key="/carpet/inbox" path="/carpet/inbox" element={<ModuleRoute permission={PERMISSIONS.CARPET_VIEW} module="carpet"><CarpetInbox /></ModuleRoute>} />,
  <Route key="/carpet/notifications" path="/carpet/notifications" element={<ModuleRoute permission={PERMISSIONS.CARPET_NOTIFY} module="carpet"><CarpetNotifications /></ModuleRoute>} />,
];
