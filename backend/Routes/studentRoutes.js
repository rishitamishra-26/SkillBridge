const express = require("express");
const router = express.Router();
const { getStudents, addStudent, updateStudent, deleteStudent } = require("../Controller/studentController");
const { requireAuth } = require("../Middleware/authMiddleware");

router.get("/", requireAuth, getStudents);
router.post("/", requireAuth, addStudent);
router.put("/:id", requireAuth, updateStudent);
router.delete("/:id", requireAuth, deleteStudent);

module.exports = router;