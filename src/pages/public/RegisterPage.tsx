import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Lock, Mail, User } from 'lucide-react'
import { toast } from 'sonner'
import { registerSchema, type RegisterInput } from '@/schemas'
import { useAuth } from '@/contexts/AuthContext'
import { Logo } from '@/components/shared/Logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function RegisterPage() {
  const { user, signUp, signInWithGoogle } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard', { replace: true })
    }
  }, [user, navigate])

  const handleGoogleLogin = async () => {
    const res = await signInWithGoogle()
    if (res.error) toast.error(res.error)
  }

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  })

  const onSubmit = async (values: RegisterInput) => {
    const res = await signUp(values.full_name, values.email, values.password)
    if (res.error) {
      toast.error(res.error)
      return
    }
    if (res.needsVerification) {
      toast.success('Account created! Please check your email to verify your account.')
      navigate('/login')
    } else {
      toast.success('Account created successfully!')
      navigate('/student/dashboard')
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#EFF6FF]/60 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-card sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link to="/">
            <Logo size="md" />
          </Link>
          <h1 className="mt-5 text-2xl font-bold text-[#171717]">Create Account</h1>
          <p className="mt-1 text-sm text-[#737373]">Register as a student to access organized notes.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[#171717]">Full Name</label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#737373]" />
              <Input {...register('full_name')} placeholder="Ritesh Sharma" className="pl-9" />
            </div>
            {errors.full_name && <p className="text-xs text-[#DC2626]">{errors.full_name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[#171717]">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#737373]" />
              <Input {...register('email')} type="email" placeholder="you@university.edu" className="pl-9" />
            </div>
            {errors.email && <p className="text-xs text-[#DC2626]">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[#171717]">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#737373]" />
              <Input {...register('password')} type="password" placeholder="At least 8 characters" className="pl-9" />
            </div>
            {errors.password && <p className="text-xs text-[#DC2626]">{errors.password.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[#171717]">Confirm Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#737373]" />
              <Input {...register('confirm_password')} type="password" placeholder="Repeat password" className="pl-9" />
            </div>
            {errors.confirm_password && (
              <p className="text-xs text-[#DC2626]">{errors.confirm_password.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Student Account
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E5E7EB]" />
          <span className="text-xs font-medium text-[#737373]">OR</span>
          <div className="h-px flex-1 bg-[#E5E7EB]" />
        </div>

        <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleGoogleLogin}>
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Continue with Google
        </Button>

        <p className="mt-6 text-center text-sm text-[#737373]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#2563EB] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  )
}
