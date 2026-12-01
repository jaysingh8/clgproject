import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate, useLocation } from 'react-router'
import {
  EVENT_BOOKING_CATEGORY_VALUES,
  EVENT_TYPE_VALUES,
  INSTANT_BOOKING_CATEGORY_VALUES,
  SERVICE_CATEGORY_LABELS,
} from '../../serviceProvider/constants/serviceCategories'

const eventBookingPath = (filters) => `/event-booking?${new URLSearchParams(filters).toString()}`
const eventBookingMenu = [
  { section: 'Book by service' },
  { label: 'Photo + video', path: eventBookingPath({ bookingType: 'both' }) },
  ...EVENT_BOOKING_CATEGORY_VALUES.map((service) => ({
    label: SERVICE_CATEGORY_LABELS[service],
    path: eventBookingPath({ bookingType: service }),
  })),
  { section: 'Book by occasion' },
  ...EVENT_TYPE_VALUES.map((eventType) => ({
    label: eventType,
    path: eventBookingPath({ eventType }),
  })),
]
const instantBookingMenu = INSTANT_BOOKING_CATEGORY_VALUES.map((service) => ({
  label: SERVICE_CATEGORY_LABELS[service],
  path: `/instant-booking?bookingType=${encodeURIComponent(service)}`,
}))
const customerMoreMenu = [
  { label: 'Saved providers', path: '/saved-providers' },
  { label: 'Editing projects', path: '/editing-projects' },
  { label: 'Messages', path: '/messages' },
]
const providerMoreMenu = [
  { label: 'Editing work', path: '/editing-projects' },
  { label: 'Messages', path: '/messages' },
  { label: 'Portfolio', path: '/portfolio' },
]

