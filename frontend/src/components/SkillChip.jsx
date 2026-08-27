import SkillIcon from "./SkillIcon";
import { formatSkillName } from "../utils/skillUtils";

const SkillChip = ({ skillName, status = "" }) => <span className={`opportunity-skill ${status}`}><SkillIcon skillName={skillName} warning={status === "missing"} /><span>{formatSkillName(skillName)}</span>{status && <small>{status === "verified" ? "Verified" : status === "missing" ? "Missing" : status}</small>}</span>;

export default SkillChip;
