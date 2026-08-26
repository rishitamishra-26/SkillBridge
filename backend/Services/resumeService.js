const calculateProfileCompletion = (student) => {
  const required = [student.name, student.branch, student.college, student.yearSemester];
  return Math.round((required.filter(Boolean).length / required.length) * 100);
};

const buildResume = (student) => ({
  profile: {
    name: student.name,
    headline: student.profileHeadline,
    city: student.city,
    state: student.state,
    country: student.country,
    bio: student.bio,
    github: student.github,
    linkedin: student.linkedin,
    portfolio: student.portfolio,
    targetRole: student.targetRole,
  },
  education: [{ college: student.college, branch: student.branch, yearSemester: student.yearSemester }],
  verifiedSkills: (student.skills || []).filter((skill) => skill.level > 0).map((skill) => ({ skillName: skill.skillName, level: skill.level, category: skill.category })),
  projects: (student.skills || []).flatMap((skill) => (skill.evidence || []).filter((item) => item.status === "verified" && item.type === "project").map((item) => ({ ...item.toObject(), skillName: skill.skillName }))),
  internships: (student.skills || []).flatMap((skill) => (skill.evidence || []).filter((item) => item.status === "verified" && item.type === "internship").map((item) => ({ ...item.toObject(), skillName: skill.skillName }))),
  certifications: (student.skills || []).flatMap((skill) => (skill.evidence || []).filter((item) => item.status === "verified" && item.type === "certificate").map((item) => ({ ...item.toObject(), skillName: skill.skillName }))),
  achievements: (student.skills || []).flatMap((skill) => (skill.evidence || []).filter((item) => item.status === "verified" && ["competition", "hackathon", "other"].includes(item.type)).map((item) => ({ ...item.toObject(), skillName: skill.skillName }))),
  version: (student.resume?.version || 0) + 1,
  updatedAt: new Date(),
});

const refreshResume = (student) => {
  student.profileCompletion = calculateProfileCompletion(student);
  student.resume = buildResume(student);
  return student.resume;
};

module.exports = { calculateProfileCompletion, refreshResume };
