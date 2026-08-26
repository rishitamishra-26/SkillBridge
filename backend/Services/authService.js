const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const Student = require("../models/student");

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
  const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
  await ensureStudentProfile(user);

  return { user: sanitizeUser(user), token: createToken(user) };
};

const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
  const passwordMatches = user && await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  await ensureStudentProfile(user);

  return { user: sanitizeUser(user), token: createToken(user) };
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
};
