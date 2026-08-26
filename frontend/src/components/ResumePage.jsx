import { useEffect, useState } from "react";

const ResumePage = ({ apiUrl, authHeaders }) => {
  const [resume, setResume] = useState(null);
  const [state, setState] = useState({ loading: true, error: "" });

  useEffect(() => {
    let cancelled = false;
    fetch(`${apiUrl}/students/resume`, { headers: authHeaders() })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load resume");
        if (!cancelled) { setResume(data); setState({ loading: false, error: "" }); }
      })
      .catch((error) => { if (!cancelled) setState({ loading: false, error: error.message }); });
    return () => { cancelled = true; };
  }, [apiUrl, authHeaders]);

  if (state.loading) return <div className="resume-page"><div className="loading-block wide" /></div>;
  if (state.error) return <div className="resume-page"><section className="dashboard-state"><h2>Resume unavailable</h2><p>{state.error}</p></section></div>;
  const profile = resume?.profile || {};
  return <div className="resume-page"><div className="resume-header"><div><p className="small-label">CAREER TOOLS</p><h1>Structured Resume</h1><p>Generated from your saved profile and verified evidence.</p></div><span>Version {resume?.version || 1}</span></div><section className="resume-sheet"><header><h2>{profile.name || "Student"}</h2><p>{profile.headline || profile.targetRole || "SkillBridge learner"}</p><p>{[profile.city, profile.state, profile.country].filter(Boolean).join(", ")}</p></header>{profile.bio && <section><h3>Professional Summary</h3><p>{profile.bio}</p></section>}<section><h3>Verified Skills</h3>{resume?.verifiedSkills?.length ? <div className="resume-tags">{resume.verifiedSkills.map((skill) => <span key={skill.skillName}>{skill.skillName} · {skill.level}%</span>)}</div> : <p className="no-data">No verified skills yet.</p>}</section><section><h3>Verified Experience</h3>{resume?.internships?.length ? resume.internships.map((item) => <div className="resume-item" key={item._id || item.title}><strong>{item.title}</strong><span>{item.skillName}</span><p>{item.description}</p></div>) : <p className="no-data">No verified experience yet.</p>}</section><section><h3>Verified Projects & Credentials</h3>{[...(resume?.projects || []), ...(resume?.certifications || []), ...(resume?.achievements || [])].length ? [...(resume.projects || []), ...(resume.certifications || []), ...(resume.achievements || [])].map((item) => <div className="resume-item" key={item._id || item.title}><strong>{item.title || item.name}</strong><p>{item.description || item.verificationMessage || "Verified evidence"}</p></div>) : <p className="no-data">No verified projects or credentials yet.</p>}</section></section></div>;
};

export default ResumePage;
