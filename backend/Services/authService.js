const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const Student = require("../models/student");
const { issueOtp, verifyOtp, MAX_ATTEMPTS } = require("./otpService");
const { sendOtpEmail } = require("./emailService");

const JWT_EXPIRES_IN = "1h";

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }
  return process.env.JWT_SECRET;
};

const createToken = (user) => jwt.sign(
  { sub: user._id.toString(), role: user.role },
  getJwtSecret(),
  { expiresIn: JWT_EXPIRES_IN }
);

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  emailVerified: user.emailVerified !== false,
});

const ensureStudentProfile = async (user) => {
  let student = await Student.findOne({ userId: user._id });
  if (!student) {
    student = await Student.create({
      userId: user._id,
      name: user.name,
      branch: "Computer Science",
      onboardingCompleted: false,
      skills: [],
    });
  } else if (!student.onboardingCompleted && student.name && student.branch && student.college && student.yearSemester && student.skills?.length) {
    student.onboardingCompleted = true;
    student.onboardingStep = 3;
    student.onboardingCompletedAt = student.onboardingCompletedAt || new Date();
    await student.save();
  }
  return student;
};

const registerUser = async ({ name, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    const error = new Error("An account with this email already exists");
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const otp = issueOtp();
  const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash, emailVerified: false, emailVerificationCodeHash: otp.hash, emailVerificationExpiresAt: otp.expiresAt, lastVerificationSentAt: new Date() });
  await ensureStudentProfile(user);
  await sendOtpEmail({ to: user.email, name: user.name, purpose: "EMAIL_VERIFICATION", code: otp.code });

  return { user: sanitizeUser(user), verificationRequired: true };
};

const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash +failedLoginAttempts +loginBlockedUntil");
  if (user?.loginBlockedUntil && user.loginBlockedUntil > new Date()) { const error = new Error("Too many attempts. Try again later."); error.statusCode = 429; throw error; }
  const passwordMatches = user && await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    if (user) { user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1; if (user.failedLoginAttempts >= 5) { user.loginBlockedUntil = new Date(Date.now() + 15 * 60 * 1000); user.failedLoginAttempts = 0; } await user.save(); }
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  user.failedLoginAttempts = 0;
  user.loginBlockedUntil = undefined;
  await user.save();

  if (user.emailVerified === false) return { user: sanitizeUser(user), verificationRequired: true };

  await ensureStudentProfile(user);

  return { user: sanitizeUser(user), token: createToken(user) };
};

const sendVerificationCode = async (email) => {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+emailVerificationCodeHash +emailVerificationExpiresAt +emailVerificationAttempts +lastVerificationSentAt");
  if (!user) return;
  if (user.lastVerificationSentAt && Date.now() - user.lastVerificationSentAt.getTime() < 45 * 1000) { const error = new Error("Please wait before requesting another code."); error.statusCode = 429; throw error; }
  const otp = issueOtp(); user.emailVerificationCodeHash = otp.hash; user.emailVerificationExpiresAt = otp.expiresAt; user.emailVerificationAttempts = 0; user.lastVerificationSentAt = new Date(); await user.save(); await sendOtpEmail({ to: user.email, name: user.name, purpose: "EMAIL_VERIFICATION", code: otp.code });
};

const verifyEmailCode = async (email, code) => {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+emailVerificationCodeHash +emailVerificationExpiresAt +emailVerificationAttempts");
  const result = verifyOtp({ code, hash: user?.emailVerificationCodeHash, expiresAt: user?.emailVerificationExpiresAt, attempts: user?.emailVerificationAttempts });
  if (!result.ok) { if (user && user.emailVerificationCodeHash) { user.emailVerificationAttempts = (user.emailVerificationAttempts || 0) + 1; if (user.emailVerificationAttempts >= MAX_ATTEMPTS) user.emailVerificationCodeHash = undefined; await user.save(); } const error = new Error(result.error); error.statusCode = 400; throw error; }
  user.emailVerified = true; user.emailVerificationCodeHash = undefined; user.emailVerificationExpiresAt = undefined; user.emailVerificationAttempts = 0; await user.save(); await ensureStudentProfile(user); return { user: sanitizeUser(user), token: createToken(user) };
};

const requestPasswordReset = async (email) => {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordResetCodeHash +passwordResetExpiresAt +passwordResetAttempts");
  if (!user) return;
  const otp = issueOtp(); user.passwordResetCodeHash = otp.hash; user.passwordResetExpiresAt = otp.expiresAt; user.passwordResetAttempts = 0; await user.save(); await sendOtpEmail({ to: user.email, name: user.name, purpose: "PASSWORD_RESET", code: otp.code });
};

const verifyResetCode = async (email, code) => {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordResetCodeHash +passwordResetExpiresAt +passwordResetAttempts");
  const result = verifyOtp({ code, hash: user?.passwordResetCodeHash, expiresAt: user?.passwordResetExpiresAt, attempts: user?.passwordResetAttempts });
  if (!result.ok) { if (user) { user.passwordResetAttempts = (user.passwordResetAttempts || 0) + 1; await user.save(); } const error = new Error(result.error); error.statusCode = 400; throw error; }
  return true;
};

const resetPassword = async (email, code, password) => {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordResetCodeHash +passwordResetExpiresAt +passwordResetAttempts");
  const result = verifyOtp({ code, hash: user?.passwordResetCodeHash, expiresAt: user?.passwordResetExpiresAt, attempts: user?.passwordResetAttempts });
  if (!result.ok) { const error = new Error(result.error); error.statusCode = 400; throw error; }
  user.passwordHash = await bcrypt.hash(password, 12); user.passwordResetCodeHash = undefined; user.passwordResetExpiresAt = undefined; user.passwordResetAttempts = 0; await user.save();
};

const getUserById = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  await ensureStudentProfile(user);
  return sanitizeUser(user);
};

const updateUser = async (userId, { name, email }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const duplicateUser = await User.findOne({ email: normalizedEmail, _id: { $ne: userId } });

  if (duplicateUser) {
    const error = new Error("That email is already in use");
    error.statusCode = 409;
    throw error;
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { name: name.trim(), email: normalizedEmail },
    { new: true, runValidators: true }
  );

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  await Student.findOneAndUpdate({ userId }, { name: user.name });

  return { user: sanitizeUser(user), token: createToken(user) };
};

const deleteUser = async (userId) => {
  const deletedUser = await User.findByIdAndDelete(userId);
  if (!deletedUser) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }
  await Student.deleteMany({ userId });
};

module.exports = {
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
};
