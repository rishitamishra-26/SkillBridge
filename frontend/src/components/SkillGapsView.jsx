import { useState } from "react";
import {
  FaChartBar,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaTimes,
} from "react-icons/fa";
import SkillIcon from "./SkillIcon";
const getSkillIcon = (skill = "") => <SkillIcon skillName={skill} />;
const getSummaryIcon = (label) =>
  label === "Total Gaps" ? (
    <FaChartBar aria-hidden="true" />
  ) : label === "High Priority" ? (
    <FaExclamationTriangle aria-hidden="true" />
  ) : label === "In Progress" ? (
    <FaClock aria-hidden="true" />
  ) : label === "Resolved" ? (
    <FaCheckCircle aria-hidden="true" />
  ) : null;

const getCategory = (skill = "") => {
  if (
    /react|html|css|frontend|web|javascript|typescript/.test(
      skill.toLowerCase(),
    )
  )
    return "Frontend";
  if (/java|spring|node|backend|api|server/.test(skill.toLowerCase()))
    return "Backend";
  if (
    /sql|data|python|machine|analytics|dsa|algorithm/.test(skill.toLowerCase())
  )
    return "Data";
  return "Other";
};

const getPriority = (opportunities) =>
  opportunities.length >= 2
    ? "High"
    : opportunities.length === 1
      ? "Medium"
      : "Low";
const getCurrentLevel = (skill, profileSkills) =>
  profileSkills.find(
    (item) => item.skillName?.toLowerCase() === skill.toLowerCase(),
  )?.level || 0;
const getTargetLevel = (skill) =>
  /advanced|senior|expert/i.test(skill) ? "Advanced" : "Intermediate";
const getDescription = (skill, opportunities) =>
  opportunities.length
    ? `${skill} appears in ${opportunities.length} opportunity requirement${opportunities.length > 1 ? "s" : ""}, but it is not currently verified in your profile.`
    : `${skill} is currently missing or insufficiently verified in your profile.`;

const GapCard = ({ gap, onSelect }) => (
  <button
    type="button"
    className="skill-gap-card"
    onClick={() => onSelect(gap)}
  >
    <span className="skill-gap-icon">{getSkillIcon(gap.skill)}</span>
    <div className="skill-gap-main">
      <div className="skill-gap-title">
        <h2>{gap.skill}</h2>
        <span className={`gap-priority ${gap.priority.toLowerCase()}`}>
          {gap.priority} priority
        </span>
      </div>
      <p>{gap.description}</p>
      <div className="skill-gap-levels">
        <span>
          Current:{" "}
          <strong>
            {gap.currentLevel ? `${gap.currentLevel}%` : "Not verified"}
          </strong>
        </span>
        <span>
          Target: <strong>{gap.targetLevel}</strong>
        </span>
      </div>
    </div>
    <div className="skill-gap-impact">
      <div className="gap-opportunity-count">
        <strong>{gap.opportunities.length}</strong>
        <span>opportunit{gap.opportunities.length === 1 ? "y" : "ies"}</span>
      </div>
      <span className="skill-gap-arrow">→</span>
    </div>
  </button>
);

