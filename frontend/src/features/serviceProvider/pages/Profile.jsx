import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import { useProfile } from "../hooks/useProfile";
import { setUser } from "../../auth/states/auth.slice";
import SignOutButton from "../../shared/components/SignOutButton";
import { SERVICE_CATEGORIES, getServiceCategoryLabel, isValidServiceSelection } from "../constants/serviceCategories";

const STEPS = ["Account", "Services", "Details", "Portfolio", "Review"];
const MAX_PORTFOLIO_IMAGES = 6;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const fieldClass = "mt-1.5 h-11 w-full rounded-xl border border-coffee/20 bg-white px-3 text-sm text-charcoal outline-none focus:border-gold";
const textAreaClass = "mt-1.5 w-full rounded-xl border border-coffee/20 bg-white px-3 py-2.5 text-sm text-charcoal outline-none focus:border-gold";

const validateContact = (value) => {
  const digits = value.match(/\d/g) || [];
  return /^\+?[0-9\s().-]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
};

const ProviderProfile = () => {
  const { handleProfile } = useProfile();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const loading = useSelector((state) => state.profile.loading);
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    contact: user?.contact || "",
    professions: [],
    bio: "",
    experience: "",
    city: "",
    state: "",
    serviceArea: "",
    equipments: "",
    pricePerHour: "",
    profileImage: null,
  });
  const [profileImagePreview, setProfileImagePreview] = useState("");
  const [portfolioItems, setPortfolioItems] = useState([]);
  const previewUrls = useRef(new Set());

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const setField = (name, value) => {
    setFormData((current) => ({ ...current, [name]: value }));
    setError("");
  };

  const toggleSelection = (field, value) => {
    const selected = formData[field].includes(value);
    const nextValues = selected
      ? formData[field].filter((item) => item !== value)
      : [...formData[field], value];
    if (field === "professions" && !selected && !isValidServiceSelection(nextValues)) {
      setError("Choose one service, or pair Photographer with Videographer or Video Editor.");
      return;
    }
    setFormData((current) => ({ ...current, [field]: nextValues }));
    setError("");
  };

  const trackPreview = (file) => {
    const url = URL.createObjectURL(file);
    previewUrls.current.add(url);
    return url;
  };

  const handleProfileImage = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type) || file.size > MAX_FILE_SIZE) {
      setError("Choose a JPG, PNG, WEBP, or GIF image under 10 MB.");
      return;
    }

    if (profileImagePreview) {
      URL.revokeObjectURL(profileImagePreview);
      previewUrls.current.delete(profileImagePreview);
    }
    setField("profileImage", file);
    setProfileImagePreview(trackPreview(file));
  };

  const handlePortfolioImages = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    const remaining = MAX_PORTFOLIO_IMAGES - portfolioItems.length;
    const selected = files.slice(0, remaining);
    const invalidFile = selected.find((file) => !ALLOWED_IMAGE_TYPES.has(file.type) || file.size > MAX_FILE_SIZE);
    if (invalidFile) {
      setError("Portfolio images must be JPG, PNG, WEBP, or GIF files under 10 MB.");
      return;
    }

    const newItems = selected.map((file) => ({ file, preview: trackPreview(file) }));
    setPortfolioItems((current) => [...current, ...newItems]);
    setError(files.length > remaining ? `You can add up to ${MAX_PORTFOLIO_IMAGES} portfolio images.` : "");
  };

  const removePortfolioImage = (index) => {
    setPortfolioItems((current) => {
      const removed = current[index];
      if (removed) {
        URL.revokeObjectURL(removed.preview);
        previewUrls.current.delete(removed.preview);
      }
      return current.filter((_, itemIndex) => itemIndex !== index);
    });
    setError("");
  };

  const validateStep = (stepToValidate = step) => {
    if (stepToValidate === 1 && !validateContact(formData.contact.trim())) {
      return "Enter a valid phone number with 7 to 15 digits.";
    }
    if (stepToValidate === 2 && !formData.professions.length) {
      return "Select at least one service.";
    }
    if (stepToValidate === 3) {
      if (!formData.bio.trim()) return "Add a short professional bio.";
      const experience = Number(formData.experience);
      if (!formData.experience || !Number.isFinite(experience) || experience < 0 || experience > 100) {
        return "Enter experience between 0 and 100 years.";
      }
      if (!formData.city.trim()) return "Enter your city.";
      if (formData.pricePerHour) {
        const pricePerHour = Number(formData.pricePerHour);
        if (!Number.isFinite(pricePerHour) || pricePerHour < 0 || pricePerHour > 1000000) {
          return "Enter a price between 0 and 1,000,000.";
        }
      }
      const equipment = formData.equipments.split(",").map((item) => item.trim()).filter(Boolean);
      if (equipment.length > 20 || equipment.some((item) => item.length > 100)) {
        return "Enter up to 20 equipment or professional details (100 characters each).";
      }
    }
    return "";
  };

  const continueStep = () => {
    const validationMessage = validateStep();
    if (validationMessage) {
      setError(validationMessage);
      return;
    }
    setError("");
    setStep((current) => Math.min(current + 1, STEPS.length));
  };

  const submitProfile = async (event) => {
    event.preventDefault();
    for (const stepToValidate of [1, 2, 3]) {
      const validationMessage = validateStep(stepToValidate);
      if (validationMessage) {
        setStep(stepToValidate);
        setError(validationMessage);
        return;
      }
    }

    const payload = new FormData();
    payload.append("contact", formData.contact.trim());
    payload.append("profession", JSON.stringify(formData.professions));
    payload.append("bio", formData.bio.trim());
    payload.append("experience", formData.experience);
    payload.append("city", formData.city.trim());
    payload.append("state", formData.state.trim());
    payload.append("serviceArea", formData.serviceArea.trim());
    payload.append("equipments", JSON.stringify(
      formData.equipments.split(",").map((item) => item.trim()).filter(Boolean),
    ));
    payload.append("pricePerHour", formData.pricePerHour);
    if (formData.profileImage) payload.append("profileImage", formData.profileImage);
    portfolioItems.forEach(({ file }) => payload.append("portfolioImages", file));

    setError("");
    try {
      await handleProfile(payload);
      dispatch(setUser({
        ...user,
        contact: formData.contact.trim(),
        profileCompleted: true,
      }));
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.errors?.[0]?.msg || requestError.response?.data?.message || "Your profile could not be submitted. Please try again.");
    }
  };

  return (
    <section className="min-h-[calc(100vh-72px)] bg-cream px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <img src="/divine_capture_logo.svg" alt="DivineCapture" className="h-12 w-12" />
          <div className="flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Professional registration</p>
            <h1 className="dc-display mt-2 text-3xl text-charcoal sm:text-4xl">Build your profile</h1>
            <p className="mt-2 text-sm text-[var(--dc-muted)]">A few clear steps, with no repeated account details.</p>
          </div>
          <SignOutButton />
        </div>

        <div className="rounded-2xl border border-coffee/20 bg-cream p-5 shadow-sm sm:p-8">
          <ol className="mb-8 grid grid-cols-5 gap-1" aria-label={`Step ${step} of ${STEPS.length}`}>
            {STEPS.map((label, index) => {
              const stepNumber = index + 1;
              const active = stepNumber === step;
              const complete = stepNumber < step;
              return (
                <li key={label} className="text-center">
                  <span className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${active || complete ? "bg-gold text-charcoal" : "bg-beige text-charcoal/50"}`}>
                    {complete ? "✓" : stepNumber}
                  </span>
                  <span className={`mt-2 block text-[9px] sm:text-[11px] ${active ? "font-semibold text-charcoal" : "text-charcoal/50"}`}>
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>

          {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">{error}</p>}

          <form onSubmit={submitProfile}>
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-charcoal">Account</h2>
                  <p className="mt-1 text-xs text-[var(--dc-muted)]">Your account is ready. Confirm the contact number clients can use.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-medium text-walnut">
                    Full name
                    <input value={user?.fullname || ""} readOnly className={`${fieldClass} bg-[#F7F5F0]`} />
                  </label>
                  <label className="text-xs font-medium text-walnut">
                    Email address
                    <input value={user?.email || ""} readOnly className={`${fieldClass} bg-[#F7F5F0]`} />
                  </label>
                </div>
                <label className="block text-xs font-medium text-walnut">
                  Contact number
                  <input type="tel" value={formData.contact} onChange={(event) => setField("contact", event.target.value)} required placeholder="+1 555 000 0000" className={fieldClass} />
                </label>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-charcoal">Select your services</h2>
                  <p className="mt-1 text-xs text-[var(--dc-muted)]">Choose one service, or pair Photographer with Videographer or Video Editor.</p>
                </div>
                <fieldset>
                  <legend className="mb-3 text-xs font-semibold text-charcoal">Services</legend>
                  <div className="flex flex-wrap gap-2">
                    {SERVICE_CATEGORIES.map(({ value, label }) => {
                      const selected = formData.professions.includes(value);
                      return (
                        <button key={value} type="button" aria-pressed={selected} onClick={() => toggleSelection("professions", value)}
                          className={`rounded-full border px-4 py-2 text-xs font-medium transition-colors ${selected ? "border-gold bg-gold text-charcoal" : "border-coffee/20 bg-white text-charcoal hover:border-gold"}`}>
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-charcoal">Professional details</h2>
                  <p className="mt-1 text-xs text-[var(--dc-muted)]">Tell clients what you do, where you work, and your starting rate.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-medium text-walnut">
                    Experience (years)
                    <input type="number" min="0" max="100" step="0.5" value={formData.experience} onChange={(event) => setField("experience", event.target.value)} required placeholder="e.g. 5" className={fieldClass} />
                  </label>
                  <label className="text-xs font-medium text-walnut">
                    Price per hour (₹)
                    <input type="number" min="0" max="1000000" step="1" value={formData.pricePerHour} onChange={(event) => setField("pricePerHour", event.target.value)} placeholder="Optional" className={fieldClass} />
                  </label>
                  <label className="text-xs font-medium text-walnut">
                    City
                    <input value={formData.city} onChange={(event) => setField("city", event.target.value)} required maxLength={100} placeholder="Your city" className={fieldClass} />
                  </label>
                  <label className="text-xs font-medium text-walnut">
                    State or region
                    <input value={formData.state} onChange={(event) => setField("state", event.target.value)} maxLength={100} placeholder="Optional" className={fieldClass} />
                  </label>
                </div>
                <label className="block text-xs font-medium text-walnut">
                  Short bio
                  <textarea value={formData.bio} onChange={(event) => setField("bio", event.target.value)} required maxLength={500} rows={4} placeholder="Describe your work and what clients can expect." className={textAreaClass} />
                  <span className="mt-1 block text-right text-[10px] font-normal text-[var(--dc-muted)]">{formData.bio.length}/500</span>
                </label>
                <label className="block text-xs font-medium text-walnut">
                  Service area <span className="font-normal text-[var(--dc-muted)]">(optional)</span>
                  <input value={formData.serviceArea} onChange={(event) => setField("serviceArea", event.target.value)} maxLength={120} placeholder="Neighborhoods or areas you cover" className={fieldClass} />
                </label>
                <label className="block text-xs font-medium text-walnut">
                  Equipment or professional tools <span className="font-normal text-[var(--dc-muted)]">(optional)</span>
                  <textarea value={formData.equipments} onChange={(event) => setField("equipments", event.target.value)} rows={2} placeholder="Separate items with commas, such as a camera or editing software." className={textAreaClass} />
                </label>
                <label className="block text-xs font-medium text-walnut">
                  Profile image <span className="font-normal text-[var(--dc-muted)]">(optional)</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleProfileImage} className="mt-2 block w-full text-xs text-[var(--dc-muted)] file:mr-3 file:rounded-full file:border-0 file:bg-[#F0ECE4] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-walnut" />
                </label>
                {profileImagePreview && <img src={profileImagePreview} alt="Profile image preview" className="h-20 w-20 rounded-xl object-cover" />}
              </div>
            )}

            {step === 4 && (
              <div>
                <h2 className="text-lg font-semibold text-charcoal">Portfolio</h2>
                <p className="mt-1 text-xs text-[var(--dc-muted)]">Add up to {MAX_PORTFOLIO_IMAGES} work samples. You can skip this and add portfolio items later.</p>
                <label className={`mt-5 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 text-center ${portfolioItems.length >= MAX_PORTFOLIO_IMAGES ? "border-[var(--dc-border)] opacity-60" : "border-[#D9CBB7] hover:bg-[#F7F5F0]"}`}>
                  <span className="text-sm font-semibold text-charcoal">{portfolioItems.length >= MAX_PORTFOLIO_IMAGES ? "Portfolio limit reached" : "Choose portfolio images"}</span>
                  <span className="mt-1 text-[11px] text-[var(--dc-muted)]">JPG, PNG, WEBP, or GIF · Up to 10 MB each</span>
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={handlePortfolioImages} disabled={portfolioItems.length >= MAX_PORTFOLIO_IMAGES} className="sr-only" />
                </label>
                {portfolioItems.length > 0 && (
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {portfolioItems.map(({ preview }, index) => (
                      <div key={preview} className="relative aspect-square overflow-hidden rounded-lg bg-[#F0ECE4]">
                        <img src={preview} alt={`Portfolio preview ${index + 1}`} className="h-full w-full object-cover" />
                        <button type="button" onClick={() => removePortfolioImage(index)} aria-label={`Remove portfolio image ${index + 1}`} className="absolute right-2 top-2 rounded-full bg-white px-2.5 py-1 text-sm font-semibold text-walnut shadow">
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-charcoal">Review and submit</h2>
                  <p className="mt-1 text-xs text-[var(--dc-muted)]">Check your details. Use Edit to return to any section before submitting.</p>
                </div>
                <section className="rounded-xl border border-coffee/20 bg-white/70 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-walnut">Account and services</h3>
                      <p className="mt-2 text-xs text-[var(--dc-muted)]">{user?.fullname} · {user?.email} · {formData.contact}</p>
                      <p className="mt-1 text-xs text-[var(--dc-muted)]">{formData.professions.map(getServiceCategoryLabel).join(", ")}</p>
                    </div>
                    <button type="button" onClick={() => setStep(1)} className="text-xs font-semibold text-walnut underline">Edit</button>
                  </div>
                </section>
                <section className="rounded-xl border border-coffee/20 bg-white/70 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-walnut">Professional details</h3>
                      <p className="mt-2 whitespace-pre-wrap text-xs text-[var(--dc-muted)]">{formData.bio}</p>
                      <p className="mt-2 text-xs text-[var(--dc-muted)]">{formData.experience} years · {[formData.city, formData.state, formData.serviceArea].filter(Boolean).join(", ")}</p>
                      <p className="mt-1 text-xs text-[var(--dc-muted)]">{formData.pricePerHour ? `₹${formData.pricePerHour} per hour` : "Rate not provided"}{formData.equipments ? ` · ${formData.equipments}` : ""}</p>
                    </div>
                    <button type="button" onClick={() => setStep(3)} className="text-xs font-semibold text-walnut underline">Edit</button>
                  </div>
                </section>
                <section className="rounded-xl border border-coffee/20 bg-white/70 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-walnut">Portfolio</h3>
                      <p className="mt-1 text-xs text-[var(--dc-muted)]">{portfolioItems.length ? `${portfolioItems.length} image${portfolioItems.length === 1 ? "" : "s"} selected` : "No portfolio images selected"}</p>
                    </div>
                    <button type="button" onClick={() => setStep(4)} className="text-xs font-semibold text-walnut underline">Edit</button>
                  </div>
                  {!!portfolioItems.length && (
                    <div className="mt-3 flex gap-2 overflow-x-auto">
                      {portfolioItems.map(({ preview }, index) => <img key={preview} src={preview} alt={`Selected portfolio item ${index + 1}`} className="h-16 w-16 shrink-0 rounded-lg object-cover" />)}
                    </div>
                  )}
                </section>
                <p className="text-xs leading-5 text-[var(--dc-muted)]">Your profile details will be saved and shown to customers. You can update your services, location, and portfolio later.</p>
              </div>
            )}

            <div className="mt-8 flex justify-between border-t border-coffee/20 pt-5">
              {step > 1 ? (
                <button type="button" onClick={() => { setError(""); setStep((current) => current - 1); }} className="h-10 rounded-full border border-coffee/20 px-5 text-xs font-semibold text-charcoal">
                  Back
                </button>
              ) : <span />}
              {step < STEPS.length ? (
                <button type="button" onClick={continueStep} className="h-10 rounded-full bg-gradient-to-r from-gold to-amber-600 px-6 text-xs font-semibold text-charcoal transition-colors hover:from-gold hover:to-amber-500">
                  Continue
                </button>
              ) : (
                <button type="submit" disabled={loading} className="h-10 rounded-full bg-gradient-to-r from-gold to-amber-600 px-6 text-xs font-semibold text-charcoal transition-colors hover:from-gold hover:to-amber-500 disabled:opacity-50">
                  {loading ? "Saving…" : "Complete profile"}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

export default ProviderProfile;
