import React, { useState } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react'
import authService from '../../services/authService'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await authService.resetPassword(token, newPassword)
      setSuccess(true)
      setTimeout(() => navigate('/login'), 2000)
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed — link may have expired')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="w-full max-w-sm mx-auto text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 border border-red-200 text-red-600">
          <AlertCircle size={22} />
        </div>
        <h1 className="font-serif text-xl font-semibold text-[#0B152B]">Invalid reset link</h1>
        <p className="text-sm text-[#475569]">This password reset link is missing or expired.</p>
        <Link
          to="/forgot-password"
          className="inline-block text-sm font-bold text-[#1E3A8A] hover:text-[#2563EB]"
        >
          Request a new reset link &rarr;
        </Link>
      </div>
    )
  }

  if (success) {
    return (
      <div className="w-full max-w-sm mx-auto text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#0D9488]">
          <CheckCircle2 size={24} />
        </div>
        <h1 className="font-serif text-xl font-semibold text-[#0B152B]">Password updated</h1>
        <p className="text-sm text-[#475569]">Redirecting you cleanly to sign in...</p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <span className="h-10 w-10 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#1E3A8A] flex items-center justify-center">
          <KeyRound size={19} />
        </span>
        <div>
          <h1 className="font-serif text-xl font-bold text-[#0B152B]">Reset Password</h1>
          <p className="text-xs text-[#64748B]">Create a strong new institutional password</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 text-sm">
            {error}
          </div>
        )}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#334155] mb-1.5">
            New Password
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            placeholder="Minimum 8 characters"
            className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFD] px-3.5 py-2.5 text-sm text-[#0B152B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-colors"
          />
          <p className="text-xs text-[#64748B] mt-2 leading-relaxed">
            At least 8 characters with an uppercase letter, a lowercase letter, and a number.
          </p>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] hover:from-[#132651] hover:to-[#2563EB] text-white py-2.5 text-sm font-bold shadow-md disabled:opacity-50 transition-all cursor-pointer"
        >
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>
    </div>
  )
}
