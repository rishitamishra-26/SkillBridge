import { FaAws, FaCode, FaCss3Alt, FaDatabase, FaExclamationTriangle, FaGitAlt, FaGithub, FaHtml5, FaJava, FaJsSquare, FaPython } from "react-icons/fa";
import { SiDjango, SiDocker, SiFlask, SiMongodb, SiMysql, SiNodedotjs, SiPostgresql, SiReact, SiSpring, SiTypescript } from "react-icons/si";
import { normalizeSkillName } from "../utils/skillUtils";

const skillIconMap = {
  react: SiReact,
  javascript: FaJsSquare,
  js: FaJsSquare,
  typescript: SiTypescript,
  python: FaPython,
  java: FaJava,
  node: SiNodedotjs,
  nodejs: SiNodedotjs,
  nodedotjs: SiNodedotjs,
  mongodb: SiMongodb,
  mysql: SiMysql,
  postgresql: SiPostgresql,
  django: SiDjango,
  flask: SiFlask,
  docker: SiDocker,
  aws: FaAws,
  github: FaGithub,
  git: FaGitAlt,
  html: FaHtml5,
  css: FaCss3Alt,
  springboot: SiSpring,
  spring: SiSpring,
};

const SkillIcon = ({ skillName = "", warning = false }) => {
  const normalized = normalizeSkillName(skillName);
  const key = Object.keys(skillIconMap).find((name) => normalized.includes(name));
  const Icon = key ? skillIconMap[key] : /sql|database/.test(normalized) ? FaDatabase : warning ? FaExclamationTriangle : FaCode;
  return <span className={`technology-icon technology-icon-${key || "generic"}`} aria-hidden="true"><Icon /></span>;
};

export default SkillIcon;
