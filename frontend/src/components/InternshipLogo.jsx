import { FaMicrochip } from "react-icons/fa";

const palette = [
  ["#17324d", "#4f8fb8"],
  ["#4b244a", "#b96aa4"],
  ["#263b54", "#d28d52"],
  ["#303b35", "#8da77b"],
];

const getInitials = (name = "Organization") => name
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => part[0].toUpperCase())
  .join("") || "OR";

const InternshipLogo = ({ organizationName = "Organization", size = "default" }) => {
  const name = organizationName.trim() || "Organization";
  const index = [...name].reduce((sum, character) => sum + character.charCodeAt(0), 0) % palette.length;
  const [background, accent] = palette[index];

  return <div className={`internship-logo internship-logo-${size}`} style={{ "--logo-bg": background, "--logo-accent": accent }} aria-label={`${name} logo`} title={name}>
    <span className="internship-logo-mark"><FaMicrochip aria-hidden="true" /></span>
    <span className="internship-logo-wordmark">{name}</span>
    <span className="internship-logo-fallback" aria-hidden="true">{getInitials(name)}</span>
  </div>;
};

export default InternshipLogo;
