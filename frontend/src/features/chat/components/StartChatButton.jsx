import { useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router";
import { startConversation } from "../services/chat.api.js";

const StartChatButton = ({ participantId, label = "Message", className = "", containerClassName = "min-w-0" }) => {
  const user = useSelector((state) => state.auth.user);
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const openConversation = async () => {
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }
    if (!participantId || loading) return;

    setLoading(true);
    setError("");
    try {
      const data = await startConversation(participantId);
      navigate(`/messages?conversation=${data.conversation._id}`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not open this conversation.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={containerClassName}>
      <button
        type="button"
        onClick={openConversation}
        disabled={loading || !participantId || user?.id === participantId || user?._id === participantId}
        className={className || "h-10 w-full rounded-full border border-[var(--dc-border)] bg-white px-4 text-xs font-semibold text-walnut transition-colors hover:border-walnut disabled:opacity-50"}
      >
        {loading ? "Opening…" : label}
      </button>
      {error && <p role="alert" className="mt-1 text-[10px] leading-4 text-red-600">{error}</p>}
    </div>
  );
};

export default StartChatButton;
