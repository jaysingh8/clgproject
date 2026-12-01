import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useSelector } from 'react-redux'
import { useNavigate, useSearchParams } from 'react-router'
import ContinueWithGoogle from '../components/ContinueWithGoogle'
import { getRoleHomePath } from '../roleNavigation'

const Register = () => {
  const { handleRegister, handleUpdateCustomerProfile } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, loading } = useSelector((state) => state.auth)

  const [step, setStep] = useState(() => user?.role === 'user' && !user.profileCompleted ? 2 : 1)
  const [formData, setFormData] = useState({
    fullname: user?.fullname || '',
    email: user?.email || '',
    password: '',
    contact: user?.contact || '',
    city: user?.city || '',
    state: user?.state || '',
    isGetter: false,
  })
  const [submitError, setSubmitError] = useState(() => (
    searchParams.get('error') === 'google_provider_account_conflict'
      ? 'This Google account already has a customer account. Use a different email for a professional account.'
      : ''
  ))

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    try {
      if (step === 1) {
        const registeredUser = await handleRegister({ ...formData, isGetter: formData.isGetter })
        if (registeredUser.role === 'getter') {
          navigate(getRoleHomePath(registeredUser), { replace: true })
          return
        }
        setFormData((previous) => ({
          ...previous,
          fullname: registeredUser.fullname,
          email: registeredUser.email,
          contact: registeredUser.contact || previous.contact,
        }))
        setStep(2)
        return
      }

      const completedUser = await handleUpdateCustomerProfile({
        fullname: formData.fullname,
        contact: formData.contact,
        city: formData.city,
        state: formData.state,
      })
      navigate(getRoleHomePath(completedUser), { replace: true })
    } catch (error) {
      console.error('Registration failed', error)
      setSubmitError(error.response?.data?.errors?.[0]?.msg || error.response?.data?.message || 'We could not save your details. Please try again.')
    }
  }

  const features = [
    { icon: 'M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z', label: 'Discover Talent', desc: 'Browse portfolios from creative professionals' },
    { icon: 'M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z', label: 'Clear Booking Status', desc: 'Follow requests from pending through completion' },
    { icon: 'M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z', label: 'Creative Network', desc: 'Join a community of creators and clients' },
  ]

  return (
    <div className="min-h-screen flex font-sans bg-cream">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-2/5 bg-gradient-to-br from-walnut via-coffee to-walnut text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-gold/10 blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-gold/5 blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-gold/5 blur-3xl"></div>
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(212,175,55,0.03) 2px, rgba(212,175,55,0.03) 4px)` }}></div>

        <div className="relative z-10 animate-[fadeIn_0.8s_ease-out]">
          <div className="flex items-center gap-3.5 mb-12">
            <img src="/divine_capture_logo.svg" alt="DivineCapture" className="w-10 h-10" />
            <div>
              <div className="text-lg font-semibold tracking-tight text-cream">DivineCapture</div>
              <div className="text-[11px] text-gold/60 tracking-[0.2em] uppercase">Capture every divine moment</div>
            </div>
          </div>

          <div className="mb-12 animate-[slideUp_0.8s_ease-out_0.2s_both]">
            <h1 className="text-4xl font-bold tracking-tight leading-[1.15] mb-5">
              Join<br />
              <span className="text-gold">The Creative Community</span>
            </h1>
            <p className="text-white/70 text-[15px] leading-relaxed max-w-md">
              Whether you're a photographer showcasing your work or a client looking for the perfect shot — this is where moments become masterpieces.
            </p>
          </div>

          <div className="space-y-5">
            {features.map((item, i) => (
              <div key={i} className="flex items-start gap-4 group animate-[slideUp_0.6s_ease-out_both]" style={{ animationDelay: `${0.4 + i * 0.15}s` }}>
                <div className="w-9 h-9 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center flex-shrink-0 group-hover:bg-gold/20 group-hover:border-gold/40 transition-all duration-300 group-hover:scale-110">
                  <svg className="w-4 h-4 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={item.icon} />
                  </svg>
                </div>
                <div>
                  <p className="text-[14px] font-medium text-white/90">{item.label}</p>
                  <p className="text-[12px] text-white/50">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 animate-[fadeIn_1s_ease-out_0.8s_both]">
          <div className="h-px bg-gradient-to-r from-transparent via-gold/20 to-transparent mb-6"></div>
          <p className="text-[12px] text-white/40 italic">&ldquo;Every frame tells a story — make yours unforgettable.&rdquo;</p>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-3/5 flex items-center justify-center p-4 sm:p-6 bg-cream animate-[fadeIn_0.6s_ease-out]">
        <div className="w-full max-w-[480px]">
          <div className="lg:hidden flex items-center gap-3 mb-6 sm:mb-10">
            <img src="/divine_capture_logo.svg" alt="DivineCapture" className="w-9 h-9" />
            <div>
              <div className="text-[15px] font-medium text-slate-800 leading-tight">DivineCapture</div>
              <div className="text-[11px] text-charcoal/50 leading-tight tracking-wider">CAPTURE EVERY DIVINE MOMENT</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-lg hover:shadow-xl transition-shadow duration-300 animate-[slideUp_0.7s_ease-out_0.15s_both]">
            <div className="mb-5 sm:mb-7 animate-[fadeIn_0.6s_ease-out_0.3s_both]">
              <h1 className="text-xl sm:text-[22px] font-semibold text-slate-900 mb-1">
                {step === 1 ? 'Create your account' : 'Add your location'}
              </h1>
              <p className="text-[12px] sm:text-[13px] text-slate-500">
                {step === 1 ? 'Join DivineCapture as a customer or creative professional' : 'Help us show you professionals in your area'}
              </p>
            </div>

            <div className="mb-6 flex items-center gap-3" aria-label={`Registration step ${step} of 2`}>
              {[1, 2].map((item) => (
                <div key={item} className="flex flex-1 items-center gap-2">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${step >= item ? 'bg-walnut text-white' : 'bg-slate-100 text-slate-500'}`}>
                    {item}
                  </span>
                  <span className={`text-[11px] ${step >= item ? 'text-walnut' : 'text-slate-400'}`}>
                    {item === 1 ? 'Account' : 'Location'}
                  </span>
                  {item === 1 && <span className="h-px flex-1 bg-slate-200" />}
                </div>
              ))}
            </div>

            {submitError && (
              <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                {submitError}
              </p>
            )}

            <form onSubmit={handleSubmit}>
              {step === 1 ? (
              <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-3 sm:mb-4 animate-[slideUp_0.5s_ease-out_0.35s_both]">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] sm:text-[12px] font-medium text-slate-600 mb-1 sm:mb-1.5 tracking-wide">Full name</label>
                  <input type="text" name="fullname" value={formData.fullname} onChange={handleChange} required minLength={3} maxLength={100} placeholder="John Doe"
                    className="w-full h-[40px] sm:h-[42px] px-3 sm:px-[13px] text-[13px] rounded-[10px] border border-slate-300 outline-none bg-white text-slate-900 placeholder-slate-400 focus:border-gold focus:ring-2 focus:ring-gold/15 transition-all duration-200 hover:border-gold/40" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] sm:text-[12px] font-medium text-slate-600 mb-1 sm:mb-1.5 tracking-wide">Email address</label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} required placeholder="you@example.com"
                    className="w-full h-[40px] sm:h-[42px] px-3 sm:px-[13px] text-[13px] rounded-[10px] border border-slate-300 outline-none bg-white text-slate-900 placeholder-slate-400 focus:border-gold focus:ring-2 focus:ring-gold/15 transition-all duration-200 hover:border-gold/40" />
                </div>
                <div>
                  <label className="block text-[11px] sm:text-[12px] font-medium text-slate-600 mb-1 sm:mb-1.5 tracking-wide">
                    Phone number {formData.isGetter ? <span className="text-gold">*</span> : <span className="font-normal text-slate-400">(optional)</span>}
                  </label>
                  <input type="tel" name="contact" value={formData.contact} onChange={handleChange} required={formData.isGetter} placeholder="+1 555 000 0000"
                    className="w-full h-[40px] sm:h-[42px] px-3 sm:px-[13px] text-[13px] rounded-[10px] border border-slate-300 outline-none bg-white text-slate-900 placeholder-slate-400 focus:border-gold focus:ring-2 focus:ring-gold/15 transition-all duration-200 hover:border-gold/40" />
                </div>
                <div>
                  <label className="block text-[11px] sm:text-[12px] font-medium text-slate-600 mb-1 sm:mb-1.5 tracking-wide">Password</label>
                  <input type="password" name="password" value={formData.password} onChange={handleChange} required minLength={6} placeholder="At least 6 characters"
                    className="w-full h-[40px] sm:h-[42px] px-3 sm:px-[13px] text-[13px] rounded-[10px] border border-slate-300 outline-none bg-white text-slate-900 placeholder-slate-400 focus:border-gold focus:ring-2 focus:ring-gold/15 transition-all duration-200 hover:border-gold/40" />
                  <p className="mt-1 text-[10px] text-slate-400">Include a letter, a number, and a symbol.</p>
                </div>
              </div>

              <div className="animate-[slideUp_0.5s_ease-out_0.55s_both]">
                <p className="text-[11px] sm:text-[12px] font-medium text-slate-600 mb-2 tracking-wide">I am a creative professional</p>
                <label className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all duration-200 cursor-pointer ${formData.isGetter ? 'border-gold bg-gold/5' : 'border-slate-200 hover:border-gold/40 hover:bg-gold/5'}`}>
                  <div className={`w-[18px] h-[18px] rounded-[4px] flex items-center justify-center flex-shrink-0 mt-0.5 border transition-all duration-150 ${formData.isGetter ? 'bg-gold border-gold' : 'bg-white border-slate-400'}`}>
                    <input type="checkbox" name="isGetter" checked={formData.isGetter} onChange={handleChange} className="hidden" />
                    {formData.isGetter && <svg className="w-3 h-3 text-charcoal" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                  </div>
                  <div>
                    <p className="text-[13px] font-medium text-slate-800 mb-0.5">Professional account</p>
                    <p className="text-[11px] text-charcoal/50 leading-relaxed">Create a photographer, videographer, or editor profile · Manage bookings and editing projects</p>
                  </div>
                </label>
              </div>

              <div className="mt-4 sm:mt-5 animate-[slideUp_0.5s_ease-out_0.65s_both]">
                <button type="submit" disabled={loading}
                  className="w-full h-[40px] sm:h-[42px] bg-gradient-to-r from-gold to-amber-600 hover:from-gold hover:to-amber-500 text-charcoal text-[13px] font-semibold rounded-[10px] flex items-center justify-center gap-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-gold/20 hover:shadow-lg hover:shadow-gold/30 active:scale-[0.98]">
                  {loading ? (
                    <><svg className="animate-spin w-4 h-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>Creating account...</>
                  ) : (
                    <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>Create Account</>
                  )}
                </button>
              </div>

              </>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl bg-[#F7F5F0] px-4 py-3">
                    <p className="text-sm font-medium text-walnut">{formData.fullname || 'Your account'}</p>
                    <p className="mt-0.5 text-xs text-[var(--dc-muted)]">{formData.email}</p>
                  </div>
                  {formData.fullname.trim().length < 3 && (
                    <div>
                      <label htmlFor="registration-name" className="block text-xs font-medium text-slate-600 mb-1.5">Full name</label>
                      <input id="registration-name" type="text" name="fullname" value={formData.fullname} onChange={handleChange} required minLength={3} maxLength={100} placeholder="Enter your full name"
                        className="w-full h-11 rounded-[10px] border border-slate-300 px-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/15" />
                    </div>
                  )}
                  {!formData.contact && (
                    <div>
                      <label htmlFor="registration-contact" className="block text-xs font-medium text-slate-600 mb-1.5">
                        Phone number <span className="font-normal text-slate-400">(optional)</span>
                      </label>
                      <input id="registration-contact" type="tel" name="contact" value={formData.contact} onChange={handleChange} placeholder="+1 555 000 0000"
                        className="w-full h-11 rounded-[10px] border border-slate-300 px-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/15" />
                    </div>
                  )}
                  <div>
                    <label htmlFor="registration-city" className="block text-xs font-medium text-slate-600 mb-1.5">City</label>
                    <input id="registration-city" type="text" name="city" value={formData.city} onChange={handleChange} required maxLength={100} placeholder="Enter your city"
                      className="w-full h-11 rounded-[10px] border border-slate-300 px-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/15" />
                  </div>
                  <div>
                    <label htmlFor="registration-state" className="block text-xs font-medium text-slate-600 mb-1.5">State or region <span className="font-normal text-slate-400">(optional)</span></label>
                    <input id="registration-state" type="text" name="state" value={formData.state} onChange={handleChange} maxLength={100} placeholder="Enter your state or region"
                      className="w-full h-11 rounded-[10px] border border-slate-300 px-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/15" />
                  </div>
                  <button type="submit" disabled={loading}
                    className="mt-2 w-full h-11 rounded-[10px] bg-gradient-to-r from-gold to-amber-600 text-[13px] font-semibold text-charcoal shadow-md shadow-gold/20 transition-all hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50">
                    {loading ? 'Saving your details…' : 'Complete registration'}
                  </button>
                </div>
              )}

              {step === 1 && (
              <p className="text-center text-[12px] text-charcoal/50 mt-4 sm:mt-5 animate-[fadeIn_0.5s_ease-out_0.75s_both]">
                Already have an account?{' '}
                <a href="/login" className="text-gold hover:text-amber-600 font-medium transition-colors hover:underline">Sign in</a>
              </p>
              )}
            </form>

            {step === 1 && <ContinueWithGoogle role={formData.isGetter ? 'getter' : 'user'} />}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  )
}

export default Register