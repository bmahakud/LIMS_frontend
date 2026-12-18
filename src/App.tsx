import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { IndustrialLayout } from './components/layout/IndustrialLayout';
import { IndustrialHome } from './pages/industrial/IndustrialHome';
import { LabPortalLogin } from './pages/industrial/LabPortalLogin';
import { LabDashboard } from './pages/LabDashboard';

import { SampleRegistryPage } from './pages/lims/SampleRegistryPage';
import { RegisterSamplePage } from './pages/lims/RegisterSamplePage';
import { SampleDetailPage } from './pages/lims/SampleDetailPage';
import { SampleReceiptPage } from './pages/lims/SampleReceiptPage';
import { TestChecklistPage } from './pages/lims/TestChecklistPage';
import { WorkOrdersPage } from './pages/lims/WorkOrdersPage';
import { ResultEntryPage } from './pages/lims/ResultEntryPage';
import { QAReviewPage } from './pages/lims/QAReviewPage';
import { VendorRegistryPage } from './pages/lims/VendorRegistryPage';
import { ProjectsMaterialsPage } from './pages/lims/ProjectsMaterialsPage';
import { ReportsListPage } from './pages/lims/ReportsListPage';
import { InstrumentCalibrationPage } from './pages/lims/InstrumentCalibrationPage';
import { UserManagementPage } from './pages/lims/UserManagementPage';
import { UserCreatePage } from './pages/lims/UserCreatePage';
import { UserDetailPage } from './pages/lims/UserDetailPage';
import { UserEditPage } from './pages/lims/UserEditPage';
import { VendorRegisterPage } from './pages/vendor/VendorRegisterPage';
import { VendorPortalPage } from './pages/vendor/VendorPortalPage';
import { VendorForgotPasswordPage, VendorResetPasswordPage } from './pages/vendor/VendorPasswordPages';
import { ToastHost, NextStepHost } from './components/common/Toast';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public LIMS Software Landing Page at Root */}
            <Route path="/" element={<IndustrialLayout />}>
              <Route index element={<IndustrialHome />} />
            </Route>
            <Route path="/concepts/industrial" element={<Navigate to="/" replace />} />

            {/* Dedicated Staff Login */}
            <Route path="/login" element={<LabPortalLogin />} />
            <Route path="/concepts/industrial/login" element={<Navigate to="/login" replace />} />

            {/* Vendor Supply Chain Portal Routes */}
            <Route path="/vendor/register" element={<VendorRegisterPage />} />
            <Route path="/vendor/portal" element={<VendorPortalPage />} />
            <Route path="/vendor/forgot-password" element={<VendorForgotPasswordPage />} />
            <Route path="/vendor/reset-password" element={<VendorResetPasswordPage />} />
            <Route path="/vendor/login" element={<Navigate to="/vendor/portal" replace />} />

            {/* Protected Phase 1 LIMS Application Routes */}
            <Route path="/lims/dashboard" element={<ProtectedRoute><LabDashboard /></ProtectedRoute>} />
            <Route path="/lims/samples" element={<ProtectedRoute><SampleRegistryPage /></ProtectedRoute>} />
            <Route path="/lims/samples/new" element={<ProtectedRoute><RegisterSamplePage /></ProtectedRoute>} />
            <Route path="/lims/samples/:id" element={<ProtectedRoute><SampleDetailPage /></ProtectedRoute>} />
            <Route path="/lims/receipt" element={<ProtectedRoute><SampleReceiptPage /></ProtectedRoute>} />
            <Route path="/lims/tests" element={<ProtectedRoute><TestChecklistPage /></ProtectedRoute>} />
            <Route path="/lims/work-orders" element={<ProtectedRoute><WorkOrdersPage /></ProtectedRoute>} />
            <Route path="/lims/results" element={<ProtectedRoute><ResultEntryPage /></ProtectedRoute>} />
            <Route path="/lims/qa-review" element={<ProtectedRoute><QAReviewPage /></ProtectedRoute>} />
            <Route path="/lims/vendors" element={<ProtectedRoute><VendorRegistryPage /></ProtectedRoute>} />
            <Route path="/lims/projects" element={<ProtectedRoute><ProjectsMaterialsPage /></ProtectedRoute>} />
            <Route path="/lims/reports" element={<ProtectedRoute><ReportsListPage /></ProtectedRoute>} />
            <Route path="/lims/instruments" element={<ProtectedRoute><InstrumentCalibrationPage /></ProtectedRoute>} />

            {/* Admin Personnel & RBAC Management */}
            <Route path="/lims/users" element={<Navigate to="/lims/admin/users" replace />} />
            <Route path="/lims/admin/users" element={<ProtectedRoute requireAdmin><UserManagementPage /></ProtectedRoute>} />
            <Route path="/lims/admin/users/new" element={<ProtectedRoute requireAdmin><UserCreatePage /></ProtectedRoute>} />
            <Route path="/lims/admin/users/:id" element={<ProtectedRoute requireAdmin><UserDetailPage /></ProtectedRoute>} />
            <Route path="/lims/admin/users/:id/edit" element={<ProtectedRoute requireAdmin><UserEditPage /></ProtectedRoute>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <NextStepHost />
        </BrowserRouter>
        <ToastHost />
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
