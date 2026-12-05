jest.mock("nodemailer", () => ({
  createTransport: jest.fn(),
  createTestAccount: jest.fn(),
  getTestMessageUrl: jest.fn(),
}));

describe("utils/email", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test("falls back to Ethereal test account in development when credentials are placeholders", async () => {
    process.env.NODE_ENV = "development";
    process.env.EMAIL_USER = "your_email@gmail.com";
    process.env.EMAIL_PASS = "your_app_password";

    const nodemailer = require("nodemailer");
    const sendMail = jest.fn().mockResolvedValue({ messageId: "m1" });
    nodemailer.createTestAccount.mockResolvedValue({
      user: "eth@ethereal.email",
      pass: "pass",
      smtp: { host: "smtp.ethereal.email", port: 587, secure: false },
    });
    nodemailer.createTransport.mockReturnValue({ sendMail });
    nodemailer.getTestMessageUrl.mockReturnValue(
      "https://ethereal.email/message/1",
    );

    const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    const sendEmail = require("../../utils/email");

    await sendEmail({
      email: "ahmed@example.com",
      subject: "Test OTP",
      text: "Code: 123456",
    });

    expect(nodemailer.createTestAccount).toHaveBeenCalled();
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "eth@ethereal.email",
        to: "ahmed@example.com",
        subject: "Test OTP",
        text: "Code: 123456",
      }),
    );
    logSpy.mockRestore();
  });

  test("uses configured SMTP directly when real credentials are provided", async () => {
    process.env.NODE_ENV = "development";
    process.env.EMAIL_HOST = "smtp.example.com";
    process.env.EMAIL_PORT = "465";
    process.env.EMAIL_USER = "real@example.com";
    process.env.EMAIL_PASS = "real-secret";

    const nodemailer = require("nodemailer");
    const sendMail = jest.fn().mockResolvedValue({ messageId: "m2" });
    nodemailer.createTransport.mockReturnValue({ sendMail });

    const sendEmail = require("../../utils/email");
    await sendEmail({
      email: "ahmed@example.com",
      subject: "Real OTP",
      text: "Code: 654321",
    });

    expect(nodemailer.createTestAccount).not.toHaveBeenCalled();
    expect(nodemailer.createTransport).toHaveBeenCalledWith({
      host: "smtp.example.com",
      port: 465,
      secure: true,
      auth: { user: "real@example.com", pass: "real-secret" },
    });
  });
});
