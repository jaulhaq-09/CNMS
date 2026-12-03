import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { logout } from '../store/authSlice'
import api from '../services/api'
import authService from '../services/authService'
import { BMS_LOGO_DATA_URL } from '../assets/coverAssets'

const RULES = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'An uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { label: 'A lowercase letter', test: (p) => /[a-z]/.test(p) },
  { label: 'A number', test: (p) => /\d/.test(p) },
]

const inputCls =
  'w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFD] pl-3.5 pr-10 py-2.5 text-sm text-[#0B152B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-colors'

export default function ChangePasswordPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector((state) => state.auth.user)

  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }))
  const allRulesOk = RULES.every((r) => r.test(form.newPassword))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!allRulesOk) return setError('Your new password does not meet all the rules below.')
    if (form.newPassword !== form.confirm) return setError('The two new passwords do not match.')
    if (form.newPassword === form.currentPassword) return setError('Choose a password different from the temporary one.')

    setBusy(true)
    try {
      await api.post('/api/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      })
      toast.success('Password updated. Please sign in with your new password.')
      dispatch(logout())
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Could not change the password.')
    } finally {
      setBusy(false)
    }
  }

  const handleCancel = async () => {
    const refreshToken = authService.getRefreshToken()
    try {
      if (refreshToken) await authService.logout(refreshToken)
    } catch {
      toast.error(
        'Signed out here, but the server could not revoke this session. It will expire automatically.'
      )
    } finally {
      dispatch(logout())
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="min-h-screen bg-[#F2F6FC] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#DCE5F2] shadow-xl shadow-[#0B152B]/10 overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#1E3A8A] via-[#D4A037] to-[#0D9488]" />
        <div className="p-8">
          <div className="flex items-center justify-center gap-3 mb-5">
            <img src={BMS_LOGO_DATA_URL} alt="BMS Crest" className="h-10 w-10 object-contain" />
            <div className="h-11 w-11 rounded-2xl bg-[#FFFBF2] border border-[#F4DBA3] flex items-center justify-center">
              <ShieldCheck size={22} className="text-[#8F6317]" />
            </div>
          </div>
          <h1 className="font-serif text-2xl font-semibold text-[#0B152B] text-center">
            Set your own password
          </h1>
          <p className="text-sm text-[#475569] text-center mt-1.5 mb-6">
            {user?.firstName ? `Welcome, ${user.firstName}. ` : ''}
            You signed in with a temporary password. Choose a new one to continue.
          </p>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3.5 py-2.5">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                Temporary password
              </label>
              <input
                type={show ? 'text' : 'password'}
                name="currentPassword"
                value={form.currentPassword}
                onChange={handleChange}
                required
                autoComplete="current-password"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                New password
              </label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  name="newPassword"
                  value={form.newPassword}
                  onChange={handleChange}
                  required
                  autoComplete="new-password"
                  className={inputCls}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShow((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#1E3A8A] cursor-pointer"
                  aria-label={show ? 'Hide passwords' : 'Show passwords'}
                >
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1">
                {RULES.map((r) => (
                  <li key={r.label} className={`text-xs font-medium ${r.test(form.newPassword) ? 'text-[#0D9488]' : 'text-[#94A3B8]'}`}>
                    {r.test(form.newPassword) ? '✓' : '○'} {r.label}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                Confirm new password
              </label>
              <input
                type={show ? 'text' : 'password'}
                name="confirm"
                value={form.confirm}
                onChange={handleChange}
                required
                autoComplete="new-password"
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] hover:from-[#132651] hover:to-[#2563EB] text-white py-2.5 text-sm font-bold shadow-md disabled:opacity-50 transition-all cursor-pointer"
            >
              {busy ? 'Saving…' : 'Save and continue'}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="w-full text-sm font-semibold text-[#64748B] hover:text-[#0B152B] transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
