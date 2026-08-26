const express = require("express");
const router = express.Router();
const { getStudents, addStudent, updateStudent, deleteStudent, updateEvidenceStatus, submitEvidenceForVerification, getResume } = require("../Controller/studentController");
const { requireAuth } = require("../Middleware/authMiddleware");

router.get("/", requireAuth, getStudents);
router.post("/", requireAuth, addStudent);
router.put("/:id", requireAuth, updateStudent);
router.delete("/:id", requireAuth, deleteStudent);
router.patch("/:id/skills/:skillId/evidence/:evidenceId/status", requireAuth, updateEvidenceStatus);
router.post("/:id/skills/:skillId/evidence/:evidenceId/verify", requireAuth, submitEvidenceForVerification);
router.get("/resume", requireAuth, getResume);

module.exports = router;