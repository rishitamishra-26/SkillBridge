const skillLabels = {
  js: "JavaScript",
  javascript: "JavaScript",
  reactjs: "React",
  node: "Node.js",
  nodejs: "Node.js",
  nodedotjs: "Node.js",
  htmlcss: "HTML/CSS",
  htmlandcss: "HTML/CSS",
  springboot: "Spring Boot",
  mongodb: "MongoDB",
  mysql: "MySQL",
  postgresql: "PostgreSQL",
  github: "GitHub",
  typescript: "TypeScript",
  python: "Python",
  java: "Java",
  sql: "SQL",
  html: "HTML",
  css: "CSS",
};

const normalizeSkillName = (value = "") => value.trim().toLowerCase().replace(/[.\s/_&+-]/g, "");
const normalizeSkills = (value) => Array.isArray(value) ? value.flatMap((item) => normalizeSkills(item)) : typeof value === "string" ? value.split(/,|\s+&\s+/).map((skill) => skill.trim()).filter(Boolean) : [];
const formatSkillName = (value = "") => skillLabels[normalizeSkillName(value)] || value.trim().replace(/\b\w/g, (character) => character.toUpperCase());
const expandSkillRecords = (skills = []) => skills.flatMap((skill) => normalizeSkills(skill.skillName).map((skillName) => ({ ...skill, skillName: formatSkillName(skillName), skillKey: normalizeSkillName(skillName) })));

export { expandSkillRecords, formatSkillName, normalizeSkillName, normalizeSkills };
