import { randomBytes, timingSafeEqual } from "node:crypto";

export const createGoogleOAuthState = () => randomBytes(32).toString("hex");

export const isValidGoogleOAuthState = (providedState, expectedState) => {
    if (typeof providedState !== "string" || typeof expectedState !== "string") {
        return false;
    }

    const provided = Buffer.from(providedState);
    const expected = Buffer.from(expectedState);
    return provided.length === expected.length && timingSafeEqual(provided, expected);
};
