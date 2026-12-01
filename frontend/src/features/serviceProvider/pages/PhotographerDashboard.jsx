import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router'
import { useProfile } from '../hooks/useProfile'
import { useBooking } from '../../booking/hook/useBooking'
import { useEventBooking } from '../../eventbooking/hook/useEventBooking'

const getStatus = (booking) => booking.bookingStatus || booking.status || 'pending'

const PhotographerDashboard = () => {
  const { user } = useSelector((state) => state.auth)
  const { profile } = useSelector((state) => state.profile)
  const { providerBookings } = useSelector((state) => state.booking)
  const { providerEventBookings } = useSelector((state) => state.eventBooking)
  const { handleGetProfile, handleIsActive, handleUpdateProviderDateAvailability } = useProfile()
  const { handleGetProviderBookings } = useBooking()
  const { handleGetProviderEventBookings } = useEventBooking()
  const navigate = useNavigate()
  const [toggling, setToggling] = useState(false)
  const [actionError, setActionError] = useState('')
  const [dateDraft, setDateDraft] = useState('')
  const [dateError, setDateError] = useState('')
  const [dateNotice, setDateNotice] = useState('')
  const [updatingDate, setUpdatingDate] = useState(false)

  useEffect(() => {
    Promise.allSettled([
      handleGetProfile(),
      handleGetProviderBookings(),
      handleGetProviderEventBookings(),
    ]).then((results) => {
      results.forEach((result) => {
        if (result.status === 'rejected') console.error('Failed to load dashboard data', result.reason)
      })
    })
  }, [])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  const bookings = [
    ...providerBookings.map((booking) => ({ ...booking, status: getStatus(booking), kind: 'Instant' })),
    ...providerEventBookings.map((booking) => ({ ...booking, status: getStatus(booking), kind: 'Event' })),
  ]
  const pendingCount = bookings.filter((booking) => booking.status === 'pending').length
  const acceptedCount = bookings.filter((booking) => booking.status === 'accepted').length
  const completedCount = bookings.filter((booking) => booking.status === 'completed').length
  const unavailableDates = [...(profile?.unavailableDates || [])].sort()
  const todayDate = new Date().toISOString().slice(0, 10)
  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 4)

  const quickActions = [
    { title: 'Manage bookings', description: 'Review requests and update their status.', action: () => navigate('/provider-bookings'), label: 'Open bookings' },
    { title: 'My profile', description: 'Review your public profile and update your services or service area.', action: () => navigate('/dashboard/profile'), label: 'Open profile' },
    { title: 'Showcase your work', description: 'Add recent images to your professional portfolio.', action: () => navigate('/portfolio'), label: 'Manage portfolio' },
  ]

  const handleAvailabilityChange = async () => {
    setToggling(true)
    setActionError('')
    try {
      await handleIsActive()
    } catch (error) {
      console.error('Failed to update availability', error)
      setActionError(error.response?.data?.message || error.message || 'Could not update your availability. Please try again.')
    } finally {
      setToggling(false)
    }
  }

  const updateDateAvailability = async (date, available) => {
    setUpdatingDate(true)
    setDateError('')
    setDateNotice('')
    try {
      const result = await handleUpdateProviderDateAvailability(date, available)
      setDateNotice(result.message)
      if (!available) setDateDraft('')
    } catch (error) {
      console.error('Failed to update date availability', error)
      setDateError(error.response?.data?.message || 'Could not update date availability. Please try again.')
    } finally {
      setUpdatingDate(false)
    }
  }

  const handleUnavailableDateSubmit = (event) => {
    event.preventDefault()
    if (!dateDraft) {
      setDateError('Choose a date to mark unavailable.')
      return
    }
    updateDateAvailability(dateDraft, false)
  }

  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-7 lg:px-10 lg:py-12">
        <div className="mb-9 flex flex-col gap-5 border-b border-[var(--dc-border)] pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--dc-sage)]">Your creative business</p>
            <h1 className="dc-display mt-3 text-4xl text-walnut sm:text-5xl">{greeting}, {user?.fullname || 'there'}.</h1>
            <p className="mt-2 text-[13px] text-[var(--dc-muted)]">A clear view of your bookings, availability and professional profile.</p>
          </div>
          <button type="button" onClick={() => navigate('/provider-bookings')} className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-full bg-walnut px-5 text-[12px] font-semibold text-white transition-colors hover:bg-[#34483f] sm:self-auto">
            Booking requests
            {pendingCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[10px] text-walnut">{pendingCount}</span>}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Pending requests', value: pendingCount, note: 'Need your response' },
            { label: 'Accepted bookings', value: acceptedCount, note: 'Current commitments' },
            { label: 'Completed', value: completedCount, note: 'Finished bookings' },
            { label: 'Portfolio images', value: profile?.portfolioImages?.length || 0, note: 'Shared with clients' },
          ].map((stat) => (
            <div key={stat.label} className="border border-[var(--dc-border)] bg-white p-5 sm:p-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">{stat.label}</p>
              <p className="dc-display mt-3 text-4xl text-walnut">{stat.value}</p>
              <p className="mt-2 text-[11px] text-[var(--dc-muted)]">{stat.note}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_0.8fr]">
          <section className="border border-[var(--dc-border)] bg-white p-5 sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">Booking activity</p>
                <h2 className="dc-display mt-2 text-2xl text-walnut">Recent requests</h2>
              </div>
              <button type="button" onClick={() => navigate('/provider-bookings')} className="self-start text-[12px] font-semibold text-walnut underline decoration-[var(--dc-gold)] underline-offset-4">View all bookings</button>
            </div>
            {recentBookings.length ? (
              <div className="mt-5 divide-y divide-[var(--dc-border)]">
                {recentBookings.map((booking) => (
                  <div key={`${booking.kind}-${booking._id}`} className="flex items-center justify-between gap-4 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-walnut">{booking.user?.fullname || 'Client request'}</p>
                      <p className="mt-1 text-[11px] text-[var(--dc-muted)]">
                        {booking.kind} booking · {booking.eventType || booking.bookingType || 'Photography'}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-semibold capitalize ${
                      booking.status === 'accepted' || booking.status === 'completed'
                        ? 'bg-[#E5ECE5] text-[#385947]'
                        : booking.status === 'pending'
                          ? 'bg-[#F2EBDD] text-[#806B48]'
                          : 'bg-[#F0EFEC] text-[#77736D]'
                    }`}>
                      {booking.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 border-t border-[var(--dc-border)] py-8">
                <p className="dc-display text-2xl text-walnut">Your next project will appear here.</p>
                <p className="mt-2 text-[12px] text-[var(--dc-muted)]">New instant and event requests are collected in your bookings.</p>
              </div>
            )}
          </section>

          <section className="bg-walnut p-5 text-white sm:p-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D8C7A9]">Discoverability</p>
            <h2 className="dc-display mt-2 text-2xl">Your availability</h2>
            <p className="mt-2 text-[12px] leading-6 text-white/65">
              {profile?.status === 'active'
                ? 'Your profile is available for instant booking requests.'
                : profile?.status === 'busy'
                  ? 'You are marked as busy and are not receiving instant requests.'
                  : 'You are offline and are not receiving instant requests.'}
            </p>
            <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-5">
              <div className="flex items-center gap-2.5">
                <span className={`h-2.5 w-2.5 rounded-full ${profile?.status === 'active' ? 'bg-[#A7C2A7]' : 'bg-white/35'}`} />
                <span className="text-[12px] font-medium capitalize">{profile?.status || 'Not set'}</span>
              </div>
              <button
                type="button"
                onClick={handleAvailabilityChange}
                disabled={!profile || toggling}
                aria-label={`Set availability ${profile?.status === 'active' ? 'offline' : 'online'}`}
                className="h-10 rounded-full bg-gold px-4 text-[11px] font-semibold text-walnut transition-colors hover:bg-[#c7ad86] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {toggling ? 'Updating…' : profile?.status === 'active' ? 'Go offline' : 'Go available'}
              </button>
            </div>
            {actionError && <p role="alert" className="mt-3 text-[11px] text-[#F2C2B9]">{actionError}</p>}
            <p className="mt-4 text-[10px] leading-5 text-white/45">
              {profile?.lastLocationUpdate
                ? `Location last shared ${new Date(profile.lastLocationUpdate).toLocaleString()}`
                : 'Your location is shared when you update your availability.'}
            </p>
          </section>
        </div>

        <section className="mt-5 border border-[var(--dc-border)] bg-white p-5 sm:p-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">Plan ahead</p>
              <h2 className="dc-display mt-2 text-2xl text-walnut">Date availability</h2>
              <p className="mt-1 text-[12px] text-[var(--dc-muted)]">Block dates you cannot take bookings. Remove a date to make it available again.</p>
            </div>
            <form onSubmit={handleUnavailableDateSubmit} className="flex flex-col gap-2 sm:flex-row">
              <label className="sr-only" htmlFor="unavailable-date">Date to mark unavailable</label>
              <input
                id="unavailable-date"
                type="date"
                min={todayDate}
                value={dateDraft}
                onChange={(event) => {
                  setDateDraft(event.target.value)
                  setDateError('')
                  setDateNotice('')
                }}
                className="h-10 rounded-lg border border-[var(--dc-border)] bg-cream px-3 text-xs text-walnut outline-none focus:border-[var(--dc-sage)]"
              />
              <button type="submit" disabled={updatingDate || !profile} className="h-10 rounded-full bg-walnut px-4 text-xs font-semibold text-white disabled:opacity-50">
                {updatingDate ? 'Updating…' : 'Mark unavailable'}
              </button>
            </form>
          </div>

          {dateError && <p role="alert" className="mt-4 text-[12px] text-red-700">{dateError}</p>}
          {dateNotice && <p role="status" className="mt-4 text-[12px] text-emerald-700">{dateNotice}</p>}
          {unavailableDates.length ? (
            <ul className="mt-5 divide-y divide-[var(--dc-border)] border-t border-[var(--dc-border)]">
              {unavailableDates.map((date) => (
                <li key={date} className="flex items-center justify-between gap-3 py-3">
                  <span className="text-[12px] font-medium text-walnut">
                    {new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateDateAvailability(date, true)}
                    disabled={updatingDate}
                    className="rounded-full border border-[var(--dc-border)] px-3 py-1.5 text-[11px] font-semibold text-walnut hover:border-[var(--dc-sage)] disabled:opacity-50"
                  >
                    Mark available
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 border-t border-[var(--dc-border)] pt-4 text-[12px] text-[var(--dc-muted)]">No unavailable dates have been set.</p>
          )}
        </section>

        <section className="mt-10">
          <div className="mb-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">Keep things current</p>
            <h2 className="dc-display mt-2 text-3xl text-walnut">Your workspace</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {quickActions.map((action) => (
              <button key={action.title} type="button" onClick={action.action} className="group border border-[var(--dc-border)] bg-white p-5 text-left transition-colors hover:border-[var(--dc-sage)] sm:p-6">
                <h3 className="text-[14px] font-semibold text-walnut">{action.title}</h3>
                <p className="mt-2 min-h-10 text-[12px] leading-5 text-[var(--dc-muted)]">{action.description}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-[11px] font-semibold text-[var(--dc-sage)]">
                  {action.label}
                  <svg className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.69L10.22 5.03a.75.75 0 1 1 1.06-1.06l5.5 5.5a.75.75 0 0 1 0 1.06l-5.5 5.5a.75.75 0 1 1-1.06-1.06l4.22-4.22H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" /></svg>
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

export default PhotographerDashboard
