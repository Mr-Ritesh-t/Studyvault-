import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Loader2, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { forgotPasswordSchema, type ForgotPasswordInput } from '@/schemas'
import { useAuth } from '@/contexts/AuthContext'
import { Logo } from '@/components/shared/Logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  })

  const onSubmit = async (values: ForgotPasswordInput) => {
    const res = await resetPassword(values.email)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success('If an account exists for that email, a reset link has been sent.')
    reset()
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F3F7F4]/60 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-card sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo size="md" />
          <h1 className="mt-5 text-2xl font-bold text-[#171717]">Reset Password</h1>
          <p className="mt-1 text-sm text-[#737373]">Enter your email and we’ll send you a reset link.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[#171717]">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#737373]" />
              <Input {...register('email')} type="email" placeholder="you@university.edu" className="pl-9" />
            </div>
            {errors.email && <p className="text-xs text-[#DC2626]">{errors.email.message}</p>}
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Send Reset Link
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D] hover:underline">
            <ArrowLeft className="h-4 w-4" /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  )
}
