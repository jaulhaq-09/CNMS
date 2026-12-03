import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, MailCheck } from 'lucide-react'

export default function RecoveryForm({ title, intro, buttonLabel, doneText, onSubmit }) {
  const [identifier, setIdentifier] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await onSubmit(identifier.trim())
      setSent(true)
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="w-full max-w-sm mx-auto text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center">
          <MailCheck size={24} className="text-[#0D9488]" />
        </div>
        <h1 className="font-serif text-2xl font-semibold text-[#0B152B] mb-2">Check your email</h1>
        <p className="text-sm text-[#475569] leading-relaxed mb-6">{doneText}</p>
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1E3A8A] hover:text-[#2563EB] transition-colors"
        >
          <ArrowLeft size={15} /> Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm mx-auto">
      <h1 className="font-serif text-2xl font-semibold text-[#0B152B] mb-1.5">{title}</h1>
      <p className="text-[#475569] text-sm leading-relaxed mb-6">{intro}</p>

      {error && (
        <div className="mb-5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3.5 py-2.5">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#334155] mb-1.5">
            College email or phone number
          </label>
          <input
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            maxLength={120}
            autoComplete="username"
            placeholder="yourname@bmsit.in or 98xxxxxxxx"
            className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFD] px-3.5 py-2.5 text-sm text-[#0B152B] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-colors"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] hover:from-[#132651] hover:to-[#2563EB] text-white py-2.5 text-sm font-bold shadow-md disabled:opacity-50 transition-all cursor-pointer"
        >
          {loading ? 'Sending…' : buttonLabel}
        </button>
      </form>

      <p className="text-sm text-[#64748B] mt-6 text-center">
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-[#1E3A8A] hover:text-[#2563EB] transition-colors">
          <ArrowLeft size={14} /> Back to sign in
        </Link>
      </p>
    </div>
  )
}
