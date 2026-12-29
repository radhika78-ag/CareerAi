import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Sparkles,
  FileText,
  ScanSearch,
  Target,
  Building2,
  GitCompareArrows,
  Map,
  FolderKanban,
  Briefcase,
  Mic,
  CheckCircle2,
  ChevronDown,
  TrendingUp,
  Menu,
  X,
  Star,
} from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import ProgressBar from '../components/common/ProgressBar';
import CircularProgress from '../components/common/CircularProgress';
import { siteFaqs, landingTestimonials } from '../data/siteContent';

const features = [
  {
    icon: FileText,
    title: 'AI Resume Creator',
    desc: 'Build clean, ATS-friendly resumes with 3 professional templates and honest phrasing suggestions.',
  },
  {
    icon: ScanSearch,
    title: 'Resume Analyzer',
    desc: 'Inspect section scores, formatting tips, missing keywords, and before-and-after improvements.',
  },
  {
    icon: Target,
    title: 'Job Description Matcher',
    desc: 'Compare your profile side-by-side against target job requirements with transparent scoring.',
  },
  {
    icon: Building2,
    title: 'Company Research',
    desc: 'Organise target companies, recurring role skills, and interview prep topics in one place.',
  },
  {
    icon: GitCompareArrows,
    title: 'Career Gap Analysis',
    desc: 'Pinpoint missing skills, certifications, and project ideas between you and your target role.',
  },
  {
    icon: Map,
    title: 'Career Roadmap',
    desc: 'Follow a structured, phase-by-phase learning plan from Core Java to Interview Readiness.',
  },
  {
    icon: FolderKanban,
    title: 'Portfolio Builder',
    desc: 'Showcase academic and personal projects inside switchable developer portfolio layouts.',
  },
  {
    icon: Briefcase,
    title: 'Application Tracker',
    desc: 'Manage every application across Applied, Assessment, Interview, Offer, and Rejected stages.',
  },
  {
    icon: Mic,
    title: 'AI Mock Interview',
    desc: 'Practise technical, HR, and mixed interviews with structured sample feedback and model answers.',
  },
];

const steps = [
  {
    num: '01',
    title: 'Build your baseline',
    desc: 'Enter your real education, skills, internships, and projects once to create your first tailored resume.',
  },
  {
    num: '02',
    title: 'Spot your gaps',
    desc: 'Analyse your resume and match it against target job descriptions to see what actually needs strengthening.',
  },
  {
    num: '03',
    title: 'Execute your roadmap',
    desc: 'Complete learning milestones, ship focused portfolio projects, and refine GitHub presentation.',
  },
  {
    num: '04',
    title: 'Track & ace interviews',
    desc: 'Keep applications organised on a Kanban board and practise clear answers in the Mock Interview studio.',
  },
];

