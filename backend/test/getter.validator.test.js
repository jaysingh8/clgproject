import assert from "node:assert/strict";
import test from "node:test";
import { validationResult } from "express-validator";
import { SERVICE_CATEGORY_VALUES } from "../src/constants/serviceCategories.js";
import { profileValidator } from "../src/validators/getter.validator.js";

const validateProfile = async (overrides = {}) => {
    const req = {
        body: {
            contact: "+1 (415) 555-0100",
            bio: "Photographer and editor",
            experience: "5",
            city: "Jaipur",
            state: "Rajasthan",
            serviceArea: "Central Jaipur",
            pricePerHour: "250",
            profession: JSON.stringify(["editor"]),
            equipments: JSON.stringify(["Editing workstation"]),
            ...overrides,
        },
    };

    await Promise.all(
        profileValidator
            .filter((validator) => typeof validator.run === "function")
            .map((validator) => validator.run(req))
    );

    return validationResult(req).array();
};

test("provider profile accepts editor profession with valid details", async () => {
    assert.deepEqual(await validateProfile(), []);
});

test("provider profile rejects implausible experience and hourly rates", async () => {
    const errors = await validateProfile({
        experience: "5555",
        pricePerHour: "1000001",
    });

    assert.ok(errors.some((error) => error.path === "experience"));
    assert.ok(errors.some((error) => error.path === "pricePerHour"));
});

test("provider profile does not require equipment details", async () => {
    assert.deepEqual(await validateProfile({ equipments: JSON.stringify([]) }), []);
});

test("provider profile accepts all configured services and rejects old specialties", async () => {
    for (const profession of SERVICE_CATEGORY_VALUES) {
        assert.deepEqual(await validateProfile({ profession: JSON.stringify([profession]) }), []);
    }

    const errors = await validateProfile({ profession: JSON.stringify(["wedding-photography"]) });
    assert.ok(errors.some((error) => error.path === "profession"));
});

test("provider can pair photographer only with one video service", async () => {
    assert.deepEqual(await validateProfile({ profession: JSON.stringify(["photographer", "videographer"]) }), []);
    assert.deepEqual(await validateProfile({ profession: JSON.stringify(["photographer", "editor"]) }), []);

    for (const profession of [
        ["photographer", "videographer", "editor"],
        ["videographer", "editor"],
        ["photographer", "makeup-artist"],
    ]) {
        const errors = await validateProfile({ profession: JSON.stringify(profession) });
        assert.ok(errors.some((error) => error.path === "profession"));
    }
});
