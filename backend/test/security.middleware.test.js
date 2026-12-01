import assert from "node:assert/strict";
import test from "node:test";
import { createTrustedOriginMiddleware } from "../src/middleware/trustedOrigin.middleware.js";
import { createGoogleOAuthState, isValidGoogleOAuthState } from "../src/middleware/googleOAuthState.js";

const runOriginMiddleware = (method, origin) => {
    const middleware = createTrustedOriginMiddleware("https://divinecapture.example");
    let nextCalled = false;
    let response;
    const req = {
        method,
        get: (name) => name === "origin" ? origin : undefined,
    };
    const res = {
        status(statusCode) {
            response = { statusCode };
            return this;
        },
        json(body) {
            response.body = body;
            return response;
        },
    };

    middleware(req, res, () => {
        nextCalled = true;
    });

    return { nextCalled, response };
};

test("trusted-origin middleware allows safe requests without an Origin header", () => {
    assert.deepEqual(runOriginMiddleware("GET"), { nextCalled: true, response: undefined });
});

test("trusted-origin middleware allows mutations only from the configured frontend", () => {
    assert.equal(runOriginMiddleware("POST", "https://divinecapture.example").nextCalled, true);

    const rejected = runOriginMiddleware("PATCH", "https://attacker.example");
    assert.equal(rejected.nextCalled, false);
    assert.equal(rejected.response.statusCode, 403);
});

test("trusted-origin middleware rejects mutations with no Origin header", () => {
    const rejected = runOriginMiddleware("DELETE");
    assert.equal(rejected.nextCalled, false);
    assert.equal(rejected.response.statusCode, 403);
});

test("Google OAuth state is random and requires an exact callback match", () => {
    const state = createGoogleOAuthState();
    assert.equal(state.length, 64);
    assert.equal(isValidGoogleOAuthState(state, state), true);
    assert.equal(isValidGoogleOAuthState(`${state}x`, state), false);
    assert.equal(isValidGoogleOAuthState(undefined, state), false);
});