export default function LandingPage() {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen bg-white text-brand-text">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-4">
          <a href="#home">
            <BrandLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-brand-text/85">
            <a href="#home" className="hover:text-brand-primary transition-colors">Home</a>
            <a href="#features" className="hover:text-brand-primary transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-brand-primary transition-colors">How It Works</a>
            <a href="#about" className="hover:text-brand-primary transition-colors">About</a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm">Login</Button>
            </Link>
            <Link to="/dashboard">
              <Button size="sm">
                Get Started
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>

          <button
            onClick={() => setMobileMenu((v) => !v)}
            className="md:hidden p-2 rounded-xl text-brand-plum hover:bg-brand-light"
            aria-label="Toggle menu"
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenu && (
          <div className="md:hidden border-t border-brand-border bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium">
              <a href="#home" onClick={() => setMobileMenu(false)} className="py-1.5 text-brand-plum">Home</a>
              <a href="#features" onClick={() => setMobileMenu(false)} className="py-1.5 text-brand-plum">Features</a>
              <a href="#how-it-works" onClick={() => setMobileMenu(false)} className="py-1.5 text-brand-plum">How It Works</a>
              <a href="#about" onClick={() => setMobileMenu(false)} className="py-1.5 text-brand-plum">About</a>
            </div>
            <div className="flex gap-2.5 pt-2 border-t border-brand-border">
              <Link to="/login" className="flex-1">
                <Button variant="outline" className="w-full" size="sm">Login</Button>
              </Link>
              <Link to="/dashboard" className="flex-1">
                <Button className="w-full" size="sm">Get Started</Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section
        id="home"
        className="relative overflow-hidden bg-brand-blush bg-hero-glow border-b border-brand-border/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-brand-soft shadow-soft text-[11px] font-bold tracking-[0.08em] text-brand-deep uppercase">
              <Sparkles className="w-3.5 h-3.5 text-brand-primary" />
              CareerAI · Build Your Resume. Discover Your Potential.
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold text-brand-plum tracking-[-0.03em] leading-[1.08]">
              Build Your Resume.{' '}
              <span className="bg-pink-gradient bg-clip-text text-transparent">
                Get Career-Ready.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-brand-muted max-w-xl leading-relaxed">
              Build Your Resume. Discover Your Potential. Get Career-Ready. Create standout resumes,
              discover career opportunities, identify skill gaps and prepare for your dream job with
              CareerAI.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/signup">
                <Button size="lg">
                  Get Started Free
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <a href="#features">
                <Button variant="outline" size="lg">
                  Explore Features
                </Button>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-brand-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-success" />
                Interactive frontend demo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-success" />
                Zero fabricated credentials
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-success" />
                Built for students &amp; freshers
              </span>
            </div>
          </motion.div>

          {/* Right Layered Dashboard Mockup */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 relative"
          >
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              {/* Main Mockup Card */}
              <div className="bg-white rounded-[22px] border border-brand-border shadow-elevated p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-primary">
                      Sample Workspace Preview
                    </div>
                    <div className="text-lg font-extrabold text-brand-plum">
                      Career Readiness Overview
                    </div>
                  </div>
                  <Badge tone="pink" dot>Java Developer</Badge>
                </div>

                <div className="grid sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-5 flex justify-center py-2">
                    <CircularProgress
                      value={78}
                      size={132}
                      strokeWidth={11}
                      color="gradient"
                      label="Ready"
                      sublabel="Sample Score"
                      idSuffix="hero"
                    />
                  </div>
                  <div className="sm:col-span-7 space-y-3">
                    <ProgressBar label="Resume Strength" value={82} height="h-2" />
                    <ProgressBar label="Job Match (Junior Java)" value={84} height="h-2" color="dusty" />
                    <ProgressBar label="Core Skills Progress" value={72} height="h-2" color="success" />
                    <ProgressBar label="Portfolio Completion" value={68} height="h-2" color="deep" />
                  </div>
                </div>

                {/* Inner AI Recommendation Strip */}
                <div className="p-3.5 rounded-2xl bg-pink-soft-gradient border border-brand-soft/70 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-pink-gradient text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-brand-plum">Next AI Recommendation</div>
                    <div className="text-[11px] text-brand-deep mt-0.5 leading-snug">
                      Build a Spring Boot REST API project to lift your backend job match estimate by +9%.
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating Resume Score Pill */}
              <div className="hidden sm:flex items-center gap-2.5 absolute -top-5 -left-6 bg-white rounded-2xl border border-brand-border shadow-elevated px-4 py-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-light text-brand-primary flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-brand-muted uppercase">Resume Score</div>
                  <div className="text-base font-extrabold text-brand-plum leading-none mt-0.5">
                    82<span className="text-xs font-semibold text-brand-success"> +6</span>
                  </div>
                </div>
              </div>

              {/* Floating Job Match Pill */}
              <div className="hidden sm:flex items-center gap-2.5 absolute -bottom-5 -right-4 bg-white rounded-2xl border border-brand-border shadow-elevated px-4 py-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E7F6F2] text-brand-success flex items-center justify-center">
                  <Target className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-brand-muted uppercase">Top Job Match</div>
                  <div className="text-base font-extrabold text-brand-plum leading-none mt-0.5">84% Fit</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Platform Introduction */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-brand-primary mb-2">
              Why This Platform Exists
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-brand-plum leading-tight">
              Everything students need to move from coursework to offers.
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-4">
            <p className="text-brand-muted leading-relaxed">
              Most students juggle a resume doc in one tab, scattered job links in a spreadsheet,
              random DSA lists, and interview notes in another app. CareerAI brings
              the entire job-readiness journey into one structured, encouraging workspace built around
              honest progress.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 pt-2">
              {[
                { val: '15+', label: 'Integrated Career Views' },
                { val: '3', label: 'ATS-Friendly Resume Templates' },
                { val: '100%', label: 'Honest Profile Principles' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-4 rounded-2xl bg-brand-blush border border-brand-border"
                >
                  <div className="text-2xl font-extrabold text-brand-primary">{stat.val}</div>
                  <div className="text-xs font-medium text-brand-plum mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Overview */}
      <section id="features" className="bg-brand-blush/70 border-y border-brand-border py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge tone="pink" className="mb-3">Complete Career Toolkit</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-brand-plum">
              Nine focused tools, one unified design system.
            </h2>
            <p className="text-sm sm:text-base text-brand-muted mt-3">
              Every module shares your profile, skills, and project context so improvements compound
              across your resume, roadmap, and applications.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-white rounded-[16px] border border-brand-border p-6 shadow-soft hover:shadow-elevated hover:-translate-y-0.5 hover:border-brand-soft transition-all duration-200 group"
                >
                  <div className="w-11 h-11 rounded-xl bg-brand-light text-brand-primary flex items-center justify-center mb-4 group-hover:bg-pink-gradient group-hover:text-white transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-brand-plum">{f.title}</h3>
                  <p className="text-sm text-brand-muted mt-1.5 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-brand-primary mb-2">
            How It Works
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-brand-plum">
            A clear four-step rhythm to career readiness.
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step) => (
            <div
              key={step.num}
              className="relative p-6 rounded-[16px] bg-white border border-brand-border shadow-soft"
            >
              <div className="text-3xl font-extrabold text-brand-soft mb-3">{step.num}</div>
              <h3 className="text-base font-bold text-brand-plum">{step.title}</h3>
              <p className="text-sm text-brand-muted mt-1.5 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Visual Previews Grid: Analysis, Matching, Roadmap, Portfolio */}
      <section className="bg-brand-blush/60 border-y border-brand-border py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Resume Analysis Preview */}
            <div className="bg-white rounded-[18px] border border-brand-border p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Badge tone="pink" className="mb-1.5">Resume Analysis</Badge>
                  <h3 className="text-xl font-bold text-brand-plum">Actionable score breakdowns</h3>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-extrabold text-brand-primary">82</div>
                  <div className="text-[11px] text-brand-muted">ATS Est. 85%</div>
                </div>
              </div>
              <div className="space-y-2.5">
                <ProgressBar label="Education & Academics" value={90} color="success" />
                <ProgressBar label="Skills Coverage" value={84} color="pink" />
                <ProgressBar label="Formatting & Structure" value={88} color="dusty" />
                <ProgressBar label="Project Impact" value={82} color="deep" />
              </div>
              <Link to="/resume-analyzer" className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-deep hover:text-brand-primary pt-1">
                Try Resume Analyzer <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Job Matching Preview */}
            <div className="bg-white rounded-[18px] border border-brand-border p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Badge tone="success" className="mb-1.5">Job Description Matcher</Badge>
                  <h3 className="text-xl font-bold text-brand-plum">Transparent requirement fit</h3>
                </div>
                <span className="text-2xl font-extrabold text-brand-success">84%</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {['Core Java', 'OOP', 'SQL', 'REST APIs', 'Git'].map((s) => (
                  <Badge key={s} tone="success">Matched: {s}</Badge>
                ))}
                <Badge tone="warning">Partial: Data Structures</Badge>
                <Badge tone="error">Missing: Spring Boot</Badge>
                <Badge tone="error">Missing: JUnit</Badge>
              </div>
              <p className="text-xs text-brand-muted leading-relaxed">
                Sample comparison between a graduate Java Developer posting and your saved resume —
                explaining every matched and missing keyword clearly.
              </p>
              <Link to="/job-matcher" className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-deep hover:text-brand-primary pt-1">
                Open Job Matcher <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Career Roadmap Preview */}
            <div className="bg-white rounded-[18px] border border-brand-border p-6 shadow-card space-y-4">
              <div>
                <Badge tone="pink" className="mb-1.5">Career Roadmap</Badge>
                <h3 className="text-xl font-bold text-brand-plum">Guided path to Java Developer</h3>
              </div>
              <div className="space-y-2.5">
                {[
                  { name: 'Core Java & Collections', status: 'Completed', tone: 'success' },
                  { name: 'OOP Concepts & Design', status: 'Completed', tone: 'success' },
                  { name: 'Data Structures & Algorithms', status: 'In Progress', tone: 'warning' },
                  { name: 'Spring Boot & REST APIs', status: 'Upcoming', tone: 'neutral' },
                ].map((m) => (
                  <div
                    key={m.name}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-brand-blush/70 border border-brand-border"
                  >
                    <span className="text-xs font-semibold text-brand-plum">{m.name}</span>
                    <Badge tone={m.tone}>{m.status}</Badge>
                  </div>
                ))}
              </div>
              <Link to="/career-roadmap" className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-deep hover:text-brand-primary pt-1">
                View Full Roadmap <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Portfolio Preview */}
            <div className="bg-white rounded-[18px] border border-brand-border p-6 shadow-card space-y-4">
              <div>
                <Badge tone="pink" className="mb-1.5">Project &amp; Portfolio Builder</Badge>
                <h3 className="text-xl font-bold text-brand-plum">Showcase projects like a pro</h3>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-pink-soft-gradient border border-brand-soft/60">
                  <div className="text-xs font-bold text-brand-plum">Library Reservation System</div>
                  <div className="text-[11px] text-brand-muted mt-1">Java · JDBC · MySQL</div>
                </div>
                <div className="p-4 rounded-xl bg-brand-blush border border-brand-border">
                  <div className="text-xs font-bold text-brand-plum">Expense Splitter Studio</div>
                  <div className="text-[11px] text-brand-muted mt-1">React · Tailwind · Recharts</div>
                </div>
              </div>
              <p className="text-xs text-brand-muted leading-relaxed">
                Switch between clean developer portfolio templates and preview how recruiters experience
                your projects, skills, and links.
              </p>
              <Link to="/portfolio" className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-deep hover:text-brand-primary pt-1">
                Build Portfolio <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <Badge tone="neutral" className="mb-3">Sample Testimonials (Demo Content)</Badge>
          <h2 className="text-3xl font-extrabold text-brand-plum">
            Designed with student workflows in mind.
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {landingTestimonials.map((t) => (
            <div
              key={t.name}
              className="bg-white rounded-[16px] border border-brand-border p-6 shadow-soft flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex gap-1 text-brand-primary mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-brand-text/90 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
              </div>
              <div className="flex items-center gap-3 pt-2 border-t border-brand-border/70">
                <div className="w-9 h-9 rounded-full bg-pink-gradient text-white text-xs font-bold flex items-center justify-center">
                  {t.initials}
                </div>
                <div>
                  <div className="text-xs font-bold text-brand-plum">{t.name}</div>
                  <div className="text-[11px] text-brand-muted">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-brand-blush/60 border-y border-brand-border py-16 sm:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold text-brand-plum">Frequently Asked Questions</h2>
            <p className="text-sm text-brand-muted mt-2">
              Clear answers about demo mode, privacy, and how the platform works.
            </p>
          </div>

          <div className="space-y-3">
            {siteFaqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="bg-white rounded-2xl border border-brand-border overflow-hidden shadow-soft"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-brand-plum hover:bg-brand-blush/40 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-brand-primary shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-brand-muted leading-relaxed border-t border-brand-border/50 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#D65D8B] via-[#A83F70] to-[#49243B] text-white px-6 py-12 sm:px-12 sm:py-16 text-center shadow-elevated">
          <div className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-12 w-72 h-72 rounded-full bg-[#F5B8CC]/20 blur-3xl" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Ready to build a calmer, smarter job search?
            </h2>
            <p className="text-white/85 text-sm sm:text-base">
              Explore the full interactive workspace, customise your sample resume, map your roadmap,
              and track your next big opportunity today.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to="/dashboard">
                <Button variant="white" size="lg">
                  Open Interactive Dashboard
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/signup">
                <Button
                  size="lg"
                  className="bg-white/15 hover:bg-white/25 text-white border border-white/30"
                >
                  Create Free Account
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-brand-border bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <BrandLogo />
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-brand-muted">
            <Link to="/dashboard" className="hover:text-brand-primary">Dashboard</Link>
            <Link to="/resume-creator" className="hover:text-brand-primary">Resume Creator</Link>
            <Link to="/job-matcher" className="hover:text-brand-primary">Job Matcher</Link>
            <Link to="/career-roadmap" className="hover:text-brand-primary">Roadmap</Link>
            <Link to="/help" className="hover:text-brand-primary">Help &amp; Support</Link>
          </div>
          <div className="text-xs text-brand-muted">
            © 2026 CareerAI · Build Your Resume. Discover Your Potential. Get Career-Ready.
          </div>
        </div>
      </footer>
    </div>
  );
}
