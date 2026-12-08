import { rateLimit } from "express-rate-limit"

//Genaral API rate limiter
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, //15 minutes
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: (req) =>
        req.originalUrl.split("?")[0] === "/api/payments/callback",
    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
})

//Dedicated M-Pesa callback limiter
export const mpesaCallbackLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many callback requests. Please try again later."
    }
})

//Authentication rate limiter
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        success: false,
        message:"Too many authentication attempts. Please try again in 15 minutes."
    }
})