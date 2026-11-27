const AppError     = require("../utils/appError");
const asyncWrapper = require("../utils/asyncwrapper");

describe("asyncWrapper", () => {

    test("calls the async function with req, res, next", async () => {
        const mockFn = jest.fn().mockResolvedValue();
        const req    = {};
        const res    = {};
        const next   = jest.fn();

        await asyncWrapper(mockFn)(req, res, next);

        expect(mockFn).toHaveBeenCalledWith(req, res, next);
    });

    test("does NOT call next with error when async function succeeds", async () => {
        const mockFn = jest.fn().mockResolvedValue();
        const req    = {};
        const res    = {};
        const next   = jest.fn();

        await asyncWrapper(mockFn)(req, res, next);

        expect(next).not.toHaveBeenCalled();
    });

    test("calls next(err) when async function throws", async () => {
        const error  = new Error("Something went wrong");
        const mockFn = jest.fn().mockRejectedValue(error);
        const req    = {};
        const res    = {};
        const next   = jest.fn();

        await asyncWrapper(mockFn)(req, res, next);

        expect(next).toHaveBeenCalledWith(error);
    });

    test("passes the exact error object to next", async () => {
        const error  = new AppError("Not found", 404, "fail");
        const mockFn = jest.fn().mockRejectedValue(error);
        const req    = {};
        const res    = {};
        const next   = jest.fn();

        await asyncWrapper(mockFn)(req, res, next);

        expect(next).toHaveBeenCalledWith(error);
        expect(next.mock.calls[0][0].statusCode).toBe(404);
    });

});
