import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { ShieldCheck } from 'lucide-react'
import { loginSuccess } from '../../store/authSlice'
import authService from '../../services/authService'

export default function TwoFactorVerify() {
  const [otpCode, setOtpCode] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const challengeToken = location.state?.challengeToken

  if (!challengeToken) {
    navigate('/login')
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await authService.verify2FA(challengeToken, otpCode)
      const { user, token, refreshToken } = res.data.data
      dispatch(loginSuccess({ user, token, refreshToken }))
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid code')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="flex items-center gap-3 mb-4">
        <span className="h-10 w-10 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#1E3A8A] flex items-center justify-center">
          <ShieldCheck size={20} />
        </span>
        <div>
          <h1 className="font-serif text-xl font-bold text-[#0B152B]">Two-Factor Check</h1>
          <p className="text-xs text-[#64748B]">Verification step required</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-[#475569]">
          Enter the 6-digit code from your authenticator app, or a backup code.
        </p>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 text-sm">
            {error}
          </div>
        )}

        <input
          type="text"
          value={otpCode}
          onChange={(e) => setOtpCode(e.target.value)}
          required
          placeholder="123456"
          maxLength={8}
          className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFD] px-4 py-3 text-xl font-bold tracking-[0.3em] text-center text-[#0B152B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-colors"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] hover:from-[#132651] hover:to-[#2563EB] text-white py-3 text-sm font-bold shadow-md disabled:opacity-50 transition-all cursor-pointer"
        >
          {loading ? 'Verifying...' : 'Verify & Continue'}
        </button>
      </form>
    </div>
  )
}