const Nav = () => {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openNavMenu, setOpenNavMenu] = useState(null)
  const [openMobileMenu, setOpenMobileMenu] = useState(null)
  const navigationRef = useRef(null)
  const { user } = useSelector((state) => state.auth)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (navigationRef.current && !navigationRef.current.contains(event.target)) {
        setOpenNavMenu(null)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false)
        setOpenNavMenu(null)
        setOpenMobileMenu(null)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const isProvider = user?.role === 'getter'
  const accountPath = isProvider
    ? user.profileCompleted ? '/dashboard/profile' : '/profile'
    : '/my-profile'
  const accountLabel = isProvider && !user.profileCompleted ? 'Complete profile' : 'My profile'

  const primaryNavItems = !user
    ? [
        { label: 'Explore', path: '/browse' },
        { label: 'Event Booking', path: '/event-booking', children: eventBookingMenu },
        { label: 'How it works', path: '/#how-it-works' },
      ]
    : isProvider
      ? user.profileCompleted
        ? [
            { label: 'Dashboard', path: '/dashboard' },
            { label: 'Bookings', path: '/provider-bookings' },
            { label: 'More', menuOnly: true, children: providerMoreMenu },
          ]
        : []
      : [
          { label: 'Explore', path: '/browse' },
          { label: 'Event Booking', path: '/event-booking', children: eventBookingMenu },
          { label: 'Instant booking', path: '/instant-booking', children: instantBookingMenu },
          { label: 'My bookings', path: '/my-bookings' },
          { label: 'More', menuOnly: true, children: customerMoreMenu },
        ]
  const navItems = primaryNavItems

  const navigateTo = (path) => {
    navigate(path)
    setMobileOpen(false)
    setOpenNavMenu(null)
    setOpenMobileMenu(null)
  }

  const isActive = (path) => {
    if (path.startsWith('/#')) return location.pathname === '/' && location.hash === path.slice(1)
    if (path === '/browse') {
      return location.pathname === '/browse' || location.pathname.startsWith('/browse/')
    }
    return location.pathname === path
  }

  return (
    <header className="sticky top-0 z-50 border-t border-gold/35 border-b border-white/10 bg-walnut/95 text-cream shadow-[0_10px_32px_rgba(20,32,27,0.16)] backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-7 lg:gap-4 lg:px-6 xl:px-10">
        <button
          type="button"
          onClick={() => navigateTo('/')}
          className="group flex shrink-0 items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
          aria-label="DivineCapture home"
        >
          <img src="/divine_capture_logo.svg" alt="" className="h-9 w-9 transition-transform duration-200 group-hover:scale-[1.04]" />
          <span className="font-serif text-[19px] font-medium tracking-[-0.04em]">DivineCapture</span>
        </button>

        <nav ref={navigationRef} className={`hidden min-w-0 flex-1 items-center justify-center gap-0 rounded-full border border-white/10 bg-white/[0.035] p-1 ${navItems.length ? 'lg:flex' : ''}`} aria-label="Main navigation">
          {navItems.map((item) => {
            const navKey = item.path || item.label
            const active = item.path
              ? isActive(item.path)
              : item.children?.some((option) => option.path && isActive(option.path))
            const menuOpen = openNavMenu === navKey
            const triggerClass = `relative whitespace-nowrap rounded-full px-2.5 py-2.5 text-[12px] transition-colors ${
              active ? 'bg-white/10 text-white shadow-inner shadow-white/5' : 'text-white/70 hover:bg-white/[0.08] hover:text-white'
            }`

            if (!item.children) {
              return (
                <button key={item.path} type="button" onClick={() => navigateTo(item.path)} aria-current={active ? 'page' : undefined} className={triggerClass}>
                  {item.label}
                  {active && <span className="absolute inset-x-4 -bottom-[1px] h-px bg-gold" />}
                </button>
              )
            }

            return (
              <div
                key={navKey}
                className="relative flex items-center"
                onMouseEnter={() => setOpenNavMenu(navKey)}
                onMouseLeave={() => setOpenNavMenu(null)}
                onFocus={() => setOpenNavMenu(navKey)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setOpenNavMenu(null)
                }}
              >
                <button
                  type="button"
                  onClick={() => item.path
                    ? navigateTo(item.path)
                    : setOpenNavMenu(navKey)}
                  aria-current={active ? 'page' : undefined}
                  aria-haspopup={item.menuOnly ? 'menu' : undefined}
                  aria-expanded={item.menuOnly ? menuOpen : undefined}
                  className={triggerClass}
                >
                  {item.label}
                  {active && <span className="absolute inset-x-4 -bottom-[1px] h-px bg-gold" />}
                </button>
                <button
                  type="button"
                  aria-label={`Show ${item.label} options`}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={() => setOpenNavMenu(navKey)}
                  className="-ml-2 flex h-9 w-6 items-center justify-center rounded-full text-white/65 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
                >
                  <svg className={`h-3 w-3 transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M5.2 7.5a.75.75 0 0 1 1.06 0L10 11.19l3.74-3.69a.75.75 0 1 1 1.05 1.07l-4.26 4.2a.75.75 0 0 1-1.05 0l-4.27-4.2a.75.75 0 0 1 0-1.07Z" clipRule="evenodd" />
                  </svg>
                </button>
                <div
                  role="menu"
                  aria-hidden={!menuOpen}
                  inert={!menuOpen}
                  className={`absolute left-0 top-full z-50 w-64 pt-3 transition-all duration-200 ease-out ${
                    menuOpen ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="max-h-[min(70vh,34rem)] overflow-y-auto rounded-2xl border border-[var(--dc-border)] bg-white p-2 text-charcoal shadow-[0_18px_50px_rgba(25,34,29,0.2)]">
                    {item.children.map((option, index) => option.section ? (
                      <p key={`${option.section}-${index}`} className="px-3 pb-1 pt-3 text-[9px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">
                        {option.section}
                      </p>
                    ) : (
                      <button
                        key={`${option.path}-${option.label}`}
                        type="button"
                        role="menuitem"
                        onClick={() => navigateTo(option.path)}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[12px] text-walnut transition-colors hover:bg-[#F6F0E5] hover:text-charcoal"
                      >
                        {option.label}
                        <span aria-hidden="true" className="text-[var(--dc-sage)]">→</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          {user ? (
            <button
              type="button"
              onClick={() => navigateTo(accountPath)}
              aria-current={isActive(accountPath) ? 'page' : undefined}
              className={`inline-flex h-10 max-w-40 items-center gap-2 rounded-full border px-3 text-[12px] font-medium transition-colors ${
                isActive(accountPath) ? 'border-gold/60 bg-white/10 text-white' : 'border-white/20 text-white hover:bg-white/10'
              }`}
            >
              <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold text-[10px] font-semibold uppercase text-walnut">
                {user.fullname?.trim()?.[0] || 'U'}
              </span>
              <span className="truncate">{accountLabel}</span>
            </button>
          ) : (
            <>
              <button type="button" onClick={() => navigateTo('/login')} className="rounded-full px-3 py-2.5 text-[12px] font-medium text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70">Log in</button>
              <button
                type="button"
                onClick={() => navigateTo('/register')}
                className="h-10 rounded-full bg-gold px-4 text-[12px] font-semibold text-walnut transition-colors hover:bg-[#c7ad86] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                Get started
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/[0.04] text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 lg:hidden"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" d="m6 6 12 12M18 6 6 18" /></svg>
          ) : (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" d="M4 7h16M4 12h16M4 17h16" /></svg>
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-walnut px-4 pb-5 pt-3 shadow-[0_20px_32px_rgba(20,32,27,0.2)] lg:hidden">
          <nav className="mx-auto flex max-w-[1440px] flex-col" aria-label="Mobile navigation">
            {navItems.map((item) => {
              const navKey = item.path || item.label
              const active = item.path
                ? isActive(item.path)
                : item.children?.some((option) => option.path && isActive(option.path))

              return item.children ? (
                <div key={navKey}>
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => item.path
                        ? navigateTo(item.path)
                        : setOpenMobileMenu((current) => current === navKey ? null : navKey)}
                      aria-current={active ? 'page' : undefined}
                      aria-expanded={item.menuOnly ? openMobileMenu === navKey : undefined}
                      className={`flex-1 rounded-xl px-3 py-3 text-left text-[14px] transition-colors ${active ? 'bg-white/10 text-white' : 'text-white/75 hover:bg-white/5'}`}
                    >
                      {item.label}
                    </button>
                    <button
                      type="button"
                      aria-label={`Show ${item.label} options`}
                      aria-expanded={openMobileMenu === navKey}
                      onClick={() => setOpenMobileMenu((current) => current === navKey ? null : navKey)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-white/65 hover:bg-white/5 hover:text-white"
                    >
                      <svg className={`h-4 w-4 transition-transform duration-200 ${openMobileMenu === navKey ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M5.2 7.5a.75.75 0 0 1 1.06 0L10 11.19l3.74-3.69a.75.75 0 1 1 1.05 1.07l-4.26 4.2a.75.75 0 0 1-1.05 0l-4.27-4.2a.75.75 0 0 1 0-1.07Z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                  <div className={`overflow-hidden transition-all duration-300 ease-out ${openMobileMenu === navKey ? 'max-h-[48rem] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="space-y-0.5 px-2 pb-2 pt-1">
                      {item.children.map((option, index) => option.section ? (
                        <p key={`${option.section}-${index}`} className="px-3 pb-1 pt-3 text-[9px] font-semibold uppercase tracking-[0.16em] text-gold/75">
                          {option.section}
                        </p>
                      ) : (
                        <button
                          key={`${option.path}-${option.label}`}
                          type="button"
                          onClick={() => navigateTo(option.path)}
                          className="w-full rounded-lg px-3 py-2.5 text-left text-[13px] text-white/70 transition-colors hover:bg-white/5 hover:text-white"
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  key={navKey}
                  type="button"
                  onClick={() => navigateTo(item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-xl px-3 py-3 text-left text-[14px] transition-colors ${active ? 'bg-white/10 text-white' : 'text-white/75 hover:bg-white/5'}`}
                >
                  {item.label}
                </button>
              )
            })}
            {user && (
              <button
                type="button"
                onClick={() => navigateTo(accountPath)}
                aria-current={isActive(accountPath) ? 'page' : undefined}
                className={`rounded-xl px-3 py-3 text-left text-[14px] ${isActive(accountPath) ? 'bg-white/10 text-white' : 'text-white/75 hover:bg-white/5'}`}
              >
                {accountLabel}
              </button>
            )}
            {!user && (
              <button type="button" onClick={() => navigateTo('/register')} className="rounded-xl px-3 py-3 text-left text-[14px] text-white/75 hover:bg-white/5">Become a provider</button>
            )}
            <div className="mt-4 flex gap-2 border-t border-white/10 pt-4">
              {user ? (
                <>
                  <span className="flex-1 self-center truncate text-[13px] text-white/70">{user.fullname}</span>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => navigateTo('/login')} className="h-11 flex-1 rounded-full border border-white/20 text-[13px] text-white">Log in</button>
                  <button type="button" onClick={() => navigateTo('/register')} className="h-11 flex-1 rounded-full bg-gold text-[13px] font-semibold text-walnut">Get started</button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

export default Nav