const GapDrawer = ({ gap, onClose, onNavigate }) => (
  <div className="skill-gap-drawer-backdrop" onClick={onClose}>
    <aside
      className="skill-gap-drawer"
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className="skill-gap-close"
        onClick={onClose}
        aria-label="Close skill gap details"
      >
        <FaTimes aria-hidden="true" />
      </button>
      <div className="skill-gap-drawer-heading">
        <span className="skill-gap-icon large">{getSkillIcon(gap.skill)}</span>
        <div>
          <h2>{gap.skill}</h2>
          <span className={`gap-priority ${gap.priority.toLowerCase()}`}>
            {gap.priority} priority
          </span>
          <p>
            Required by {gap.opportunities.length} opportunit
            {gap.opportunities.length === 1 ? "y" : "ies"}
          </p>
        </div>
      </div>
      <div className="skill-gap-tabs">
        <button className="active" type="button">
          Overview
        </button>
        <button type="button" onClick={() => onNavigate("matching")}>
          Opportunities
        </button>
        <button type="button" onClick={() => onNavigate("dashboard", gap.skill)}>
          Evidence
        </button>
        <button type="button">Why Gap?</button>
      </div>
      <section className="gap-drawer-section">
        <p className="small-label">SKILL OVERVIEW</p>
        <div className="gap-level-grid">
          <div>
            <span>Current level</span>
            <strong>
              {gap.currentLevel ? `${gap.currentLevel}%` : "Not verified"}
            </strong>
            <i>
              <em style={{ width: `${gap.currentLevel}%` }} />
            </i>
          </div>
          <div>
            <span>Recommended level</span>
            <strong>{gap.targetLevel}</strong>
            <i>
              <em style={{ width: "75%" }} />
            </i>
          </div>
        </div>
      </section>
      <section className="gap-drawer-section">
        <p className="small-label">WHY IS THIS A GAP?</p>
        <h3>Profile evidence</h3>
        <ul className="gap-reason-list">
          <li className={gap.currentLevel ? "positive" : "negative"}>
            {gap.currentLevel
              ? "✓ Skill found in your profile"
              : "✕ Skill is currently missing or insufficiently verified"}
          </li>
          <li className={gap.hasRelatedEvidence ? "positive" : "negative"}>
            {gap.hasRelatedEvidence
              ? "✓ Related evidence detected"
              : "✕ No verified evidence currently supports this skill"}
          </li>
          <li className="negative">
            ✕ Matched opportunities require this skill
          </li>
        </ul>
      </section>
      <section className="gap-drawer-section">
        <div className="gap-section-heading">
          <div>
            <p className="small-label">IMPACT ON OPPORTUNITIES</p>
            <h3>
              {gap.opportunities.length
                ? "Affected opportunities"
                : "No affected opportunities"}
            </h3>
          </div>
          {gap.opportunities.length > 0 && (
            <button
              className="text-btn"
              type="button"
              onClick={() => onNavigate("matching")}
            >
              View all {gap.opportunities.length} →
            </button>
          )}
        </div>
        {gap.opportunities.length ? (
          <div className="gap-opportunity-list">
            {gap.opportunities.map((opportunity) => (
              <div className="gap-opportunity-row" key={opportunity.company}>
                <div>
                  <strong>{opportunity.company}</strong>
                  <span>{opportunity.role}</span>
                </div>
                <b>{opportunity.match}%</b>
              </div>
            ))}
          </div>
        ) : (
          <p className="gap-empty-copy">
            Your current opportunity set does not require this skill.
          </p>
        )}
      </section>
      <section className="gap-drawer-section verification-readiness">
        <p className="small-label">VERIFICATION READINESS</p>
        <div className="gap-section-heading">
          <h3>Evidence strength</h3>
          <span className={gap.hasRelatedEvidence ? "readiness-medium" : "readiness-low"}>
            {gap.hasRelatedEvidence ? "MEDIUM" : "LOW"}
          </span>
        </div>
        <ul className="gap-reason-list">
          <li className="positive">✓ Skill appears in profile</li>
          <li className={gap.hasRelatedEvidence ? "positive" : "negative"}>
            {gap.hasRelatedEvidence ? "✓ Relevant projects detected" : "✕ No relevant evidence detected"}
          </li>
          <li className="negative">✕ No verified evidence submitted</li>
        </ul>
        <p className="small-label recommended-evidence-label">RECOMMENDED EVIDENCE</p>
        <div className="evidence-options"><span>GitHub Repository</span><span>Live Project</span><span>Certificate</span><span>Internship Evidence</span></div>
      </section>
      <div className="gap-drawer-actions">
        <button
          className="primary-btn"
          type="button"
          onClick={() => onNavigate("dashboard", gap.skill)}
        >
          Add Evidence &amp; Verify
        </button>
        <button
          className="outline-btn"
          type="button"
          onClick={() => onNavigate("dashboard", gap.skill)}
        >
          I Already Know This
        </button>
        <button
          className="text-btn"
          type="button"
          onClick={() => onNavigate("dashboard")}
        >
          Add evidence and get your skill verified →
        </button>
      </div>
    </aside>
  </div>
);

