import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Sparkles, TrendingUp } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';

export default function AuthLayout({ children, heading, subheading }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-brand-blush">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative overflow-hidden bg-gradient-to-br from-[#D65D8B] via-[#A83F70] to-[#49243B] text-white p-10 xl:p-14 flex-col justify-between">
        {/* Abstract soft shapes */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute bottom-12 -left-16 w-72 h-72 rounded-full bg-[#F5B8CC]/25 blur-3xl" />
        <div className="pointer-events-none absolute top-1/2 right-12 w-32 h-32 rounded-3xl border border-white/15 rotate-12" />

        <Link to="/" className="relative z-10 w-fit">
          <BrandLogo light />
        </Link>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 border border-white/20 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>CareerAI</span>
          </div>
          <h1 className="text-4xl font-extrabold text-white tracking-tight leading-[1.15]">
            {heading || 'Build Your Resume. Discover Your Potential. Get Career-Ready.'}
          </h1>
          <p className="text-white/85 text-sm leading-relaxed">
            {subheading ||
              'Craft ATS-friendly resumes, compare against real job descriptions, close your skill gaps, and practise interviews — all in one calm workspace.'}
          </p>

          <div className="space-y-3 pt-2">
            {[
              'Honest, AI-assisted resume polishing without fabricated claims',
              'Transparent job matching & personalised learning roadmaps',
              'Kanban application tracking and structured mock interviews',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-sm text-white/90">
                <CheckCircle2 className="w-4 h-4 text-[#F5B8CC] shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Mini decorative metric pill */}
        <div className="relative z-10 flex items-center gap-4 p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm max-w-sm">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-xs font-semibold text-white/80">Sample Career Readiness</div>
            <div className="text-lg font-extrabold text-white">82 / 100 · Placement Ready</div>
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 xl:col-span-6 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/" className="lg:hidden inline-flex mb-6">
            <BrandLogo />
          </Link>
          <div className="bg-white rounded-[20px] border border-brand-border shadow-card p-6 sm:p-8">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
