import { useEffect, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router'
import { useBooking } from '../hook/useBooking'
import { useEventBooking } from '../../eventbooking/hook/useEventBooking'
import CountdownTimer from '../components/CountdownTimer'
import DivineLoader from '../../shared/components/DivineLoader'
import { createReview, getMyReviews } from '../service/review.api'
import StartChatButton from '../../chat/components/StartChatButton.jsx'
import { COMBINED_EVENT_BOOKING_CATEGORY_VALUES, SERVICE_CATEGORY_LABELS } from '../../serviceProvider/constants/serviceCategories'

const STATUS_STYLES = {
  pending: 'bg-[#F2EBDD] text-[#806B48]',
  accepted: 'bg-[#E5ECE5] text-[#385947]',
  declined: 'bg-[#F3E7E4] text-[#8A5147]',
  cancelled: 'bg-[#F3E7E4] text-[#8A5147]',
  expired: 'bg-[#F0EFEC] text-[#77736D]',
  completed: 'bg-[#E5ECE5] text-[#385947]',
}

const formatDate = (value, includeTime = false) => {
  if (!value) return 'Not provided'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not provided'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...(includeTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  })
}

const StatusBadge = ({ status }) => (
  <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-semibold capitalize ${STATUS_STYLES[status] || STATUS_STYLES.expired}`}>
    {status}
  </span>
)

const MyBookings = () => {
  const navigate = useNavigate()
  const { handleGetMyBookings, handleCompleteBooking } = useBooking()
  const { handleGetMyEventBookings } = useEventBooking()
  const { myBookings, loading } = useSelector((state) => state.booking)
  const { myEventBookings, loading: eventLoading } = useSelector((state) => state.eventBooking)
  const [filter, setFilter] = useState('all')
  const [reviews, setReviews] = useState([])
  const [reviewDrafts, setReviewDrafts] = useState({})
  const [reviewErrors, setReviewErrors] = useState({})
  const [reviewLoading, setReviewLoading] = useState(false)
  const [reviewLoadError, setReviewLoadError] = useState('')

  useEffect(() => {
    handleGetMyBookings().catch((error) => console.error('Failed to load bookings', error))
    handleGetMyEventBookings().catch((error) => console.error('Failed to load event bookings', error))
    getMyReviews()
      .then((data) => setReviews(data.reviews || []))
      .catch((error) => {
        console.error('Failed to load reviews', error)
        setReviewLoadError('Your submitted reviews could not be loaded. Refresh this page before submitting another review.')
      })
  }, [])

  const bookings = useMemo(() => [
    ...(filter === 'all' || filter === 'instant' ? myBookings.map((booking) => ({ ...booking, kind: 'instant' })) : []),
    ...(filter === 'all' || filter === 'event' ? myEventBookings.map((booking) => ({ ...booking, kind: 'event' })) : []),
  ].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)), [filter, myBookings, myEventBookings])

  if ((loading || eventLoading) && myBookings.length === 0 && myEventBookings.length === 0) {
    return <DivineLoader message="Loading your bookings..." />
  }

  const statusOf = (booking) => booking.bookingStatus || booking.status || 'pending'
  const hasReview = (booking) => reviews.some((review) =>
    String(review.bookingId) === String(booking._id) && review.bookingType === booking.kind
  )
  const submitReview = async (event, booking) => {
    event.preventDefault()
    const key = `${booking.kind}-${booking._id}`
    const draft = reviewDrafts[key] || {}
    setReviewErrors((current) => ({ ...current, [key]: '' }))
    if (!draft.rating) {
      setReviewErrors((current) => ({ ...current, [key]: 'Choose a star rating before submitting.' }))
      return
    }
    setReviewLoading(true)
    try {
      const data = await createReview({
        bookingId: booking._id,
        bookingType: booking.kind,
        rating: Number(draft.rating),
        comment: draft.comment || '',
      })
      setReviews((current) => [...current, data.review])
    } catch (error) {
      setReviewErrors((current) => ({
        ...current,
        [key]: error.response?.data?.message || 'Your review could not be submitted. Please try again.',
      }))
    } finally {
      setReviewLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto max-w-[1080px] px-4 py-9 sm:px-7 lg:px-10 lg:py-12">
        <div className="flex flex-col gap-6 border-b border-[var(--dc-border)] pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--dc-sage)]">Your plans, all in one place</p>
            <h1 className="dc-display mt-3 text-4xl text-walnut sm:text-5xl">My bookings</h1>
            <p className="mt-2 text-[13px] text-[var(--dc-muted)]">Check requests, event details and booking status.</p>
          </div>
          <button type="button" onClick={() => navigate('/browse')} className="h-11 self-start rounded-full bg-walnut px-5 text-[12px] font-semibold text-white transition-colors hover:bg-[#34483f] sm:self-auto">
            Find a professional
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-[12px] text-[var(--dc-muted)]">{bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}</p>
          <div className="inline-flex rounded-full border border-[var(--dc-border)] bg-white p-1" role="group" aria-label="Filter bookings">
            {[
              { label: 'All', value: 'all' },
              { label: 'Instant', value: 'instant' },
              { label: 'Events', value: 'event' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                aria-pressed={filter === item.value}
                className={`rounded-full px-4 py-2 text-[11px] font-medium transition-colors ${filter === item.value ? 'bg-walnut text-white' : 'text-[var(--dc-muted)] hover:text-walnut'}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {reviewLoadError && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{reviewLoadError}</p>}
        </div>

        {bookings.length === 0 ? (
          <div className="mt-6 border border-[var(--dc-border)] bg-white px-6 py-14 text-center">
            <p className="dc-display text-3xl text-walnut">Nothing on the calendar just yet.</p>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-6 text-[var(--dc-muted)]">
              When you send an instant request or plan an event booking, it will be easy to find it here.
            </p>
            <button type="button" onClick={() => navigate('/browse')} className="mt-6 h-11 rounded-full border border-walnut px-5 text-[12px] font-semibold text-walnut transition-colors hover:bg-walnut hover:text-white">
              Explore professionals
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {bookings.map((booking) => {
              const status = statusOf(booking)
              const providerName = booking.kind === 'instant'
                ? booking.provider?.user?.fullname
                : booking.provider?.fullname
              const providerImage = booking.kind === 'instant'
                ? booking.provider?.profileImage || booking.provider?.user?.profileImage
                : booking.provider?.profileImage
              const providerUserId = booking.kind === 'instant'
                ? booking.provider?.user?._id
                : booking.provider?._id
              const eventDate = booking.eventDate

              return (
                <article key={`${booking.kind}-${booking._id}`} className="border border-[var(--dc-border)] bg-white p-5 sm:p-6">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-center gap-4">
                      {providerImage ? (
                        <img src={providerImage} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#EAE4D9] text-lg text-walnut" aria-hidden="true">
                          {(providerName || 'P').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-[14px] font-semibold text-walnut">{providerName || 'Professional'}</h2>
                          <span className="rounded-full bg-[#F0EFEC] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-[var(--dc-muted)]">
                            {booking.kind}
                          </span>
                        </div>
                        <p className="mt-1 text-[12px] text-[var(--dc-muted)]">{booking.eventType || (booking.bookingType === 'both'
                          ? COMBINED_EVENT_BOOKING_CATEGORY_VALUES.map((service) => SERVICE_CATEGORY_LABELS[service]).join(' & ')
                          : SERVICE_CATEGORY_LABELS[booking.bookingType] || booking.bookingType || 'Professional service')}</p>
                        <p className="mt-1 text-[10px] text-[var(--dc-muted)]">Requested {formatDate(booking.createdAt, true)}</p>
                      </div>
                    </div>
                    <StatusBadge status={status} />
                  </div>

                  {booking.kind === 'instant' ? (
                    <>
                      {booking.provider?.city && (
                        <p className="mt-4 border-t border-[var(--dc-border)] pt-4 text-[11px] text-[var(--dc-muted)]">
                          {[booking.provider.serviceArea, booking.provider.city, booking.provider.state].filter(Boolean).join(', ')}
                        </p>
                      )}
                      {status === 'pending' && booking.expiresAt && (
                        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#F7F2E9] px-4 py-3">
                          <span className="text-[11px] text-[#806B48]">Waiting for the professional to respond</span>
                          <CountdownTimer expiresAt={booking.expiresAt} />
                        </div>
                      )}
                      {status === 'accepted' && (
                        <div className="mt-4 flex flex-col gap-3 border-t border-[var(--dc-border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-[12px] text-[#385947]">Your request was accepted. The professional will be in touch.</p>
                          <button
                            type="button"
                            onClick={() => handleCompleteBooking(booking._id).catch((error) => console.error('Could not complete booking', error))}
                            disabled={loading}
                            className="h-9 self-start rounded-full border border-[#385947]/30 px-4 text-[11px] font-semibold text-[#385947] transition-colors hover:bg-[#E5ECE5] disabled:opacity-50 sm:self-auto"
                          >
                            Mark completed
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="mt-5 grid gap-2 border-t border-[var(--dc-border)] pt-4 sm:grid-cols-2 lg:grid-cols-4">
                      {[
                        { label: 'Date', value: formatDate(eventDate) },
                        { label: 'Time', value: booking.eventTime || 'Not provided' },
                        { label: 'Duration', value: booking.durationHours ? `${booking.durationHours} hours` : 'Not provided' },
                        { label: 'Venue', value: booking.venue || 'Not provided' },
                        { label: 'Area', value: booking.area || 'Not provided' },
                        { label: 'City', value: booking.city || 'Not provided' },
                        { label: 'Service', value: booking.bookingType === 'both'
                          ? COMBINED_EVENT_BOOKING_CATEGORY_VALUES.map((service) => SERVICE_CATEGORY_LABELS[service]).join(' & ')
                          : SERVICE_CATEGORY_LABELS[booking.bookingType] || booking.bookingType || 'Not provided' },
                      ].map((detail) => (
                        <div key={detail.label} className="bg-[#F7F5F0] px-3 py-2.5">
                          <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-[var(--dc-muted)]">{detail.label}</p>
                          <p className="mt-1 text-[11px] font-medium capitalize text-walnut">{detail.value}</p>
                        </div>
                      ))}
                      {booking.requirements && (
                        <div className="bg-[#F7F5F0] px-3 py-2.5 sm:col-span-2 lg:col-span-4">
                          <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-[var(--dc-muted)]">Additional requirements</p>
                          <p className="mt-1 text-[11px] text-walnut">{booking.requirements}</p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-4 flex justify-end border-t border-[var(--dc-border)] pt-4">
                    <StartChatButton
                      participantId={providerUserId}
                      label="Message professional"
                      className="h-10 rounded-full border border-[var(--dc-border)] px-4 text-[11px] font-semibold text-walnut transition-colors hover:border-walnut disabled:opacity-50"
                    />
                  </div>

                  {status === 'completed' && !hasReview(booking) && (
                    <form onSubmit={(event) => submitReview(event, booking)} className="mt-5 border-t border-[var(--dc-border)] pt-4">
                      <p className="text-xs font-semibold text-walnut">How was your experience?</p>
                      <div className="mt-3 flex flex-wrap items-end gap-3">
                        <label className="text-[10px] font-medium text-[var(--dc-muted)]">
                          Rating
                          <select
                            value={reviewDrafts[`${booking.kind}-${booking._id}`]?.rating || ''}
                            onChange={(event) => setReviewDrafts((current) => ({
                              ...current,
                              [`${booking.kind}-${booking._id}`]: {
                                ...current[`${booking.kind}-${booking._id}`],
                                rating: event.target.value,
                              },
                            }))}
                            className="mt-1 block h-9 rounded-lg border border-[var(--dc-border)] bg-white px-3 text-xs text-walnut"
                          >
                            <option value="">Choose stars</option>
                            {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} {rating === 1 ? 'star' : 'stars'}</option>)}
                          </select>
                        </label>
                        <label className="min-w-[220px] flex-1 text-[10px] font-medium text-[var(--dc-muted)]">
                          Share a note (optional)
                          <input
                            type="text"
                            maxLength={1000}
                            value={reviewDrafts[`${booking.kind}-${booking._id}`]?.comment || ''}
                            onChange={(event) => setReviewDrafts((current) => ({
                              ...current,
                              [`${booking.kind}-${booking._id}`]: {
                                ...current[`${booking.kind}-${booking._id}`],
                                comment: event.target.value,
                              },
                            }))}
                            placeholder="Tell others about your experience"
                            className="mt-1 h-9 w-full rounded-lg border border-[var(--dc-border)] px-3 text-xs text-walnut outline-none focus:border-[var(--dc-sage)]"
                          />
                        </label>
                        <button type="submit" disabled={reviewLoading} className="h-9 rounded-full bg-walnut px-4 text-[10px] font-semibold text-white disabled:opacity-50">
                          {reviewLoading ? 'Submitting…' : 'Submit review'}
                        </button>
                      </div>
                      {reviewErrors[`${booking.kind}-${booking._id}`] && <p role="alert" className="mt-2 text-[10px] text-red-600">{reviewErrors[`${booking.kind}-${booking._id}`]}</p>}
                    </form>
                  )}
                  {status === 'completed' && hasReview(booking) && (
                    <p className="mt-4 border-t border-[var(--dc-border)] pt-4 text-[11px] font-medium text-[#385947]">Thank you for sharing your review.</p>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default MyBookings
