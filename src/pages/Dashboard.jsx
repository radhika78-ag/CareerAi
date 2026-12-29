import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Target,
  Brain,
  Briefcase,
  ArrowRight,
  Calendar,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { backendApi } from '../services/apiService';
import CareerCopilotCard from '../components/dashboard/CareerCopilotCard';
import StatCard from '../components/dashboard/StatCard';
import CareerReadinessCard from '../components/dashboard/CareerReadinessCard';
import JobMatchOverview from '../components/dashboard/JobMatchOverview';
import RoadmapPreview from '../components/dashboard/RoadmapPreview';
import RecommendationsList from '../components/dashboard/RecommendationsList';
import ApplicationOverviewChart from '../components/dashboard/ApplicationOverviewChart';
import RecentActivityList from '../components/dashboard/RecentActivityList';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

const EMPTY_SUMMARY = {
  stats: {
    resumeCount: 0,
    latestResumeScore: null,
    skillsCount: 0,
    applicationsCount: 0,
    interviewsCount: 0,
    projectsCount: 0,
    jobMatchesCount: 0,
    averageJobMatch: null,
  },
  readiness: {
    profileCompletion: 0,
    resumeCompletion: 0,
    skillsDevelopment: 0,
    projectCompletion: 0,
    overall: 0,
  },
  applicationCounts: { Applied: 0, Assessment: 0, Interview: 0, Offer: 0, Rejected: 0 },
  roadmap: null,
  jobMatches: [],
  recommendations: [],
  recentActivity: [],
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useApp();

  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await backendApi.getDashboardSummary();
      if (res?.summary) {
        setSummary(res.summary);
      }
    } catch (err) {
      setError(err.message || 'Unable to load your dashboard data from the server.');
      setSummary(EMPTY_SUMMARY);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const firstName = (user.fullName || 'there').trim().split(/\s+/)[0];
  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? 'Good morning' : greetingHour < 17 ? 'Good afternoon' : 'Good evening';

  const { stats, readiness, applicationCounts, roadmap, jobMatches, recommendations, recentActivity } = summary;

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[30px] font-extrabold text-brand-plum tracking-tight">
            {greeting}, {firstName}!
          </h1>
          <p className="text-sm text-brand-muted mt-1">
            Welcome back to CareerAI! Let&apos;s take another step towards your dream career.
          </p>
        </div>
        {user.targetCareer && (
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-deep bg-white border border-brand-border rounded-full px-3.5 py-2 shadow-soft w-fit">
            <Calendar className="w-3.5 h-3.5 text-brand-primary" />
            <span>Target: {user.targetCareer}</span>
          </div>
        )}
      </div>

      {/* API Error Notice (no mock fallback) */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#FDECEF] border border-[#F7CBD2] text-xs text-[#9C2F3D]">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 text-brand-error shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={loadDashboard}>
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </Button>
        </div>
      )}

      {/* Prominent AI Career Copilot Banner */}
      <CareerCopilotCard onGetRecommendations={() => navigate('/resume-creator')} />

      {/* Four Real Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Resumes Created"
          value={loading ? '—' : stats.resumeCount}
          subValue={
            stats.latestResumeScore !== null
              ? `Score: ${stats.latestResumeScore}/100`
              : 'No analysis yet'
          }
          icon={FileText}
          iconBg="bg-brand-light text-brand-primary"
          onClick={() => navigate('/resume-creator')}
        />
        <StatCard
          title="Job Match"
          value={
            loading
              ? '—'
              : stats.averageJobMatch !== null
                ? `${stats.averageJobMatch}%`
                : '0%'
          }
          subValue={`${stats.jobMatchesCount} matched`}
          icon={Target}
          iconBg="bg-[#E7F6F2] text-brand-success"
          onClick={() => navigate('/job-matcher')}
        />
        <StatCard
          title="Skills Added"
          value={loading ? '—' : stats.skillsCount}
          subValue="skills"
          icon={Brain}
          iconBg="bg-[#FCE7EF] text-brand-deep"
          onClick={() => navigate('/profile')}
        />
        <StatCard
          title="Job Applications"
          value={loading ? '—' : stats.applicationsCount}
          subValue={`${stats.interviewsCount} interview${stats.interviewsCount === 1 ? '' : 's'}`}
          icon={Briefcase}
          iconBg="bg-[#FDF4E6] text-brand-warning"
          onClick={() => navigate('/applications')}
        />
      </div>

      {/* Main Analytics Grid: Career Readiness + Roadmap Preview */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CareerReadinessCard
            profileCompletion={readiness.profileCompletion}
            resumeCompletion={readiness.resumeCompletion}
            skillsDevelopment={readiness.skillsDevelopment}
            projectCompletion={readiness.projectCompletion}
          />
        </div>
        <div className="lg:col-span-4">
          <RoadmapPreview
            phases={roadmap?.phases || []}
            targetRole={roadmap?.targetRole || user.targetCareer || ''}
          />
        </div>
      </div>

      {/* Job Match Overview */}
      <JobMatchOverview jobs={jobMatches} onViewJob={() => navigate('/job-matcher')} />

      {/* Recommendations + Application Overview */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <RecommendationsList recommendations={recommendations} />
        </div>
        <div className="lg:col-span-5">
          <ApplicationOverviewChart
            counts={applicationCounts}
            totalCount={stats.applicationsCount}
          />
        </div>
      </div>

      {/* Bottom Row: Recent Activity + Quick Actions */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <RecentActivityList activities={recentActivity} />
        </div>
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-pink-soft-gradient rounded-[16px] border border-brand-soft/80 p-5 space-y-3 h-full flex flex-col justify-between">
            <div className="space-y-2">
              <Badge tone="pink" dot>Quick Actions</Badge>
              <h3 className="text-base font-bold text-brand-plum">Get Started</h3>
              <p className="text-xs text-brand-muted leading-relaxed">
                Jump straight into building your real career profile and documents.
              </p>
            </div>
            <div className="space-y-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-between"
                onClick={() => navigate('/resume-creator')}
              >
                <span>Create a Resume</span>
                <ArrowRight className="w-3.5 h-3.5 text-brand-primary" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-between"
                onClick={() => navigate('/portfolio')}
              >
                <span>Add a Project</span>
                <ArrowRight className="w-3.5 h-3.5 text-brand-primary" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-between"
                onClick={() => navigate('/applications')}
              >
                <span>Track an Application</span>
                <ArrowRight className="w-3.5 h-3.5 text-brand-primary" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
