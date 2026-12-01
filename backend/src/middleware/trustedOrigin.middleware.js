const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export const createTrustedOriginMiddleware = (allowedOrigin) => (req, res, next) => {
    if (SAFE_METHODS.has(req.method)) return next();

    if (req.get("origin") !== allowedOrigin) {
        return res.status(403).json({
            success: false,
            message: "Request origin is not allowed",
        });
    }

    return next();
};
