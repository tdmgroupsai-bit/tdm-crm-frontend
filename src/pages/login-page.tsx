import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles, TrendingUp, Users } from 'lucide-react'
import { useLogin } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import {
  APP_FULL_NAME,
  APP_LEGAL_NAME,
  APP_MARKETING_BLURB,
  APP_NAME,
  APP_TAGLINE,
} from '@/lib/constants'
import { BrandLogo, BrandMark } from '@/components/ui/brand-logo'

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type FormValues = z.infer<typeof schema>

const HIGHLIGHTS = [
  { icon: Users, text: 'Role-based workspaces for Admins, Managers and Sales teams' },
  { icon: Sparkles, text: 'Inbound leads routed to the right person automatically' },
  { icon: TrendingUp, text: 'Live pipeline, workload and conversion analytics' },
]

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const login = useLogin()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  return (
    <div className="relative flex min-h-dvh bg-slate-50">
      <ThemeToggle className="absolute right-4 top-4 z-10" />

      {/* Brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between border-r border-brand-100 bg-gradient-to-br from-brand-50 via-brand-50 to-surface p-12 lg:flex xl:p-16">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex items-center gap-4"
        >
          <div className="rounded-2xl bg-white px-4 py-2.5 ring-1 ring-brand-100">
            <BrandLogo className="h-11" />
          </div>
          <p className="font-display text-lg font-bold tracking-tight text-slate-900">
            {APP_NAME} <span className="text-brand-600">CRM</span>
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="max-w-lg"
        >
          <h1 className="text-gradient-brand text-4xl font-extrabold leading-[1.1] tracking-tight xl:text-5xl">
            {APP_TAGLINE}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-600">{APP_MARKETING_BLURB}</p>

          <ul className="mt-10 flex flex-col gap-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item.text} className="flex items-center gap-3 text-sm text-slate-700">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-brand-600 ring-1 ring-brand-200">
                  <item.icon className="size-4" />
                </span>
                {item.text}
              </li>
            ))}
          </ul>
        </motion.div>

        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} {APP_LEGAL_NAME}
        </p>
      </div>

      {/* Form panel */}
      <div className="flex w-full flex-1 items-center justify-center px-6 py-10 sm:px-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-sm"
        >
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-3">
              <BrandMark className="size-11" />
              <p className="font-display text-lg font-bold text-slate-900">
                {APP_NAME} <span className="text-brand-600">CRM</span>
              </p>
            </div>
            <p className="mt-3 text-sm text-slate-500">{APP_TAGLINE}</p>
          </div>

          <div className="flex items-center gap-2 text-brand-600">
            <ShieldCheck className="size-5" />
            <span className="text-xs font-semibold uppercase tracking-[0.14em]">Secure sign in</span>
          </div>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Welcome back</h2>
          <p className="mt-1 text-sm text-slate-500">Sign in to continue to the TDM CRM.</p>

          <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit((v) => login.mutate(v))}>
            <Field label="Email address" error={errors.email?.message} required>
              <Input
                type="email"
                placeholder="you@company.com"
                leftIcon={<Mail className="size-4" />}
                error={!!errors.email}
                {...register('email')}
              />
            </Field>

            <Field label="Password" error={errors.password?.message} required>
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                leftIcon={<Lock className="size-4" />}
                error={!!errors.password}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="pointer-events-auto text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                }
                {...register('password')}
              />
            </Field>

            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs font-medium text-brand-600 hover:text-brand-700">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" size="lg" loading={login.isPending} className="mt-2 w-full">
              Sign in
            </Button>
          </form>

          <p className="mt-8 text-center text-xs text-slate-400">{APP_FULL_NAME}</p>
        </motion.div>
      </div>
    </div>
  )
}
