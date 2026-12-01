import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useSelector } from 'react-redux'
import { getAllProfile } from '../services/profile.api'
import {
  EVENT_BOOKING_CATEGORY_VALUES,
  SERVICE_CATEGORIES,
  SERVICE_CATEGORY_LABELS,
} from '../constants/serviceCategories'

const howItWorks = [
  { number: '01', title: 'Discover your professional', description: 'Explore creative professionals by service or location.' },
  { number: '02', title: 'Get to know their work', description: 'Review real portfolios, experience, services and the information they share.' },
  { number: '03', title: 'Book your moment', description: 'Send an instant request nearby or share your plans with an advance booking.' },
]

const advantages = [
  { title: 'Work before words', description: 'Browse portfolio images shared by each professional before you reach out.' },
  { title: 'Search by place', description: 'Find professionals using the city and region listed on their profile.' },
  { title: 'Simple booking', description: 'Request an available professional or share your plans for an event.' },
  { title: 'Know where things stand', description: 'See pending, accepted, completed and expired booking statuses in your account.' },
]

const questions = [
  {
    question: 'How do I find the right professional?',
    answer: 'Explore the directory by service or search by a city, then review each professional’s profile, experience and portfolio.',
  },
  {
    question: 'What is the difference between instant and event booking?',
    answer: 'Eligible professionals can receive an instant request or an event request with your date, type and venue.',
  },
  {
    question: 'Can I find different kinds of professionals?',
    answer: 'Yes. Choose one or more services in the directory to find professionals who match your needs.',
  },
  {
    question: 'How do I know if my booking is confirmed?',
    answer: 'Your booking appears in My Bookings with its current status. An instant request remains pending until the professional responds.',
  },
]

