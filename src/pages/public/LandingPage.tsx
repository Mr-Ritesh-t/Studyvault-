
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'

import { Logo } from '@/components/shared/Logo'
import { Button } from '@/components/ui/button'

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#0F172A]">

      {/* Header */}
      <header
        className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo size="sm" />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#64748B] md:flex">
            <a href="#home" className="transition-colors hover:text-[#0284C7]">
              Home
            </a>
            <a href="#features" className="transition-colors hover:text-[#0284C7]">
              Features
            </a>
            <a href="#about" className="transition-colors hover:text-[#0284C7]">
              How it works
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Button variant="ghost" asChild size="sm">
              <Link to="/login">Login</Link>
            </Button>

            <Button asChild size="sm">
              <Link to="/register">
                Join the Vault
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-b from-[#E0F2FE] via-[#F0F9FF] to-white py-20 sm:py-28"
      >
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">

          <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-3 py-1 text-xs font-semibold text-[#0284C7] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
            A private study space for our friends 
            <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
          </span>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl lg:leading-[1.12]">
            Notes are better when they're{' '}
            <span className="text-[#0284C7]">just a click away.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg">
            All our study notes, neatly organized in one place.
            Find what you need, read it, and request anything that's missing.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild>
              <Link to="/login">
                Enter StudyVault
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>

            <Button size="lg" variant="outline" asChild>
              <Link to="/register">Create Account</Link>
            </Button>

            <Button size="lg" variant="secondary" asChild>
              <a href="/studyvault.apk" download>
                Download Android App
              </a>
            </Button>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-[#64748B]">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#0284C7]" />
              Organized notes
            </span>

            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#0284C7]" />
              Easy PDF reading
            </span>

            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#0284C7]" />
              Request missing notes
            </span>
          </div>
        </div>
      </section>

      {/* Friendly Rules */}
      <section className="px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-4xl rounded-2xl border border-sky-100 bg-[#F0F9FF] p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-[#0284C7] shadow-sm">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <div className="flex-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
                A little reminder 
              </span>

              <h2 className="mt-1 text-xl font-bold text-[#0F172A] sm:text-2xl">
                Hey friends, don't be that person.
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                StudyVault is here for notes, not nonsense.
                Let's keep this little space useful and respectful.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">

                <div className="flex items-start gap-2 text-sm text-[#334155]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                  Use it to read study notes.
                </div>

                <div className="flex items-start gap-2 text-sm text-[#334155]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                  Request notes if something is missing.
                </div>

                <div className="flex items-start gap-2 text-sm text-[#334155]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                  Respect everyone and their privacy.
                </div>

                <div className="flex items-start gap-2 text-sm text-[#334155]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                  No trolling, spam or misuse.
                </div>

              </div>

              <div className="mt-5 rounded-lg bg-white px-4 py-3 text-sm text-[#334155]">
                <span className="font-semibold text-[#075985]">
                  Final warning:
                </span>{' '}
                Misbehave or misuse the platform, and your access may be removed.
                We're friends, but rules are rules. 😎
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section
        id="about"
        className="border-t border-[#E2E8F0] bg-[#F0F9FF]/70 py-16 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">

          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A]">
              Three steps. That's it.
            </h2>

            <p className="mt-3 text-[#64748B]">
              Get in, find your notes and you're ready.
            </p>
          </div>

          <p className="mx-auto mt-12 max-w-4xl text-center text-base leading-8 text-[#64748B]">
            <strong className="text-[#0F172A]">01 Login.</strong> Enter your account and open your personal study space.{' '}
            <strong className="text-[#0F172A]">02 Find Your Notes.</strong> Browse subjects, explore chapters and read available PDFs.{' '}
            <strong className="text-[#0F172A]">03 Request What’s Missing.</strong> Can’t find a note? Send a request and wait for the admin.
          </p>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">

          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A]">
              Everything you need. Nothing extra.
            </h2>

            <p className="mt-3 text-[#64748B]">
              Your study material, organized and ready whenever you need it.
            </p>
          </div>

          <p className="mx-auto mt-12 max-w-4xl text-center text-base leading-8 text-[#64748B]">
            <strong className="text-[#0F172A]">All Notes in One Place.</strong> Browse your available study material without searching everywhere.{' '}
            <strong className="text-[#0F172A]">Subject & Chapter Wise.</strong> Everything is organized neatly so you can find the right topic.{' '}
            <strong className="text-[#0F172A]">Read PDFs Easily.</strong> Open and read your notes directly inside StudyVault.{' '}
            <strong className="text-[#0F172A]">Quick Search.</strong> Looking for a particular note? Find it in seconds.{' '}
            <strong className="text-[#0F172A]">Request Missing Notes.</strong> Can’t find what you need? Send a request to the admin.{' '}
            <strong className="text-[#0F172A]">Save Your Favourites.</strong> Bookmark useful notes and find them whenever you need.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6">

          <Logo size="sm" showSubtitle />

          <div className="flex flex-wrap items-center gap-6 text-sm text-[#64748B]">
            <a href="#about" className="transition-colors hover:text-[#0284C7]">
              About
            </a>

            <a
              href="mailto:support@studyvault.app"
              className="transition-colors hover:text-[#0284C7]"
            >
              Contact
            </a>

            <Link
              to="/privacy-policy"
              className="transition-colors hover:text-[#0284C7]"
            >
              Privacy Policy
            </Link>

            <Link
              to="/terms"
              className="transition-colors hover:text-[#0284C7]"
            >
              Terms
            </Link>
          </div>

          <p className="text-xs text-[#64748B]">
            © {new Date().getFullYear()} StudyVault. Made with 💙
          </p>
        </div>
      </footer>
    </div>
  )
}
