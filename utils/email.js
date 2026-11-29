const nodemailer = require("nodemailer");

const isPlaceholder = (value) => {
  if (!value || typeof value !== "string") return true;
  const trimmed = value.trim().toLowerCase();
  return (
    trimmed === "" ||
    trimmed.startsWith("your_") ||
    trimmed.startsWith("replace_with_")
  );
};

let cachedTransporter = null;
let cachedMode = null;

const getTransporter = async () => {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  const hasRealSmtpCreds = !isPlaceholder(user) && !isPlaceholder(pass);

  if (hasRealSmtpCreds) {
    if (cachedTransporter && cachedMode === "smtp") {
      return { transporter: cachedTransporter, mode: "smtp", fromAddress: process.env.EMAIL_FROM || user };
    }

    const port = Number(process.env.EMAIL_PORT || 587);
    cachedTransporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || "smtp.gmail.com",
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    cachedMode = "smtp";
    return { transporter: cachedTransporter, mode: "smtp", fromAddress: process.env.EMAIL_FROM || user };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("EMAIL_USER and EMAIL_PASS must be configured.");
  }

  if (!cachedTransporter || cachedMode !== "ethereal") {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    cachedMode = "ethereal";
    cachedTransporter._etherealUser = testAccount.user;
  }

  return {
    transporter: cachedTransporter,
    mode: "ethereal",
    fromAddress: cachedTransporter._etherealUser,
  };
};

const sendEmail = async ({ email, subject, text, html }) => {
  if (!email || !subject || !text) {
    throw new Error("Email recipient, subject and text are required.");
  }

  const { transporter, mode, fromAddress } = await getTransporter();

  const mailOptions = {
    from: fromAddress,
    to: email,
    subject,
    text,
  };

  if (html) {
    mailOptions.html = html;
  }

  const info = await transporter.sendMail(mailOptions);

  if (mode === "ethereal") {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log(`[DEV EMAIL -> ${email}] ${subject}`);
    console.log(`[DEV EMAIL TEXT]\n${text}`);
    if (previewUrl) {
      console.log(`[DEV EMAIL PREVIEW URL] ${previewUrl}`);
    }
  }

  return info;
};

module.exports = sendEmail;