const SkillGaps = ({
  opportunities,
  profileSkills,
  profileReadiness,
  onNavigate,
}) => {
  const [filter, setFilter] = useState("All");
  const [selectedGap, setSelectedGap] = useState(null);
  const [sort, setSort] = useState("impact");
  const gaps = [
    ...new Set(
      opportunities.flatMap((opportunity) => opportunity.missing || []),
    ),
  ].map((skill) => {
    const affected = opportunities.filter((opportunity) =>
      opportunity.missing?.includes(skill),
    );
    const currentLevel = getCurrentLevel(skill, profileSkills);
    return {
      skill,
      opportunities: affected,
      currentLevel,
      targetLevel: getTargetLevel(skill),
      priority: getPriority(affected),
      category: getCategory(skill),
      description: getDescription(skill, affected),
      hasRelatedEvidence:
        profileSkills.find(
          (item) => item.skillName?.toLowerCase() === skill.toLowerCase(),
        )?.evidence?.length > 0,
    };
  });
  const filtered = gaps
    .filter(
      (gap) =>
        filter === "All" ||
        gap.priority === filter.replace(" Priority", "") ||
        gap.category === filter ||
        (filter === "In Progress" && gap.currentLevel > 0),
    )
    .sort((left, right) =>
      sort === "name"
        ? left.skill.localeCompare(right.skill)
        : right.opportunities.length - left.opportunities.length,
    );
  const highPriority = gaps.filter((gap) => gap.priority === "High").length;
  const inProgress = gaps.filter((gap) => gap.currentLevel > 0).length;
  const resolved = gaps.filter((gap) => gap.currentLevel >= 100).length;
  return (
    <div className="skill-gaps-page">
      <div className="skill-gaps-hero">
        <div>
          <p className="small-label">SKILL DEVELOPMENT</p>
          <h1>Your Skill Gaps</h1>
          <p>Bridge the gaps and unlock better opportunities.</p>
        </div>
        <div className="skill-gaps-hero-art" aria-hidden="true">
          <span>↗</span>
          <i />
          <b />
          <em />
        </div>
      </div>
      <div className="skill-gap-summary">
        {[
          ["Total Gaps", gaps.length, "◌"],
          ["High Priority", highPriority, "!"],
          ["In Progress", inProgress, "↗"],
          ["Resolved", resolved, "✓"],
          ["Profile Readiness", `${profileReadiness}%`, "◒"],
        ].map(([label, value, icon]) => (
          <div
            key={label}
            className={`gap-summary-card ${label.toLowerCase().replace(" ", "-")}`}
          >
            <span>{getSummaryIcon(label) || icon}</span>
            <div>
              <small>{label}</small>
              <strong>{value}</strong>
              {label === "Profile Readiness" && (
                <i>
                  <em style={{ width: `${profileReadiness}%` }} />
                </i>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="skill-gap-toolbar">
        <div className="skill-gap-filters">
          {[
            "All",
            "High Priority",
            "In Progress",
            "Frontend",
            "Backend",
            "Data",
          ].map((item) => (
            <button
              type="button"
              className={filter === item ? "active" : ""}
              onClick={() => setFilter(item)}
              key={item}
            >
              {item}
            </button>
          ))}
        </div>
        <label>
          Sort by{" "}
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="impact">Highest Impact</option>
            <option value="name">Skill Name</option>
          </select>
        </label>
      </div>
      <div className="skill-gap-list">
        {filtered.length ? (
          filtered.map((gap) => (
            <GapCard gap={gap} onSelect={setSelectedGap} key={gap.skill} />
          ))
        ) : (
          <div className="skill-gap-empty">
            <strong>No skill gaps found</strong>
            <p>Your current profile has no gaps matching this filter.</p>
          </div>
        )}
      </div>
      <div className="skill-gap-banner">
        <div>
          <p className="small-label">KEEP BUILDING</p>
          <h2>
            Close your skill gaps to increase your profile readiness and get
            matched with better opportunities.
          </h2>
        </div>
        <button className="primary-btn" type="button" onClick={() => onNavigate("dashboard")}>Verify More Skills →</button>
      </div>
      {selectedGap && (
        <GapDrawer
          gap={selectedGap}
          onClose={() => setSelectedGap(null)}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
};

export default SkillGaps;
