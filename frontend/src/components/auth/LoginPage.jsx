import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, GraduationCap, Layers, ShieldCheck } from 'lucide-react'
import { loginStart, loginSuccess, loginFailure } from '../../store/authSlice'
import api from '../../services/api'
import { BMS_LOGO_DATA_URL } from '../../assets/coverAssets'

const ROLE_META = {
  SUPER_ADMIN: {
    label: 'ADMIN',
    subtitle: 'Central Consolidation & Publishing',
    icon: ShieldCheck,
    cls: 'from-[#0B152B] to-[#0F766E] focus:ring-[#0D9488]',
  },
  ADMIN: {
    label: 'ADMIN',
    subtitle: 'Central Consolidation & Publishing',
    icon: ShieldCheck,
    cls: 'from-[#0B152B] to-[#0F766E] focus:ring-[#0D9488]',
  },
  COORDINATOR: {
    label: 'COORDINATOR',
    subtitle: 'Cluster Review & Momentum Report Desk',
    icon: Layers,
    cls: 'from-[#92400E] to-[#D97706] focus:ring-[#D4A037]',
  },
  FACULTY: {
    label: 'FACULTY',
    subtitle: 'Submit Events, Publications & Patents',
    icon: GraduationCap,
    cls: 'from-[#1E3A8A] to-[#4338CA] focus:ring-[#2563EB]',
  },
}

