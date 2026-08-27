import InternshipLogo from "./InternshipLogo";
import SkillIcon from "./SkillIcon";
import SkillChip from "./SkillChip";

const getMatchStatus = (score) =>
  score >= 70 ? "High Match" : score >= 40 ? "Medium Match" : "Low Match";
const getLocation = (opportunity) => opportunity.location || opportunity.locations?.join(", ");
const getDuration = (opportunity) => opportunity.duration || opportunity.period;
const getType = (opportunity) => opportunity.type || opportunity.opportunityType;

const getDescription = (opportunity) => {
  if (opportunity.description || opportunity.details)
    return opportunity.description || opportunity.details;
  const skills = opportunity.requiredSkills?.length
    ? opportunity.requiredSkills.join(", ")
    : "the listed requirements";
  const role = opportunity.role || "this opportunity";
  return `${role} offers practical experience aligned with ${skills}. Review the requirements and compare them with your verified profile before deciding your next step.`;
};

const getIcon = (opportunity) => {
  if (opportunity.logoUrl || opportunity.logo)
    return { image: opportunity.logoUrl || opportunity.logo };
  const value =
    `${opportunity.role || ""} ${(opportunity.requiredSkills || []).join(" ")}`.toLowerCase();
  if (/python/.test(value)) return { symbol: "Py" };
  if (/java/.test(value)) return { symbol: "Ja" };
  if (/data|sql|analyst|database/.test(value)) return { symbol: "▥" };
  if (/react|frontend|web|html|css|javascript/.test(value))
    return { symbol: "<>" };
  if (/cloud|devops/.test(value)) return { symbol: "☁" };
  return {
    symbol: (opportunity.company || "Opportunity")
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
  };
};

const MatchRing = ({ score }) => (
  <div
    className="opportunity-match-ring"
    style={{ "--match-angle": `${Math.max(0, Math.min(score, 100)) * 3.6}deg` }}
  >
    <strong>{score}%</strong>
    <span>match</span>
  </div>
);

const WhyMatch = ({ opportunity }) => (
  <div className="opportunity-why">
    <strong>Why this match?</strong>
    {opportunity.skills?.length ? (
      <p>
        Matches your verified {opportunity.skills.join(", ")} skill
        {opportunity.skills.length > 1 ? "s" : ""}.
      </p>
    ) : (
      <p>
        Your profile currently has insufficient verified skills to establish a
        strong match for this opportunity.
      </p>
    )}
    {opportunity.missing?.length > 0 && (
      <small>
        {opportunity.missing.length} skill gap
        {opportunity.missing.length > 1 ? "s" : ""} to work on
      </small>
    )}
  </div>
);

const OpportunityIcon = ({ opportunity }) => {
  const icon = getIcon(opportunity);
  return (
    <div className="opportunity-company-icon">
      {icon.image ? (
        <img src={icon.image} alt="" />
      ) : (
        <InternshipLogo organizationName={opportunity.company} size="compact" />
      )}
    </div>
  );
};

export const OpportunityCard = ({ opportunity, onView }) => (
  <article className="opportunity-card">
    <div className="opportunity-card-top">
      <div className="opportunity-title-block">
        <OpportunityIcon opportunity={opportunity} />
        <div>
          <span className="opportunity-company">{opportunity.company}</span>
          <h2>{opportunity.role}</h2>
        </div>
      </div>
      <MatchRing score={opportunity.match || 0} />
    </div>
    <div className="opportunity-meta">{[getLocation(opportunity), getDuration(opportunity), getType(opportunity)].filter(Boolean).map((value) => <span key={value}>{value}</span>)}</div>
    <p className="opportunity-description">{getDescription(opportunity)}</p>
    <div className="opportunity-match-line">
      <strong>{getMatchStatus(opportunity.match || 0)}</strong>
      <span>{opportunity.missing?.length || 0} skill gaps</span>
    </div>
    <div className="opportunity-skills">
      {opportunity.requiredSkills?.map((skill) => (
        <SkillChip key={skill} skillName={skill} status={opportunity.missing?.includes(skill) ? "missing" : "verified"} />
      ))}
    </div>
    <WhyMatch opportunity={opportunity} />
    <button
      className="primary-btn opportunity-view-button"
      type="button"
      onClick={() => onView(opportunity)}
    >
      View Opportunity →
    </button>
  </article>
);

