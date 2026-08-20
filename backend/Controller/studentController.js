const Student = require("../models/student");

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
      skills: Array.isArray(payload.skills) ? payload.skills : [],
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

    const updatedStudent = await Student.findByIdAndUpdate(
      { _id: id, userId: req.auth.sub },
      {
        name: payload.name,
        branch: payload.branch,
        skills: Array.isArray(payload.skills) ? payload.skills : [],
      },
      { new: true, runValidators: true }
    );

    if (!updatedStudent) {
      return res.status(404).json({ error: "Student not found" });
    }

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

module.exports = { getStudents, addStudent, updateStudent, deleteStudent };
