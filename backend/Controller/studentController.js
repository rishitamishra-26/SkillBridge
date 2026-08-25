const Student = require("../models/student");

const calculateSkillLevel = (evidence = []) => {
  const items = Array.isArray(evidence) ? evidence : [];
  if (!items.length) return 0;
  const verifiedCount = items.filter((item) => item && item.status === "verified").length;
  return Math.round((verifiedCount / items.length) * 100);
};

const isValidEvidenceLink = (link) => {
  try {
    const url = new URL(link);
    return ["http:", "https:"].includes(url.protocol) && Boolean(url.hostname);
  } catch {
    return false;
  }
};

const normalizeSkillEvidence = (skill, existingSkills = []) => {
  const existing = existingSkills.find((item) => item._id?.toString() === skill.id || item.skillName === skill.skillName);
  const evidence = (Array.isArray(skill.evidence) ? skill.evidence : []).map((item) => {
    const existingEvidence = existing?.evidence?.find((saved) => saved._id?.toString() === item.id);
    const legacyVerified = item.verified === true && !item.status;

    return {
      _id: item.id || existingEvidence?._id,
      type: item.type || "project",
      title: item.title || "Untitled evidence",
      description: item.description || "",
      link: item.link || "",
      status: item.status || (legacyVerified ? "verified" : existingEvidence?.status || "pending"),
    };
  });

  return {
    skillName: skill.skillName,
    evidence,
    level: calculateSkillLevel(evidence),
  };
};

const buildSkills = (skills, existingSkills = []) => (Array.isArray(skills) ? skills : []).map((skill) => normalizeSkillEvidence(skill, existingSkills));

const getStudents = async (req, res) => {
  try {
    const students = await Student.find({ userId: req.auth.sub }).sort({ createdAt: -1 }).limit(10);
    res.status(200).json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const addStudent = async (req, res) => {
  try {
    const payload = req.body;
    const newStudent = new Student({
      userId: req.auth.sub,
      name: payload.name,
      branch: payload.branch,
      college: payload.college || "",
      yearSemester: payload.yearSemester || "",
      skills: buildSkills(payload.skills),
    });

    const savedStudent = await newStudent.save();
    res.status(201).json(savedStudent);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body;

    const existingStudent = await Student.findOne({ _id: id, userId: req.auth.sub });
    if (!existingStudent) return res.status(404).json({ error: "Student not found" });

    existingStudent.name = payload.name;
    existingStudent.branch = payload.branch;
    existingStudent.college = payload.college || "";
    existingStudent.yearSemester = payload.yearSemester || "";
    existingStudent.skills = buildSkills(payload.skills, existingStudent.skills);
    const updatedStudent = await existingStudent.save();

    res.status(200).json(updatedStudent);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedStudent = await Student.findOneAndDelete({ _id: id, userId: req.auth.sub });

    if (!deletedStudent) {
      return res.status(404).json({ error: "Student not found" });
    }

    res.status(200).json({ message: "Student deleted successfully" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

const updateEvidenceStatus = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found" });

    const canVerifyEvidence = ["admin", "verifier"].includes(req.auth.role) || student.userId?.toString() === req.auth.sub;
    if (!canVerifyEvidence) {
      return res.status(403).json({ error: "You are not allowed to verify evidence for this student" });
    }

    const skill = student?.skills.id(req.params.skillId);
    if (!skill) return res.status(404).json({ error: "Skill not found" });

    const evidence = skill?.evidence.id(req.params.evidenceId);
    if (!evidence) return res.status(404).json({ error: "Evidence not found" });

    if (!isValidEvidenceLink(evidence.link)) {
      return res.status(400).json({ error: "Add a valid GitHub or evidence link before verifying" });
    }

    if (!["pending", "verified", "rejected"].includes(req.body.status)) {
      return res.status(400).json({ error: "Invalid evidence status" });
    }

    evidence.status = req.body.status;
    skill.level = calculateSkillLevel(skill.evidence);
    await student.save();
    res.status(200).json(student);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

module.exports = { getStudents, addStudent, updateStudent, deleteStudent, updateEvidenceStatus };
