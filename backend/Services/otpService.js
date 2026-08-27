const crypto = require("crypto");

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const createOtp = () => String(crypto.randomInt(100000, 1000000));
const hashOtp = (code) => crypto.createHash("sha256").update(code).digest("hex");
const issueOtp = () => { const code = createOtp(); return { code, hash: hashOtp(code), expiresAt: new Date(Date.now() + OTP_TTL_MS) }; };
const verifyOtp = ({ code, hash, expiresAt, attempts = 0 }) => {
  if (!hash || !expiresAt || new Date(expiresAt).getTime() < Date.now()) return { ok: false, error: "Code expired" };
  if (attempts >= MAX_ATTEMPTS) return { ok: false, error: "Too many attempts. Request a new code." };
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(hashOtp(String(code)))) ? { ok: true } : { ok: false, error: "Invalid verification code" };
};

module.exports = { MAX_ATTEMPTS, OTP_TTL_MS, issueOtp, verifyOtp };
