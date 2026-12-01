import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { createEditingProject } from "../services/editingProjects.api.js";

const localDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const EditingProjectModal = ({ providerId, providerName, onClose }) => {
  const user = useSelector((state) => state.auth.user);
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ title: "", brief: "", deadline: "", budget: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fieldClass = "mt-1.5 w-full rounded-xl border border-[var(--dc-border)] bg-white px-3.5 py-3 text-sm text-walnut outline-none focus:border-[var(--dc-sage)]";

  const submit = async (event) => {
    event.preventDefault();
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const result = await createEditingProject({
        provider: providerId,
        ...form,
        budget: form.budget === "" ? "" : Number(form.budget),
      });
      onClose();
      navigate(`/messages?conversation=${result.conversationId}`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not send your editing request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="editing-project-title" className="max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-cream p-5 shadow-2xl sm:rounded-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--dc-sage)]">Post-production project</p>
            <h2 id="editing-project-title" className="dc-display mt-2 text-3xl text-walnut">Request an edit</h2>
            <p className="mt-2 text-xs text-[var(--dc-muted)]">Send a brief to {providerName}. You can discuss the details in chat.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close request form" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--dc-border)] text-walnut">×</button>
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p>}
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block text-xs font-semibold text-walnut">Project title
            <input required minLength={3} maxLength={120} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="e.g. Wedding highlight film" className={fieldClass} />
          </label>
          <label className="block text-xs font-semibold text-walnut">Project brief
            <textarea required minLength={10} maxLength={3000} rows={5} value={form.brief} onChange={(event) => setForm((current) => ({ ...current, brief: event.target.value }))} placeholder="Describe the footage, style, final deliverables, and any references." className={fieldClass} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-walnut">Preferred delivery date
              <input type="date" min={localDate()} value={form.deadline} onChange={(event) => setForm((current) => ({ ...current, deadline: event.target.value }))} className={fieldClass} />
            </label>
            <label className="block text-xs font-semibold text-walnut">Budget (₹, optional)
              <input type="number" min="0" max="10000000" value={form.budget} onChange={(event) => setForm((current) => ({ ...current, budget: event.target.value }))} placeholder="Your budget" className={fieldClass} />
            </label>
          </div>
          <div className="flex justify-end gap-2 border-t border-[var(--dc-border)] pt-4">
            <button type="button" onClick={onClose} className="h-11 rounded-full border border-[var(--dc-border)] px-5 text-xs font-semibold text-walnut">Cancel</button>
            <button type="submit" disabled={submitting} className="h-11 rounded-full bg-walnut px-6 text-xs font-semibold text-white disabled:opacity-60">{submitting ? "Sending request…" : "Send project request"}</button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default EditingProjectModal;
