import { useEffect, useState } from 'react'
import { KeyRound, Save, ShieldCheck, UserRound } from 'lucide-react'
import { useAuth } from '../auth/useAuth.js'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { fetchProfile } from '../services/dashboardData.js'

const blankPassword = { currentPassword: '', newPassword: '', confirmPassword: '' }

export default function ProfilePage() {
  const { owner, updateProfile, changePassword } = useAuth()
  const [profile, setProfile] = useState({ name: owner?.name || '', businessName: owner?.businessName || '', businessType: owner?.businessType || '', email: owner?.email || '', waNumber: owner?.waNumber || '' })
  const [password, setPassword] = useState(blankPassword)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [error, setError] = useState('')
  const [profileSaved, setProfileSaved] = useState(false)
  const [passwordSaved, setPasswordSaved] = useState(false)

  useEffect(() => {
    let active = true
    fetchProfile().then((data) => {
      if (!active) return
      setProfile({ name: data.name || '', businessName: data.businessName || '', businessType: data.businessType || '', email: data.email || '', waNumber: data.waNumber || '' })
      setLoading(false)
    }).catch((requestError) => { if (active) { setError(requestError.message || 'Profile could not be loaded.'); setLoading(false) } })
    return () => { active = false }
  }, [])

  async function saveProfile(event) {
    event.preventDefault(); setBusy(true); setError(''); setProfileSaved(false)
    try { const updated = await updateProfile(profile); setProfile({ name: updated.name || '', businessName: updated.businessName || '', businessType: updated.businessType || '', email: updated.email || '', waNumber: updated.waNumber || '' }); setProfileSaved(true) }
    catch (requestError) { setError(requestError.message || 'Profile could not be saved.') }
    finally { setBusy(false) }
  }

  async function savePassword(event) {
    event.preventDefault(); setPasswordBusy(true); setError(''); setPasswordSaved(false)
    if (password.newPassword !== password.confirmPassword) { setError('New password and confirmation must match.'); setPasswordBusy(false); return }
    try { await changePassword({ currentPassword: password.currentPassword, newPassword: password.newPassword }); setPassword(blankPassword); setPasswordSaved(true) }
    catch (requestError) { setError(requestError.message || 'Password could not be changed.') }
    finally { setPasswordBusy(false) }
  }

  if (loading) return <p className="p-8 text-sm text-muted">Loading owner profile…</p>
  if (error && !profile.email) return <ErrorState title="Profile unavailable" message={error} onRetry={() => window.location.reload()} />

  const initials = (profile.name || 'Munim').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return <div className="grid gap-6">
    <div><p className="text-xs font-bold uppercase tracking-widest text-primary">Your account</p><h1 className="mt-2 text-2xl font-extrabold">Owner profile</h1><p className="mt-1 text-sm text-muted">Keep your shop details and sign-in security up to date.</p></div>
    {error && <p role="alert" className="rounded-md bg-dena-soft p-3 text-sm text-dena">{error}</p>}
    <Card><CardContent className="flex flex-wrap items-center gap-4 p-5"><span className="grid size-16 place-items-center rounded-2xl bg-primary-solid text-xl font-extrabold text-white">{initials}</span><div className="min-w-0 flex-1"><p className="text-lg font-extrabold text-ink">{profile.name || 'Owner'}</p><p className="text-sm text-muted">{profile.businessName || 'Business name not set'}{profile.businessType ? ` · ${profile.businessType}` : ''}</p><p className="mt-1 text-xs text-muted">{profile.email}</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-lena-soft px-3 py-1.5 text-xs font-bold text-lena"><ShieldCheck size={14} /> Owner account</span></CardContent></Card>
    <Card><CardHeader className="flex-row items-center gap-3"><UserRound className="text-primary" size={19} /><div><CardTitle>Profile and shop</CardTitle><p className="mt-1 text-xs text-muted">Used for your account and WhatsApp owner access.</p></div></CardHeader><CardContent><form className="grid gap-4 md:grid-cols-2" onSubmit={saveProfile}>
      <label className="grid gap-1.5 text-sm font-semibold">Your name<input required maxLength={80} className="h-10 rounded-md border border-line bg-surface px-3 font-normal" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label>
      <label className="grid gap-1.5 text-sm font-semibold">Email<input required type="email" maxLength={254} className="h-10 rounded-md border border-line bg-surface px-3 font-normal" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
      <label className="grid gap-1.5 text-sm font-semibold">Shop or business name<input maxLength={100} className="h-10 rounded-md border border-line bg-surface px-3 font-normal" value={profile.businessName} onChange={(event) => setProfile({ ...profile, businessName: event.target.value })} placeholder="e.g. Sharma General Store" /></label>
      <label className="grid gap-1.5 text-sm font-semibold">Business type<input maxLength={60} className="h-10 rounded-md border border-line bg-surface px-3 font-normal" value={profile.businessType} onChange={(event) => setProfile({ ...profile, businessType: event.target.value })} placeholder="Retail, services…" /></label>
      <label className="grid gap-1.5 text-sm font-semibold md:col-span-2">Owner WhatsApp number <span className="text-xs font-normal text-muted">Changing this also updates the owner number in your allowed sender list.</span><input type="tel" maxLength={40} className="h-10 rounded-md border border-line bg-surface px-3 font-normal md:max-w-md" value={profile.waNumber} onChange={(event) => setProfile({ ...profile, waNumber: event.target.value })} placeholder="+91…" /></label>
      <div className="flex items-center gap-3 md:col-span-2"><Button disabled={busy}>{busy ? 'Saving…' : <><Save size={15} /> Save profile</>}</Button>{profileSaved && <span className="text-sm font-semibold text-lena" role="status">Profile saved.</span>}</div>
    </form></CardContent></Card>
    <Card><CardHeader className="flex-row items-center gap-3"><KeyRound className="text-primary" size={19} /><div><CardTitle>Change password</CardTitle><p className="mt-1 text-xs text-muted">At least 8 characters. Changing it signs out other active sessions.</p></div></CardHeader><CardContent><form className="grid gap-4 md:grid-cols-3" onSubmit={savePassword}>
      <label className="grid gap-1.5 text-sm font-semibold">Current password<input required type="password" autoComplete="current-password" className="h-10 rounded-md border border-line bg-surface px-3 font-normal" value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} /></label>
      <label className="grid gap-1.5 text-sm font-semibold">New password<input required minLength={8} maxLength={72} type="password" autoComplete="new-password" className="h-10 rounded-md border border-line bg-surface px-3 font-normal" value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} /></label>
      <label className="grid gap-1.5 text-sm font-semibold">Confirm new password<input required minLength={8} maxLength={72} type="password" autoComplete="new-password" className="h-10 rounded-md border border-line bg-surface px-3 font-normal" value={password.confirmPassword} onChange={(event) => setPassword({ ...password, confirmPassword: event.target.value })} /></label>
      <div className="flex items-center gap-3 md:col-span-3"><Button variant="outline" disabled={passwordBusy}>{passwordBusy ? 'Updating…' : 'Change password'}</Button>{passwordSaved && <span className="text-sm font-semibold text-lena" role="status">Password changed. Other sessions have been signed out.</span>}</div>
    </form></CardContent></Card>
  </div>
}