const Metadata = ({ opportunity }) => (
  <div className="opportunity-detail-metadata">
    {[
      ["Opportunity type", opportunity.type || opportunity.opportunityType],
      ["Duration", opportunity.duration || opportunity.period],
      ["Location", opportunity.location || opportunity.locations?.join(", ")],
      ["Stipend", opportunity.stipend],
      ["Start date", opportunity.startDate],
    ]
      .filter(([, value]) => value)
      .map(([label, value]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
  </div>
);

const OpportunityDetails = ({ opportunity, onBack, onNavigate }) => {
  const responsibilities =
    opportunity.responsibilities ||
    opportunity.tasks ||
    opportunity.requirements;
  return (
    <section className="opportunity-details-page">
      <button
        className="text-btn opportunity-back-button"
        type="button"
        onClick={onBack}
      >
        ← Back to Opportunities
      </button>
      <div className="opportunity-detail-header">
        <div className="opportunity-detail-title">
          <OpportunityIcon opportunity={opportunity} />
          <div>
            <span className="opportunity-company">{opportunity.company}</span>
            <h1>{opportunity.role}</h1>
            <div className="opportunity-meta">{[getLocation(opportunity), getDuration(opportunity), getType(opportunity)].filter(Boolean).map((value) => <span key={value}>{value}</span>)}</div>
          </div>
        </div>
        <div className="opportunity-detail-score">
          <MatchRing score={opportunity.match || 0} />
          <strong>{getMatchStatus(opportunity.match || 0)}</strong>
        </div>
      </div>
      <div className="opportunity-detail-grid">
        <main>
          <section className="opportunity-detail-panel">
            <p className="small-label">ABOUT THIS OPPORTUNITY</p>
            <h2>About this opportunity</h2>
            <p>{getDescription(opportunity)}</p>
            <Metadata opportunity={opportunity} />
            {responsibilities?.length ? (
              <div className="opportunity-responsibilities">
                <h3>What you'll do</h3>
                <ul>
                  {(Array.isArray(responsibilities)
                    ? responsibilities
                    : [responsibilities]
                  ).map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
          <section className="opportunity-detail-panel">
            <p className="small-label">REQUIREMENTS</p>
            <h2>Required skills</h2>
            {opportunity.requiredSkills?.length ? (
              <div className="opportunity-skills detail-skills">
                {opportunity.requiredSkills.map((skill) => (
                  <SkillChip key={skill} skillName={skill} status={opportunity.missing?.includes(skill) ? "missing" : "verified"} />
                ))}
              </div>
            ) : (
              <p>Required skills were not provided.</p>
            )}
          </section>
        </main>
        <aside>
          <section className="opportunity-detail-panel your-match-panel">
            <p className="small-label">YOUR MATCH</p>
            <h2>{opportunity.match || 0}% match</h2>
            <strong className="opportunity-match-status">
              {getMatchStatus(opportunity.match || 0)}
            </strong>
            {opportunity.skills?.length ? (
              <p>
                Matches your verified {opportunity.skills.join(", ")} skill
                {opportunity.skills.length > 1 ? "s" : ""}.
              </p>
            ) : (
              <p>
                Your profile currently has insufficient verified skills to
                establish a strong match for this opportunity.
              </p>
            )}
          </section>
          <section className="opportunity-detail-panel">
            <p className="small-label">SKILL GAPS FOUND</p>
            <h2>{opportunity.missing?.length || 0} gaps</h2>
            {opportunity.missing?.length ? (
              <ul className="opportunity-gap-list">
                {opportunity.missing.map((skill) => (
                  <li key={skill} className="opportunity-gap-item" onClick={() => onNavigate("dashboard", skill)}>
                    <span className="gap-warning" aria-hidden="true">!</span>
                    <SkillIcon skillName={skill} warning />
                    <span>{skill}</span>
                    <small>Skill Gap</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                No missing required skills based on current verified profile
                data.
              </p>
            )}
            {opportunity.missing?.length > 0 && <button className="primary-btn opportunity-gap-cta" type="button" onClick={() => onNavigate("dashboard", opportunity.missing[0])}>Add Evidence &amp; Verify</button>}
          </section>
        </aside>
      </div>
    </section>
  );
};

const Opportunities = ({
  opportunities,
  onSelectOpportunity,
  selectedOpportunity,
  onBack,
  onNavigate,
}) => (
  <div className="opportunities-page">
    <div className="opportunities-page-heading">
      <div>
        <p className="small-label">EXPLAINABLE MATCHING</p>
        <h1>
          {selectedOpportunity
            ? "Opportunity details"
            : "Opportunities matched to you"}
        </h1>
        <p>
          {selectedOpportunity
            ? "Review the requirements and understand how your verified profile fits."
            : "Explore internships and opportunities ranked by your verified skills."}
        </p>
      </div>
      {selectedOpportunity ? null : (
        <span className="opportunity-count">
          {opportunities.length} opportunities
        </span>
      )}
    </div>
    {selectedOpportunity ? (
      <OpportunityDetails opportunity={selectedOpportunity} onBack={onBack} onNavigate={onNavigate} />
    ) : (
      <div className="opportunities-list">
        {opportunities.map((opportunity) => (
          <OpportunityCard
            key={`${opportunity.company}-${opportunity.role}`}
            opportunity={opportunity}
            onView={onSelectOpportunity}
          />
        ))}
      </div>
    )}
  </div>
);

export default Opportunities;
