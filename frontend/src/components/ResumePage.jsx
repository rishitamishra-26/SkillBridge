import { useEffect, useState } from "react";

const ResumePage = ({ apiUrl, authHeaders }) => {
  const [resume, setResume] = useState(null);
  const [state, setState] = useState({ loading: true, error: "" });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  const loadResume = async () => {
    setState({ loading: true, error: "" });
    try {
      const response = await fetch(`${apiUrl}/students/resume`, { headers: authHeaders() });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load resume");
      setResume(data); setDraft({ profile: { ...data.profile }, projects: data.projects || [], internships: data.internships || [] }); setState({ loading: false, error: "" });
    } catch (error) { setState({ loading: false, error: error.message }); }
  };

  useEffect(() => { let cancelled = false; fetch(`${apiUrl}/students/resume`, { headers: authHeaders() }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to load resume"); if (!cancelled) { setResume(data); setDraft({ profile: { ...data.profile }, projects: data.projects || [], internships: data.internships || [] }); setState({ loading: false, error: "" }); } }).catch((error) => { if (!cancelled) setState({ loading: false, error: error.message }); }); return () => { cancelled = true; }; }, [apiUrl, authHeaders]);

  if (state.loading) return <div className="resume-page"><div className="loading-block wide" /></div>;
  if (state.error) return <div className="resume-page"><section className="dashboard-state"><h2>Resume unavailable</h2><p>{state.error}</p></section></div>;
  const display = draft || resume; const profile = display.profile || {}; const education = resume.education?.[0]; const categories = resume.skillCategories || {};
  const updateProfile = (field, value) => setDraft((current) => ({ ...current, profile: { ...current.profile, [field]: value } }));
  const updateItem = (type, index, value) => setDraft((current) => ({ ...current, [type]: current[type].map((item, itemIndex) => itemIndex === index ? { ...item, generatedBullets: value } : item) }));
  const editable = (value, onChange, className = "resume-editable") => editing ? <textarea className={className} value={value || ""} onChange={(event) => onChange(event.target.value)} /> : <span>{value}</span>;
  const contact = [profile.phone, [profile.city, profile.state, profile.country].filter(Boolean).join(", "), profile.email, profile.linkedin, profile.github || profile.portfolio].filter(Boolean);
  const linkLabel = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const editBullets = (type, item, index) => <ul>{(item.generatedBullets || []).map((bullet, bulletIndex) => <li key={bulletIndex}>{editing ? <textarea className="resume-editable" value={bullet} onChange={(event) => { const bullets = [...item.generatedBullets]; bullets[bulletIndex] = event.target.value; updateItem(type, index, bullets); }} /> : bullet}</li>)}</ul>;

  return <div className="resume-page"><div className="resume-header"><div><p className="small-label">CAREER / RESUME</p><h1>ATS Resume</h1><p>Generated automatically from your verified SkillBridge profile.</p></div><div className="resume-actions"><span>Version {resume.version || 1}</span><small>Updated {resume.updatedAt ? new Date(resume.updatedAt).toLocaleDateString() : "Today"}</small><button className="outline-btn" onClick={() => window.print()}>Download PDF</button><button className="solid-btn" onClick={() => { if (editing) setResume((current) => ({ ...current, profile: draft.profile, projects: draft.projects, internships: draft.internships })); setEditing(!editing); }}>{editing ? "Save Wording" : "Edit Wording"}</button><button className="outline-btn" onClick={loadResume}>Regenerate</button></div></div><article className="resume-sheet"><header className="resume-identity"><h2>{profile.name || "Student"}</h2>{editing ? <input className="resume-edit-input" value={profile.headline || profile.targetRole || ""} onChange={(event) => updateProfile("headline", event.target.value)} /> : <p className="resume-headline">{profile.headline || profile.targetRole || ""}</p>}<p className="resume-contact">{contact.map((item, index) => <span key={`${item}-${index}`}>{/^https?:\/\//.test(item) ? <a href={item} target="_blank" rel="noreferrer">{linkLabel(item)}</a> : item}</span>)}</p></header>{profile.objective && <section><h3>OBJECTIVE</h3>{editable(profile.objective, (value) => updateProfile("objective", value), "resume-editable resume-objective")}</section>}{education && <section><h3>EDUCATION</h3><p className="resume-strong">{[education.branch, education.college, education.yearSemester].filter(Boolean).join(" | ")}</p></section>}{display.internships?.length > 0 && <section><h3>INTERNSHIP / EXPERIENCE</h3>{display.internships.map((item, index) => <div className="resume-entry" key={item._id || item.title}><p className="resume-strong">{[item.issuer, item.title].filter(Boolean).join(" | ")}</p>{editBullets("internships", item, index)}</div>)}</section>}{Object.keys(categories).length > 0 && <section><h3>SKILLS</h3><div className="resume-skills">{Object.entries(categories).map(([category, skills]) => <p key={category}><strong>{category}:</strong> {skills.join(", ")}</p>)}</div></section>}{resume.certifications?.length > 0 && <section><h3>CERTIFICATIONS</h3>{resume.certifications.map((item) => <p className="resume-entry resume-strong" key={item._id || item.title}>{item.credentialUrl ? <a href={item.credentialUrl} target="_blank" rel="noreferrer">{item.title}</a> : item.title}{[item.issuer, item.year].filter(Boolean).map((part) => ` | ${part}`)}</p>)}</section>}{display.projects?.length > 0 && <section><h3>PROJECTS</h3>{display.projects.map((item, index) => <div className="resume-entry" key={item._id || item.title}><p className="resume-strong">{item.title}{item.technologyLine ? ` | ${item.technologyLine}` : ""}</p>{editBullets("projects", item, index)}{item.githubUrl && <p className="resume-url">GitHub: <a href={item.githubUrl} target="_blank" rel="noreferrer">{linkLabel(item.githubUrl)}</a></p>}{item.liveUrl && <p className="resume-url">Project: <a href={item.liveUrl} target="_blank" rel="noreferrer">{linkLabel(item.liveUrl)}</a></p>}</div>)}</section>}</article></div>;
};

export default ResumePage;
