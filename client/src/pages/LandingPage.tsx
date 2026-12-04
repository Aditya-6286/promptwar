import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  Compass,
  FolderGit2,
  GraduationCap,
  Layers,
  Map,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

const AGENTS = [
  {
    name: 'Career Discovery Agent',
    icon: Compass,
    desc: 'Maps your academic stream, interests, and ambitions to high-fit Technology, Business, and interdisciplinary pathways with transparent reasoning.',
  },
  {
    name: 'Skill Gap Analysis Agent',
    icon: Target,
    desc: 'Benchmarks your current skills against target role standards and distinguishes self-reported proficiencies from AI-estimated readiness.',
  },
  {
    name: 'Learning Roadmap Agent',
    icon: Map,
    desc: 'Builds a 30-day adaptive study schedule with daily tasks, time budgets, weekly milestones, and public learning resources.',
  },
  {
    name: 'Project Recommendation Agent',
    icon: FolderGit2,
    desc: 'Designs Beginner, Intermediate, or Advanced portfolio projects complete with architecture overviews and GitHub checklists.',
  },
  {
    name: 'Opportunity Discovery Agent',
    icon: Briefcase,
    desc: 'Matches your eligibility against verified official internships, fellowships, hackathons, scholarships, and competitions.',
  },
  {
    name: 'Personal Career Coach Agent',
    icon: Bot,
    desc: 'Coordinates all agents with persistent memory to answer daily questions and propose profile updates only with your confirmation.',
  },
];

