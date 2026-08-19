const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const student = {
  name: "Rishita Mishra",
  course: "B.Tech Computer Science",

  skills: [
    {
      name: "Java",
      level: 88,
      evidence: ["DSA Coursework", "3 Projects", "Coding Assessment"]
    },
    {
      name: "React",
      level: 72,
      evidence: ["Web Development Project", "React Coursework"]
    },
    {
      name: "HTML & CSS",
      level: 90,
      evidence: ["2 Verified Projects", "Web Development Coursework"]
    },
    {
      name: "SQL",
      level: 45,
      evidence: ["Database Coursework"]
    }
  ]
};

// Test API
app.get("/api/student", (req, res) => {
  res.json(student);
});

app.listen(5000, () => {
  console.log("SkillBridge server running on http://localhost:5000");
});