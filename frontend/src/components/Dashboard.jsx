import { useMemo } from "react";

const evidenceTypes = ["project", "certificate", "competition", "internship", "coursework"];

const getInitials = (name = "Student") => name
  .split(" ")
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => part[0]?.toUpperCase())
  .join("");

const formatDate = (date) => date ? new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(date)) : "Date not available";

const Dashboard = ({ authUser, profileStudent, backendStatus, onRetry, onNavigate, onEdit }) => {
  const skills = profileStudent?.skills || [];
  const evidence = skills.flatMap((skill) => (skill.evidence || []).map((item) => ({ ...item, skillName: skill.skillName })));
  const verifiedEvidence = evidence.filter((item) => item.status === "verified");
  const verifiedSkills = skills.filter((skill) => (skill.evidence || []).some((item) => item.status === "verified"));
  const verificationRate = evidence.length ? Math.round((verifiedEvidence.length / evidence.length) * 100) : 0;
  const passportScore = evidence.length ? Math.round((verifiedEvidence.length / evidence.length) * 100) : 0;

  const counts = useMemo(() => evidence.reduce((result, item) => {
    if (item.type === "coursework") result.courses += 1;
    else if (evidenceTypes.includes(item.type)) result[`${item.type}s`] += 1;
    return result;
  }, { projects: 0, certificates: 0, competitions: 0, internships: 0, courses: 0 }), [evidence]);

  const recentEvidence = [...verifiedEvidence].sort((left, right) => new Date(right.updatedAt || right.createdAt || 0) - new Date(left.updatedAt || left.createdAt || 0)).slice(0, 5);
  const topSkills = [...skills].sort((left, right) => {
    const score = (skill) => skill.evidence?.length ? Math.round((skill.evidence.filter((item) => item.status === "verified").length / skill.evidence.length) * 100) : 0;
    return score(right) - score(left);
  }).slice(0, 5);
  const skillCategories = skills.reduce((categories, skill) => {
    const name = skill.skillName || "Other";
    const category = /react|html|css|web|frontend|javascript|typescript/i.test(name) ? "Web Development" : /dsa|algorithm|problem/i.test(name) ? "Problem Solving" : /team|communication|leadership/i.test(name) ? "Collaboration" : /java|python|c\+\+|ruby|programming/i.test(name) ? "Programming" : "Other Skills";
    categories[category] = [...(categories[category] || []), skill];
    return categories;
  }, {});

  const activityDays = new Set(evidence.filter((item) => item.updatedAt || item.createdAt).map((item) => new Date(item.updatedAt || item.createdAt).toISOString().slice(0, 10)));
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return date;
  });
  const profileComplete = [profileStudent?.name, profileStudent?.branch, profileStudent?.college, profileStudent?.yearSemester].filter(Boolean).length;
  const recommendations = [
    !counts.projects && { title: "Add a project", detail: "Showcase practical work that proves your skills.", action: "Build your profile" },
    !counts.certificates && { title: "Add a certificate", detail: "Verified credentials strengthen your passport.", action: "Build your profile" },
    skills.some((skill) => !skill.evidence?.some((item) => item.status === "verified")) && { title: "Verify a skill", detail: "Turn submitted evidence into a stronger match.", action: "Review evidence" },
    !profileStudent?.college && { title: "Complete your education", detail: "Add your college so opportunities can find you.", action: "Complete profile" },
  ].filter(Boolean).slice(0, 3);

  if (backendStatus.loading) return <div className="dashboard-loading"><div className="loading-block wide" /><div className="loading-grid">{[1, 2, 3, 4].map((item) => <div className="loading-block" key={item} />)}</div></div>;
  if (backendStatus.error) return <section className="dashboard-state"><span className="state-icon">!</span><h2>We couldn't load your dashboard</h2><p>{backendStatus.error}</p><button className="dashboard-button" onClick={onRetry}>Try again</button></section>;

  return (
    <div className="modern-dashboard">
      <aside className="dashboard-sidebar">
        <div className="profile-panel">
          <div className="profile-avatar">{getInitials(authUser?.name)}</div>
          <h2>{authUser?.name || "Student"}</h2>
          <p>{profileStudent?.branch || "Add your program"}</p>
          <p className="muted">{profileStudent?.college || "Add your college"}</p>
          <span className="profile-status">{authUser?.email ? "Account verified" : "Profile pending"}</span>
          <button className="sidebar-link" onClick={onEdit}>Edit profile <span>↗</span></button>
        </div>
        <div className="sidebar-section">
          <div className="sidebar-section-title"><span>PROFILE SNAPSHOT</span><b>{Math.round((profileComplete / 4) * 100)}%</b></div>
          <div className="snapshot-bar"><i style={{ width: `${(profileComplete / 4) * 100}%` }} /></div>
          <div className="counter-grid">{[["Projects", counts.projects], ["Certificates", counts.certificates], ["Competitions", counts.competitions], ["Internships", counts.internships], ["Courses", counts.courses]].map(([label, value]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
        </div>
        <div className="score-panel"><div className="score-ring" style={{ "--score": `${passportScore * 3.6}deg` }}><strong>{passportScore}</strong><span>/100</span></div><div><span>Skill Passport</span><p>{passportScore ? "Growing with every proof" : "Add evidence to begin"}</p></div></div>
      </aside>

      <section className="dashboard-main">
        <div className="dashboard-welcome"><div><span className="eyebrow">YOUR SKILLBRIDGE OVERVIEW</span><h1>Welcome back, {authUser?.name || "Student"}.</h1><p>{evidence.length ? "Your verified profile is building momentum. Keep adding proof to unlock stronger opportunities." : "Start your passport by adding the skills and evidence you want employers to see."}</p></div><button className="dashboard-button" onClick={onEdit}>+ Add evidence</button></div>

        <div className="dashboard-stat-grid">{[["Verified evidence", verifiedEvidence.length, "proof items", "✓"], ["Verification rate", `${verificationRate}%`, evidence.length ? `${verifiedEvidence.length} of ${evidence.length} verified` : "No evidence yet", "%"], ["Skills verified", verifiedSkills.length, skills.length ? `of ${skills.length} added skills` : "Add your first skill", "✦"], ["Passport score", `${passportScore}/100`, passportScore >= 70 ? "Strong foundation" : "Keep building proof", "◌"]].map(([label, value, detail, icon]) => <div className="dashboard-stat" key={label}><span className="stat-icon">{icon}</span><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></div>)}</div>

        <div className="dashboard-content-grid">
          <section className="dashboard-card evidence-card"><div className="card-heading"><div><span className="eyebrow">RECENT ACTIVITY</span><h2>Recent evidence</h2></div><button className="text-link" onClick={() => onNavigate("passport")}>View all ↗</button></div>{recentEvidence.length ? <div className="evidence-list">{recentEvidence.map((item) => <div className="evidence-item" key={item._id}><span className="evidence-icon">{item.type === "project" ? "⌘" : item.type === "certificate" ? "◇" : "✦"}</span><div><strong>{item.title}</strong><p>{item.skillName} · {formatDate(item.updatedAt || item.createdAt)}</p></div><span className="verified-tag">Verified</span></div>)}</div> : <div className="empty-state"><span>◇</span><h3>No verified evidence yet</h3><p>Add a project, course, or credential to begin building your passport.</p><button className="text-link" onClick={onEdit}>Add your first item ↗</button></div>}</section>

          <section className="dashboard-card streak-card"><div className="card-heading"><div><span className="eyebrow">CONSISTENCY</span><h2>Verification streak</h2></div><span className="streak-number">{activityDays.size}<small> active days</small></span></div><div className="week-row">{weekDays.map((date) => { const key = date.toISOString().slice(0, 10); return <div key={key} className={activityDays.has(key) ? "week-day active" : "week-day"}><span>{date.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 1)}</span><b>{date.getDate()}</b></div>; })}</div><p className="streak-note">{activityDays.size ? "Nice work. Keep your evidence moving forward." : "Your activity will appear here as you add evidence."}</p></section>

          <section className="dashboard-card skill-graph-card"><div className="card-heading"><div><span className="eyebrow">SKILL DEVELOPMENT</span><h2>Skill overview</h2></div><button className="text-link" onClick={() => onNavigate("passport")}>View all ↗</button></div>{Object.keys(skillCategories).length ? <div className="skill-graph">{Object.entries(skillCategories).map(([category, categorySkills]) => <div className="skill-category" key={category}><div className="category-label"><span>{category}</span><small>{categorySkills.length} skill{categorySkills.length > 1 ? "s" : ""}</small></div>{categorySkills.map((skill) => { const level = skill.evidence?.length ? Math.round((skill.evidence.filter((item) => item.status === "verified").length / skill.evidence.length) * 100) : 0; return <div className="skill-line" key={skill._id || skill.skillName}><div><strong>{skill.skillName}</strong><span>{level}%</span></div><div className="skill-bar"><i style={{ width: `${level}%` }} /></div></div>; })}</div>)}</div> : <div className="empty-state"><span>✦</span><h3>Your skill graph is waiting</h3><p>Add skills and evidence to see your strengths grow.</p></div>}</section>

          <section className="dashboard-card top-skills-card"><div className="card-heading"><div><span className="eyebrow">YOUR EDGE</span><h2>Top skills</h2></div><button className="text-link" onClick={() => onNavigate("passport")}>View all ↗</button></div>{topSkills.length ? <div className="top-skills-list">{topSkills.map((skill, index) => { const level = skill.evidence?.length ? Math.round((skill.evidence.filter((item) => item.status === "verified").length / skill.evidence.length) * 100) : 0; return <div className="top-skill" key={skill._id || skill.skillName}><span className="skill-rank">0{index + 1}</span><div><strong>{skill.skillName}</strong><div className="skill-bar"><i style={{ width: `${level}%` }} /></div></div><b>{level}%</b></div>; })}</div> : <div className="empty-state compact"><h3>No skills added yet</h3><p>Skills you add will be ranked here.</p></div>}</section>
        </div>

        <div className="dashboard-bottom-grid"><section className="dashboard-card recommendations-card"><div className="card-heading"><div><span className="eyebrow">PERSONALIZED FOR YOU</span><h2>Recommended next steps</h2></div></div>{recommendations.length ? <div className="recommendation-list">{recommendations.map((item) => <button className="recommendation-item" key={item.title} onClick={onEdit}><span>+</span><div><strong>{item.title}</strong><p>{item.detail}</p></div><b>↗</b></button>)}</div> : <div className="complete-state">Your profile is in great shape. Explore opportunities to put it to work.</div>}</section><section className="pro-tip"><span className="tip-mark">✦</span><span className="eyebrow">PRO TIP</span><h2>Make your proof easy to trust.</h2><p>Specific descriptions and working links help reviewers understand the work behind every skill.</p><button className="text-link" onClick={() => onNavigate("passport")}>Explore your passport ↗</button></section></div>
      </section>
    </div>
  );
};

export default Dashboard;
