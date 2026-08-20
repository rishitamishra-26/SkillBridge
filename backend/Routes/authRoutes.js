const express = require("express");
const {
	register,
	login,
	currentUser,
	updateCurrentUser,
	deleteCurrentUser,
} = require("../Controller/authController");
const { requireAuth } = require("../Middleware/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireAuth, currentUser);
router.put("/me", requireAuth, updateCurrentUser);
router.delete("/me", requireAuth, deleteCurrentUser);

module.exports = router;
