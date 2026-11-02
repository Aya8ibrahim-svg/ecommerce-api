const AppError = require("../utils/appError");

describe("AppError", () => {

    test("sets message correctly", () => {
        const err = new AppError("Not found", 404, "fail");
        expect(err.message).toBe("Not found");
    });

    test("sets statusCode correctly", () => {
        const err = new AppError("Not found", 404, "fail");
        expect(err.statusCode).toBe(404);
    });

    test("sets statusText correctly", () => {
        const err = new AppError("Not found", 404, "fail");
        expect(err.statusText).toBe("fail");
    });

    test("is an instance of Error", () => {
        const err = new AppError("Not found", 404, "fail");
        expect(err).toBeInstanceOf(Error);
    });

    test("has a stack trace", () => {
        const err = new AppError("Not found", 404, "fail");
        expect(err.stack).toBeDefined();
    });

    test("each instance is independent — no shared state", () => {
        const err1 = new AppError("Not found", 404, "fail");
        const err2 = new AppError("Unauthorized", 401, "error");
        expect(err1.message).toBe("Not found");
        expect(err2.message).toBe("Unauthorized");
        expect(err1.statusCode).toBe(404);
        expect(err2.statusCode).toBe(401);
    });

});
