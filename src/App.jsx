import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import EmailVerification from './pages/EmailVerification';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import SubmitURL from './pages/SubmitURL';
import PendingApprovals from './pages/PendingApprovals';
import ManageDataset from './pages/ManageDataset';
import LabelerStats from './pages/LabelerStats';
import Leaderboard from './pages/Leaderboard';
import UsersManagement from './pages/UsersManagement';
import BatchDetails from './pages/BatchDetails';
import InstagramAnalyzer from './pages/InstagramAnalyzer';
import InstagramAnalysisResult from './pages/InstagramAnalysisResult';
import InstagramMediaResult from './pages/InstagramMediaResult';
import UserDetails from './pages/UserDetails';
import UserProfile from './pages/UserProfile';
import GPTPromptManagement from './pages/GPTPromptManagement';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<EmailVerification />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          
          {/* Protected Routes */}
          <Route path="/" element={<PrivateRoute />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="profile" element={<UserProfile />} />

            {/* Labeler Routes */}
            <Route path="submit-url" element={<PrivateRoute allowedRoles={['labeler']} />}>
              <Route index element={<SubmitURL />} />
            </Route>
            
            {/* Admin Routes */}
            <Route path="pending-approvals" element={<PrivateRoute allowedRoles={['admin', 'super_admin']} />}>
              <Route index element={<PendingApprovals />} />
            </Route>
            <Route path="manage-dataset" element={<PrivateRoute allowedRoles={['admin', 'super_admin']} />}>
              <Route index element={<ManageDataset />} />
            </Route>
            <Route path="gpt-prompt-management" element={<PrivateRoute allowedRoles={['admin', 'super_admin']} />}>
              <Route index element={<GPTPromptManagement />} />
            </Route>
            <Route path="instagram-analyzer" element={<PrivateRoute allowedRoles={['admin', 'super_admin']} />}>
              <Route index element={<InstagramAnalyzer />} />
            </Route>
            {/* More specific route must come first */}
            <Route path="instagram-result/user/:igUserId" element={<PrivateRoute allowedRoles={['admin', 'super_admin', 'influencer_creator']} />}>
              <Route index element={<InstagramAnalysisResult />} />
            </Route>
            <Route path="instagram-result/:resultId" element={<PrivateRoute allowedRoles={['admin', 'super_admin', 'influencer_creator']} />}>
              <Route index element={<InstagramAnalysisResult />} />
            </Route>
            {/* Add the new media result route */}
            <Route path="instagram-media-results/:mediaDetailId" element={<PrivateRoute allowedRoles={['admin', 'super_admin', 'influencer_creator']} />}>
              <Route index element={<InstagramMediaResult />} />
            </Route>
            <Route path="batch/:batchId" element={<PrivateRoute allowedRoles={['admin', 'super_admin']} />}>
              <Route index element={<BatchDetails />} />
            </Route>
            <Route path="labeler-stats" element={<PrivateRoute allowedRoles={['admin', 'super_admin']} />}>
              <Route index element={<LabelerStats />} />
            </Route>
            <Route path="user-details/:igUrl" element={<PrivateRoute allowedRoles={['admin', 'super_admin']} />}>
              <Route index element={<UserDetails />} />
            </Route>
            
            {/* Common Routes */}
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="users-management" element={<PrivateRoute allowedRoles={['admin', 'super_admin']} />}>
              <Route index element={<UsersManagement />} />
            </Route>

          </Route>
          
          {/* Catch all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;