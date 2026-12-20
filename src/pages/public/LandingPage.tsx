import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  FolderTree,
  MessageSquarePlus,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { Logo } from '@/components/shared/Logo'
import { Button } from '@/components/ui/button'
import { SubjectIcon } from '@/components/shared/SubjectIcon'

const FEATURES = [
  {
    icon: BookOpen,
    title: 'Subject-Wise Organization',
    desc: 'Every course neatly structured so you always find the right syllabus in seconds.',
  },
  {
    icon: FolderTree,
    title: 'Chapter-Wise Notes',
    desc: 'Drill down by chapter number to read lectures, summaries, and solved questions.',
  },
  {
    icon: FileText,
    title: 'Built-In PDF Reading',
    desc: 'Read notes smoothly with zoom, page controls, full-screen mode, and optional downloads.',
  },
  {
    icon: Search,
    title: 'Instant Global Search',
    desc: 'Search across subjects, chapters, and note titles with instant matching results.',
  },
  {
    icon: MessageSquarePlus,
    title: 'Note Request System',
    desc: 'Missing a topic? Submit a request and get notified the moment an admin uploads it.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Student Access',
    desc: 'Private storage with Row Level Security ensures only authorized users access notes.',
  },
]

const STEPS = [
  { step: '01', title: 'Create Your Account', desc: 'Sign up as a student in seconds to unlock your personal study hub.' },
  { step: '02', title: 'Browse & Read Notes', desc: 'Pick a subject, open any chapter, read PDFs, and bookmark favorites.' },
  { step: '03', title: 'Request Missing Material', desc: 'Can’t find a note? Request it and track approval to completion.' },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#171717]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo size="sm" />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-[#737373] md:flex">
            <a href="#home" className="hover:text-[#171717] transition-colors">Home</a>
            <a href="#features" className="hover:text-[#171717] transition-colors">Features</a>
            <a href="#about" className="hover:text-[#171717] transition-colors">About</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Button variant="ghost" asChild size="sm">
              <Link to="/login">Login</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/register">
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section id="home" className="relative overflow-hidden bg-gradient-to-b from-[#F3F7F4] to-white py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-medium text-[#15803D] shadow-soft">
              <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
              Your Complete Study Notes Hub
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#171717] sm:text-5xl lg:leading-[1.12]">
              Everything You Need to Study.{' '}
              <span className="text-[#15803D]">All in One Place.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#737373] sm:text-lg">
              Explore organized study notes, access chapter-wise resources and request the materials you need.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link to="/register">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/login">Explore Notes</Link>
              </Button>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-5 text-xs font-medium text-[#737373]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> Free for students
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> Chapter-wise PDFs
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> Fast note requests
              </span>
            </div>
          </div>

          {/* Student Dashboard Visual Preview */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="mb-4 flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div>
                <p className="text-sm font-bold text-[#171717]">Hi, Ritesh</p>
                <p className="text-xs text-[#737373]">Keep learning, keep growing!</p>
              </div>
              <span className="rounded-full bg-[#F3F7F4] px-2.5 py-1 text-[11px] font-semibold text-[#15803D]">
                Student Portal
              </span>
            </div>
            <div className="mb-4 grid grid-cols-3 gap-2.5">
              {[
                { label: 'Subjects', value: '6' },
                { label: 'Bookmarks', value: '12' },
                { label: 'Requests', value: '2' },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-[#F3F7F4] p-3 text-center">
                  <p className="text-lg font-bold text-[#15803D]">{s.value}</p>
                  <p className="text-[11px] font-medium text-[#737373]">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2.5">
              {[
                { name: 'Operating Systems', meta: '5 Chapters • 4 Notes', icon: 'Cpu' },
                { name: 'Database Management Systems', meta: '2 Chapters • 1 Note', icon: 'Database' },
                { name: 'Java Programming', meta: '1 Chapter • 1 Note', icon: 'Coffee' },
              ].map((sub) => (
                <div
                  key={sub.name}
                  className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3"
                >
                  <SubjectIcon name={sub.icon} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#171717]">{sub.name}</p>
                    <p className="text-xs text-[#737373]">{sub.meta}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#737373]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-[#171717]">
              Built for focused academic learning
            </h2>
            <p className="mt-3 text-[#737373]">
              Everything students need to find reliable notes, and everything admins need to manage them effortlessly.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-soft transition-all hover:border-[#15803D]/30 hover:shadow-card"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#F3F7F4] text-[#15803D]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-[#171717]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#737373]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="about" className="border-t border-[#E5E7EB] bg-[#F3F7F4]/60 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-[#171717]">How StudyVault Works</h2>
            <p className="mt-3 text-[#737373]">
              Start organizing your semester in three simple steps.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <div key={item.step} className="rounded-xl border border-[#E5E7EB] bg-white p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#15803D] text-sm font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-semibold text-[#171717]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#737373]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E5E7EB] bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6">
          <Logo size="sm" showSubtitle />
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#737373]">
            <a href="#about" className="hover:text-[#171717]">About</a>
            <a href="mailto:support@studyvault.app" className="hover:text-[#171717]">Contact</a>
            <span className="cursor-default">Privacy Policy</span>
            <span className="cursor-default">Terms and Conditions</span>
          </div>
          <p className="text-xs text-[#737373]">© {new Date().getFullYear()} StudyVault. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