export default function LoginPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [roleLoading, setRoleLoading] = useState(null)
  const [localError, setLocalError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [roleSelection, setRoleSelection] = useState(null)

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const completeLogin = (payload) => {
    dispatch(
      loginSuccess({
        user: payload.user,
        token: payload.token,
        refreshToken: payload.refreshToken,
      })
    )
    navigate('/dashboard')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError('')
    setLoading(true)
    dispatch(loginStart())

    try {
      const { data: response } = await api.post('/api/auth/login', form)
      const payload = response.data

      if (payload.requiresTwoFactor) {
        navigate('/verify-2fa', { state: { challengeToken: payload.challengeToken } })
        return
      }

      if (payload.requiresRoleSelection) {
        setRoleSelection({
          email: form.email,
          password: form.password,
          availableRoles: payload.availableRoles || ['FACULTY'],
        })
        return
      }

      completeLogin(payload)
    } catch (err) {
      const message =
        err.response?.data?.message || 'Login failed. Please check your credentials.'
      dispatch(loginFailure(message))
      setLocalError(message)
    } finally {
      setLoading(false)
    }
  }

  const handleRoleSelect = async (role) => {
    if (!roleSelection) return
    setRoleLoading(role)
    setLocalError('')

    try {
      const { data: response } = await api.post('/api/auth/login', {
        email: roleSelection.email,
        password: roleSelection.password,
        selectedRole: role,
      })
      const payload = response.data

      if (payload.requiresTwoFactor) {
        navigate('/verify-2fa', { state: { challengeToken: payload.challengeToken } })
        return
      }

      completeLogin(payload)
    } catch (err) {
      const message =
        err.response?.data?.message || 'Login failed. Please select your role again.'
      setLocalError(message)
    } finally {
      setRoleLoading(null)
    }
  }

  // --- Role selection view ---
  if (roleSelection) {
    const rawRoles =
      Array.isArray(roleSelection.availableRoles) && roleSelection.availableRoles.length > 0
        ? roleSelection.availableRoles
        : ['FACULTY']
    const validKeys = ['SUPER_ADMIN', 'ADMIN', 'COORDINATOR', 'FACULTY']
    const roles = rawRoles.filter((r) => validKeys.includes(r))
    if (roles.length === 0) roles.push('FACULTY')

    return (
      <div className="w-full max-w-sm mx-auto">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <img
              src={BMS_LOGO_DATA_URL}
              alt="BMS Institute of Technology and Management crest"
              className="w-16 h-16 rounded-full object-contain bg-[#F2F6FC] p-1 shadow-sm border border-[#D4A037]/50"
            />
          </div>

          <h1 className="font-serif text-2xl font-bold text-[#0B152B] tracking-tight">
            BMSIT&amp;M Pulse
          </h1>
          <p className="text-[#475569] text-sm mt-0.5 mb-5">Choose an account role to continue</p>

          <div className="text-left text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
            Continue as:
          </div>

          {localError && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs px-3.5 py-2.5 text-left">
              {localError}
            </div>
          )}

          <div className="space-y-3">
            {roles.map((role) => {
              const meta = ROLE_META[role] || ROLE_META.FACULTY
              const RoleIcon = meta.icon
              const isSelected = roleLoading === role

              return (
                <button
                  key={role}
                  type="button"
                  disabled={!!roleLoading}
                  onClick={() => handleRoleSelect(role)}
                  className={`w-full py-3 px-4 rounded-xl bg-gradient-to-r ${meta.cls} text-white transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-60 flex items-center justify-between cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2`}
                >
                  <div className="flex items-center gap-3 text-left">
                    <span className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                      <RoleIcon size={18} />
                    </span>
                    <div>
                      <span className="block font-bold text-sm tracking-wide uppercase">
                        {isSelected ? 'Signing in…' : meta.label}
                      </span>
                      <span className="block text-[11px] text-white/80 font-normal">
                        {meta.subtitle}
                      </span>
                    </div>
                  </div>
                  <ArrowRight size={16} className="shrink-0 opacity-85" />
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setRoleSelection(null)
              setLocalError('')
            }}
            className="w-full text-center text-sm font-semibold text-[#64748B] hover:text-[#0B152B] py-2 mt-4 transition-colors cursor-pointer"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    )
  }

  // --- Normal email & password sign-in form ---
  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#EDF2F9]">
        <img
          src={BMS_LOGO_DATA_URL}
          alt="BMS Institute of Technology and Management crest"
          className="w-11 h-11 rounded-full object-contain bg-[#F2F6FC] p-0.5 ring-2 ring-[#D4A037]/50"
        />
        <div>
          <h1 className="font-serif text-xl font-bold text-[#0B152B] leading-tight">
            BMSIT&amp;M <span className="text-[#1E3A8A]">CNMS</span>
          </h1>
          <p className="text-[#64748B] text-[11.5px] font-medium">
            Faculty, Coordinator &amp; Admin Portal
          </p>
        </div>
      </div>

      <h2 className="font-serif text-2xl font-semibold text-[#0B152B] mb-1">Welcome back</h2>
      <p className="text-[#475569] text-sm mb-6">Sign in with your institutional ID to continue.</p>

      {localError && (
        <div className="mb-5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3.5 py-2.5">
          {localError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-wider text-[#334155] mb-1.5">
            College email
          </label>
          <input
            id="login-email"
            type="email"
            name="email"
            required
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFD] px-3.5 py-2.5 text-sm text-[#0B152B] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-colors"
            placeholder="yourname@bmsit.in"
          />
        </div>

        <div>
          <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wider text-[#334155] mb-1.5">
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              required
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFD] pl-3.5 pr-10 py-2.5 text-sm text-[#0B152B] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-colors"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#94A3B8] hover:text-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] transition-colors cursor-pointer"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between text-xs font-medium pt-0.5">
          <Link to="/forgot-username" className="text-[#475569] hover:text-[#1E3A8A] transition-colors">
            Forgot username?
          </Link>
          <Link to="/forgot-password" className="text-[#475569] hover:text-[#1E3A8A] transition-colors">
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] hover:from-[#132651] hover:to-[#2563EB] text-white py-3 text-sm font-bold shadow-md shadow-[#0B152B]/15 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#D4A037] focus:ring-offset-2 disabled:opacity-50 disabled:translate-y-0 disabled:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
        >
          <span>{loading ? 'Signing in…' : 'Sign in to Portal'}</span>
          {!loading && <ArrowRight size={15} className="text-[#FDE68A]" />}
        </button>
      </form>

      <div className="mt-6 border-t border-[#EDF2F9] pt-5 text-center">
        <p className="text-xs leading-5 text-[#64748B]">
          Accounts are provisioned by your college administrator using your official email.
        </p>
        <Link
          to="/register"
          className="mt-2 inline-block text-xs font-bold text-[#8F6317] hover:text-[#6E490A] focus:outline-none focus:underline"
        >
          Need an account? View onboarding access guide &rarr;
        </Link>
      </div>
    </div>
  )
}
