const express = require("express");
const router = express.Router();
const { getStudents, addStudent, updateStudent, deleteStudent, updateEvidenceStatus, submitEvidenceForVerification, getResume } = require("../Controller/studentController");
const { requireAuth } = require("../Middleware/authMiddleware");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { uploadProfileImage, removeProfileImage } = require("../Controller/studentController");

const profileUploadDir = path.join(__dirname, "..", "uploads", "profile");
fs.mkdirSync(profileUploadDir, { recursive: true });
const profileUpload = multer({
	storage: multer.diskStorage({ destination: profileUploadDir, filename: (req, file, callback) => callback(null, `${req.auth.sub}-${Date.now()}${path.extname(file.originalname).toLowerCase()}`) }),
	limits: { fileSize: 5 * 1024 * 1024 },
	fileFilter: (req, file, callback) => callback(null, ["image/jpeg", "image/png"].includes(file.mimetype)),
});
const receiveProfileImage = (req, res, next) => profileUpload.single("profileImage")(req, res, (error) => {
	if (!error) return next();
	const message = error.code === "LIMIT_FILE_SIZE" ? "Profile photos must be 5 MB or smaller" : "Choose a JPG, JPEG, or PNG image";
	return res.status(400).json({ error: message });
});

router.get("/", requireAuth, getStudents);
router.post("/", requireAuth, addStudent);
router.put("/:id", requireAuth, updateStudent);
router.delete("/:id", requireAuth, deleteStudent);
router.patch("/:id/skills/:skillId/evidence/:evidenceId/status", requireAuth, updateEvidenceStatus);
router.post("/:id/skills/:skillId/evidence/:evidenceId/verify", requireAuth, submitEvidenceForVerification);
router.get("/resume", requireAuth, getResume);
router.post("/:id/profile-image", requireAuth, receiveProfileImage, uploadProfileImage);
router.delete("/:id/profile-image", requireAuth, removeProfileImage);

module.exports = router;