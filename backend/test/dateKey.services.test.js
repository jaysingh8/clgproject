import test from "node:test";
import assert from "node:assert/strict";
import { isValidDateKey } from "../src/services/dateKey.services.js";

test("date key validation accepts valid ISO calendar dates", () => {
    assert.equal(isValidDateKey("2028-02-29"), true);
});

test("date key validation rejects invalid dates and formats", () => {
    assert.equal(isValidDateKey("2027-02-29"), false);
    assert.equal(isValidDateKey("2027-2-09"), false);
    assert.equal(isValidDateKey("tomorrow"), false);
});
