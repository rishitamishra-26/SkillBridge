const nodemailer = require("nodemailer");

const getTransporter = () => {
  if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    const error = new Error("Email delivery is not configured. Set EMAIL_HOST, EMAIL_USER, and EMAIL_PASSWORD in backend/.env.");
    error.statusCode = 503;
    throw error;
  }
  return nodemailer.createTransport({ host: process.env.EMAIL_HOST, port: Number(process.env.EMAIL_PORT || 587), secure: String(process.env.EMAIL_SECURE) === "true", auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD } });
};

const sendOtpEmail = async ({ to, name, purpose, code }) => {
  const subject = purpose === "PASSWORD_RESET" ? "Reset your SkillBridge password" : "Verify your SkillBridge email";
  await getTransporter().sendMail({ from: process.env.EMAIL_FROM || process.env.EMAIL_USER, to, subject, text: `Hello ${name || "there"},\n\nYour SkillBridge ${purpose === "PASSWORD_RESET" ? "password reset" : "email verification"} code is ${code}. It expires in 10 minutes.`, html: `<div style="font-family:Arial,sans-serif;color:#18231d"><h2>SkillBridge</h2><p>Hello ${name || "there"},</p><p>Your ${purpose === "PASSWORD_RESET" ? "password reset" : "email verification"} code is:</p><h1 style="letter-spacing:8px">${code}</h1><p>This code expires in 10 minutes.</p></div>` });
};

module.exports = { sendOtpEmail };
