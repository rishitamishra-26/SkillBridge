const {
  registerUser,
  loginUser,
  getUserById,
  updateUser,
  deleteUser,
  JWT_EXPIRES_IN,
} = require("../Services/authService");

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
  if (password.length < 8) {
    return "Password must be at least 8 characters";
  }
  return null;
};

const register = async (req, res) => {
  try {
    const validationError = validateCredentials(req.body, true);
    if (validationError) return res.status(400).json({ error: validationError });

    const result = await registerUser(req.body);
    res.status(201).json({ ...result, expiresIn: JWT_EXPIRES_IN });
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
};

const login = async (req, res) => {
  try {
    const validationError = validateCredentials(req.body);
    if (validationError) return res.status(400).json({ error: validationError });

    const result = await loginUser(req.body);
    res.status(200).json({ ...result, expiresIn: JWT_EXPIRES_IN });
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
};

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

module.exports = { register, login, currentUser, updateCurrentUser, deleteCurrentUser };
