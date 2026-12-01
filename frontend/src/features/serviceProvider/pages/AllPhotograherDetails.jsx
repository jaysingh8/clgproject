import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router";
import { useProfile } from "../hooks/useProfile";
import { SERVICE_CATEGORIES, SERVICE_CATEGORY_LABELS, SERVICE_CATEGORY_VALUES } from "../constants/serviceCategories";
import DivineLoader from "../../shared/components/DivineLoader";
import StartChatButton from "../../chat/components/StartChatButton";
import SaveProviderButton from "../components/SaveProviderButton";

const PAGE_SIZE = 12;
const SORT_OPTIONS = [
  ["recent", "Recently added"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["experience", "Experience"],
  ["rating", "Rating"],
];
const FILTER_KEYS = [
  "search", "profession", "city", "area", "minPrice", "maxPrice",
  "minExperience", "ratingMin", "availableOn", "availableNow",
  "acceptingBookings", "sort", "latitude", "longitude", "radius",
];
const emptyFilters = () => ({
  search: "",
  profession: [],
  city: "",
  area: "",
  minPrice: "",
  maxPrice: "",
  minExperience: "",
  ratingMin: "",
  availableOn: "",
  availableNow: false,
  acceptingBookings: false,
  sort: "recent",
  latitude: "",
  longitude: "",
  radius: "10",
});
const readFilters = (params) => {
  const filters = emptyFilters();
  filters.search = params.get("search") || "";
  filters.profession = (params.get("profession") || params.get("categories") || "").split(",").filter(Boolean);
  const legacyCategory = params.get("category") || "";
  if (SERVICE_CATEGORY_VALUES.includes(legacyCategory)) filters.profession = [legacyCategory];
  for (const key of ["city", "area", "minPrice", "maxPrice", "minExperience", "ratingMin", "availableOn", "latitude", "longitude", "radius"]) {
    filters[key] = params.get(key) || filters[key];
  }
  filters.availableNow = params.get("availableNow") === "true";
  filters.acceptingBookings = params.get("acceptingBookings") === "true";
  filters.sort = params.get("sort") || "recent";
  return filters;
};
const inputClass = "mt-1.5 h-10 w-full rounded-lg border border-[var(--dc-border)] bg-white px-3 text-xs text-walnut outline-none focus:border-[var(--dc-sage)]";

const AllPhotographerDetails = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  return (
    <ExploreProfessionals
      key={searchParams.toString()}
      searchParams={searchParams}
      setSearchParams={setSearchParams}
    />
  );
};

