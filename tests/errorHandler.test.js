const AppError     = require("../utils/appError");
const errorHandler = require("../middleware/errorHandler");

describe("errorHandler", () => {

    let req, res, next;
    const OLD_ENV = process.env;

    beforeEach(() => {
        process.env = { ...OLD_ENV };

        req  = {};
        next = jest.fn();
        res  = {
            status: jest.fn().mockReturnThis(),
            json:   jest.fn(),
        };

        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        process.env = OLD_ENV;
        jest.restoreAllMocks();
    });

    // ── status code
    test("uses err.statusCode when provided", () => {
        const err = new AppError("Not found", 404, "fail");
        errorHandler(err, req, res, next);
        expect(res.status).toHaveBeenCalledWith(404);
    });

    test("falls back to 500 when statusCode is missing", () => {
        const err = new Error("Unexpected");
        errorHandler(err, req, res, next);
        expect(res.status).toHaveBeenCalledWith(500);
    });

    // ── logging
    test("always logs the error with console.error", () => {
        const err = new Error("Unexpected");
        errorHandler(err, req, res, next);
        expect(console.error).toHaveBeenCalledWith(err);
    });

    // ── development
    test("includes stack trace in response in development", () => {
        process.env.NODE_ENV = "development";
        const err = new Error("Dev error");
        errorHandler(err, req, res, next);
        const body = res.json.mock.calls[0][0];
        expect(body.stack).toBeDefined();
    });

    test("returns real message in development", () => {
        process.env.NODE_ENV = "development";
        const err = new AppError("User not found", 404, "fail");
        errorHandler(err, req, res, next);
        const body = res.json.mock.calls[0][0];
        expect(body.message).toBe("User not found");
    });

    // ── production + 500
    test("hides stack trace in production", () => {
        process.env.NODE_ENV = "production";
        const err = new Error("DB crashed");
        errorHandler(err, req, res, next);
        const body = res.json.mock.calls[0][0];
        expect(body.stack).toBeUndefined();
    });

    test("returns generic message for 500 in production", () => {
        process.env.NODE_ENV = "production";
        const err = new Error("DB crashed");
        errorHandler(err, req, res, next);
        const body = res.json.mock.calls[0][0];
        expect(body.message).toBe("Internal Server Error");
    });

    // ── production + 4xx
    test("returns real message for 400 in production", () => {
        process.env.NODE_ENV = "production";
        const err = new AppError("Email already exists", 400, "fail");
        errorHandler(err, req, res, next);
        const body = res.json.mock.calls[0][0];
        expect(body.message).toBe("Email already exists");
    });

    // ── undefined NODE_ENV → safe default
    test("behaves like production when NODE_ENV is undefined", () => {
        delete process.env.NODE_ENV;
        const err = new Error("Unknown");
        errorHandler(err, req, res, next);
        const body = res.json.mock.calls[0][0];
        expect(body.stack).toBeUndefined();
    });

});
