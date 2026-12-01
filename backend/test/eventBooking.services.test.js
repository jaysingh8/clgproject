import assert from "node:assert/strict";
import test from "node:test";
import { hasOverlappingEventBooking } from "../src/services/eventBooking.services.js";

test("event bookings conflict only when their time intervals overlap", () => {
    const requestedStart = new Date("2026-11-14T11:00:00.000Z");
    const overlapping = [{ eventDate: new Date("2026-11-14T10:00:00.000Z"), durationHours: 2 }];
    const adjacent = [{ eventDate: new Date("2026-11-14T09:00:00.000Z"), durationHours: 2 }];

    assert.equal(hasOverlappingEventBooking(overlapping, requestedStart, 2), true);
    assert.equal(hasOverlappingEventBooking(adjacent, requestedStart, 2), false);
});