const ExploreProfessionals = ({ searchParams, setSearchParams }) => {
  const navigate = useNavigate();
  const { handleGetAllProfile } = useProfile();
  const { allProfiles, loading } = useSelector((state) => state.profile);
  const [filters, setFilters] = useState(() => readFilters(searchParams));
  const [page, setPage] = useState(Math.max(Number(searchParams.get("page")) || 1, 1));
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [error, setError] = useState("");
  const [locationError, setLocationError] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const activeFilters = readFilters(searchParams);
    const apiFilters = {};
    for (const key of FILTER_KEYS) {
      const value = activeFilters[key];
      const hasValue = Array.isArray(value)
        ? value.length > 0
        : value !== "" && value !== false && !(key === "radius" && value === "10") && !(key === "sort" && value === "recent");
      if (hasValue) {
        apiFilters[key] = value;
      }
    }
    handleGetAllProfile(page, PAGE_SIZE, apiFilters)
      .then((response) => setPagination(response.pagination || { page, total: response.profile?.length || 0, totalPages: 1 }))
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load professionals. Please try again."));
  }, [handleGetAllProfile, page, searchParams]);

  const matchingCount = pagination.total;
  const serviceDirectoryLabel = filters.profession.length === 1
    ? SERVICE_CATEGORY_LABELS[filters.profession[0]]
    : "";

  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  const toggleArrayFilter = (key, value) => setFilters((current) => {
    const values = current[key];
    return { ...current, [key]: values.includes(value) ? values.filter((item) => item !== value) : [...values, value] };
  });

  const applyFilters = (event) => {
    event?.preventDefault();
    setError("");
    const params = new URLSearchParams();
    for (const key of FILTER_KEYS) {
      const value = filters[key];
      if (Array.isArray(value) && value.length) params.set(key, value.join(","));
      else if (typeof value === "boolean" && value) params.set(key, "true");
      else if (value && !["sort"].includes(key)) params.set(key, value);
      else if (key === "sort" && value !== "recent") params.set(key, value);
    }
    params.set("page", "1");
    setPage(1);
    setSearchParams(params);
    setMobileFiltersOpen(false);
  };

  const clearFilters = () => {
    setError("");
    setFilters(emptyFilters());
    setPage(1);
    setSearchParams({});
    setMobileFiltersOpen(false);
    setLocationError("");
  };

  const useCurrentLocation = () => {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Location access is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setFilters((current) => ({
        ...current,
        latitude: String(coords.latitude),
        longitude: String(coords.longitude),
      })),
      (geoError) => setLocationError(geoError.code === 1 ? "Location permission was denied. You can enter a city or area instead." : "Could not determine your location. Please try again."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const removeFilter = (key, value) => {
    setError("");
    const next = { ...filters };
    if (key === "latitude") {
      next.latitude = "";
      next.longitude = "";
    } else if (Array.isArray(next[key])) next[key] = next[key].filter((item) => item !== value);
    else if (typeof next[key] === "boolean") next[key] = false;
    else next[key] = key === "sort" ? "recent" : "";
    setFilters(next);
    const params = new URLSearchParams(searchParams);
    if (Array.isArray(next[key]) && next[key].length) params.set(key, next[key].join(","));
    else params.delete(key);
    if (key === "latitude") params.delete("longitude");
    params.set("page", "1");
    setPage(1);
    setSearchParams(params);
  };

  const chips = [];
  for (const profession of filters.profession) chips.push({ key: "profession", value: profession, label: SERVICE_CATEGORY_LABELS[profession] || profession });
  for (const key of ["city", "area", "minPrice", "maxPrice", "minExperience", "ratingMin", "availableOn"]) {
    if (filters[key]) chips.push({ key, value: filters[key], label: ({ city: `City: ${filters.city}`, area: `Area: ${filters.area}`, minPrice: `Min ₹${filters.minPrice}`, maxPrice: `Max ₹${filters.maxPrice}`, minExperience: `${filters.minExperience}+ years`, ratingMin: `${filters.ratingMin}+ stars`, availableOn: `Available ${filters.availableOn}` })[key] });
  }
  if (filters.availableNow) chips.push({ key: "availableNow", value: true, label: "Available now" });
  if (filters.acceptingBookings) chips.push({ key: "acceptingBookings", value: true, label: "Accepting bookings" });
  if (filters.latitude && filters.longitude) chips.push({ key: "latitude", value: filters.latitude, label: `Within ${filters.radius} km` });

  const filterForm = (
    <form onSubmit={applyFilters} className="space-y-5">
      <label className="block text-xs font-semibold text-walnut">Service
        <div className="mt-2 space-y-2">
          {SERVICE_CATEGORIES.map(({ value, label }) => (
            <label key={value} className="flex items-center gap-2 text-xs font-normal text-[var(--dc-muted)]">
              <input type="checkbox" checked={filters.profession.includes(value)} onChange={() => toggleArrayFilter("profession", value)} className="accent-[#202E29]" />{label}
            </label>
          ))}
        </div>
      </label>
      <div>
        <p className="text-xs font-semibold text-walnut">Location</p>
        <button type="button" onClick={useCurrentLocation} className="mt-2 text-left text-xs font-medium text-[var(--dc-sage)] underline underline-offset-2">Use my current location</button>
        <input aria-label="City" value={filters.city} onChange={(event) => updateFilter("city", event.target.value)} placeholder="City" className={inputClass} />
        <input aria-label="Area" value={filters.area} onChange={(event) => updateFilter("area", event.target.value)} placeholder="Area or neighborhood" className={inputClass} />
        {(filters.latitude || filters.longitude) && (
          <label className="mt-3 block text-[11px] text-[var(--dc-muted)]">Distance radius
            <select value={filters.radius} onChange={(event) => updateFilter("radius", event.target.value)} className={inputClass}>
              {[5, 10, 25, 50].map((distance) => <option key={distance} value={distance}>{distance} km</option>)}
            </select>
          </label>
        )}
        {locationError && <p role="alert" className="mt-2 text-[11px] leading-4 text-red-600">{locationError}</p>}
      </div>
      <div>
        <p className="text-xs font-semibold text-walnut">Hourly budget</p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <input type="number" min="0" aria-label="Minimum hourly price" value={filters.minPrice} onChange={(event) => updateFilter("minPrice", event.target.value)} placeholder="Min ₹" className="h-10 w-full rounded-lg border border-[var(--dc-border)] px-3 text-xs outline-none focus:border-[var(--dc-sage)]" />
          <input type="number" min="0" aria-label="Maximum hourly price" value={filters.maxPrice} onChange={(event) => updateFilter("maxPrice", event.target.value)} placeholder="Max ₹" className="h-10 w-full rounded-lg border border-[var(--dc-border)] px-3 text-xs outline-none focus:border-[var(--dc-sage)]" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs font-semibold text-walnut">Experience
          <input type="number" min="0" value={filters.minExperience} onChange={(event) => updateFilter("minExperience", event.target.value)} placeholder="Years" className={inputClass} />
        </label>
        <label className="text-xs font-semibold text-walnut">Rating
          <select value={filters.ratingMin} onChange={(event) => updateFilter("ratingMin", event.target.value)} className={inputClass}>
            <option value="">Any</option>{[3, 4, 4.5, 5].map((rating) => <option key={rating} value={rating}>{rating}+ stars</option>)}
          </select>
        </label>
      </div>
      <label className="block text-xs font-semibold text-walnut">Availability date
        <input type="date" min={new Date().toISOString().slice(0, 10)} value={filters.availableOn} onChange={(event) => updateFilter("availableOn", event.target.value)} className={inputClass} />
      </label>
      <label className="flex items-center gap-2 text-xs text-[var(--dc-muted)]">
        <input type="checkbox" checked={filters.availableNow} onChange={(event) => updateFilter("availableNow", event.target.checked)} className="accent-[#202E29]" />Available now
      </label>
      <label className="flex items-center gap-2 text-xs text-[var(--dc-muted)]">
        <input type="checkbox" checked={filters.acceptingBookings} onChange={(event) => updateFilter("acceptingBookings", event.target.checked)} className="accent-[#202E29]" />Accepting bookings
      </label>
      <label className="block text-xs font-semibold text-walnut">Sort by
        <select value={filters.sort} onChange={(event) => updateFilter("sort", event.target.value)} className={inputClass}>
          {SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <div className="flex gap-2 border-t border-[var(--dc-border)] pt-4">
        <button type="button" onClick={clearFilters} className="h-10 flex-1 rounded-full border border-[var(--dc-border)] text-xs font-semibold text-walnut">Clear all</button>
        <button type="submit" className="h-10 flex-1 rounded-full bg-walnut text-xs font-semibold text-white">Apply filters</button>
      </div>
    </form>
  );

  if (loading && !allProfiles?.length) return <DivineLoader message="Finding creative professionals..." />;

  return (
    <main className="min-h-screen bg-cream">
      <section className="bg-walnut text-cream">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">Find your creative partner</p>
          <h1 className="dc-display mt-3 text-4xl sm:text-5xl">{serviceDirectoryLabel ? `Discover ${serviceDirectoryLabel}` : "Discover professionals"}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">{serviceDirectoryLabel ? `Browse ${serviceDirectoryLabel.toLowerCase()} profiles, portfolios and experience.` : "Explore professionals across the available services and find the right fit for your plans."}</p>
          <form onSubmit={applyFilters} className="mt-6 flex max-w-3xl gap-2 rounded-2xl border border-white/15 bg-white/10 p-2">
            <input value={filters.search} onChange={(event) => updateFilter("search", event.target.value)} placeholder="Search by name, location or service" className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-white outline-none placeholder:text-white/50" />
            <button type="submit" className="rounded-xl bg-gold px-5 text-xs font-semibold text-walnut transition-colors hover:bg-[#c7ad86]">Search</button>
          </form>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-7 sm:px-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:py-10">
        <aside className="hidden h-fit rounded-2xl border border-[var(--dc-border)] bg-white p-5 lg:block">
          <h2 className="mb-5 text-sm font-semibold text-walnut">Filter professionals</h2>
          {filterForm}
        </aside>

        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-walnut">{matchingCount} {matchingCount === 1 ? "professional" : "professionals"}</h2>
              <p className="mt-1 text-[11px] text-[var(--dc-muted)]">Refine your search to find the right fit.</p>
            </div>
            <button type="button" onClick={() => setMobileFiltersOpen(true)} className="h-10 rounded-full border border-[var(--dc-border)] bg-white px-4 text-xs font-semibold text-walnut lg:hidden">
              Filters{chips.length ? ` · ${chips.length}` : ""}
            </button>
          </div>

          {!!chips.length && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <button key={`${chip.key}-${chip.value}`} type="button" onClick={() => removeFilter(chip.key, chip.value)} className="inline-flex items-center gap-2 rounded-full border border-[var(--dc-border)] bg-white px-3 py-1.5 text-[10px] text-walnut hover:border-[var(--dc-sage)]">
                  {chip.label}<span aria-hidden="true">×</span>
                </button>
              ))}
              <button type="button" onClick={clearFilters} className="px-2 py-1 text-[10px] font-semibold text-[var(--dc-sage)] underline underline-offset-2">Clear all</button>
            </div>
          )}

          {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          {allProfiles?.length ? (
            <div className={`mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-60" : ""}`}>
              {allProfiles.map((profile) => {
                const name = profile.user?.fullname || "Creative professional";
                return (
                  <article key={profile._id} className="overflow-hidden rounded-2xl border border-[var(--dc-border)] bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
                    <button type="button" onClick={() => navigate(`/browse/${profile._id}`)} className="block w-full text-left">
                      <div className="relative h-48 bg-[#EAE5DA]">
                        {profile.profileImage && <img src={profile.profileImage} alt={`Profile of ${name}`} loading="lazy" className="h-full w-full object-cover" />}
                        {profile.pricePerHour > 0 && <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-walnut">₹{profile.pricePerHour}/hr</span>}
                      </div>
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-semibold text-walnut">{name}</h3>
                            <p className="mt-1 text-[10px] text-[var(--dc-muted)]">{(profile.profession || []).map((profession) => SERVICE_CATEGORY_LABELS[profession] || profession).join(" · ")}</p>
                          </div>
                          {profile.ratingAverage && <span className="shrink-0 rounded-full bg-[#F6F0E5] px-2.5 py-1 text-[10px] font-semibold text-[#806B48]">★ {profile.ratingAverage} <span className="font-normal">({profile.ratingCount})</span></span>}
                        </div>
                        <p className="mt-3 text-[11px] text-[var(--dc-muted)]">{[profile.serviceArea, profile.city, profile.state].filter(Boolean).join(", ") || "Location not listed"} · {profile.experience || 0} years experience</p>
                      </div>
                    </button>
                    <div className="grid grid-cols-3 gap-2 px-4 pb-4">
                      <SaveProviderButton profileId={profile._id} className="h-10 w-full rounded-full border border-[var(--dc-border)] bg-white text-xs font-semibold text-walnut transition-colors hover:border-walnut disabled:opacity-50" />
                      <StartChatButton
                        participantId={profile.user?._id || profile.user?.id}
                        className="h-10 w-full rounded-full border border-[var(--dc-border)] bg-white text-xs font-semibold text-walnut transition-colors hover:border-walnut disabled:opacity-50"
                      />
                      <button type="button" onClick={() => navigate(`/browse/${profile._id}`)} className="h-10 w-full rounded-full bg-walnut text-xs font-semibold text-white transition-colors hover:bg-[#34483f]">View profile</button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : !error && !loading ? (
            <div className="mt-5 rounded-2xl border border-[var(--dc-border)] bg-white p-10 text-center">
              <h3 className="dc-display text-2xl text-walnut">No professionals match those filters</h3>
              <p className="mt-2 text-sm text-[var(--dc-muted)]">Try changing your location, service or budget.</p>
              <button type="button" onClick={clearFilters} className="mt-5 rounded-full bg-walnut px-5 py-2.5 text-xs font-semibold text-white">Clear filters</button>
            </div>
          ) : null}

          {pagination.totalPages > 1 && (
            <div className="mt-7 flex items-center justify-between">
              <button type="button" disabled={page <= 1 || loading} onClick={() => { const nextPage = page - 1; setPage(nextPage); const params = new URLSearchParams(searchParams); params.set("page", String(nextPage)); setSearchParams(params); }} className="h-10 rounded-full border border-[var(--dc-border)] bg-white px-4 text-xs font-semibold text-walnut disabled:opacity-40">Previous</button>
              <p className="text-xs text-[var(--dc-muted)]">Page {page} of {pagination.totalPages}</p>
              <button type="button" disabled={page >= pagination.totalPages || loading} onClick={() => { const nextPage = page + 1; setPage(nextPage); const params = new URLSearchParams(searchParams); params.set("page", String(nextPage)); setSearchParams(params); }} className="h-10 rounded-full border border-[var(--dc-border)] bg-white px-4 text-xs font-semibold text-walnut disabled:opacity-40">Next</button>
            </div>
          )}
        </section>
      </div>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-[60] bg-black/40 lg:hidden" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setMobileFiltersOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="mobile-filters-title" className="absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-3xl bg-cream p-5 pb-8">
            <div className="mb-5 flex items-center justify-between">
              <h2 id="mobile-filters-title" className="dc-display text-2xl text-walnut">Filters</h2>
              <button type="button" onClick={() => setMobileFiltersOpen(false)} aria-label="Close filters" className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--dc-border)] text-walnut">×</button>
            </div>
            {filterForm}
          </section>
        </div>
      )}
    </main>
  );
};

export default AllPhotographerDetails;
