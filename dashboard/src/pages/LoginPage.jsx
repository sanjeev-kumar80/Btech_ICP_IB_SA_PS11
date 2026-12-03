import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ArrowRight, BookOpen, LockKeyhole } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import { Button } from '../components/ui/button.jsx'
import { ThemeToggle } from '../components/ui/theme-toggle.jsx'

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Enter your password'),
})

function LoginPage() {
  const { token, login } = useAuth()
  const location = useLocation()
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })
  const redirectTo = location.state?.from?.pathname || '/'

  if (token) return <Navigate to={redirectTo} replace />

  async function onSubmit(values) {
    setError('')
    try {
      await login(values)
    } catch (requestError) {
      setError(requestError.message || 'Unable to sign in. Try again.')
    }
  }

  return (
    <main className="grid min-h-screen bg-paper lg:grid-cols-[1fr_0.82fr]">
      <ThemeToggle className="fixed right-4 top-4 z-20" />
      <section className="relative hidden overflow-hidden border-r border-line bg-[#f3eddf] p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-32 -top-32 size-[440px] rounded-full border border-[#e3d9c4]" />
        <div className="absolute -right-16 -top-16 size-[310px] rounded-full border border-[#e3d9c4]" />
        <a className="relative z-10 flex items-center gap-3 text-primary" href="/">
          <span className="grid size-10 place-items-center rounded-md bg-primary text-white"><BookOpen size={20} /></span>
          <span className="text-lg font-extrabold">Munim AI</span>
        </a>
        <div className="relative z-10 max-w-xl pb-12">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.1em] text-lena">Aapka hisaab, aapke paas</p>
          <h1 className="text-4xl font-extrabold leading-tight text-primary xl:text-5xl">A simpler khata for your dukaan.</h1>
          <p className="mt-5 max-w-md text-base leading-7 text-muted">Manage customer balances and review every ledger entry from one private workspace.</p>
        </div>
        <p className="relative z-10 text-xs text-muted">Local-first ledger · Built for everyday trade</p>
      </section>
      <section className="flex min-h-screen items-center justify-center px-5 py-12">
        <div className="w-full max-w-[390px]">
          <a className="mb-12 flex items-center gap-3 text-primary lg:hidden" href="/">
            <span className="grid size-9 place-items-center rounded-md bg-primary text-white"><BookOpen size={18} /></span>
            <span className="font-extrabold">Munim AI</span>
          </a>
          <div className="mb-8">
            <span className="mb-5 grid size-11 place-items-center rounded-lg border border-line bg-white text-primary shadow-sm"><LockKeyhole size={19} /></span>
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-lena">Owner sign in</p>
            <h1 className="mt-2 text-2xl font-extrabold text-ink">Welcome back</h1>
            <p className="mt-2 text-sm leading-6 text-muted">Sign in to open your shop ledger.</p>
          </div>
          <form className="grid gap-5" onSubmit={handleSubmit(onSubmit)}>
            <label className="grid gap-2 text-sm font-semibold text-ink">Email address
              <input {...register('email')} autoComplete="username" className="h-11 rounded-md border border-line bg-white px-3 text-sm font-normal text-ink placeholder:text-[#a0a4a1]" type="email" placeholder="you@shop.in" />
              {errors.email && <span className="text-xs font-normal text-dena">{errors.email.message}</span>}
            </label>
            <label className="grid gap-2 text-sm font-semibold text-ink">Password
              <input {...register('password')} autoComplete="current-password" className="h-11 rounded-md border border-line bg-white px-3 text-sm font-normal text-ink placeholder:text-[#a0a4a1]" type="password" placeholder="Enter your password" />
              {errors.password && <span className="text-xs font-normal text-dena">{errors.password.message}</span>}
            </label>
            {error && <div role="alert" className="rounded-md border border-[#f0caca] bg-[#fdf0ef] px-3 py-2 text-sm text-dena">{error}</div>}
            <Button className="mt-1 w-full" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'} {!isSubmitting && <ArrowRight size={16} />}</Button>
          </form>
          <p className="mt-7 border-t border-line pt-5 text-xs leading-5 text-muted">Your ledger is private to your owner account. <Link className="font-bold text-primary" to="/setup">Create owner account</Link>.</p>
        </div>
      </section>
    </main>
  )
}

export default LoginPage
