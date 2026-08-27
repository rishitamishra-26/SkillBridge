require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const studentRoutes = require("./Routes/studentRoutes");
const authRoutes = require("./Routes/authRoutes");
const Student = require("./models/student");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const seedDefaultStudent = async () => {
  const count = await Student.countDocuments();
  if (count === 0) {
    await Student.create({
      name: "Rishita Mishra",
      branch: "Computer Science",
      skills: [
        {
          skillName: "React",
          evidence: [
            { type: "project", title: "SkillBridge Frontend", description: "Built a responsive skill passport UI", link: "https://example.com/react-project", status: "verified" },
          ],
          level: 100,
        },
        {
          skillName: "Java",
          evidence: [
            { type: "project", title: "Student Management System", description: "Built a CRUD-based Java application", link: "https://example.com/java-coursework", status: "pending" },
          ],
          level: 0,
        },
      ],
    });
    console.log("✅ Seeded a default student record for testing");
  }
};

mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/skillbridge", {
  serverSelectionTimeoutMS: 15000,
  retryWrites: true,
  w: "majority",
})
  .then(async () => {
    console.log("✅ Connected to MongoDB");
    await seedDefaultStudent();
  })
  .catch((err) => {
    console.error("❌ MongoDB connection failed.");
    console.error(err.message);
    console.error("Check if MongoDB is running, or verify your MONGO_URI in the backend .env file.");
  });

app.get("/", (req, res) => {
  res.redirect("http://localhost:5173/");
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "SkillBridge backend is running!",
    mongoConnected: mongoose.connection.readyState === 1,
  });
});

app.use("/api/students", studentRoutes);
app.use("/api/auth", authRoutes);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
