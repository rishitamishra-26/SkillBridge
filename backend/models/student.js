const mongoose = require("mongoose");

const evidenceSchema = new mongoose.Schema({
  type: { type: String, enum: ["coursework", "project", "competition", "certificate", "internship", "other"], required: true },
  title: { type: String, required: true },
  description: { type: String, default: "" },
  link: { type: String, default: "" },
  status: { type: String, enum: ["pending", "verified", "rejected"], default: "pending" },
}, { timestamps: true });

const skillSchema = new mongoose.Schema({
  skillName: { type: String, required: true },
  evidence: { type: [evidenceSchema], default: [] },
  level: { type: Number, min: 0, max: 100, default: 0 },
}, { timestamps: true });

const studentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  name: { type: String, required: true },
  branch: { type: String, required: true },
  college: { type: String, default: "" },
  yearSemester: { type: String, default: "" },
  skills: [skillSchema],
}, { timestamps: true });

const Student = mongoose.model("Student", studentSchema);

module.exports = Student;