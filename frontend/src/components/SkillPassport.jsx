import { useMemo } from "react";
import ProjectBackgroundAnimation from "./ProjectBackgroundAnimation";
import SkillIcon from "./SkillIcon";
import { expandSkillRecords, formatSkillName } from "../utils/skillUtils";

const getInitials = (name = "Student") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
const formatDate = (date) =>
  date
    ? new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(date))
    : "Date not available";
const getLevel = (skill) =>
  skill.evidence?.length
    ? Math.round(
        (skill.evidence.filter((item) => item.status === "verified").length /
          skill.evidence.length) *
          100,
      )
    : 0;
const getCategory = (name = "") =>
  /java|python|javascript|typescript|c\+\+|ruby|programming/i.test(name)
    ? "Programming"
    : /dsa|algorithm|problem/i.test(name)
      ? "DSA & Problem Solving"
      : /react|html|css|web|frontend/i.test(name)
        ? "Web Development"
        : /team|communication|leadership/i.test(name)
          ? "Teamwork & Communication"
          : "Other Skills";

const SkillPassport = ({
  authUser,
  student,
  matches,
  profileCompletion,
  internshipReadiness,
  onAddEvidence,
  onNavigate,
  selectedSkill,
  onSelectSkill,
  onSelectEvidence,
  onSelectMatch,
}) => {
  const skills = expandSkillRecords(student?.skills || []);
  const evidence = skills.flatMap((skill) =>
    (skill.evidence || []).map((item) => ({
      ...item,
      skillName: skill.skillName,
    })),
  );
  const verifiedEvidence = evidence.filter(
    (item) => item.status === "verified",
  );
  const score = evidence.length
    ? Math.round((verifiedEvidence.length / evidence.length) * 100)
    : 0;
  const verifiedSkills = skills.filter((skill) => getLevel(skill) > 0).length;
  const categories = useMemo(
    () =>
      skills.reduce((result, skill) => {
        const category = skill.category || getCategory(skill.skillName);
        result[category] = [...(result[category] || []), skill];
        return result;
      }, {}),
    [skills],
  );
  const recentEvidence = [...evidence]
    .sort(
      (left, right) =>
        new Date(right.updatedAt || right.createdAt || 0) -
        new Date(left.updatedAt || left.createdAt || 0),
    )
    .slice(0, 6);
  const activityDates = new Set(
    evidence
      .filter((item) => item.updatedAt || item.createdAt)
      .map((item) =>
        new Date(item.updatedAt || item.createdAt).toISOString().slice(0, 10),
      ),
  );
  const counts = {
    projects: evidence.filter((item) => item.type === "project").length,
    certificates: evidence.filter((item) => item.type === "certificate").length,
    competitions: evidence.filter((item) => item.type === "competition").length,
    internships: evidence.filter((item) => item.type === "internship").length,
    courses: evidence.filter((item) => item.type === "coursework").length,
  };
  const recommendations = [
    !counts.projects && [
      "Add a project",
      "Showcase practical work that proves your skills.",
    ],
    !counts.certificates && [
      "Earn a certificate",
      "Add learning proof to strengthen your passport.",
    ],
    !counts.competitions && [
      "Add a competition",
      "Share challenges and achievements.",
    ],
    !counts.internships && [
      "Explore opportunities",
      "Find internships and teams that fit your skills.",
    ],
  ]
    .filter(Boolean)
    .slice(0, 3);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return date;
  });

  return (
    <div className="passport-page">
      <div className="passport-page-header">
        <div>
          <p className="small-label">VERIFIABLE SKILL PASSPORT</p>
          <h1>Skill Passport</h1>
          <p>
            Your verified skills, evidence and career readiness in one place.
          </p>
        </div>
        <button className="primary-btn" onClick={onAddEvidence}>
          + Add Evidence
        </button>
      </div>
      <div className="passport-stat-strip">
        <div>
          <span>Skill Passport Score</span>
          <strong>{score}/100</strong>
          <small>
            {score
              ? "Based on verified evidence"
              : "Start building your passport"}
          </small>
        </div>
        <div>
          <span>Verified Skills</span>
          <strong>{verifiedSkills}</strong>
          <small>of {skills.length} skills with proof</small>
        </div>
        <div>
          <span>Verified Evidence</span>
          <strong>{verifiedEvidence.length}</strong>
          <small>
            {evidence.length
              ? `of ${evidence.length} submitted`
              : "No evidence yet"}
          </small>
        </div>
        <div>
          <span>Profile Completion</span>
          <strong>{profileCompletion}%</strong>
          <small>Core details completed</small>
        </div>
        <div>
          <span>Internship Readiness</span>
          <strong>{internshipReadiness}%</strong>
          <small>Based on current matches</small>
        </div>
      </div>
      <div className="passport-three-column">
        <aside className="passport-sidebar">
          <div className="passport-identity">
            <div className="big-avatar">
              {student?.photoUrl ? (
                <img src={student.photoUrl} alt="" />
              ) : (
                getInitials(student?.name || authUser?.name)
              )}
            </div>
            <h2>{student?.name || authUser?.name || "Student"}</h2>
            <p>{student?.branch || "Add your department"}</p>
            <p>{student?.college || "Add your college"}</p>
            <p>{student?.yearSemester || "Add your current year"}</p>
            <div className="verified-badge">
              {verifiedEvidence.length
                ? "✓ Evidence in progress"
                : "○ No verified evidence yet"}
            </div>
          </div>
          <div className="passport-score-ring">
            <span>Passport score</span>
            <strong>{score}%</strong>
            <div className="progress">
              <div style={{ width: `${score}%` }} />
            </div>
            <small>Calculated from stored evidence</small>
          </div>
          <div className="passport-sidebar-links">
            <span>
              Projects <b>{counts.projects}</b>
            </span>
            <span>
              Certificates <b>{counts.certificates}</b>
            </span>
            <span>
              Competitions <b>{counts.competitions}</b>
            </span>
            <span>
              Internships <b>{counts.internships}</b>
            </span>
            <span>
              Courses <b>{counts.courses}</b>
            </span>
          </div>
        </aside>
        <main className="passport-main-column">
          <section className="passport-panel skills-panel">
            <div className="passport-panel-heading">
              <div>
                <p className="small-label">PROVEN SKILLS</p>
                <h2>Top Skills</h2>
              </div>
              <span>
                {skills.length
                  ? "Select a skill for detail"
                  : "No skills added yet"}
              </span>
            </div>
            {skills.length ? (
              <div className="passport-skill-list">
                {[...skills]
                  .sort((left, right) => getLevel(right) - getLevel(left))
                  .map((skill) => {
                    const level = getLevel(skill);
                    const verified =
                      skill.evidence?.filter(
                        (item) => item.status === "verified",
                      ).length || 0;
                    return (
                      <button
                        type="button"
                        className={
                          selectedSkill?._id === skill._id
                            ? "passport-skill-row active"
                            : "passport-skill-row"
                        }
                        key={`${skill._id || skill.id || "skill"}-${skill.skillKey || skill.skillName}`}
                        onClick={() => onSelectSkill(skill)}
                      >
                        <div className="passport-skill-title">
                          <span className="skill-status-dot">
                            {verified ? "✓" : "○"}
                          </span>
                          <SkillIcon skillName={skill.skillName} />
                          <strong>{formatSkillName(skill.skillName)}</strong>
                          <span
                            className={
                              level ? "verified" : "evidence-status pending"
                            }
                          >
                            {level
                              ? `${level}% strength`
                              : "Not enough evidence"}
                          </span>
                          <b>{level}%</b>
                        </div>
                        <div className="passport-level-bar">
                          <i style={{ width: `${level}%` }} />
                        </div>
                        <small>
                          {verified} verified · {skill.evidence?.length || 0}{" "}
                          evidence item(s)
                        </small>
                      </button>
                    );
                  })}
              </div>
            ) : (
              <div className="passport-empty-state">
                <h3>Start building your Skill Passport</h3>
                <p>Add a skill and evidence to see your strengths here.</p>
                <button className="outline-btn" onClick={onAddEvidence}>
                  Add your first skill
                </button>
              </div>
            )}
          </section>
          <section className="passport-panel evidence-build-panel">
            <div className="passport-panel-heading">
              <div>
                <p className="small-label">TRACEABLE PROOF</p>
                <h2>Skill Evidence</h2>
              </div>
              <span>
                {evidence.length
                  ? `${verifiedEvidence.length} verified · ${evidence.length - verifiedEvidence.length} pending`
                  : "No evidence yet"}
              </span>
            </div>
            {recentEvidence.length ? (
              <div className="passport-evidence-list">
                {recentEvidence.map((item) => (
                  <button
                    type="button"
                    className={`passport-evidence-row ${item.type === "project" ? "project-evidence-row" : ""}`}
                    key={item._id || item.title}
                    onClick={() =>
                      onSelectEvidence({
                        skill: skills.find(
                          (skill) => skill.skillName === item.skillName,
                        ),
                        item,
                      })
                    }
                  >
                    {item.type === "project" && <ProjectBackgroundAnimation variant="passport" />}
                    <div className={`passport-evidence-icon ${item.status}`}>
                      <span>{item.status === "verified" ? "✓" : "○"}</span>
                    </div>
                    <div>
                      <div className="passport-evidence-title">
                        <strong>{item.title}</strong>
                        <span
                          className={
                            item.status === "verified"
                              ? "verified"
                              : "evidence-status pending"
                          }
                        >
                          {item.status === "verified" ? "Verified" : "Pending"}
                        </span>
                      </div>
                      <p>
                        {formatSkillName(item.skillName)} · {item.type} ·{" "}
                        {formatDate(item.updatedAt || item.createdAt)}
                      </p>
                    </div>
                    <span className="connection-arrow">View →</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="passport-empty-state">
                <h3>No evidence yet</h3>
                <p>
                  Projects, courses, certificates and other proof will appear
                  here.
                </p>
                <button className="outline-btn" onClick={onAddEvidence}>
                  Add Evidence
                </button>
              </div>
            )}
          </section>
        </main>
        <aside className="passport-right-column">
          <section className="passport-panel readiness-panel">
            <div className="passport-panel-heading">
              <div>
                <p className="small-label">CONSISTENCY</p>
                <h2>Verification streak</h2>
              </div>
              <strong>{activityDates.size} days</strong>
            </div>
            <div className="passport-week-row">
              {days.map((date) => {
                const active = activityDates.has(
                  date.toISOString().slice(0, 10),
                );
                return (
                  <div
                    className={
                      active ? "passport-week-day active" : "passport-week-day"
                    }
                    key={date.toISOString()}
                  >
                    <span>
                      {date
                        .toLocaleDateString(undefined, { weekday: "short" })
                        .slice(0, 1)}
                    </span>
                    <b>{date.getDate()}</b>
                  </div>
                );
              })}
            </div>
            <p className="streak-note">
              {activityDates.size
                ? "Keep adding proof to grow your streak."
                : "Your activity will appear as you add evidence."}
            </p>
          </section>
          <section className="passport-panel">
            <div className="passport-panel-heading">
              <div>
                <p className="small-label">SKILL GRAPH</p>
                <h2>Development</h2>
              </div>
            </div>
            {Object.keys(categories).length ? (
              <div className="passport-graph">
                {Object.entries(categories).map(
                  ([category, categorySkills]) => (
                    <div key={category}>
                      <div className="category-label">
                        <span>{category}</span>
                        <small>
                          {categorySkills.length} skill
                          {categorySkills.length > 1 ? "s" : ""}
                        </small>
                      </div>
                      {categorySkills.map((skill) => (
                        <div
                          className="passport-graph-line"
                          key={skill._id || skill.skillName}
                        >
                          <span>{skill.skillName}</span>
                          <b>{getLevel(skill)}%</b>
                          <i>
                            <em style={{ width: `${getLevel(skill)}%` }} />
                          </i>
                        </div>
                      ))}
                    </div>
                  ),
                )}
              </div>
            ) : (
              <p className="no-data">Not enough evidence to build the graph.</p>
            )}
          </section>
          <section className="passport-panel">
            <div className="passport-panel-heading">
              <div>
                <p className="small-label">NEXT BEST ACTION</p>
                <h2>Recommended</h2>
              </div>
            </div>
            {recommendations.length ? (
              recommendations.map(([title, detail]) => (
                <button
                  className="passport-recommendation"
                  key={title}
                  onClick={onAddEvidence}
                >
                  <strong>{title}</strong>
                  <span>{detail}</span>
                  <b>→</b>
                </button>
              ))
            ) : (
              <p className="no-data">
                Your passport has strong coverage. Explore opportunities next.
              </p>
            )}
          </section>
        </aside>
      </div>
      {matches?.length ? (
        <section className="passport-panel passport-matches-panel">
          <div className="passport-panel-heading">
            <div>
              <p className="small-label">OPPORTUNITY SIGNAL</p>
              <h2>Your Best Matches</h2>
            </div>
            <button className="text-btn" onClick={() => onNavigate("matching")}>
              View all →
            </button>
          </div>
          <div className="passport-match-grid">
            {matches.slice(0, 3).map((match) => (
              <article className="passport-match-card" key={match.company}>
                <div className="passport-match-top">
                  <div>
                    <span>{match.company}</span>
                    <h3>{match.role}</h3>
                  </div>
                  <strong>
                    {match.match}%<small>Match</small>
                  </strong>
                </div>
                <div className="passport-match-skills">
                  {match.skills.map((skill) => (
                    <span key={skill}>✓ {skill} · Verified</span>
                  ))}
                  {match.missing.slice(0, 2).map((skill) => (
                    <span className="missing-reason" key={skill}>
                      ⚠ {skill} · Missing
                    </span>
                  ))}
                </div>
                <button
                  className="outline-btn"
                  onClick={() => onSelectMatch(match)}
                >
                  Why this match?
                </button>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
};

export default SkillPassport;
