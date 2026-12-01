import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router";
import { setUser } from "../../auth/states/auth.slice";
import { removeSavedProvider, saveProvider } from "../services/profile.api";

const SaveProviderButton = ({ profileId, className = "", containerClassName = "", onSavedChange }) => {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isSaved = (user?.savedProviders || []).includes(String(profileId));

  if (user?.role === "getter") return null;

  const toggleSaved = async () => {
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }
    if (user.role !== "user" || loading) return;

    setLoading(true);
    setError("");
    try {
      const result = isSaved
        ? await removeSavedProvider(profileId)
        : await saveProvider(profileId);
      dispatch(setUser({ ...user, savedProviders: result.savedProviders }));
      onSavedChange?.(!isSaved);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update your saved providers.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-w-0 ${containerClassName}`}>
      <button
        type="button"
        onClick={toggleSaved}
        disabled={loading}
        aria-pressed={isSaved}
        className={className}
      >
        {loading ? "Saving…" : isSaved ? "Saved" : "Save"}
      </button>
      {error && <span role="alert" className="mt-1 block text-[10px] leading-4 text-red-700">{error}</span>}
    </div>
  );
};

export default SaveProviderButton;
