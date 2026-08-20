const mongoose = require("mongoose");

const skillSchema = new mongoose.Schema({
  skillName: { type: String, required: true },
  source: { type: String, required: true },
  evidenceLink: { type: String },
  verified: { type: Boolean, default: false },
  level: { type: Number, min: 0, max: 100, default: 0 },
});

const studentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  name: { type: String, required: true },
  branch: { type: String, required: true },
  skills: [skillSchema],
}, { timestamps: true });

const Student = mongoose.model("Student", studentSchema);

module.exports = Student;