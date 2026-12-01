export const canProviderSetEditingProjectStatus = (currentStatus, nextStatus) => {
    if (currentStatus === "pending") return ["accepted", "declined"].includes(nextStatus);
    return currentStatus === "accepted" && nextStatus === "completed";
};

export const canClientCancelEditingProject = (status) =>
    ["pending", "accepted"].includes(status);
