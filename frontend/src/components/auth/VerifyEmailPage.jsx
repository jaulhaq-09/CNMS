import React, { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react'
import authService from '../../services/authService'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [status, setStatus] = useState('verifying') // verifying | success | error | pending

  useEffect(() => {
    if (!token) {
      setStatus('pending')
      return
    }

    authService
      .verifyEmail(token)
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'))
  }, [token])

  if (status === 'pending') {
    return (
      <div className="w-full max-w-sm mx-auto text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#1E3A8A]">
          <Mail size={22} />
        </div>
        <h1 className="font-serif text-xl font-semibold text-[#0B152B]">Verify your email</h1>
        <p className="text-sm text-[#475569] leading-relaxed">
          Check your inbox for a verification email to activate your institutional account.
        </p>
        <Link to="/login" className="inline-block text-sm font-bold text-[#1E3A8A] hover:text-[#2563EB]">
          Back to sign in
        </Link>
      </div>
    )
  }

  if (status === 'verifying') {
    return (
      <div className="w-full max-w-sm mx-auto text-center space-y-3 py-4">
        <Loader2 size={26} className="mx-auto text-[#1E3A8A] animate-spin" />
        <p className="text-sm font-medium text-[#475569]">Verifying your institutional email...</p>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="w-full max-w-sm mx-auto text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#0D9488]">
          <CheckCircle2 size={24} />
        </div>
        <h1 className="font-serif text-xl font-semibold text-[#0B152B]">Email Verified</h1>
        <p className="text-sm text-[#475569]">Your BMSIT&amp;M account is active. You may now sign in.</p>
        <Link
          to="/login"
          className="inline-flex w-full justify-center rounded-xl bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] px-4 py-2.5 text-sm font-bold text-white shadow-sm"
        >
          Go to sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm mx-auto text-center space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 border border-red-200 text-red-600">
        <AlertCircle size={22} />
      </div>
      <h1 className="font-serif text-xl font-semibold text-[#0B152B]">Link expired</h1>
      <p className="text-sm text-[#475569]">Verification link is invalid or has already expired.</p>
      <Link to="/login" className="inline-block text-sm font-bold text-[#1E3A8A] hover:text-[#2563EB]">
        Back to sign in
      </Link>
    </div>
  )
}
