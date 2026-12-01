import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useSelector } from 'react-redux'
import { useAuth } from '../hooks/useAuth'
import SignOutButton from '../../shared/components/SignOutButton'

const MyAccount = () => {
  const { user, loading } = useSelector((state) => state.auth)
  const { handleUpdateCustomerProfile } = useAuth()
  const navigate = useNavigate()
  const initials = user?.fullname?.trim()?.[0] || 'U'
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [formData, setFormData] = useState({
    fullname: user?.fullname || '',
    contact: user?.contact || '',
    city: user?.city || '',
    state: user?.state || '',
  })

  useEffect(() => {
    setFormData({
      fullname: user?.fullname || '',
      contact: user?.contact || '',
      city: user?.city || '',
      state: user?.state || '',
    })
  }, [user])

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
    setSaved(false)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSaved(false)
    try {
      await handleUpdateCustomerProfile(formData)
      setEditing(false)
      setSaved(true)
    } catch (requestError) {
      setError(requestError.response?.data?.errors?.[0]?.msg || requestError.response?.data?.message || 'Your profile could not be updated. Please try again.')
    }
  }

  return (
    <section className="min-h-[calc(100vh-72px)] bg-cream px-4 py-10 sm:px-6 lg:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--dc-sage)]">Your account</p>
        <h1 className="dc-display mt-3 text-4xl text-walnut sm:text-5xl">My profile</h1>
        <p className="mt-3 text-sm text-[var(--dc-muted)]">Your account information and customer shortcuts.</p>

        <section aria-labelledby="getting-started-heading" className="mt-7 border border-[var(--dc-border)] bg-[#F7F5F0] p-5 sm:p-6">
          <h2 id="getting-started-heading" className="text-lg font-semibold text-walnut">New here? Start in three steps</h2>
          <ol className="mt-3 grid gap-3 text-sm leading-6 text-[var(--dc-muted)] sm:grid-cols-3">
            <li><span className="font-semibold text-walnut">1. Explore:</span> browse local professionals and compare their work.</li>
            <li><span className="font-semibold text-walnut">2. Choose:</span> open a profile to review services, availability, and reviews.</li>
            <li><span className="font-semibold text-walnut">3. Book:</span> send a booking request and follow its status under My bookings.</li>
          </ol>
          <button type="button" onClick={() => navigate('/browse')} className="mt-4 h-10 rounded-full bg-walnut px-5 text-xs font-semibold text-white transition-colors hover:bg-[#34483f]">
            Explore professionals
          </button>
        </section>

        <div className="mt-8 border border-[var(--dc-border)] bg-white p-5 shadow-sm sm:p-8">
          <div className="flex items-center gap-4 border-b border-[var(--dc-border)] pb-6">
            <div aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-full bg-walnut text-xl font-semibold uppercase text-gold">
              {initials}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-walnut">{user?.fullname || 'Your account'}</h2>
              <p className="text-xs text-[var(--dc-muted)]">Customer account</p>
            </div>
          </div>

          {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">{error}</p>}
          {saved && <p role="status" className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700">Your profile was updated.</p>}

          {editing ? (
            <form onSubmit={handleSubmit} className="grid gap-4 py-6 sm:grid-cols-2">
              <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">
                Full name
                <input name="fullname" value={formData.fullname} onChange={handleChange} required minLength={3} maxLength={100} className="mt-1.5 h-11 w-full rounded-lg border border-[var(--dc-border)] px-3 text-sm font-normal normal-case tracking-normal text-walnut outline-none focus:border-[var(--dc-sage)]" />
              </label>
              <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">
                Email address
                <input value={user?.email || ''} disabled className="mt-1.5 h-11 w-full rounded-lg border border-[var(--dc-border)] bg-[#F7F5F0] px-3 text-sm font-normal normal-case tracking-normal text-[var(--dc-muted)]" />
              </label>
              <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">
                Phone number <span className="font-normal normal-case tracking-normal">(optional)</span>
                <input type="tel" name="contact" value={formData.contact} onChange={handleChange} placeholder="+1 555 000 0000" className="mt-1.5 h-11 w-full rounded-lg border border-[var(--dc-border)] px-3 text-sm font-normal normal-case tracking-normal text-walnut outline-none focus:border-[var(--dc-sage)]" />
              </label>
              <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">
                City
                <input name="city" value={formData.city} onChange={handleChange} required maxLength={100} className="mt-1.5 h-11 w-full rounded-lg border border-[var(--dc-border)] px-3 text-sm font-normal normal-case tracking-normal text-walnut outline-none focus:border-[var(--dc-sage)]" />
              </label>
              <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)] sm:col-span-2">
                State or region <span className="font-normal normal-case tracking-normal">(optional)</span>
                <input name="state" value={formData.state} onChange={handleChange} maxLength={100} className="mt-1.5 h-11 w-full rounded-lg border border-[var(--dc-border)] px-3 text-sm font-normal normal-case tracking-normal text-walnut outline-none focus:border-[var(--dc-sage)]" />
              </label>
              <div className="flex gap-3 sm:col-span-2">
                <button type="submit" disabled={loading} className="h-10 rounded-full bg-walnut px-5 text-xs font-semibold text-white transition-colors hover:bg-[#34483f] disabled:opacity-50">
                  {loading ? 'Saving…' : 'Save changes'}
                </button>
                <button type="button" onClick={() => {
                  setEditing(false)
                  setError('')
                  setSaved(false)
                  setFormData({
                    fullname: user?.fullname || '',
                    contact: user?.contact || '',
                    city: user?.city || '',
                    state: user?.state || '',
                  })
                }} className="h-10 rounded-full border border-[var(--dc-border)] px-5 text-xs font-semibold text-walnut">
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <dl className="grid gap-5 py-6 sm:grid-cols-2">
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">Full name</dt>
                  <dd className="mt-1 break-words text-sm text-walnut">{user?.fullname || 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">Email address</dt>
                  <dd className="mt-1 break-words text-sm text-walnut">{user?.email || 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">Phone number</dt>
                  <dd className="mt-1 break-words text-sm text-walnut">{user?.contact || 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">Location</dt>
                  <dd className="mt-1 break-words text-sm text-walnut">{[user?.city, user?.state].filter(Boolean).join(', ') || 'Not provided'}</dd>
                </div>
              </dl>
              <div className="flex flex-col gap-3 border-t border-[var(--dc-border)] pt-6 sm:flex-row">
                <button type="button" onClick={() => setEditing(true)} className="h-11 rounded-full border border-[var(--dc-border)] px-5 text-xs font-semibold text-walnut transition-colors hover:border-walnut">
                  Edit profile
                </button>
                <button type="button" onClick={() => navigate('/my-bookings')} className="h-11 rounded-full bg-walnut px-5 text-xs font-semibold text-white transition-colors hover:bg-[#34483f]">
                  View my bookings
                </button>
                <button type="button" onClick={() => navigate('/browse')} className="h-11 rounded-full border border-[var(--dc-border)] px-5 text-xs font-semibold text-walnut transition-colors hover:border-walnut">
                  Explore professionals
                </button>
                <SignOutButton />
              </div>
            </>
          )}

        </div>
      </div>
    </section>
  )
}

export default MyAccount
