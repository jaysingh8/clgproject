import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router";
import { useProfile } from "../../serviceProvider/hooks/useProfile";
import { useEventBooking } from "../hook/useEventBooking.js";
import {
  EVENT_TYPE_VALUES,
  EVENT_BOOKING_CATEGORY_VALUES,
  COMBINED_EVENT_BOOKING_CATEGORY_VALUES,
  SERVICE_CATEGORY_LABELS,
} from "../../serviceProvider/constants/serviceCategories.js";
import StartChatButton from "../../chat/components/StartChatButton.jsx";

const PRICE_RANGES = [
  { value: "all", label: "Any price" },
  { value: "under-1000", label: "Under ₹1,000", maxPrice: "1000" },
  { value: "1000-2500", label: "₹1,000–₹2,500", minPrice: "1000", maxPrice: "2500" },
  { value: "2500-5000", label: "₹2,500–₹5,000", minPrice: "2500", maxPrice: "5000" },
  { value: "over-5000", label: "Over ₹5,000", minPrice: "5000" },
];
const inputClass = "h-11 w-full rounded-xl border border-[var(--dc-border)] bg-white px-3.5 text-sm text-walnut outline-none transition focus:border-[var(--dc-sage)]";
const localDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const readFilters = (params) => ({
  priceRange: params.get("priceRange") || "all",
});
const EventBooking = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  return (
    <EventProfessionalFinder
      key={searchParams.toString()}
      searchParams={searchParams}
      setSearchParams={setSearchParams}
    />
  );
};

