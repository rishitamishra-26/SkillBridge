const verifyCaptcha = async (token, remoteip) => {
  if (!process.env.CAPTCHA_SECRET_KEY) {
    const error = new Error("CAPTCHA is not configured. Set CAPTCHA_SECRET_KEY in backend/.env.");
    error.statusCode = 503;
    throw error;
  }
  if (!token) return false;
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ secret: process.env.CAPTCHA_SECRET_KEY, response: token, remoteip: remoteip || "" }) });
  const result = await response.json();
  return result.success === true;
};

module.exports = { verifyCaptcha };
