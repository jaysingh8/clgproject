import assert from "node:assert/strict";
import test from "node:test";
import {
    canClientCancelEditingProject,
    canProviderSetEditingProjectStatus,
} from "../src/services/editingProject.services.js";

test("editing projects follow a one-way provider status flow", () => {
    assert.equal(canProviderSetEditingProjectStatus("pending", "accepted"), true);
    assert.equal(canProviderSetEditingProjectStatus("pending", "declined"), true);
    assert.equal(canProviderSetEditingProjectStatus("accepted", "completed"), true);
    assert.equal(canProviderSetEditingProjectStatus("declined", "accepted"), false);
    assert.equal(canProviderSetEditingProjectStatus("completed", "accepted"), false);
});

test("clients can cancel only pending or accepted editing projects", () => {
    assert.equal(canClientCancelEditingProject("pending"), true);
    assert.equal(canClientCancelEditingProject("accepted"), true);
    assert.equal(canClientCancelEditingProject("completed"), false);
    assert.equal(canClientCancelEditingProject("declined"), false);
});