const CATEGORIES = [
  {
    title: 'Technology',
    badge: 'violet' as const,
    roles: [
      'AI/ML Engineer',
      'Software Developer',
      'Data Scientist',
      'Data Analyst',
      'Cybersecurity Analyst',
      'Cloud Engineer',
      'DevOps Engineer',
      'Full Stack Developer',
      'UI/UX Designer',
    ],
  },
  {
    title: 'Business',
    badge: 'blue' as const,
    roles: [
      'Business Analyst',
      'Product Manager',
      'Financial Analyst',
      'Marketing Specialist',
      'HR Specialist',
    ],
  },
  {
    title: 'Other Fields',
    badge: 'emerald' as const,
    roles: ['Research', 'Design', 'Entrepreneurship', 'Education', 'Emerging Careers'],
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const isSignedInAccount = Boolean(user && !user.isGuest);

  return (
    <div className="min-h-screen bg-[#060918] text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-violet-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#060918]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-500 text-white shadow-lg">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-base font-bold text-white">CareerPilot AI</span>
            </div>
          </Link>

          <nav aria-label="Landing Navigation" className="hidden items-center gap-6 text-sm text-slate-300 md:flex">
            <a href="#features" className="rounded hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500">
              Features
            </a>
            <a href="#how-it-works" className="rounded hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500">
              How It Works
            </a>
            <a href="#agents" className="rounded hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500">
              AI Agents
            </a>
            <a href="#categories" className="rounded hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500">
              Careers
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {!isSignedInAccount && (
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
            )}
            <Link to="/dashboard">
              <Button size="sm">
                {isSignedInAccount ? 'Open Dashboard' : 'Launch Live App'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 pb-20 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="mx-auto max-w-5xl text-center">
          <Badge variant="violet" className="mb-5 px-3.5 py-1 text-xs">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            AI-Powered Career Operating System · Instant Guest Access
          </Badge>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            From Career Confusion to{' '}
            <span className="bg-gradient-to-r from-violet-400 via-blue-400 to-sky-300 bg-clip-text text-transparent">
              Career Confidence
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            CareerPilot AI unites six specialized Gemini AI agents with a persistent
            student workspace—helping Engineering, Arts, Science, Commerce, Management,
            and postgraduate students turn uncertainty into daily execution.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link to="/dashboard">
              <Button size="lg">
                Launch Live Career OS (No Login)
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/onboarding">
              <Button variant="secondary" size="lg">
                Customize Student Profile
              </Button>
            </Link>
            <a href="#agents">
              <Button variant="outline" size="lg">
                Explore the 6-Agent System
              </Button>
            </a>
          </div>

          {/* Core Architectural Pillars */}
          <div className="mt-14 grid gap-4 text-left sm:grid-cols-3">
            <Card className="p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
                <GraduationCap className="h-4 w-4 text-violet-400" />
                Every Academic Stream
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Built for Engineering, Arts, Science, Commerce, Management, UG, PG, and
                fresh graduates—not just software majors.
              </p>
            </Card>
            <Card className="p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
                <Bot className="h-4 w-4 text-blue-400" />
                Central AI Orchestrator
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Routes requests across six structured Gemini agents grounded in your real
                saved profile, skill gaps, and progress.
              </p>
            </Card>
            <Card className="p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Honest, Verified Data
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                AI estimates are clearly labeled, verified portals carry source metadata,
                and profile edits always require confirmation.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Product Features */}
      <section id="features" className="border-t border-slate-800/70 px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              One integrated operating system—zero disconnected tools
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Every module shares context through Cloud Firestore and your central agent
              memory so progress in one area adapts the rest.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'Personalized Readiness Dashboard',
                desc: 'Live skill comparisons, weekly milestone velocity, daily tasks, and next recommended action derived from your saved records.',
              },
              {
                title: '30-Day & 90-Day Dynamic Roadmaps',
                desc: 'Day-by-day objectives, estimated study minutes, learning streaks, and adaptive regeneration as you complete tasks.',
              },
              {
                title: 'AI Project Lab & GitHub Checklists',
                desc: 'Beginner to Advanced portfolio projects with problem statements, system architecture, stages, and repository tracking.',
              },
              {
                title: 'Verified Opportunity Center',
                desc: 'Filterable fellowships, internships, hackathons, and scholarships with explicit source labels and application status tracking.',
              },
              {
                title: 'Interactive Skill Gap Benchmarking',
                desc: 'Compare self-reported competencies against target role requirements with priority ordering and learning hour estimates.',
              },
              {
                title: 'Context-Aware Career Coach',
                desc: 'Persistent conversation history that consults specialist agents and asks confirmation before modifying profile records.',
              },
            ].map((feat) => (
              <Card key={feat.title} hover>
                <CheckCircle2 className="mb-3 h-5 w-5 text-violet-400" />
                <h3 className="text-base font-semibold text-white">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{feat.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-t border-slate-800/70 bg-slate-950/40 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <h2 className="mb-10 text-2xl font-bold text-white sm:text-3xl">
            How CareerPilot AI guides your journey
          </h2>
          <div className="grid gap-5 md:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Onboard Once',
                desc: 'Capture your college, degree, interests, existing skills, weekly hours, and career ambitions.',
              },
              {
                step: '02',
                title: 'Discover & Benchmark',
                desc: 'Identify high-fit careers and generate an honest AI skill-gap assessment against your target role.',
              },
              {
                step: '03',
                title: 'Execute Daily',
                desc: 'Follow a 30-day roadmap, build architecture-backed portfolio projects, and log streaks.',
              },
              {
                step: '04',
                title: 'Apply with Confidence',
                desc: 'Match against verified fellowships, internships, and competitions while tracking deadlines.',
              },
            ].map((item) => (
              <Card key={item.step}>
                <div className="font-mono text-xs font-semibold text-blue-400">
                  STEP {item.step}
                </div>
                <h3 className="mt-2 text-base font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Multi-Agent System */}
      <section id="agents" className="border-t border-slate-800/70 px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              Six specialized Gemini AI agents, one orchestrator
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Instead of a generic chatbot, a central backend coordinator routes your
              request to the exact specialist module and validates structured JSON outputs.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {AGENTS.map((agent) => {
              const Icon = agent.icon;
              return (
                <Card key={agent.name} hover>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-white">{agent.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {agent.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Career Categories */}
      <section
        id="categories"
        className="border-t border-slate-800/70 bg-slate-950/40 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                Supported Career Categories
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Explore structured tracks across Technology, Business, Research, Design,
                Entrepreneurship, Education, and Emerging Careers.
              </p>
            </div>
            <Link to="/dashboard">
              <Button variant="outline" size="sm">
                Explore Live Tracks
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {CATEGORIES.map((cat) => (
              <Card key={cat.title}>
                <Badge variant={cat.badge} className="mb-4">
                  {cat.title}
                </Badge>
                <div className="flex flex-wrap gap-2">
                  {cat.roles.map((role) => (
                    <span
                      key={role}
                      className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-xs text-slate-300"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>
      </main>

      {/* CTA + Footer */}
      <footer className="border-t border-slate-800/80 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 font-bold text-white">
              <Sparkles className="h-4 w-4 text-violet-400" />
              CareerPilot AI
            </div>
            <p className="mt-1 text-xs text-slate-400">
              From Career Confusion to Career Confidence. Built with React, TypeScript,
              Firebase, and Google Gemini.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <Link to="/login" className="hover:text-white">
              Login
            </Link>
            <Link to="/signup" className="hover:text-white">
              Sign Up
            </Link>
            <a href="#features" className="hover:text-white">
              Features
            </a>
            <a href="#agents" className="hover:text-white">
              Architecture
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
