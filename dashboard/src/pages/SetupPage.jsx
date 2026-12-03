import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, BookOpen, Store } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '../auth/useAuth.js'
import { Button } from '../components/ui/button.jsx'
import { ThemeToggle } from '../components/ui/theme-toggle.jsx'

const setupSchema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
  waNumber: z.string().trim().optional().default(''),
})

function SetupPage() {
  const { token, setup } = useAuth()
  const [serverError, setServerError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(setupSchema),
    defaultValues: { name: '', email: '', password: '', waNumber: '' },
  })

  if (token) return <Navigate to="/" replace />

  async function onSubmit(values) {
    setServerError('')
    try {
      await setup(values)
    } catch (error) {
      setServerError(error.message || 'Could not complete first-run setup.')
    }
  }

  return (
    <main className="grid min-h-screen bg-paper lg:grid-cols-[1fr_0.82fr]">
      <ThemeToggle className="fixed right-4 top-4 z-20" />
      <section className="relative hidden overflow-hidden border-r border-line bg-[#f3eddf] p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-32 -top-32 size-[440px] rounded-full border border-[#e3d9c4]" />
        <a className="relative z-10 flex items-center gap-3 text-primary" href="/"><span className="grid size-10 place-items-center rounded-md bg-primary text-white"><BookOpen size={20} /></span><span className="text-lg font-extrabold">Munim AI</span></a>
        <div className="relative z-10 max-w-xl pb-12"><p className="mb-4 text-xs font-bold uppercase tracking-[0.1em] text-lena">First-run setup</p><h1 className="text-4xl font-extrabold leading-tight text-primary xl:text-5xl">Set up your shop account.</h1><p className="mt-5 max-w-md text-base leading-7 text-muted">Create the private owner account that protects every customer and ledger entry.</p></div>
        <p className="relative z-10 text-xs text-muted">Local-first ledger · Built for everyday trade</p>
      </section>
      <section className="flex min-h-screen items-center justify-center px-5 py-12">
        <div className="w-full max-w-[390px]">
          <div className="mb-8"><span className="mb-5 grid size-11 place-items-center rounded-lg border border-line bg-white text-primary shadow-sm"><Store size={19} /></span><p className="text-xs font-bold uppercase tracking-[0.1em] text-lena">Create owner account</p><h1 className="mt-2 text-2xl font-extrabold text-ink">Welcome to Munim AI</h1><p className="mt-2 text-sm leading-6 text-muted">Use the details you want associated with this shop.</p></div>
          <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)}>
            <label className="grid gap-1.5 text-sm font-semibold">Shop owner name<input {...register('name')} className="h-11 rounded-md border border-line bg-white px-3 text-sm font-normal" placeholder="Rakesh Sharma" />{errors.name && <span className="text-xs font-normal text-dena">{errors.name.message}</span>}</label>
            <label className="grid gap-1.5 text-sm font-semibold">Email address<input {...register('email')} type="email" autoComplete="username" className="h-11 rounded-md border border-line bg-white px-3 text-sm font-normal" placeholder="you@shop.in" />{errors.email && <span className="text-xs font-normal text-dena">{errors.email.message}</span>}</label>
            <label className="grid gap-1.5 text-sm font-semibold">Password<input {...register('password')} type="password" autoComplete="new-password" className="h-11 rounded-md border border-line bg-white px-3 text-sm font-normal" placeholder="At least 8 characters" />{errors.password && <span className="text-xs font-normal text-dena">{errors.password.message}</span>}</label>
            <label className="grid gap-1.5 text-sm font-semibold">WhatsApp number <span className="font-normal text-muted">(optional)</span><input {...register('waNumber')} type="tel" className="h-11 rounded-md border border-line bg-white px-3 text-sm font-normal" placeholder="+91 98765 43210" /></label>
            {serverError && <p className="rounded-md border border-[#f0caca] bg-[#fdf0ef] px-3 py-2 text-sm text-dena" role="alert">{serverError}</p>}
            <Button className="mt-2 w-full" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Creating account…' : 'Create account'} {!isSubmitting && <ArrowRight size={16} />}</Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted">Already set up? <Link className="font-bold text-primary" to="/login">Sign in</Link></p>
        </div>
      </section>
    </main>
  )
}

export default SetupPage
