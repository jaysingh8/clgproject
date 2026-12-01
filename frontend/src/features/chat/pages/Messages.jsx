import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router";
import { getConversations, getMessages, sendMessage } from "../services/chat.api.js";
import DivineLoader from "../../shared/components/DivineLoader";

const formatTime = (value) => new Date(value).toLocaleString(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const Messages = () => {
  const user = useSelector((state) => state.auth.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const conversationId = searchParams.get("conversation") || "";
  const [conversations, setConversations] = useState([]);
  const [messageState, setMessageState] = useState({ conversationId: "", items: [] });
  const [draft, setDraft] = useState("");
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [messageError, setMessageError] = useState("");
  const bottomRef = useRef(null);
  const preserveScrollRef = useRef(false);

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation._id === conversationId),
    [conversations, conversationId],
  );
  const messages = messageState.conversationId === conversationId ? messageState.items : [];

  const loadConversations = useCallback(async () => {
    const data = await getConversations();
    setConversations(data.conversations || []);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setError("");
        const data = await getConversations();
        if (active) setConversations(data.conversations || []);
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || "Could not load your conversations.");
      } finally {
        if (active) setLoadingConversations(false);
      }
    };
    load();
    const interval = window.setInterval(() => {
      loadConversations().catch((requestError) => setError(requestError.response?.data?.message || "Conversations could not be refreshed."));
    }, 7000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [loadConversations]);

  useEffect(() => {
    if (!conversationId) {
      return undefined;
    }

    let active = true;
    const fetchMessages = async (initial = false) => {
      try {
        if (initial) setLoadingMessages(true);
        setMessageError("");
        const data = await getMessages(conversationId);
        if (!active) return;
        setMessageState((current) => {
          const currentMessages = current.conversationId === conversationId ? current.items : [];
          const byId = new Map(currentMessages.map((message) => [message._id, message]));
          data.messages.forEach((message) => byId.set(message._id, message));
          return {
            conversationId,
            items: [...byId.values()].sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt)),
          };
        });
        setHasMore(data.hasMore);
        loadConversations().catch(() => {});
      } catch (requestError) {
        if (active) setMessageError(requestError.response?.data?.message || "Could not load messages.");
      } finally {
        if (active && initial) setLoadingMessages(false);
      }
    };

    fetchMessages(true);
    const interval = window.setInterval(() => fetchMessages(), 5000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [conversationId, loadConversations]);

  useEffect(() => {
    if (preserveScrollRef.current) {
      preserveScrollRef.current = false;
      return;
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const openConversation = (id) => {
    setSearchParams({ conversation: id });
  };

  const loadEarlierMessages = async () => {
    const oldestMessage = messages[0];
    if (!oldestMessage || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const data = await getMessages(conversationId, { before: oldestMessage.createdAt });
      preserveScrollRef.current = true;
      setMessageState((current) => {
        const currentMessages = current.conversationId === conversationId ? current.items : [];
        const byId = new Map(currentMessages.map((message) => [message._id, message]));
        data.messages.forEach((message) => byId.set(message._id, message));
        return {
          conversationId,
          items: [...byId.values()].sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt)),
        };
      });
      setHasMore(data.hasMore);
    } catch (requestError) {
      setMessageError(requestError.response?.data?.message || "Could not load earlier messages.");
    } finally {
      setLoadingOlder(false);
    }
  };

  const submitMessage = async (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !conversationId || sending) return;
    setSending(true);
    setMessageError("");
    try {
      const data = await sendMessage(conversationId, text);
      setMessageState((current) => ({
        conversationId,
        items: [...(current.conversationId === conversationId ? current.items : []), data.message],
      }));
      setDraft("");
      await loadConversations();
    } catch (requestError) {
      setMessageError(requestError.response?.data?.message || "Your message could not be sent.");
    } finally {
      setSending(false);
    }
  };

  if (loadingConversations) return <DivineLoader message="Loading messages..." />;

  return (
    <main className="min-h-[calc(100vh-72px)] bg-cream">
      <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
        <div className="mb-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--dc-sage)]">Your conversations</p>
          <h1 className="dc-display mt-2 text-4xl text-walnut">Messages</h1>
          <p className="mt-1 text-xs text-[var(--dc-muted)]">Discuss a project privately with its client or creative professional.</p>
        </div>
        {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p>}

        <section className="grid min-h-[65vh] overflow-hidden rounded-2xl border border-[var(--dc-border)] bg-white shadow-sm md:grid-cols-[320px_1fr]">
          <aside className={`border-b border-[var(--dc-border)] md:border-b-0 md:border-r ${conversationId ? "hidden md:block" : "block"}`}>
            <h2 className="border-b border-[var(--dc-border)] px-5 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--dc-muted)]">Inbox</h2>
            <div className="max-h-[65vh] overflow-y-auto">
              {conversations.length ? conversations.map((conversation) => {
                const participant = conversation.participant;
                return (
                  <button
                    key={conversation._id}
                    type="button"
                    onClick={() => openConversation(conversation._id)}
                    className={`flex w-full items-center gap-3 border-b border-[var(--dc-border)] px-4 py-4 text-left transition-colors hover:bg-[#F7F5F0] ${conversation._id === conversationId ? "bg-[#F3F0E9]" : ""}`}
                  >
                    {participant?.profileImage ? (
                      <img src={participant.profileImage} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAE5DA] font-semibold text-walnut">{participant?.fullname?.charAt(0)?.toUpperCase() || "?"}</span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-walnut">{participant?.fullname || "Creative professional"}</span>
                        {conversation.unreadCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-walnut px-1 text-[10px] font-semibold text-white">{conversation.unreadCount}</span>}
                      </span>
                      <span className="mt-1 block truncate text-[11px] text-[var(--dc-muted)]">{conversation.lastMessageText || "Start a conversation"}</span>
                      <span className="mt-1 block text-[9px] text-[var(--dc-muted)]">{formatTime(conversation.lastMessageAt || conversation.createdAt)}</span>
                    </span>
                  </button>
                );
              }) : (
                <div className="px-5 py-10 text-center">
                  <p className="dc-display text-2xl text-walnut">Your inbox is ready.</p>
                  <p className="mt-2 text-xs leading-5 text-[var(--dc-muted)]">Open a professional’s profile or an event listing to start a private chat.</p>
                </div>
              )}
            </div>
          </aside>

          <div className={`min-w-0 flex-col ${conversationId ? "flex" : "hidden md:flex"}`}>
            {activeConversation ? (
              <>
                <header className="flex items-center gap-3 border-b border-[var(--dc-border)] px-4 py-3 sm:px-6">
                  <button type="button" onClick={() => setSearchParams({})} aria-label="Back to inbox" className="rounded-full px-2 py-1 text-lg text-walnut md:hidden">‹</button>
                  {activeConversation.participant?.profileImage ? <img src={activeConversation.participant.profileImage} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAE5DA] font-semibold text-walnut">{activeConversation.participant?.fullname?.charAt(0)?.toUpperCase() || "?"}</span>}
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-walnut">{activeConversation.participant?.fullname || "Conversation"}</h2>
                    <p className="text-[10px] capitalize text-[var(--dc-muted)]">{user?.role === "user" ? "Creative professional" : "Client"} · Private chat</p>
                  </div>
                </header>
                <div className="flex-1 space-y-3 overflow-y-auto bg-[#FBFAF7] px-4 py-4 sm:px-6">
                  {hasMore && <button type="button" onClick={loadEarlierMessages} disabled={loadingOlder} className="mx-auto block rounded-full border border-[var(--dc-border)] bg-white px-4 py-2 text-[10px] font-semibold text-walnut disabled:opacity-50">{loadingOlder ? "Loading…" : "Load earlier messages"}</button>}
                  {loadingMessages ? <p className="py-10 text-center text-xs text-[var(--dc-muted)]">Loading conversation…</p> : messages.length ? messages.map((message) => {
                    const ownMessage = message.sender?._id === user?.id || message.sender?._id === user?._id;
                    return (
                      <div key={message._id} className={`flex ${ownMessage ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 sm:max-w-[70%] ${ownMessage ? "rounded-br-md bg-walnut text-white" : "rounded-bl-md border border-[var(--dc-border)] bg-white text-walnut"}`}>
                          <p className="whitespace-pre-wrap break-words text-xs leading-5">{message.text}</p>
                          <p className={`mt-1 text-right text-[9px] ${ownMessage ? "text-white/55" : "text-[var(--dc-muted)]"}`}>{formatTime(message.createdAt)}</p>
                        </div>
                      </div>
                    );
                  }) : !messageError && <p className="py-10 text-center text-xs text-[var(--dc-muted)]">No messages yet. Send a note to start.</p>}
                  <div ref={bottomRef} />
                </div>
                {messageError && <p role="alert" className="border-t border-red-100 bg-red-50 px-4 py-2 text-[11px] text-red-700">{messageError}</p>}
                <form onSubmit={submitMessage} className="flex gap-2 border-t border-[var(--dc-border)] p-3 sm:p-4">
                  <textarea rows={1} maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder="Write a message…" aria-label="Write a message" className="max-h-28 min-h-11 flex-1 resize-y rounded-xl border border-[var(--dc-border)] bg-[#FBFAF7] px-3.5 py-3 text-xs text-walnut outline-none focus:border-[var(--dc-sage)]" />
                  <button type="submit" disabled={sending || !draft.trim()} className="h-11 self-end rounded-xl bg-walnut px-5 text-xs font-semibold text-white transition-colors hover:bg-[#34483f] disabled:opacity-50">{sending ? "Sending…" : "Send"}</button>
                </form>
              </>
            ) : (
              <div className="hidden flex-1 flex-col items-center justify-center px-6 text-center md:flex">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F0ECE4] text-2xl text-walnut" aria-hidden="true">✉</div>
                <h2 className="dc-display mt-4 text-3xl text-walnut">A clearer conversation starts here.</h2>
                <p className="mt-2 max-w-sm text-xs leading-5 text-[var(--dc-muted)]">Choose a chat to continue, or message a professional before sending an event or editing request.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
};

export default Messages;
