import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { getSavedProviders } from "../services/profile.api";
import { SERVICE_CATEGORY_LABELS } from "../constants/serviceCategories";
import SaveProviderButton from "../components/SaveProviderButton";
import DivineLoader from "../../shared/components/DivineLoader";

const SavedProviders = () => {
  const navigate = useNavigate();
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getSavedProviders()
      .then((result) => {
        if (active) setProviders(result.providers || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load saved providers.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) return <DivineLoader message="Loading saved providers..." />;

  return (
    <main className="min-h-screen bg-cream">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-7 lg:px-10">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--dc-sage)]">Your shortlist</p>
        <h1 className="dc-display mt-2 text-4xl text-walnut">Saved providers</h1>
        <p className="mt-2 text-sm text-[var(--dc-muted)]">Keep the professionals you like close at hand.</p>

        {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {!error && providers.length === 0 && (
          <div className="mt-7 border border-[var(--dc-border)] bg-white p-8 text-center sm:p-12">
            <h2 className="dc-display text-2xl text-walnut">No saved providers yet</h2>
            <p className="mt-2 text-sm text-[var(--dc-muted)]">Explore professionals and save the ones you would like to revisit.</p>
            <button type="button" onClick={() => navigate("/browse")} className="mt-5 h-10 rounded-full bg-walnut px-5 text-xs font-semibold text-white">
              Explore providers
            </button>
          </div>
        )}

        {providers.length > 0 && (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {providers.map((profile) => (
              <article key={profile._id} className="overflow-hidden border border-[var(--dc-border)] bg-white">
                <button type="button" onClick={() => navigate(`/browse/${profile._id}`)} className="block w-full text-left">
                  <div className="h-48 bg-[#EAE5DA]">
                    {profile.profileImage && <img src={profile.profileImage} alt={`Profile of ${profile.user?.fullname || "provider"}`} loading="lazy" className="h-full w-full object-cover" />}
                  </div>
                  <div className="p-4">
                    <h2 className="truncate text-sm font-semibold text-walnut">{profile.user?.fullname || "Creative professional"}</h2>
                    <p className="mt-1 text-[10px] text-[var(--dc-muted)]">{(profile.profession || []).map((profession) => SERVICE_CATEGORY_LABELS[profession] || profession).join(" · ")}</p>
                    <p className="mt-3 text-[11px] text-[var(--dc-muted)]">{[profile.city, profile.state].filter(Boolean).join(", ") || "Location not listed"} · {profile.experience || 0} years experience</p>
                  </div>
                </button>
                <div className="flex items-center justify-between gap-3 border-t border-[var(--dc-border)] px-4 py-3">
                  {profile.ratingAverage
                    ? <span className="text-[11px] font-semibold text-[#806B48]">★ {profile.ratingAverage} ({profile.ratingCount})</span>
                    : <span className="text-[11px] text-[var(--dc-muted)]">Not yet reviewed</span>}
                  <SaveProviderButton
                    profileId={profile._id}
                    className="h-9 rounded-full border border-[var(--dc-border)] px-4 text-xs font-semibold text-walnut hover:border-walnut disabled:opacity-50"
                    onSavedChange={(saved) => {
                      if (!saved) setProviders((current) => current.filter((item) => item._id !== profile._id));
                    }}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default SavedProviders;
