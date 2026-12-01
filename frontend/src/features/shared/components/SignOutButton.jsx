import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth'

const SignOutButton = () => {
  const [error, setError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const { handleLogout } = useAuth()
  const navigate = useNavigate()

  const signOut = async () => {
    setError('')
    setSigningOut(true)
    try {
      await handleLogout()
      navigate('/login', { replace: true })
    } catch (requestError) {
      console.error('Sign out failed', requestError)
      setError('Could not sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={signOut}
        disabled={signingOut}
        className="h-11 rounded-full border border-[var(--dc-border)] px-5 text-xs font-semibold text-walnut transition-colors hover:border-walnut disabled:opacity-50"
      >
        {signingOut ? 'Signing out…' : 'Sign out'}
      </button>
      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
    </div>
  )
}

export default SignOutButton
