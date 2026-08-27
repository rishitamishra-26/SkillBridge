const calculateProfileCompletion = (student) => {
  const required = [student.name, student.branch, student.college, student.yearSemester];
  return Math.round((required.filter(Boolean).length / required.length) * 100);
};

const clean = (value = "") => String(value).replace(/\s+/g, " ").trim();

const capitalizeSentence = (value) => {
  const text = clean(value);
  if (!text) return "";
  return `${text.charAt(0).toUpperCase()}${text.slice(1).replace(/[.]+$/, "")}.`;
};

const technologyLine = (skill, evidence) => [...new Set([skill.skillName, ...(clean(skill.description).split(/[,|]/).map(clean).filter(Boolean))])].join(", ") || clean(evidence.skillName);

const generateProjectBullets = (skill, evidence) => {
  const description = clean(evidence.description);
  const technologies = technologyLine(skill, evidence);
  const bullets = [];
  if (description) bullets.push(`Developed ${description.toLowerCase().replace(/[.]+$/, "")} using ${technologies}.`);
  else bullets.push(`Developed ${clean(evidence.title)} using ${technologies}.`);
  if (evidence.link) bullets.push(`Documented the project through the provided project evidence link.`);
  return bullets;
};

const generateExperienceBullets = (evidence) => {
  const description = clean(evidence.description);
  return description
    ? [`Developed ${description.toLowerCase().replace(/[.]+$/, "")}.`]
    : [`Contributed to ${clean(evidence.title)} through the verified internship experience.`];
};

const categorizeSkills = (skills) => {
  const categories = {};
  skills.forEach((skill) => {
    const name = clean(skill.skillName);
    const category = clean(skill.category) || (/react|html|css|frontend|angular|vue/i.test(name) ? "Frontend" : /node|express|django|flask|backend|api/i.test(name) ? "Backend" : /mongo|sql|database|postgres|mysql/i.test(name) ? "Databases" : /git|github|docker|jira/i.test(name) ? "Tools" : /python|java|javascript|typescript|c\+\+/i.test(name) ? "Programming Languages" : "Other");
    categories[category] = [...(categories[category] || []), name];
  });
  return categories;
};

const buildObjective = (student, verifiedSkills, projects) => {
  const role = clean(student.targetRole || student.profileHeadline);
  const degree = clean(student.branch);
  const skills = verifiedSkills.slice(0, 5).map((skill) => skill.skillName).join(", ");
  const projectText = projects.length ? "with practical project experience" : "building practical experience";
  if (!degree && !role && !skills) return "Motivated learner seeking opportunities to apply verified technical skills and contribute to user-focused products.";
  return `${degree || "Aspiring professional"}${role ? ` seeking a ${role} opportunity` : ""} with verified skills in ${skills || "technical development"}, ${projectText}.`;
};

const buildResume = (student, incrementVersion = true) => {
  const verifiedEntries = (student.skills || []).flatMap((skill) => (skill.evidence || []).filter((item) => item.status === "verified").map((evidence) => ({ skill, evidence })));
  const verifiedSkills = (student.skills || []).filter((skill) => (skill.evidence || []).some((item) => item.status === "verified")).map((skill) => ({ skillName: clean(skill.skillName), category: clean(skill.category) || "Other" }));
  const projects = verifiedEntries.filter(({ evidence }) => evidence.type === "project" || evidence.type === "github").map(({ skill, evidence }) => ({
    _id: evidence._id,
    title: clean(evidence.title),
    technologyLine: technologyLine(skill, evidence),
    generatedBullets: generateProjectBullets(skill, evidence),
    githubUrl: evidence.type === "github" ? evidence.link : "",
    liveUrl: evidence.type === "project" ? evidence.link : "",
  }));
  const internships = verifiedEntries.filter(({ evidence }) => evidence.type === "internship").map(({ evidence }) => ({
    _id: evidence._id,
    title: clean(evidence.title),
    issuer: clean(evidence.issuer || evidence.source),
    generatedBullets: generateExperienceBullets(evidence),
    issueDate: evidence.issueDate,
  }));
  const certifications = verifiedEntries.filter(({ evidence }) => ["certificate", "credential"].includes(evidence.type)).map(({ evidence }) => ({
    _id: evidence._id,
    title: clean(evidence.title),
    issuer: clean(evidence.issuer || evidence.source),
    year: evidence.issueDate ? new Date(evidence.issueDate).getFullYear() : "",
    credentialUrl: evidence.link || evidence.fileUrl || "",
  }));

  return {
  profile: {
    name: clean(student.name),
    headline: clean(student.profileHeadline || student.targetRole),
    city: student.city,
    state: student.state,
    country: student.country,
    objective: buildObjective(student, verifiedSkills, projects),
    github: student.github,
    linkedin: student.linkedin,
    portfolio: student.portfolio,
    targetRole: student.targetRole,
  },
  education: student.college || student.branch || student.yearSemester ? [{ college: clean(student.college), branch: clean(student.branch), yearSemester: clean(student.yearSemester) }] : [],
  verifiedSkills,
  skillCategories: categorizeSkills(verifiedSkills),
  projects,
  internships,
  certifications,
  achievements: [],
  version: (student.resume?.version || 0) + (incrementVersion ? 1 : 0),
  updatedAt: new Date(),
  };
};

const refreshResume = (student, options = {}) => {
  student.profileCompletion = calculateProfileCompletion(student);
  student.resume = buildResume(student, options.incrementVersion !== false);
  return student.resume;
};

module.exports = { calculateProfileCompletion, refreshResume };
