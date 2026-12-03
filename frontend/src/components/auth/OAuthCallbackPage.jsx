import React, { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, Loader2 } from 'lucide-react'
import { loginSuccess, loginFailure } from '../../store/authSlice'
import api from '../../services/api'

export default function OAuthCallbackPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [error, setError] = useState('')

  useEffect(() => {
    completeOAuthLogin()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const completeOAuthLogin = async () => {
    const accessToken = searchParams.get('accessToken')
    const refreshToken = searchParams.get('refreshToken')

    if (!accessToken) {
      setError('Google sign-in did not return a valid token.')
      setTimeout(() => navigate('/login'), 2000)
      return
    }

    try {
      localStorage.setItem('cnms_token', accessToken)
      const { data: response } = await api.get('/api/auth/me')
      const user = response.data

      dispatch(
        loginSuccess({
          user,
          token: accessToken,
          refreshToken,
        })
      )

      navigate('/dashboard')
    } catch (err) {
      localStorage.removeItem('cnms_token')
      const message =
        err.response?.data?.message || 'Google sign-in failed. Please try again.'
      dispatch(loginFailure(message))
      setError(message)
      setTimeout(() => navigate('/login'), 2000)
    }
  }

  return (
    <div className="w-full max-w-sm mx-auto text-center py-4 space-y-3">
      {error ? (
        <>
          <AlertCircle size={28} className="mx-auto text-red-600" />
          <p className="text-red-700 text-sm font-medium">{error}</p>
          <p className="text-[#64748B] text-xs">Redirecting you back to sign in...</p>
        </>
      ) : (
        <>
          <Loader2 size={28} className="mx-auto text-[#1E3A8A] animate-spin" />
          <p className="text-[#475569] text-sm font-medium">Signing you in with Google...</p>
        </>
      )}
    </div>
  )
}