const Default = () => {
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [location, setLocation] = useState(() => localStorage.getItem('divinecapture.location') || '')
  const [profession, setProfession] = useState(SERVICE_CATEGORIES[0].value)
  const [eventDate, setEventDate] = useState('')
  const isClient = user?.role === 'user'
  const isProvider = user?.role === 'getter'
  const selectedService = SERVICE_CATEGORIES.find(({ value }) => value === profession)

  useEffect(() => {
    let active = true

    getAllProfile()
      .then((response) => {
        if (active) setProfiles(response.profile || [])
      })
      .catch((error) => {
        console.error('Failed to load featured professionals', error)
        if (active) setLoadError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const featuredProfiles = profiles.slice(0, 3)

  const handleSearch = (event) => {
    event.preventDefault()
    const city = location.trim()
    if (city) localStorage.setItem('divinecapture.location', city)

    if (eventDate && EVENT_BOOKING_CATEGORY_VALUES.includes(profession)) {
      const params = new URLSearchParams({
        bookingType: profession,
        eventDate,
      })
      if (city) params.set('city', city)
      if (user) {
        navigate(`/event-booking?${params.toString()}`)
      } else {
        params.set('category', profession)
        if (city) params.set('search', city)
        navigate(`/browse?${params.toString()}`)
      }
      return
    }

    const params = new URLSearchParams({ category: profession })
    if (city) params.set('search', city)
    navigate(`/browse?${params.toString()}`)
  }

  const navigateToProfession = (value) => {
    const params = new URLSearchParams({ category: value })
    navigate(`/browse?${params.toString()}`)
  }

  return (
    <div className="overflow-hidden bg-cream text-charcoal">
      <section className="relative isolate min-h-[680px] overflow-hidden bg-walnut text-white lg:min-h-[710px]">
        <img
          src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=2200&q=90"
          alt="A couple celebrating their wedding outdoors"
          fetchPriority="high"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#15231f]/90 via-[#15231f]/67 to-[#15231f]/20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#15231f]/45 via-transparent to-[#15231f]/10" />

        <div className="mx-auto grid min-h-[680px] max-w-[1440px] items-center gap-12 px-4 py-16 sm:px-7 md:py-20 lg:min-h-[710px] lg:grid-cols-[1.05fr_0.95fr] lg:px-10">
          <div className="max-w-[680px]">
            <p className="dc-reveal mb-6 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-[#E1CCAA]">
              <span className="h-px w-9 bg-[#B69A70]" />
              A more personal way to find your creative
            </p>
            <h1 className="dc-display dc-reveal dc-reveal-delay-1 max-w-[700px] text-[clamp(3.1rem,7.4vw,6.45rem)] leading-[0.98] text-white">
              Every moment has a story.
              <span className="mt-2 block text-[#D8C7A9]">Let’s capture it.</span>
            </h1>
            <p className="dc-reveal dc-reveal-delay-2 mt-7 max-w-[520px] text-[15px] leading-7 text-white/78 sm:text-base">
              Find a creative professional for your plans. Discover their work, compare experience and connect with the right service for you.
            </p>

            <form onSubmit={handleSearch} className="dc-reveal dc-reveal-delay-3 mt-9 max-w-[790px] rounded-2xl bg-white p-3 text-charcoal shadow-[0_24px_70px_rgba(13,20,17,0.28)] sm:p-4">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_0.9fr_0.85fr_auto] lg:items-end lg:gap-0">
                <label className="min-w-0 px-3 py-2">
                  <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#77736D]">Where</span>
                  <span className="flex items-center gap-2">
                    <svg className="h-4 w-4 shrink-0 text-[var(--dc-sage)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                      <circle cx="12" cy="10" r="2.5" strokeWidth="1.6" />
                    </svg>
                    <input
                      type="search"
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      placeholder="City or region"
                      className="h-8 min-w-0 w-full bg-transparent text-[13px] outline-none placeholder:text-[#9A968F]"
                      aria-label="Search by city or region"
                    />
                  </span>
                </label>

                <label className="min-w-0 border-t border-[#EAE6DE] px-3 py-2 sm:border-t-0 sm:border-l">
                  <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#77736D]">I’m looking for</span>
                  <select
                    value={profession}
                    onChange={(event) => setProfession(event.target.value)}
                    className="h-8 w-full bg-transparent text-[13px] text-charcoal outline-none"
                    aria-label="Choose a creative service"
                  >
                    {SERVICE_CATEGORIES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>

                {selectedService?.eventBooking && <label className="min-w-0 border-t border-[#EAE6DE] px-3 py-2 sm:border-l lg:border-t-0">
                  <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#77736D]">Event date</span>
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={eventDate}
                    onChange={(event) => setEventDate(event.target.value)}
                    className="h-8 w-full bg-transparent text-[13px] text-charcoal outline-none"
                    aria-label="Choose an event date"
                  />
                </label>}

                <button type="submit" className="h-12 rounded-xl bg-walnut px-6 text-[13px] font-semibold text-white transition-colors hover:bg-[#34483f] sm:col-span-2 lg:col-span-1">
                  Find a creative
                </button>
              </div>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-white/65">
              <span className="inline-flex items-center gap-2">
                <svg className="h-4 w-4 text-[#D8C7A9]" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" d="m9 12 2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                </svg>
                Real portfolios, shared by professionals
              </span>
              <button type="button" onClick={() => navigate('/browse')} className="inline-flex items-center gap-1.5 font-medium text-white transition-colors hover:text-[#D8C7A9]">
                Discover professionals
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.69L10.22 5.03a.75.75 0 1 1 1.06-1.06l5.5 5.5a.75.75 0 0 1 0 1.06l-5.5 5.5a.75.75 0 0 1-1.06-1.06l4.22-4.22H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" /></svg>
              </button>
            </div>
          </div>

          <div className="hidden self-end justify-self-end pb-12 lg:block">
            <div className="max-w-[310px] border-l border-white/40 pl-5">
              <p className="dc-display text-[25px] leading-tight text-white">Good photographs keep a moment close.</p>
              <p className="mt-3 text-[11px] uppercase tracking-[0.17em] text-white/60">Find someone who sees it like you do.</p>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#D8C7A9]/65 to-transparent" />
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-20 sm:px-7 sm:py-24 lg:px-10">
        <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--dc-sage)]">Find your point of view</p>
            <h2 className="dc-display mt-3 text-4xl leading-tight text-walnut sm:text-5xl">The right creative makes all the difference.</h2>
          </div>
          <button type="button" onClick={() => navigate('/browse')} className="group inline-flex items-center gap-2 self-start pb-1 text-[13px] font-semibold text-walnut md:self-auto">
            Explore all professionals
            <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.69L10.22 5.03a.75.75 0 1 1 1.06-1.06l5.5 5.5a.75.75 0 0 1 0 1.06l-5.5 5.5a.75.75 0 0 1-1.06-1.06l4.22-4.22H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" /></svg>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_CATEGORIES.map((item, index) => (
            <button
              key={item.value}
              type="button"
              onClick={() => navigateToProfession(item.value)}
              className="group min-h-44 border border-[var(--dc-border)] bg-white p-6 text-left transition-colors hover:border-walnut hover:bg-[#F7F5F0] sm:p-7"
            >
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--dc-sage)]">0{index + 1} / Service</span>
              <h3 className="dc-display mt-5 text-2xl text-walnut">{item.label}</h3>
              <span className="mt-5 inline-flex items-center gap-2 text-[12px] font-semibold text-walnut">
                Explore {item.label.toLowerCase()}
                <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.69L10.22 5.03a.75.75 0 1 1 1.06-1.06l5.5 5.5a.75.75 0 0 1 0 1.06l-5.5 5.5a.75.75 0 1 1-1.06-1.06l4.22-4.22H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" /></svg>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section id="faqs" className="bg-[#ECE7DD] py-20 sm:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-7 lg:px-10">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--dc-sage)]">Made for moments that matter</p>
              <h2 className="dc-display mt-3 text-4xl text-walnut sm:text-5xl">Meet the professionals.</h2>
            </div>
            <button type="button" onClick={() => navigate('/browse')} className="text-left text-[13px] font-semibold text-walnut underline decoration-[var(--dc-gold)] underline-offset-4 hover:text-[var(--dc-sage)]">
              Browse everyone
            </button>
          </div>

          {loading ? (
            <div className="grid gap-5 md:grid-cols-3" aria-label="Loading professionals">
              {[0, 1, 2].map((item) => <div key={item} className="h-[360px] animate-pulse bg-white/70" />)}
            </div>
          ) : loadError ? (
            <div className="border border-[var(--dc-border)] bg-white/70 px-6 py-10 text-center">
              <p className="text-sm text-[var(--dc-muted)]">We couldn’t load professionals right now. Please try the directory again.</p>
              <button type="button" onClick={() => navigate('/browse')} className="mt-4 text-sm font-semibold text-walnut underline underline-offset-4">Open directory</button>
            </div>
          ) : featuredProfiles.length === 0 ? (
            <div className="border border-[var(--dc-border)] bg-white/70 px-6 py-10 text-center">
              <p className="dc-display text-2xl text-walnut">A fresh portfolio is just around the corner.</p>
              <p className="mt-2 text-sm text-[var(--dc-muted)]">There are no professional profiles to feature yet.</p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {featuredProfiles.map((profile) => {
                const fullname = profile.user?.fullname || 'Creative professional'
                const serviceLabels = Array.isArray(profile.profession)
                  ? profile.profession.map((item) => SERVICE_CATEGORY_LABELS[item] || item).join(' · ')
                  : SERVICE_CATEGORY_LABELS[profile.profession] || profile.profession
                const portfolioImage = profile.portfolioImages?.[0]?.url

                return (
                  <article key={profile._id} className="group overflow-hidden border border-[var(--dc-border)] bg-white transition-shadow duration-300 hover:shadow-[0_18px_42px_rgba(37,47,40,0.12)]">
                    <button type="button" onClick={() => navigate(`/browse/${profile._id}`)} className="relative block aspect-[1.3/1] w-full overflow-hidden bg-[#D9D5CC] text-left">
                      {portfolioImage ? (
                        <img src={portfolioImage} alt={`Portfolio work by ${fullname}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                      ) : profile.profileImage ? (
                        <img src={profile.profileImage} alt={`Portrait of ${fullname}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-[#D9D5CC] text-sm text-[var(--dc-muted)]">Portfolio preview not provided</div>
                      )}
                      {profile.isAvailable && profile.status === 'active' && (
                        <span className="absolute left-4 top-4 inline-flex items-center gap-2 bg-white/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-walnut">
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--dc-sage)]" />
                          Available now
                        </span>
                      )}
                    </button>
                    <div className="p-5 sm:p-6">
                      <div className="flex items-start gap-3">
                        {profile.profileImage && (
                          <img src={profile.profileImage} alt="" loading="lazy" className="h-11 w-11 rounded-full object-cover" />
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-[15px] font-semibold text-walnut">{fullname}</h3>
                          <p className="mt-1 text-[12px] text-[var(--dc-sage)]">{serviceLabels}</p>
                        </div>
                        {profile.pricePerHour > 0 && (
                          <p className="shrink-0 text-right text-[13px] font-semibold text-walnut">
                            ₹{profile.pricePerHour}
                            <span className="block text-[10px] font-normal text-[var(--dc-muted)]">per hour</span>
                          </p>
                        )}
                      </div>
                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--dc-border)] pt-4 text-[11px] text-[var(--dc-muted)]">
                        {(profile.city || profile.state) && <span>{[profile.city, profile.state].filter(Boolean).join(', ')}</span>}
                        {profile.experience > 0 && <span>{profile.experience} years’ experience</span>}
                      </div>
                      <button type="button" onClick={() => navigate(`/browse/${profile._id}`)} className="mt-5 inline-flex items-center gap-2 text-[12px] font-semibold text-walnut transition-colors hover:text-[var(--dc-sage)]">
                        View profile
                        <svg className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.69L10.22 5.03a.75.75 0 1 1 1.06-1.06l5.5 5.5a.75.75 0 0 1 0 1.06l-5.5 5.5a.75.75 0 1 1-1.06-1.06l4.22-4.22H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" /></svg>
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-[1440px] px-4 py-20 sm:px-7 sm:py-24 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--dc-sage)]">A simple way to begin</p>
            <h2 className="dc-display mt-3 max-w-[440px] text-4xl leading-tight text-walnut sm:text-5xl">Your next memory is three steps away.</h2>
            <p className="mt-5 max-w-[410px] text-[14px] leading-7 text-[var(--dc-muted)]">Find a creative whose work feels right, then share the details of the moment you want to remember.</p>
            <button type="button" onClick={() => navigate('/browse')} className="mt-7 h-12 rounded-full bg-walnut px-6 text-[13px] font-semibold text-white transition-colors hover:bg-[#34483f]">Start exploring</button>
          </div>
          <div className="border-t border-[var(--dc-border)]">
            {howItWorks.map((step) => (
              <div key={step.number} className="grid gap-3 border-b border-[var(--dc-border)] py-6 sm:grid-cols-[74px_1fr] sm:gap-6 sm:py-8">
                <span className="dc-display text-3xl text-[var(--dc-gold)]">{step.number}</span>
                <div>
                  <h3 className="dc-display text-[25px] text-walnut">{step.title}</h3>
                  <p className="mt-2 max-w-[520px] text-[13px] leading-6 text-[var(--dc-muted)]">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-walnut py-20 text-white sm:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-7 lg:px-10">
          <div className="max-w-[590px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D8C7A9]">Thoughtful from the first search</p>
            <h2 className="dc-display mt-3 text-4xl leading-tight sm:text-5xl">The details make a difference.</h2>
            <p className="mt-4 text-[14px] leading-7 text-white/65">A clear view of the work, the professional and what happens after you send a request.</p>
          </div>
          <div className="mt-12 grid gap-x-10 md:grid-cols-2 lg:grid-cols-4">
            {advantages.map((item, index) => (
              <div key={item.title} className="border-t border-white/20 py-6">
                <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#D8C7A9]">0{index + 1}</span>
                <h3 className="dc-display mt-4 text-[23px]">{item.title}</h3>
                <p className="mt-2 text-[12px] leading-6 text-white/60">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-20 sm:px-7 sm:py-24 lg:px-10">
        <div className="grid overflow-hidden bg-[#EAE4D9] md:grid-cols-[1fr_0.95fr]">
          <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-16">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--dc-sage)]">For the people behind the lens</p>
            <h2 className="dc-display mt-4 max-w-[520px] text-4xl leading-tight text-walnut sm:text-5xl">
              {isClient ? 'Find a creative for your next moment.' : 'Your next client is looking for your kind of work.'}
            </h2>
            <p className="mt-5 max-w-[470px] text-[14px] leading-7 text-[var(--dc-muted)]">
              {isClient
                ? 'Explore portfolios and find a photographer or videographer who fits your plans.'
                : 'Create a profile, share your portfolio and manage booking requests from one place.'}
            </p>
            <button type="button" onClick={() => navigate(isProvider ? '/dashboard' : isClient ? '/browse' : '/register')} className="mt-8 h-12 self-start rounded-full bg-walnut px-6 text-[13px] font-semibold text-white transition-colors hover:bg-[#34483f]">
              {isProvider ? 'Go to your dashboard' : isClient ? 'Explore professionals' : 'Join as a professional'}
            </button>
          </div>
          <div className="relative min-h-[300px] md:min-h-[440px]">
            <img src="https://images.unsplash.com/photo-1502982720700-bfff97f2ecac?auto=format&fit=crop&w=1400&q=85" alt="Creative professional working outdoors" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          </div>
        </div>
      </section>

      <section className="bg-[#ECE7DD] py-20 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-7">
          <div className="mb-9 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--dc-sage)]">A few helpful details</p>
            <h2 className="dc-display mt-3 text-4xl text-walnut sm:text-5xl">Questions, answered.</h2>
          </div>
          <div className="border-t border-[#D8D1C5]">
            {questions.map((item) => (
              <details key={item.question} className="group border-b border-[#D8D1C5]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-[14px] font-medium text-walnut marker:hidden sm:py-6">
                  {item.question}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--dc-sage)]/40 text-[var(--dc-sage)] transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="max-w-3xl pb-6 pr-10 text-[13px] leading-7 text-[var(--dc-muted)]">{item.answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-7 text-center text-[13px] text-[var(--dc-muted)]">
            Looking for an update? <button type="button" onClick={() => navigate(user ? '/my-bookings' : '/login')} className="font-semibold text-walnut underline decoration-[var(--dc-gold)] underline-offset-4">Check your bookings</button>
          </p>
        </div>
      </section>

      <footer className="bg-[#17231F] text-white">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-14 sm:px-7 md:grid-cols-[1.4fr_0.8fr_0.8fr_1fr] lg:px-10 lg:py-16">
          <div>
            <button type="button" onClick={() => navigate('/')} className="flex items-center gap-3 text-left">
              <img src="/divine_capture_logo.svg" alt="" className="h-9 w-9" />
              <span className="text-[16px] font-semibold">DivineCapture</span>
            </button>
            <p className="dc-display mt-5 max-w-[280px] text-[24px] leading-snug text-white/85">Capture every divine moment.</p>
            <p className="mt-3 text-[12px] text-white/45">A thoughtful way to find your creative professional.</p>
          </div>
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D8C7A9]">Discover</h2>
            <div className="mt-5 flex flex-col gap-3 text-[12px] text-white/65">
              <button type="button" onClick={() => navigate('/browse')} className="text-left hover:text-white">Find professionals</button>
              {user?.role !== 'getter' && (
                <>
                  <button type="button" onClick={() => navigate('/instant-booking')} className="text-left hover:text-white">Instant booking</button>
                  <button type="button" onClick={() => navigate('/event-booking')} className="text-left hover:text-white">Event booking</button>
                </>
              )}
            </div>
          </div>
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D8C7A9]">For creatives</h2>
            <div className="mt-5 flex flex-col gap-3 text-[12px] text-white/65">
              {!user && <button type="button" onClick={() => navigate('/register')} className="text-left hover:text-white">Become a provider</button>}
              {isProvider && <button type="button" onClick={() => navigate('/dashboard')} className="text-left hover:text-white">Provider dashboard</button>}
              {!user && <button type="button" onClick={() => navigate('/login')} className="text-left hover:text-white">Account sign in</button>}
            </div>
          </div>
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D8C7A9]">Help</h2>
            <div className="mt-5 flex flex-col gap-3 text-[12px] text-white/65">
              <a href="#faqs" className="hover:text-white">Frequently asked questions</a>
              <button
                type="button"
                onClick={() => navigate(user?.role === 'getter' ? '/provider-bookings' : user ? '/my-bookings' : '/login')}
                className="text-left hover:text-white"
              >
                Booking updates
              </button>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-5 text-[10px] text-white/40 sm:px-7 md:flex-row md:items-center md:justify-between lg:px-10">
            <p>© {new Date().getFullYear()} DivineCapture. All rights reserved.</p>
            <p>Made for moments worth remembering.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Default
