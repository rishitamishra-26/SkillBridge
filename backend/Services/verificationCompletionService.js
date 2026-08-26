const { refreshResume } = require("./resumeService");

const calculateSkillLevel = (evidence = []) => {
  if (!evidence.length) return 0;
  return Math.round((evidence.filter((item) => item.status === "verified").length / evidence.length) * 100);
};

const completeVerification = (student, skill, evidence) => {
  skill.level = calculateSkillLevel(skill.evidence);
  if (evidence.status === "verified") evidence.verificationMessage = "Verified through the SkillBridge verification workflow.";
  refreshResume(student);
  return student;
};

module.exports = { completeVerification, calculateSkillLevel };
