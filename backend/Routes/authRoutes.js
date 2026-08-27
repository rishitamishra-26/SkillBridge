const express = require("express");
const {
	register,
	login,
	currentUser,
	updateCurrentUser,
	deleteCurrentUser,
	verifyEmail,
	resendVerification,
	forgotPassword,
	verifyReset,
	reset,
} = require("../Controller/authController");
const { requireAuth } = require("../Middleware/authMiddleware");

const router = express.Router();
const rateLimit = require("express-rate-limit");
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: "draft-8", legacyHeaders: false });

router.post("/register", authLimit, register);
router.post("/login", authLimit, login);
router.post("/verify-email", authLimit, verifyEmail);
router.post("/resend-verification", authLimit, resendVerification);
router.post("/forgot-password", authLimit, forgotPassword);
router.post("/verify-reset-code", authLimit, verifyReset);
router.post("/reset-password", authLimit, reset);
router.get("/me", requireAuth, currentUser);
router.put("/me", requireAuth, updateCurrentUser);
router.delete("/me", requireAuth, deleteCurrentUser);

module.exports = router;
