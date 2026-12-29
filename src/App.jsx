import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import ToastContainer from './components/common/Toast';
import { useApp } from './context/AppContext';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import ResumeLibrary from './pages/ResumeLibrary';
import ResumeCreator from './pages/ResumeCreator';
import ResumeAnalyzer from './pages/ResumeAnalyzer';
import JobMatcher from './pages/JobMatcher';
import CompanyResearch from './pages/CompanyResearch';
import CareerGapAnalysis from './pages/CareerGapAnalysis';
import CareerRoadmap from './pages/CareerRoadmap';
import PortfolioBuilder from './pages/PortfolioBuilder';
import ApplicationTracker from './pages/ApplicationTracker';
import MockInterview from './pages/MockInterview';
import Settings from './pages/Settings';
import HelpSupport from './pages/HelpSupport';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, backendChecked } = useApp();

  if (!backendChecked) {
    return (
      <div className="min-h-screen bg-brand-blush flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-10 h-10 rounded-full border-[3px] border-brand-soft border-t-brand-primary animate-spin" />
          <p className="text-xs font-semibold text-brand-deep">Loading CareerAI workspace...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public Marketing & Auth */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        {/* Authenticated Workspace Routes */}
        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/resume-library" element={<ResumeLibrary />} />
          <Route path="/resume-creator" element={<ResumeCreator />} />
          <Route path="/resume-analyzer" element={<ResumeAnalyzer />} />
          <Route path="/job-matcher" element={<JobMatcher />} />
          <Route path="/company-research" element={<CompanyResearch />} />
          <Route path="/career-gap" element={<CareerGapAnalysis />} />
          <Route path="/career-roadmap" element={<CareerRoadmap />} />
          <Route path="/portfolio" element={<PortfolioBuilder />} />
          <Route path="/applications" element={<ApplicationTracker />} />
          <Route path="/mock-interview" element={<MockInterview />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/help" element={<HelpSupport />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer />
    </>
  );
}
