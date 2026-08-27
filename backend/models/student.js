const mongoose = require("mongoose");

const evidenceSchema = new mongoose.Schema({
  type: { type: String, enum: ["coursework", "project", "competition", "certificate", "internship", "github", "portfolio", "coding_profile", "hackathon", "credential", "other"], required: true },
  title: { type: String, required: true },
  description: { type: String, default: "" },
  link: { type: String, default: "" },
  source: { type: String, default: "" },
  issuer: { type: String, default: "" },
  credentialId: { type: String, default: "" },
  issueDate: { type: Date },
  fileUrl: { type: String, default: "" },
  verificationMessage: { type: String, default: "" },
  verificationSignals: { type: [String], default: [] },
  status: { type: String, enum: ["pending", "processing", "verified", "needs_review", "more_evidence_required", "rejected"], default: "pending" },
}, { timestamps: true });

const skillSchema = new mongoose.Schema({
  skillName: { type: String, required: true },
  category: { type: String, default: "Other" },
  proficiency: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },
  experience: { type: String, default: "" },
  learningSource: { type: String, default: "" },
  description: { type: String, default: "" },
  evidence: { type: [evidenceSchema], default: [] },
  level: { type: Number, min: 0, max: 100, default: 0 },
}, { timestamps: true });

const studentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  name: { type: String, required: true },
  branch: { type: String, required: true },
  college: { type: String, default: "" },
  yearSemester: { type: String, default: "" },
  profileHeadline: { type: String, default: "" },
  city: { type: String, default: "" },
  state: { type: String, default: "" },
  country: { type: String, default: "India" },
  phone: { type: String, default: "" },
  github: { type: String, default: "" },
  linkedin: { type: String, default: "" },
  portfolio: { type: String, default: "" },
  bio: { type: String, default: "" },
  careerGoal: { type: String, default: "" },
  targetRole: { type: String, default: "" },
  profileImageUrl: { type: String, default: "" },
  onboardingCompleted: { type: Boolean, default: false },
  onboardingStep: { type: Number, enum: [1, 2, 3], default: 1 },
  onboardingCompletedAt: { type: Date },
  profileCompletion: { type: Number, min: 0, max: 100, default: 0 },
  resume: {
    profile: { type: mongoose.Schema.Types.Mixed, default: {} },
    education: { type: [mongoose.Schema.Types.Mixed], default: [] },
    verifiedSkills: { type: [mongoose.Schema.Types.Mixed], default: [] },
    projects: { type: [mongoose.Schema.Types.Mixed], default: [] },
    internships: { type: [mongoose.Schema.Types.Mixed], default: [] },
    certifications: { type: [mongoose.Schema.Types.Mixed], default: [] },
    achievements: { type: [mongoose.Schema.Types.Mixed], default: [] },
    version: { type: Number, default: 1 },
    updatedAt: { type: Date },
  },
  skills: [skillSchema],
}, { timestamps: true });

const Student = mongoose.model("Student", studentSchema);

module.exports = Student;