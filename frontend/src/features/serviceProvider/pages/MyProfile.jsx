import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useProfile } from "../hooks/useProfile";
import DivineLoader from "../../shared/components/DivineLoader";
import SignOutButton from "../../shared/components/SignOutButton";
import { SERVICE_CATEGORIES, getServiceCategoryLabel, isValidServiceSelection } from "../constants/serviceCategories";

const MyProfile = () => {
  const { handleGetProfile, handleUpdateProfileServices, handleUpdateProviderLocation } = useProfile();

  const { profile, loading } = useSelector((state) => state.profile);
  const [editingServices, setEditingServices] = useState(false);
  const [selectedServices, setSelectedServices] = useState([]);
  const [serviceError, setServiceError] = useState("");
  const [servicesSaved, setServicesSaved] = useState(false);
  const [editingLocation, setEditingLocation] = useState(false);
  const [locationDraft, setLocationDraft] = useState({ city: "", state: "", serviceArea: "" });
  const [locationError, setLocationError] = useState("");
  const [locationSaved, setLocationSaved] = useState(false);

  useEffect(() => {
    handleGetProfile();
  }, []);

  const toggleService = (service) => {
    const selected = selectedServices.includes(service);
    const nextServices = selected
      ? selectedServices.filter((item) => item !== service)
      : [...selectedServices, service];
    if (!selected && !isValidServiceSelection(nextServices)) {
      setServiceError("Choose one service, or pair Photographer with Videographer or Video Editor.");
      return;
    }
    setSelectedServices(nextServices);
    setServiceError("");
    setServicesSaved(false);
  };

  const saveServices = async () => {
    if (!selectedServices.length) {
      setServiceError("Select at least one service.");
      return;
    }
    if (!isValidServiceSelection(selectedServices)) {
      setServiceError("Choose one service, or pair Photographer with Videographer or Video Editor.");
      return;
    }

    setServiceError("");
    setServicesSaved(false);
    try {
      await handleUpdateProfileServices(selectedServices);
      setEditingServices(false);
      setServicesSaved(true);
    } catch (error) {
      setServiceError(error.response?.data?.message || "Could not update services. Please try again.");
    }
  };

  const saveLocation = async (event) => {
    event.preventDefault();
    if (!locationDraft.city.trim()) {
      setLocationError("City is required.");
      return;
    }

    setLocationError("");
    setLocationSaved(false);
    try {
      await handleUpdateProviderLocation({
        city: locationDraft.city.trim(),
        state: locationDraft.state.trim(),
        serviceArea: locationDraft.serviceArea.trim(),
      });
      setEditingLocation(false);
      setLocationSaved(true);
    } catch (error) {
      setLocationError(error.response?.data?.errors?.[0]?.msg || error.response?.data?.message || "Could not update your service area. Please try again.");
    }
  };

  if (loading) {
    return <DivineLoader message="Loading your profile..." />;
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="text-center bg-cream rounded-2xl shadow-sm border border-coffee/20 p-10 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-gold/10 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-charcoal mb-2">Profile Not Found</h2>
          <p className="text-charcoal/50 text-sm">You haven't created a profile yet. Create one to get started.</p>
          <div className="mt-5 flex justify-center">
            <SignOutButton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* ─── Cover Photo ─── */}
      <div className="relative h-48 md:h-56 lg:h-64 bg-gradient-to-r from-walnut via-coffee to-walnut overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23D4AF37' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
      </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-8 sm:-mt-20 relative z-10 pb-10">
        {/* ─── Profile Card ─── */}
        <div className="bg-cream rounded-2xl shadow-sm border border-coffee/20">
          {/* Avatar + Name Row */}
          <div className="px-5 sm:px-8 pt-10 sm:pt-12 pb-5">
            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4">
              <div className="relative shrink-0">
                <img
                  src={profile.profileImage || "https://ui-avatars.com/api/?name=" + encodeURIComponent(profile.fullname || profile.name || "U") + "&background=D4AF37&color=2C2C2C&size=200"}
                  alt={profile.fullname || profile.name || "Provider"}
                className="w-28 h-28 sm:w-36 sm:h-36 rounded-xl object-cover border-[4px] border-cream shadow-lg bg-cream"
                />
                <div className="absolute -bottom-1 -right-1 bg-emerald-500 w-5 h-5 rounded-full border-[3px] border-cream" />
              </div>

              <div className="flex-1 text-center sm:text-left pt-2 sm:pt-0 sm:pb-1">
                <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                  {profile.fullname || profile.name || "Your profile"}
                </h1>
                <p className="text-gold font-medium text-sm sm:text-base mt-0.5">
                  {Array.isArray(profile.profession)
                    ? profile.profession.map(getServiceCategoryLabel).join(" · ")
                    : getServiceCategoryLabel(profile.profession)}
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                  {(Array.isArray(profile.profession) ? profile.profession : [profile.profession].filter(Boolean)).map((service) => (
                    <span key={service} className="rounded-full border border-[var(--dc-border)] bg-[#F0ECE4] px-3 py-1 text-[10px] font-medium text-walnut">
                      {getServiceCategoryLabel(service)}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 mt-2 text-sm text-charcoal/50">
                  {(profile.serviceArea || profile.city || profile.state) && (
                    <span className="inline-flex items-center gap-1.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      {[profile.serviceArea, profile.city, profile.state].filter(Boolean).join(", ")}
                    </span>
                  )}
                  {profile.experience !== undefined && (
                    <span className="inline-flex items-center gap-1.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                      {profile.experience} Years Experience
                    </span>
                  )}
                </div>
              </div>
              <SignOutButton />

              <div className="border-t border-coffee/10 px-5 py-5 sm:px-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-charcoal">Services</h2>
                    <p className="mt-1 text-[11px] text-charcoal/45">Choose one service, or pair Photographer with one video service.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingServices((editing) => !editing);
                      setSelectedServices(profile.profession || []);
                      setServiceError("");
                      setServicesSaved(false);
                    }}
                    className="rounded-full border border-coffee/20 px-4 py-2 text-[11px] font-semibold text-walnut transition-colors hover:border-gold/50"
                  >
                    {editingServices ? "Cancel" : "Edit services"}
                  </button>
                </div>
                {editingServices ? (
                  <>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {SERVICE_CATEGORIES.map(({ value, label }) => {
                        const selected = selectedServices.includes(value);
                        return (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleService(value)}
                            className={`rounded-full border px-3 py-2 text-[11px] font-medium transition-colors ${
                              selected ? "border-walnut bg-walnut text-white" : "border-coffee/20 bg-white text-charcoal/65 hover:border-gold/50"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    {serviceError && <p role="alert" className="mt-3 text-[12px] text-red-700">{serviceError}</p>}
                    <button
                      type="button"
                      onClick={saveServices}
                      disabled={loading}
                      className="mt-4 rounded-full bg-walnut px-5 py-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-coffee disabled:opacity-50"
                    >
                      {loading ? "Saving..." : "Save services"}
                    </button>
                  </>
                ) : servicesSaved ? (
                  <p className="mt-3 text-[12px] text-emerald-700">Services updated.</p>
                ) : null}
              </div>

              {/* Price Badge */}
              {profile.pricePerHour > 0 && (
                <div className="hidden sm:flex flex-col items-center bg-gradient-to-br from-gold/10 to-amber-50 border border-gold/20 rounded-xl px-5 py-3 shrink-0 self-center">
                  <span className="text-xs font-medium text-gold uppercase tracking-wide">Rate</span>
                  <span className="text-2xl font-bold text-charcoal">₹{profile.pricePerHour}</span>
                  <span className="text-[11px] text-charcoal/50">/ hour</span>
                </div>
              )}
            </div>
          </div>

          {/* ─── Bio Section ─── */}
          {profile.bio && (
            <div className="border-t border-coffee/10 px-5 sm:px-8 py-5">
              <h3 className="text-sm font-semibold text-charcoal uppercase tracking-wider mb-2">About</h3>
              <p className="text-charcoal/60 text-sm leading-relaxed">{profile.bio}</p>
            </div>
          )}

          {/* ─── Quick Stats (mobile price + details) ─── */}
          <div className="border-t border-coffee/10 px-5 sm:px-8 py-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {profile.pricePerHour > 0 && (
                <div className="sm:hidden flex flex-col items-center bg-gradient-to-br from-gold/10 to-amber-50 rounded-xl px-4 py-3 col-span-2 sm:col-span-1">
                  <span className="text-xs font-medium text-gold uppercase tracking-wide">Rate</span>
                  <span className="text-xl font-bold text-charcoal">₹{profile.pricePerHour}</span>
                  <span className="text-[11px] text-charcoal/50">/ hour</span>
                </div>
              )}
              <div className="flex flex-col items-center bg-beige rounded-xl px-4 py-3">
                <span className="text-xs font-medium text-charcoal/50 uppercase tracking-wide">Experience</span>
                <span className="text-xl font-bold text-charcoal">{profile.experience || 0}Y</span>
              </div>
              <div className="flex flex-col items-center bg-beige rounded-xl px-4 py-3">
                <span className="text-xs font-medium text-charcoal/50 uppercase tracking-wide">Equipment</span>
                <span className="text-xl font-bold text-charcoal">{profile.equipments?.length || 0}</span>
              </div>
              <div className="flex flex-col items-center bg-beige rounded-xl px-4 py-3">
                <span className="text-xs font-medium text-charcoal/50 uppercase tracking-wide">Portfolio</span>
                <span className="text-xl font-bold text-charcoal">{profile.portfolioImages?.length || 0}</span>
              </div>
            </div>
          </div>

          <div className="border-t border-coffee/10 px-5 py-5 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-charcoal">Public service area</h2>
                <p className="mt-1 text-[11px] text-charcoal/45">
                  {[profile.serviceArea, profile.city, profile.state].filter(Boolean).join(", ") || "Add your city so clients can find you."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingLocation((editing) => !editing);
                  setLocationDraft({ city: profile.city || "", state: profile.state || "", serviceArea: profile.serviceArea || "" });
                  setLocationError("");
                  setLocationSaved(false);
                }}
                className="rounded-full border border-coffee/20 px-4 py-2 text-[11px] font-semibold text-walnut transition-colors hover:border-gold/50"
              >
                {editingLocation ? "Cancel" : "Edit service area"}
              </button>
            </div>
            {editingLocation ? (
              <form onSubmit={saveLocation} className="mt-4 grid gap-3 sm:grid-cols-3">
                <label className="text-[11px] font-medium text-charcoal/60">City
                  <input required maxLength={100} value={locationDraft.city} onChange={(event) => setLocationDraft((current) => ({ ...current, city: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-coffee/20 bg-white px-3 text-xs text-charcoal outline-none focus:border-gold" />
                </label>
                <label className="text-[11px] font-medium text-charcoal/60">State (optional)
                  <input maxLength={100} value={locationDraft.state} onChange={(event) => setLocationDraft((current) => ({ ...current, state: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-coffee/20 bg-white px-3 text-xs text-charcoal outline-none focus:border-gold" />
                </label>
                <label className="text-[11px] font-medium text-charcoal/60">Area or neighborhood (optional)
                  <input maxLength={120} value={locationDraft.serviceArea} onChange={(event) => setLocationDraft((current) => ({ ...current, serviceArea: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-coffee/20 bg-white px-3 text-xs text-charcoal outline-none focus:border-gold" />
                </label>
                {locationError && <p role="alert" className="text-[12px] text-red-700 sm:col-span-3">{locationError}</p>}
                <button type="submit" disabled={loading} className="rounded-full bg-walnut px-5 py-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-coffee disabled:opacity-50 sm:col-span-3 sm:justify-self-start">
                  {loading ? "Saving..." : "Save service area"}
                </button>
              </form>
            ) : locationSaved ? (
              <p className="mt-3 text-[12px] text-emerald-700">Service area updated.</p>
            ) : null}
          </div>
        </div>

        {/* ─── Equipments ─── */}
        {profile.equipments?.length > 0 && (
          <div className="bg-cream rounded-2xl shadow-sm border border-coffee/20 p-6 sm:p-8 mt-6">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-8 h-8 rounded-lg bg-gold/10 flex items-center justify-center">
                <svg className="w-4 h-4 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              </div>
              <h2 className="text-lg font-semibold text-charcoal">Equipment</h2>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {profile.equipments.map((item, index) => (
                <span
                  key={index}
                  className="px-3.5 py-2 bg-beige text-charcoal/60 text-sm font-medium rounded-lg border border-coffee/20 hover:border-gold/30 hover:bg-gold/5 hover:text-gold transition-all duration-200 cursor-default"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ─── Portfolio ─── */}
        {profile.portfolioImages?.length > 0 && (
          <div className="bg-cream rounded-2xl shadow-sm border border-coffee/20 p-6 sm:p-8 mt-6">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-8 h-8 rounded-lg bg-gold/10 flex items-center justify-center">
                <svg className="w-4 h-4 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              </div>
              <h2 className="text-lg font-semibold text-charcoal">Portfolio</h2>
              <span className="text-xs text-charcoal/40 font-medium ml-auto">{profile.portfolioImages.length} photo{profile.portfolioImages.length > 1 ? "s" : ""}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {profile.portfolioImages.map((image) => (
                <div key={image._id} className="group relative aspect-square rounded-xl overflow-hidden bg-beige">
                  <img
                    src={image.url}
                    alt="portfolio"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center">
                    <svg className="w-8 h-8 text-cream opacity-0 group-hover:opacity-100 transition-opacity duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default MyProfile;