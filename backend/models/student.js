const mongoose = require("mongoose");

const skillSchema = new mongoose.Schema({
  skillName: { type: String, required: true },
  source: { type: String, required: true },
  evidenceLink: { type: String },
  verified: { type: Boolean, default: false },
  level: { type: Number, default: 0 },
});

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  branch: { type: String, required: true },
  skills: [skillSchema],
});

const Student = mongoose.model("Student", studentSchema);

module.exports = Student;