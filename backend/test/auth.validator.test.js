import assert from "node:assert/strict";
import test from "node:test";
import { validationResult } from "express-validator";
import { customerProfileValidator, loginValidator, registerValidator } from "../src/validators/auth.validator.js";

const validate = async (validators, body) => {
    const req = { body: { ...body } };
    await Promise.all(
        validators
            .filter((validator) => typeof validator.run === "function")
            .map((validator) => validator.run(req))
    );
    return validationResult(req).array();
};

const validRegistration = {
    fullname: "Avery Taylor",
    email: "avery@example.com",
    password: "secure1!",
    contact: "",
    isGetter: false,
};

test("customer registration accepts an optional phone number", async () => {
    assert.deepEqual(await validate(registerValidator, validRegistration), []);
});

test("registration rejects malformed phone numbers", async () => {
    const errors = await validate(registerValidator, { ...validRegistration, contact: "-------" });
    assert.ok(errors.some((error) => error.path === "contact"));
});

test("professional registration requires a contact number", async () => {
    const errors = await validate(registerValidator, {
        ...validRegistration,
        contact: "",
        isGetter: true,
    });
    assert.ok(errors.some((error) => error.path === "contact"));
});

test("login accepts a normalized email address", async () => {
    const req = { body: { email: "  AVERY@EXAMPLE.COM ", password: "secure1!" } };
    await Promise.all(
        loginValidator
            .filter((validator) => typeof validator.run === "function")
            .map((validator) => validator.run(req))
    );
    assert.deepEqual(validationResult(req).array(), []);
    assert.equal(req.body.email, "avery@example.com");
});

test("customer profile requires a city and validates optional phone numbers", async () => {
    const profile = {
        fullname: "Avery Taylor",
        contact: "+1 (415) 555-0100",
        city: "San Francisco",
        state: "California",
    };
    assert.deepEqual(await validate(customerProfileValidator, profile), []);

    const errors = await validate(customerProfileValidator, { ...profile, city: "", contact: "123" });
    assert.ok(errors.some((error) => error.path === "city"));
    assert.ok(errors.some((error) => error.path === "contact"));
});
