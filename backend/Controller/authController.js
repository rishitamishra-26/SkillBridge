const {
  registerUser,
  loginUser,
  getUserById,
  updateUser,
  deleteUser,
  JWT_EXPIRES_IN,
  sendVerificationCode,
  verifyEmailCode,
  requestPasswordReset,
  verifyResetCode,
  resetPassword,
} = require("../Services/authService");
const { verifyCaptcha } = require("../Services/captchaService");

const validateCredentials = ({ name, email, password }, requiresName = false) => {
  if ((requiresName && !name) || !email || !password) {
    return "Name, email, and password are required";
  }
  if (requiresName && name.trim().length < 2) {
    return "Name must be at least 2 characters";
  }
  if (!email.includes("@")) {
    return "Enter a valid email address";
  }
  if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Password must be at least 8 characters and include uppercase, lowercase, and a number";
  }
  return null;
};

const register = async (req, res) => {
  try {
    if (!await verifyCaptcha(req.body.captchaToken, req.ip)) return res.status(400).json({ error: "CAPTCHA verification failed" });
    const validationError = validateCredentials(req.body, true);
    if (validationError) return res.status(400).json({ error: validationError });
    if (req.body.password !== req.body.confirmPassword) return res.status(400).json({ error: "Passwords do not match" });

    const result = await registerUser(req.body);
    res.status(201).json({ ...result });
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
};

const login = async (req, res) => {
  try {
    if (!await verifyCaptcha(req.body.captchaToken, req.ip)) return res.status(400).json({ error: "CAPTCHA verification failed" });
    const validationError = validateCredentials(req.body);
    if (validationError) return res.status(400).json({ error: validationError });

    const result = await loginUser(req.body);
    res.status(200).json({ ...result, expiresIn: JWT_EXPIRES_IN });
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
};

const verifyEmail = async (req, res) => { try { const result = await verifyEmailCode(req.body.email, req.body.code); res.status(200).json({ ...result, expiresIn: JWT_EXPIRES_IN }); } catch (error) { res.status(error.statusCode || 500).json({ error: error.message }); } };
const resendVerification = async (req, res) => { try { await sendVerificationCode(req.body.email); res.status(200).json({ message: "If an account exists, a verification code has been sent." }); } catch (error) { res.status(error.statusCode || 500).json({ error: error.message }); } };
const forgotPassword = async (req, res) => { try { if (!await verifyCaptcha(req.body.captchaToken, req.ip)) return res.status(400).json({ error: "CAPTCHA verification failed" }); await requestPasswordReset(req.body.email); res.status(200).json({ message: "If an account exists for that email, a reset code has been sent." }); } catch (error) { res.status(error.statusCode || 500).json({ error: error.message }); } };
const verifyReset = async (req, res) => { try { await verifyResetCode(req.body.email, req.body.code); res.status(200).json({ verified: true }); } catch (error) { res.status(error.statusCode || 500).json({ error: error.message }); } };
const reset = async (req, res) => { try { const validationError = validateCredentials({ email: req.body.email, password: req.body.password }); if (validationError) return res.status(400).json({ error: validationError }); if (req.body.password !== req.body.confirmPassword) return res.status(400).json({ error: "Passwords do not match" }); await resetPassword(req.body.email, req.body.code, req.body.password); res.status(200).json({ message: "Password updated successfully" }); } catch (error) { res.status(error.statusCode || 500).json({ error: error.message }); } };

const currentUser = async (req, res) => {
  try {
    const user = await getUserById(req.auth.sub);
    res.status(200).json({ user });
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
};

const updateCurrentUser = async (req, res) => {
  try {
    if (!req.body.name || !req.body.email) {
      return res.status(400).json({ error: "Name and email are required" });
    }

    const result = await updateUser(req.auth.sub, req.body);
    res.status(200).json({ ...result, expiresIn: JWT_EXPIRES_IN });
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
};

const deleteCurrentUser = async (req, res) => {
  try {
    await deleteUser(req.auth.sub);
    res.status(200).json({ message: "Account deleted successfully" });
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
};

module.exports = { register, login, verifyEmail, resendVerification, forgotPassword, verifyReset, reset, currentUser, updateCurrentUser, deleteCurrentUser };
