import assert from "node:assert/strict";
import test from "node:test";
import {
    EDITING_PROJECT_CATEGORY_VALUES,
    COMBINED_EVENT_BOOKING_CATEGORY_VALUES,
    EVENT_BOOKING_CATEGORY_VALUES,
    EVENT_TYPE_VALUES,
    INSTANT_BOOKING_CATEGORY_VALUES,
    SERVICE_CATEGORIES,
} from "../src/constants/serviceCategories.js";

test("only the six requested service categories are configured", () => {
    assert.deepEqual(
        SERVICE_CATEGORIES.map(({ value, label }) => [value, label]),
        [
            ["photographer", "Photographer"],
            ["videographer", "Videographer"],
            ["editor", "Video Editor"],
            ["makeup-artist", "Makeup Artist"],
            ["event-decorator", "Event Decorator"],
            ["event-planner", "Event Planner"],
        ],
    );
});

test("event and instant booking expose the supported event services", () => {
    const expectedBookingServices = [
        "photographer",
        "videographer",
        "makeup-artist",
        "event-decorator",
        "event-planner",
    ];
    assert.deepEqual(EVENT_BOOKING_CATEGORY_VALUES, expectedBookingServices);
    assert.deepEqual(INSTANT_BOOKING_CATEGORY_VALUES, expectedBookingServices);
    assert.deepEqual(COMBINED_EVENT_BOOKING_CATEGORY_VALUES, ["photographer", "videographer"]);
    assert.deepEqual(EDITING_PROJECT_CATEGORY_VALUES, ["editor"]);
});

test("event booking supports Mehndi as an occasion without adding a service category", () => {
    assert.ok(EVENT_TYPE_VALUES.includes("Mehndi"));
    assert.equal(SERVICE_CATEGORIES.some(({ label }) => label === "Mehndi"), false);
});
