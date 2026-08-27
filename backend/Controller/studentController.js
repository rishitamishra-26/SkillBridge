const Student = require("../models/student");
const fs = require("fs");
const path = require("path");
const User = require("../models/user");
const { verifyEvidence } = require("../Services/evidenceVerificationService");
const { completeVerification } = require("../Services/verificationCompletionService");
const { refreshResume } = require("../Services/resumeService");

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
      source: item.source || "",
      issuer: item.issuer || "",
      credentialId: item.credentialId || "",
      issueDate: item.issueDate || existingEvidence?.issueDate,
      fileUrl: item.fileUrl || "",
      status: item.status || (legacyVerified ? "verified" : existingEvidence?.status || "pending"),
      verificationMessage: item.verificationMessage || existingEvidence?.verificationMessage || "",
      verificationSignals: item.verificationSignals || existingEvidence?.verificationSignals || [],
    };
  });

  return {
    skillName: skill.skillName,
    category: skill.category || existing?.category || "Other",
    proficiency: skill.proficiency || existing?.proficiency || "Beginner",
    experience: skill.experience || existing?.experience || "",
    learningSource: skill.learningSource || existing?.learningSource || "",
    description: skill.skillDescription || skill.description || existing?.description || "",
    evidence,
    level: calculateSkillLevel(evidence),
  };
};

const buildSkills = (skills, existingSkills = []) => (Array.isArray(skills) ? skills : []).map((skill) => normalizeSkillEvidence(skill, existingSkills));

const copyProfileFields = (student, payload) => {
  ["profileHeadline", "city", "state", "country", "phone", "github", "linkedin", "portfolio", "bio", "careerGoal", "targetRole", "profileImageUrl"].forEach((field) => {
    if (payload[field] !== undefined) student[field] = payload[field] || "";
  });
};

const applyOnboardingState = (student, payload) => {
  if (payload.onboardingStep !== undefined) student.onboardingStep = Math.max(1, Math.min(3, Number(payload.onboardingStep) || 1));
  if (payload.onboardingCompleted !== undefined) {
    const hasRequiredProfile = Boolean(student.name && student.branch && student.college && student.yearSemester);
    student.onboardingCompleted = payload.onboardingCompleted === true && hasRequiredProfile && student.onboardingStep >= 3;
    if (student.onboardingCompleted) student.onboardingCompletedAt = student.onboardingCompletedAt || new Date();
  }
};

const getStudents = async (req, res) => {
  try {
    const students = await Student.find({ userId: req.auth.sub }).sort({ createdAt: -1 }).limit(10);
    res.status(200).json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const uploadProfileImage = async (req, res) => {
  try {
    const student = await Student.findOne({ _id: req.params.id, userId: req.auth.sub });
    if (!student) return res.status(404).json({ error: "Student not found" });
    if (!req.file) return res.status(400).json({ error: "Choose a JPG, JPEG, or PNG image" });
    student.profileImageUrl = `/uploads/profile/${req.file.filename}`;
    await student.save();
    res.status(200).json({ profileImageUrl: student.profileImageUrl });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

const removeProfileImage = async (req, res) => {
  const student = await Student.findOne({ _id: req.params.id, userId: req.auth.sub });
  if (!student) return res.status(404).json({ error: "Student not found" });
  if (student.profileImageUrl) {
    const filePath = path.join(__dirname, "..", student.profileImageUrl.replace(/^\//, ""));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  student.profileImageUrl = "";
  await student.save();
  res.status(200).json({ profileImageUrl: "" });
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
      onboardingCompleted: false,
      onboardingStep: payload.onboardingStep || 1,
    });
    copyProfileFields(newStudent, payload);
    applyOnboardingState(newStudent, payload);
    refreshResume(newStudent);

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
    copyProfileFields(existingStudent, payload);
    applyOnboardingState(existingStudent, payload);
    existingStudent.skills = buildSkills(payload.skills, existingStudent.skills);
    if (existingStudent.onboardingCompleted && !existingStudent.onboardingCompletedAt) existingStudent.onboardingCompletedAt = new Date();
    refreshResume(existingStudent);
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

    if (!["pending", "verified", "rejected"].includes(req.body.status)) {
      return res.status(400).json({ error: "Invalid evidence status" });
    }

    if (req.body.status === "verified" && !["admin", "verifier"].includes(req.auth.role)) {
      const result = await verifyEvidence(evidence);
      evidence.status = result.status;
      evidence.verificationMessage = result.message;
      evidence.verificationSignals = result.signals;
    } else {
      if (req.body.status === "verified" && !isValidEvidenceLink(evidence.link) && !evidence.fileUrl) {
        return res.status(400).json({ error: "Add a valid evidence URL or file before verification" });
      }
      evidence.status = req.body.status;
    }
    completeVerification(student, skill, evidence);
    await student.save();
    res.status(200).json(student);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

const submitEvidenceForVerification = async (req, res) => {
  try {
    const student = await Student.findOne({ _id: req.params.id, userId: req.auth.sub });
    if (!student) return res.status(404).json({ error: "Student not found" });
    const skill = student.skills.id(req.params.skillId);
    if (!skill) return res.status(404).json({ error: "Skill not found" });
    const evidence = skill.evidence.id(req.params.evidenceId);
    if (!evidence) return res.status(404).json({ error: "Evidence not found" });

    evidence.status = "processing";
    evidence.verificationMessage = "Evidence received and basic checks are running.";
    await student.save();
    const result = await verifyEvidence(evidence);
    evidence.status = result.status;
    evidence.verificationMessage = result.message;
    evidence.verificationSignals = result.signals;
    completeVerification(student, skill, evidence);
    await student.save();
    res.status(200).json(student);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

const getResume = async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.auth.sub });
    if (!student) return res.status(404).json({ error: "Student profile not found" });
    refreshResume(student, { incrementVersion: false });
    const user = await User.findById(req.auth.sub).select("email");
    student.resume.profile.email = user?.email || "";
    await student.save();
    res.status(200).json(student.resume);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getStudents, addStudent, updateStudent, deleteStudent, updateEvidenceStatus, submitEvidenceForVerification, getResume, uploadProfileImage, removeProfileImage };
