import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { BookOpen, Eye, EyeOff, HelpCircle, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { loginSchema, type LoginInput } from '@/schemas'
import { useAuth } from '@/contexts/AuthContext'
import { getPostLoginPath } from '@/utils/homeRoute'
import { Logo } from '@/components/shared/Logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function LoginPage() {
  const { user, signIn, signInWithGoogle, isConfigured } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: unknown } | null)?.from
  const [showPassword, setShowPassword] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  useEffect(() => {
    if (user) {
      navigate(getPostLoginPath(user.role, from), { replace: true })
    }
  }, [user, navigate, from])

  const handleGoogleLogin = async () => {
    setGoogleLoading(true)
    const res = await signInWithGoogle()
    if (res.error) {
      toast.error(res.error)
      setGoogleLoading(false)
    }
  }

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (values: LoginInput) => {
    const res = await signIn(values.email, values.password)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success('Welcome back!')
    if (res.role) navigate(getPostLoginPath(res.role, from), { replace: true })
  }

  return (
    <div className="min-h-[100dvh] grid lg:grid-cols-2 bg-white">
      {/* Left: Sign-In Form */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8">
            <Link to="/">
              <Logo size="md" />
            </Link>
            <h1 className="mt-6 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              Sign in to StudyVault
            </h1>
            <p className="mt-2 text-sm text-[#737373]">
              Access your organized chapter-wise notes and ask doubts directly from PDFs.
            </p>
          </div>

          {/* OAuth Button (Auth 2 style top action) */}
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full h-11 font-medium border-[#E5E7EB] hover:bg-[#EFF6FF] hover:border-[#2563EB]/30"
            disabled={googleLoading}
            onClick={handleGoogleLogin}
          >
            {googleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
            )}
            Continue with Google
          </Button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5E7EB]" />
            <span className="text-xs font-medium uppercase tracking-wider text-[#737373]">or continue with email</span>
            <div className="h-px flex-1 bg-[#E5E7EB]" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[#171717]">Email address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#737373]" />
                <Input
                  {...register('email')}
                  type="email"
                  className="h-11 pl-9"
                />
              </div>
              {errors.email && <p className="text-xs text-[#DC2626]">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-[#171717]">Password</label>
                <Link to="/forgot-password" className="text-xs font-medium text-[#2563EB] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#737373]" />
                <Input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  className="h-11 pl-9 pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-3 text-[#737373] hover:text-[#171717]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-[#DC2626]">{errors.password.message}</p>}
            </div>

            <Button type="submit" className="w-full h-11" size="lg" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign In
            </Button>
          </form>

          {!isConfigured && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <strong>Setup required:</strong> Add <code className="rounded bg-white px-1">VITE_SUPABASE_URL</code> and{' '}
              <code className="rounded bg-white px-1">VITE_SUPABASE_ANON_KEY</code> to your <code className="rounded bg-white px-1">.env</code> file to enable real login.
            </div>
          )}

          <p className="mt-6 text-center text-sm text-[#737373]">
            Don’t have an account?{' '}
            <Link to="/register" className="font-semibold text-[#2563EB] hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </div>

      {/* Right: Split Brand Panel (Desktop) */}
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-[#2563EB] via-[#1D4ED8] to-[#0284C7] p-12 text-white">
        <div className="inline-flex items-center gap-3">
          <img src="/logo.jpg" alt="StudyVault" className="h-11 w-11 rounded-xl bg-white object-cover shadow-md" />
          <span className="text-xl font-bold tracking-tight">StudyVault</span>
        </div>

        <div className="max-w-md space-y-6">
          <h2 className="text-3xl font-bold leading-tight">
            Your complete study notes hub, organized chapter by chapter.
          </h2>
          <div className="space-y-4 text-sm text-blue-100">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                <BookOpen className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="font-semibold text-white">Structured PDF Notes</p>
                <p>Subject-wise and chapter-wise notes ready whenever you revise.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                <HelpCircle className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="font-semibold text-white">Direct Admin Doubt Solving</p>
                <p>Ask questions right from any PDF page and get clear manual answers.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                <ShieldCheck className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="font-semibold text-white">Secure & Private Access</p>
                <p>Protected by Supabase Auth, Row Level Security, and signed URLs.</p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-blue-200">© {new Date().getFullYear()} StudyVault. All rights reserved.</p>
      </div>
    </div>
  )
}
