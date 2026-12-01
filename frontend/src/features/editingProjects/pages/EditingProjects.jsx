import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { getEditingProjects, updateEditingProjectStatus, cancelEditingProject } from "../services/editingProjects.api.js";
import StartChatButton from "../../chat/components/StartChatButton.jsx";
import DivineLoader from "../../shared/components/DivineLoader";

const STATUS_CLASSES = {
  pending: "bg-[#F2EBDD] text-[#806B48]",
  accepted: "bg-[#E5ECE5] text-[#385947]",
  declined: "bg-[#F3E7E4] text-[#8A5147]",
  completed: "bg-[#E5ECE5] text-[#385947]",
  cancelled: "bg-[#F0EFEC] text-[#77736D]",
};

const EditingProjects = () => {
  const user = useSelector((state) => state.auth.user);
  const isProvider = user?.role === "getter";
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getEditingProjects(isProvider)
      .then((data) => {
        if (active) setProjects(data.projects || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load editing projects.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isProvider]);

  const changeStatus = async (project, status) => {
    setSavingId(project._id);
    setError("");
    try {
      const data = isProvider
        ? await updateEditingProjectStatus(project._id, status)
        : await cancelEditingProject(project._id);
      setProjects((current) => current.map((item) => item._id === project._id ? { ...item, status: data.project.status } : item));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update this project.");
    } finally {
      setSavingId("");
    }
  };

  if (loading) return <DivineLoader message="Loading editing projects..." />;

  return (
    <main className="min-h-screen bg-cream">
      <div className="mx-auto max-w-5xl px-4 py-9 sm:px-7 lg:py-12">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--dc-sage)]">{isProvider ? "Your post-production workspace" : "Your creative projects"}</p>
        <h1 className="dc-display mt-2 text-4xl text-walnut sm:text-5xl">{isProvider ? "Editing work" : "Editing projects"}</h1>
        <p className="mt-2 text-sm text-[var(--dc-muted)]">{isProvider ? "Review briefs, agree on delivery, and keep clients updated." : "Track editing requests and continue the conversation with your editor."}</p>
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p>}
        {projects.length ? (
          <div className="mt-7 space-y-4">
            {projects.map((project) => {
              const counterpart = isProvider ? project.client : project.provider;
              return (
                <article key={project._id} className="rounded-2xl border border-[var(--dc-border)] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--dc-muted)]">{isProvider ? "Client request" : `Editor: ${counterpart?.fullname || "Professional"}`}</p>
                      <h2 className="mt-1 text-lg font-semibold text-walnut">{project.title}</h2>
                    </div>
                    <span className={`w-fit rounded-full px-3 py-1 text-[10px] font-semibold capitalize ${STATUS_CLASSES[project.status] || STATUS_CLASSES.pending}`}>{project.status}</span>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[var(--dc-muted)]">{project.brief}</p>
                  <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--dc-border)] pt-4 text-xs text-[var(--dc-muted)]">
                    <span>Delivery: {project.deadline ? new Date(project.deadline).toLocaleDateString() : "To be agreed"}</span>
                    <span>Budget: {project.budget === null || project.budget === undefined ? "To be discussed" : `₹${Number(project.budget).toLocaleString()}`}</span>
                    <span>Requested: {new Date(project.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <StartChatButton participantId={counterpart?._id} label="Open chat" className="h-10 rounded-full border border-[var(--dc-border)] px-4 text-xs font-semibold text-walnut transition-colors hover:border-walnut disabled:opacity-50" />
                    {isProvider && project.status === "pending" && (
                      <>
                        <button type="button" disabled={savingId === project._id} onClick={() => changeStatus(project, "accepted")} className="h-10 rounded-full bg-walnut px-4 text-xs font-semibold text-white disabled:opacity-50">{savingId === project._id ? "Saving…" : "Accept project"}</button>
                        <button type="button" disabled={savingId === project._id} onClick={() => changeStatus(project, "declined")} className="h-10 rounded-full border border-[var(--dc-border)] px-4 text-xs font-semibold text-walnut disabled:opacity-50">Decline</button>
                      </>
                    )}
                    {isProvider && project.status === "accepted" && (
                      <button type="button" disabled={savingId === project._id} onClick={() => changeStatus(project, "completed")} className="h-10 rounded-full bg-walnut px-4 text-xs font-semibold text-white disabled:opacity-50">Mark delivered</button>
                    )}
                    {!isProvider && ["pending", "accepted"].includes(project.status) && (
                      <button type="button" disabled={savingId === project._id} onClick={() => changeStatus(project, "cancelled")} className="h-10 rounded-full border border-[var(--dc-border)] px-4 text-xs font-semibold text-walnut disabled:opacity-50">Cancel request</button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : !error && (
          <div className="mt-7 rounded-2xl border border-[var(--dc-border)] bg-white px-6 py-14 text-center">
            <h2 className="dc-display text-3xl text-walnut">{isProvider ? "Your editing requests will appear here." : "Start with an editor."}</h2>
            <p className="mt-2 text-sm text-[var(--dc-muted)]">{isProvider ? "Clients can send you a project brief from your professional profile." : "Explore professionals and ask an editor to bring your footage together."}</p>
          </div>
        )}
      </div>
    </main>
  );
};

export default EditingProjects;