const EventProfessionalFinder = ({ searchParams, setSearchParams }) => {
  const navigate = useNavigate();
  const { handleGetAllProfile } = useProfile();
  const { handleCreateEventBooking } = useEventBooking();
  const { allProfiles, loading } = useSelector((state) => state.profile);
  const page = Math.max(Number(searchParams.get("page")) || 1, 1);
  const [filters, setFilters] = useState(() => readFilters(searchParams));
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [error, setError] = useState("");
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [bookingDetails, setBookingDetails] = useState(null);
  const [bookingError, setBookingError] = useState("");
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingSent, setBookingSent] = useState(false);

  useEffect(() => {
    const activeFilters = readFilters(searchParams);
    const priceRange = PRICE_RANGES.find(({ value }) => value === activeFilters.priceRange) || PRICE_RANGES[0];
    const apiFilters = {
      acceptingBookings: true,
      sort: "rating",
      minPrice: priceRange.minPrice,
      maxPrice: priceRange.maxPrice,
      profession: EVENT_BOOKING_CATEGORY_VALUES,
    };

    handleGetAllProfile(page, 12, apiFilters)
      .then((response) => setPagination(response.pagination || { page, total: response.profile?.length || 0, totalPages: 1 }))
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load professionals. Please try again."));
  }, [handleGetAllProfile, page, searchParams]);

  const applyFilterValues = (values) => {
    const params = new URLSearchParams();
    if (values.priceRange !== "all") params.set("priceRange", values.priceRange);
    params.set("page", "1");
    setSearchParams(params);
  };

  const selectPriceRange = (priceRange) => {
    const nextFilters = { ...filters, priceRange };
    setFilters(nextFilters);
    setError("");
    applyFilterValues(nextFilters);
  };

  const openBooking = (provider) => {
    const professions = Array.isArray(provider.profession) ? provider.profession : [provider.profession];
    const canBookBoth = COMBINED_EVENT_BOOKING_CATEGORY_VALUES.every((profession) => professions.includes(profession));
    const requestedBookingType = searchParams.get("bookingType");
    const bookingType = requestedBookingType === "both" && canBookBoth
      ? "both"
      : EVENT_BOOKING_CATEGORY_VALUES.includes(requestedBookingType) && professions.includes(requestedBookingType)
        ? requestedBookingType
        : professions.find((profession) => EVENT_BOOKING_CATEGORY_VALUES.includes(profession));
    setSelectedProvider(provider);
    setBookingDetails({
      eventType: EVENT_TYPE_VALUES.includes(searchParams.get("eventType")) ? searchParams.get("eventType") : EVENT_TYPE_VALUES[0],
      bookingType,
      eventDate: "",
      eventTime: "",
      durationHours: "4",
      venue: "",
      area: "",
      city: provider.city || "",
      requirements: "",
      canBookBoth,
      professions,
    });
    setBookingError("");
    setBookingSent(false);
  };

  const updateBookingDetail = (key, value) => {
    setBookingDetails((current) => ({ ...current, [key]: value }));
  };

  const sendBookingRequest = async (event) => {
    event.preventDefault();
    if (!selectedProvider?.user?._id || !bookingDetails) return;
    setBookingError("");
    setBookingSubmitting(true);
    try {
      const { canBookBoth, professions, ...payload } = bookingDetails;
      await handleCreateEventBooking({
        ...payload,
        provider: selectedProvider.user._id,
        durationHours: Number(payload.durationHours),
      });
      setBookingSent(true);
    } catch (requestError) {
      setBookingError(requestError.response?.data?.message || "Your booking request could not be sent.");
    } finally {
      setBookingSubmitting(false);
    }
  };

  const closeBooking = () => {
    setSelectedProvider(null);
    setBookingDetails(null);
    setBookingError("");
    setBookingSent(false);
  };

  const changePage = (nextPage) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(nextPage));
    setSearchParams(params);
  };

  return (
    <main className="min-h-screen bg-cream">
      <section className="bg-walnut text-cream">
        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">Celebrate beautifully</p>
          <h1 className="dc-display mt-3 text-4xl sm:text-5xl">Find your event professional</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">
            Browse local professionals who offer event coverage. Choose an event type when you send a request.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9">
        <section className="rounded-2xl border border-[var(--dc-border)] bg-white p-4 shadow-sm sm:p-6">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dc-muted)]">Hourly price range</p>
            <nav aria-label="Filter by hourly price" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <div className="flex min-w-max gap-2">
                {PRICE_RANGES.map(({ value, label }) => (
                  <button key={value} type="button" onClick={() => selectPriceRange(value)} aria-pressed={filters.priceRange === value} className={`rounded-full border px-4 py-2 text-xs transition-colors ${filters.priceRange === value ? "border-walnut bg-walnut font-semibold text-white" : "border-[var(--dc-border)] text-walnut hover:border-walnut"}`}>
                    {label}
                  </button>
                ))}
              </div>
            </nav>
          </div>
        </section>

        <div className="mt-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="dc-display text-3xl text-walnut">Professionals for your event</h2>
            <p className="mt-1 text-xs text-[var(--dc-muted)]">{pagination.total} {pagination.total === 1 ? "professional" : "professionals"} found</p>
          </div>
          <button type="button" onClick={() => navigate("/my-bookings")} className="rounded-full border border-[var(--dc-border)] bg-white px-4 py-2.5 text-xs font-semibold text-walnut transition-colors hover:bg-[#F7F5F0]">My bookings</button>
        </div>

        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {loading && !allProfiles?.length ? (
          <div className="mt-6 rounded-2xl border border-[var(--dc-border)] bg-white px-6 py-14 text-center text-sm text-[var(--dc-muted)]">Finding available professionals…</div>
        ) : allProfiles?.length ? (
          <div className={`mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-60" : ""}`}>
            {allProfiles.map((provider) => {
              const name = provider.user?.fullname || "Creative professional";
              return (
                <article key={provider._id} className="overflow-hidden rounded-2xl border border-[var(--dc-border)] bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="relative h-48 bg-[#EAE5DA]">
                    {provider.profileImage && <img src={provider.profileImage} alt={`Profile of ${name}`} className="h-full w-full object-cover" loading="lazy" />}
                    {provider.pricePerHour > 0 && <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-walnut">₹{provider.pricePerHour}/hr</span>}
                    <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[9px] font-semibold text-[#385947]">Accepting event requests</span>
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-walnut">{name}</h3>
                        <p className="mt-1 text-xs text-[var(--dc-muted)]">{(provider.profession || []).map((profession) => SERVICE_CATEGORY_LABELS[profession] || profession).join(" · ")}</p>
                      </div>
                      {provider.ratingAverage && <span className="shrink-0 rounded-full bg-[#F6F0E5] px-2.5 py-1 text-[10px] font-semibold text-[#806B48]">★ {provider.ratingAverage} ({provider.ratingCount})</span>}
                    </div>
                    <p className="mt-3 text-xs text-[var(--dc-muted)]">{[provider.serviceArea, provider.city, provider.state].filter(Boolean).join(", ") || "Location not listed"} · {provider.experience || 0} years experience</p>
                    <div className="mt-5 flex gap-2">
                      <button type="button" onClick={() => navigate(`/browse/${provider._id}`)} className="h-10 flex-1 rounded-full border border-[var(--dc-border)] text-[11px] font-semibold text-walnut hover:bg-[#F7F5F0]">View portfolio</button>
                      <StartChatButton participantId={provider.userId} label="Message" containerClassName="min-w-0 flex-1" className="h-10 w-full rounded-full border border-[var(--dc-border)] text-[11px] font-semibold text-walnut transition-colors hover:border-walnut disabled:opacity-50" />
                      <button type="button" onClick={() => openBooking(provider)} className="h-10 flex-1 rounded-full bg-walnut text-[11px] font-semibold text-white transition-colors hover:bg-[#34483f]">Book now</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : !error && !loading ? (
          <div className="mt-5 rounded-2xl border border-[var(--dc-border)] bg-white p-10 text-center">
            <h3 className="dc-display text-2xl text-walnut">No professionals match those filters</h3>
            <p className="mt-2 text-sm text-[var(--dc-muted)]">Try another event type or price range.</p>
          </div>
        ) : null}

        {pagination.totalPages > 1 && (
          <div className="mt-7 flex items-center justify-between">
            <button type="button" disabled={page <= 1 || loading} onClick={() => changePage(page - 1)} className="h-10 rounded-full border border-[var(--dc-border)] bg-white px-4 text-xs font-semibold text-walnut disabled:opacity-40">Previous</button>
            <p className="text-xs text-[var(--dc-muted)]">Page {page} of {pagination.totalPages}</p>
            <button type="button" disabled={page >= pagination.totalPages || loading} onClick={() => changePage(page + 1)} className="h-10 rounded-full border border-[var(--dc-border)] bg-white px-4 text-xs font-semibold text-walnut disabled:opacity-40">Next</button>
          </div>
        )}
      </div>

      {selectedProvider && bookingDetails && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) closeBooking(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="event-booking-title" className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-cream p-5 shadow-2xl sm:rounded-2xl sm:p-7">
            {bookingSent ? (
              <div className="py-8 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E5ECE5] text-2xl text-[#385947]" aria-hidden="true">✓</div>
                <h2 className="dc-display mt-5 text-3xl text-walnut">Request sent</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[var(--dc-muted)]">Your event booking request was sent to {selectedProvider.user?.fullname || "the professional"}. You can track its status in My Bookings.</p>
                <div className="mt-7 flex justify-center gap-3">
                  <button type="button" onClick={() => { closeBooking(); navigate("/my-bookings"); }} className="h-11 rounded-full bg-walnut px-5 text-xs font-semibold text-white">View my bookings</button>
                  <button type="button" onClick={closeBooking} className="h-11 rounded-full border border-[var(--dc-border)] px-5 text-xs font-semibold text-walnut">Back to events</button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--dc-sage)]">Event request</p>
                    <h2 id="event-booking-title" className="dc-display mt-2 text-3xl text-walnut">Book {selectedProvider.user?.fullname || "this professional"}</h2>
                  </div>
                  <button type="button" onClick={closeBooking} aria-label="Close booking form" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--dc-border)] text-walnut">×</button>
                </div>
                {bookingError && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{bookingError}</p>}
                <form onSubmit={sendBookingRequest} className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="text-[11px] font-semibold text-walnut">Event type
                    <select required value={bookingDetails.eventType} onChange={(event) => updateBookingDetail("eventType", event.target.value)} className={`${inputClass} mt-1.5`}>
                      {EVENT_TYPE_VALUES.map((type) => <option key={type}>{type}</option>)}
                    </select>
                  </label>
                  <label className="text-[11px] font-semibold text-walnut">Service
                    <select required value={bookingDetails.bookingType} onChange={(event) => updateBookingDetail("bookingType", event.target.value)} className={`${inputClass} mt-1.5`}>
                      {bookingDetails.professions.filter((profession) => EVENT_BOOKING_CATEGORY_VALUES.includes(profession)).map((profession) => <option key={profession} value={profession}>{SERVICE_CATEGORY_LABELS[profession]}</option>)}
                      {bookingDetails.canBookBoth && <option value="both">Both services</option>}
                    </select>
                  </label>
                  <label className="text-[11px] font-semibold text-walnut">Event date
                    <input type="date" required min={localDate()} value={bookingDetails.eventDate} onChange={(event) => updateBookingDetail("eventDate", event.target.value)} className={`${inputClass} mt-1.5`} />
                  </label>
                  <label className="text-[11px] font-semibold text-walnut">Start time
                    <input type="time" required value={bookingDetails.eventTime} onChange={(event) => updateBookingDetail("eventTime", event.target.value)} className={`${inputClass} mt-1.5`} />
                  </label>
                  <label className="text-[11px] font-semibold text-walnut">Duration
                    <select value={bookingDetails.durationHours} onChange={(event) => updateBookingDetail("durationHours", event.target.value)} className={`${inputClass} mt-1.5`}>
                      {[1, 2, 3, 4, 6, 8, 10, 12, 24].map((hours) => <option key={hours} value={hours}>{hours} {hours === 1 ? "hour" : "hours"}</option>)}
                    </select>
                  </label>
                  <label className="text-[11px] font-semibold text-walnut">City
                    <input required maxLength={100} value={bookingDetails.city} onChange={(event) => updateBookingDetail("city", event.target.value)} placeholder="Enter city" className={`${inputClass} mt-1.5`} />
                  </label>
                  <label className="text-[11px] font-semibold text-walnut">Area
                    <input maxLength={100} value={bookingDetails.area} onChange={(event) => updateBookingDetail("area", event.target.value)} placeholder="Area or neighborhood" className={`${inputClass} mt-1.5`} />
                  </label>
                  <label className="text-[11px] font-semibold text-walnut sm:col-span-2">Venue or address
                    <input required maxLength={200} value={bookingDetails.venue} onChange={(event) => updateBookingDetail("venue", event.target.value)} placeholder="Venue name and address" className={`${inputClass} mt-1.5`} />
                  </label>
                  <label className="text-[11px] font-semibold text-walnut sm:col-span-2">Additional requirements
                    <textarea maxLength={1000} rows={3} value={bookingDetails.requirements} onChange={(event) => updateBookingDetail("requirements", event.target.value)} placeholder="Share your style, schedule or special requests." className="mt-1.5 w-full resize-y rounded-xl border border-[var(--dc-border)] bg-white px-3.5 py-3 text-sm text-walnut outline-none focus:border-[var(--dc-sage)]" />
                  </label>
                  <div className="flex justify-end gap-2 border-t border-[var(--dc-border)] pt-4 sm:col-span-2">
                    <button type="button" onClick={closeBooking} className="h-11 rounded-full border border-[var(--dc-border)] px-5 text-xs font-semibold text-walnut">Cancel</button>
                    <button type="submit" disabled={bookingSubmitting || !bookingDetails.bookingType} className="h-11 rounded-full bg-walnut px-6 text-xs font-semibold text-white hover:bg-[#34483f] disabled:opacity-60">{bookingSubmitting ? "Sending request…" : "Send booking request"}</button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
};

export default EventBooking;
