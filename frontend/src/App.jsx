import { useEffect, useState } from "react";
import "./App.css";
import { indianInstitutions } from "./data/indianInstitutions";

const emptyForm = {
  name: "",
  branch: "",
  college: "",
  yearSemester: "",
  skills: [{ skillName: "", evidence: [{ type: "project", title: "", description: "", link: "" }] }],
};

const getInitials = (name = "Student") => name
  .split(" ")
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => part[0].toUpperCase())
  .join("");

const normalizeSkillName = (name = "") => name.toLowerCase().replace(/[^a-z0-9]/g, "");

function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [authUser, setAuthUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("skillbridge_user")) || null;
    } catch {
      return null;
    }
  });
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [authMessage, setAuthMessage] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [selectedTeam, setSelectedTeam] = useState();
  const [backendStudents, setBackendStudents] = useState([]);
  const [backendStatus, setBackendStatus] = useState({ loading: true, error: "" });
  const [studentForm, setStudentForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [verifyingEvidenceId, setVerifyingEvidenceId] = useState(null);
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [selectedEvidence, setSelectedEvidence] = useState(null);
  const [collegeSuggestionsOpen, setCollegeSuggestionsOpen] = useState(false);
  const [activeCollegeIndex, setActiveCollegeIndex] = useState(-1);

  const API_URL = "http://localhost:3000/api";

  const getAuthHeaders = () => {
    const token = localStorage.getItem("skillbridge_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setAuthSubmitting(true);
    setAuthMessage("");

    try {
      const endpoint = authMode === "login" ? "login" : "register";
      const response = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authForm),
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "Authentication failed");

      localStorage.setItem("skillbridge_token", data.token);
      localStorage.setItem("skillbridge_user", JSON.stringify(data.user));
      setAuthUser(data.user);
      setAuthForm({ name: "", email: "", password: "" });
    } catch (error) {
      setAuthMessage(error.message || "Authentication failed");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("skillbridge_token");
    localStorage.removeItem("skillbridge_user");
    setAuthUser(null);
    setActivePage("dashboard");
  };

  useEffect(() => {
    const token = localStorage.getItem("skillbridge_token");
    if (!token) return;

    fetch(`${API_URL}/auth/me`, { headers: getAuthHeaders() })
      .then(async (response) => {
        if (!response.ok) throw new Error("Session expired");
        const data = await response.json();
        localStorage.setItem("skillbridge_user", JSON.stringify(data.user));
        setAuthUser(data.user);
      })
      .catch(() => {
        localStorage.removeItem("skillbridge_token");
        localStorage.removeItem("skillbridge_user");
        setAuthUser(null);
      });
  }, []);

  const fetchStudents = async () => {
    if (!localStorage.getItem("skillbridge_token")) return;

    try {

      const response = await fetch(`${API_URL}/students`, {
        headers: getAuthHeaders(),
      });
      if (!response.ok) {
       throw new Error("Backend route failed");
      }
      const data = await response.json();
      setBackendStudents(data);
      setBackendStatus({ loading: false, error: "" });
    } catch (error) {
      setBackendStatus({
        loading: false,
        error: error.message || "Unable to connect to backend",
      });
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [authUser]);

  const handleInputChange = (event) => {
    const { name, value, type, checked } = event.target;
    setStudentForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const collegeSuggestions = studentForm.college.trim()
    ? indianInstitutions
      .filter((institution) => institution.toLowerCase().startsWith(studentForm.college.trim().toLowerCase()))
      .slice(0, 12)
    : [];

  const updateCollege = (value) => {
    setStudentForm((current) => ({ ...current, college: value }));
    setActiveCollegeIndex(-1);
    setCollegeSuggestionsOpen(true);
  };

  const handleCollegeKeyDown = (event) => {
    if (!collegeSuggestionsOpen || !collegeSuggestions.length) {
      if (event.key === "ArrowDown" && studentForm.college.trim()) setCollegeSuggestionsOpen(true);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveCollegeIndex((current) => (current + 1) % collegeSuggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveCollegeIndex((current) => (current <= 0 ? collegeSuggestions.length - 1 : current - 1));
    } else if (event.key === "Enter" && activeCollegeIndex >= 0) {
      event.preventDefault();
      updateCollege(collegeSuggestions[activeCollegeIndex]);
      setCollegeSuggestionsOpen(false);
    } else if (event.key === "Escape") {
      setCollegeSuggestionsOpen(false);
    }
  };

  const selectCollege = (college) => {
    setStudentForm((current) => ({ ...current, college }));
    setActiveCollegeIndex(-1);
    setCollegeSuggestionsOpen(false);
  };

  const updateSkill = (skillIndex, field, value) => {
    setStudentForm((current) => ({
      ...current,
      skills: current.skills.map((skill, index) => index === skillIndex ? { ...skill, [field]: value } : skill),
    }));
  };

  const updateEvidence = (skillIndex, evidenceIndex, field, value) => {
    setStudentForm((current) => ({
      ...current,
      skills: current.skills.map((skill, index) => index !== skillIndex ? skill : {
        ...skill,
        evidence: skill.evidence.map((item, itemIndex) => itemIndex === evidenceIndex ? { ...item, [field]: value } : item),
      }),
    }));
  };

  const addSkill = () => setStudentForm((current) => ({
    ...current,
    skills: [...current.skills, { skillName: "", evidence: [{ type: "project", title: "", description: "", link: "" }] }],
  }));

  const addEvidence = (skillIndex) => setStudentForm((current) => ({
    ...current,
    skills: current.skills.map((skill, index) => index === skillIndex ? {
      ...skill,
      evidence: [...skill.evidence, { type: "project", title: "", description: "", link: "" }],
    } : skill),
  }));

  const resetForm = () => {
    setStudentForm(emptyForm);
    setEditingId(null);
    setFormMessage("");
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setFormMessage("");

    const payload = {
      name: studentForm.name,
      branch: studentForm.branch,
      college: studentForm.college,
      yearSemester: studentForm.yearSemester,
      skills: studentForm.skills.map((skill) => ({
        id: skill.id,
        skillName: skill.skillName,
        evidence: skill.evidence.map((item) => ({ ...item, id: item.id })),
      })),
    };

    try {
      const method = editingId ? "PUT" : "POST";
      const url = editingId ? `${API_URL}/students/${editingId}` : `${API_URL}/students`;

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save student");
      }

      setFormMessage(
        editingId ? "Student updated successfully." : "Student added successfully."
      );
      resetForm();
      await fetchStudents();
    } catch (error) {
      setFormMessage(error.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (student) => {
    setEditingId(student._id);
    setStudentForm({
      name: student.name || "",
      branch: student.branch || "",
      college: student.college || "",
      yearSemester: student.yearSemester || "",
      skills: student.skills?.length ? student.skills.map((skill) => ({
        id: skill._id,
        skillName: skill.skillName,
        evidence: (skill.evidence || []).map((item) => ({
          id: item._id,
          type: item.type,
          title: item.title,
          description: item.description,
          link: item.link,
          status: item.status,
        })),
      })) : emptyForm.skills,
    });
    setFormMessage("Editing existing student.");
    setActivePage("dashboard");
  };

  const handleDelete = async (studentId) => {
    if (!window.confirm("Delete this student record?")) return;

    try {
      const response = await fetch(`${API_URL}/students/${studentId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Delete failed");
      }

      setFormMessage("Student deleted successfully.");
      await fetchStudents();
      if (editingId === studentId) {
        resetForm();
      }
    } catch (error) {
      setFormMessage(error.message || "Delete failed");
    }
  };

  const handleVerifyEvidence = async (studentId, skillId, evidenceId) => {
    setVerifyingEvidenceId(evidenceId);
    try {
      const response = await fetch(`${API_URL}/students/${studentId}/skills/${skillId}/evidence/${evidenceId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ status: "verified" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Verification failed (${response.status})`);

      setBackendStudents((current) => current.map((student) => student._id === data._id ? data : student));
      setStudentForm((current) => ({
        ...current,
        skills: current.skills.map((skill) => {
          if (!(skill.id === skillId || skill._id === skillId)) return skill;
          return {
            ...skill,
            evidence: skill.evidence.map((item) => (item.id === evidenceId || item._id === evidenceId ? { ...item, status: "verified" } : item)),
          };
        }),
      }));
      await fetchStudents();
      setFormMessage("Evidence verified and skill score recalculated.");
    } catch (error) {
      console.error("Evidence verification failed:", error);
      setFormMessage(error.message || "Evidence verification failed");
    } finally {
      setVerifyingEvidenceId(null);
    }
  };

  const handleVerifyEvidenceClick = (studentId, skillId, evidenceId) => {
    if (!studentId || !skillId || !evidenceId) {
      setFormMessage("Missing student, skill or evidence data.");
      return;
    }

    handleVerifyEvidence(studentId, skillId, evidenceId);
  };

  const skills = [
    {
      name: "Java",
      level: 88,
      evidence: ["DSA Coursework", "3 Projects", "Coding Assessment"],
    },
    {
      name: "React",
      level: 72,
      evidence: ["Web Development Project", "React Coursework"],
    },
    {
      name: "HTML & CSS",
      level: 90,
      evidence: ["2 Verified Projects", "Web Development Coursework"],
    },
    {
      name: "SQL",
      level: 45,
      evidence: ["Database Coursework"],
    },
  ];

  const matches = [
    {
      company: "TechNova",
      role: "Frontend Developer Intern",
      requiredSkills: ["React", "JavaScript", "HTML/CSS"],
    },
    {
      company: "DataSphere",
      role: "Software Developer Intern",
      requiredSkills: ["Java", "SQL", "DSA"],
    },
    {
      company: "InnovateX",
      role: "Web Development Intern",
      requiredSkills: ["React", "HTML/CSS", "JavaScript"],
    },
  ];

  const profileStudent = backendStudents[0];
  const profileSkills = profileStudent?.skills || [];
  const allEvidence = profileSkills.flatMap((skill) => skill.evidence || []);
  const verifiedEvidenceCount = allEvidence.filter((item) => item.status === "verified").length;
  const verifiedSkillCount = profileSkills.filter((skill) => skill.level > 0).length;
  const profileStrength = allEvidence.length ? Math.round((verifiedEvidenceCount / allEvidence.length) * 100) : 0;
  const verifiedSkillNames = new Set(profileSkills
    .filter((skill) => (skill.evidence || []).some((item) => item.status === "verified"))
    .map((skill) => normalizeSkillName(skill.skillName)));
  const personalizedMatches = matches.map((match) => {
    const matchedSkills = match.requiredSkills.filter((skill) => verifiedSkillNames.has(normalizeSkillName(skill)));
    return {
      ...match,
      skills: matchedSkills,
      missing: match.requiredSkills.filter((skill) => !verifiedSkillNames.has(normalizeSkillName(skill))),
      match: match.requiredSkills.length ? Math.round((matchedSkills.length / match.requiredSkills.length) * 100) : 0,
    };
  });
  const bestMatchScore = personalizedMatches.length ? Math.max(...personalizedMatches.map((match) => match.match)) : 0;
  const skillGapCount = new Set(personalizedMatches.flatMap((match) => match.missing)).size;
  const profileCompletion = profileStudent ? Math.round(([profileStudent.name, profileStudent.branch, profileStudent.college, profileStudent.yearSemester].filter(Boolean).length / 4) * 100) : 0;
  const internshipReadiness = personalizedMatches.length ? Math.round(personalizedMatches.reduce((sum, match) => sum + match.match, 0) / personalizedMatches.length) : 0;
  const getSkillLevel = (skill) => skill.evidence?.length ? Math.round((skill.evidence.filter((item) => item.status === "verified").length / skill.evidence.length) * 100) : 0;
  const getSkillCategory = (skillName) => /java|python|javascript|typescript|c\+\+|ruby|programming/i.test(skillName) ? "Programming" : /dsa|algorithm|problem/i.test(skillName) ? "Problem Solving" : /react|html|css|web/i.test(skillName) ? "Web Development" : "Core Skills";
  const skillCategories = profileSkills.reduce((categories, skill) => {
    const category = getSkillCategory(skill.skillName);
    categories[category] = [...(categories[category] || []), skill];
    return categories;
  }, {});
  const recommendedActions = profileSkills.filter((skill) => getSkillLevel(skill) < 100).slice(0, 3).map((skill) => ({
    title: `Add evidence for ${skill.skillName}`,
    reason: `Could increase ${skill.skillName} strength from ${getSkillLevel(skill)}% with another verified item.`,
  }));
  const activity = allEvidence.filter((item) => item.status === "verified" || item.status === "pending").slice(0, 4);
  const getMatchAnalysis = (match) => {
    const matchedSkills = match.requiredSkills
      .map((requiredSkill) => profileSkills.find((skill) => normalizeSkillName(skill.skillName) === normalizeSkillName(requiredSkill)))
      .filter((skill) => skill && skill.evidence?.some((item) => item.status === "verified"));
    const matchedNames = new Set(matchedSkills.map((skill) => normalizeSkillName(skill.skillName)));
    const missingSkills = match.requiredSkills.filter((skill) => !matchedNames.has(normalizeSkillName(skill)));
    const score = match.requiredSkills.length ? Math.round((matchedSkills.length / match.requiredSkills.length) * 100) : 0;
    const strength = score >= 70 ? "Strong Match" : score >= 50 ? "Good Match" : score >= 25 ? "Partial Match" : score > 0 ? "Low Match" : "No Match";
    return { matchedSkills, missingSkills, score, strength };
  };
  const getSkillReason = (skill, role) => `${skill} is one of the technical skills required for ${role}.`;
  const getMissingReason = (skill, role) => `${skill} is listed as a key requirement for ${role}. Developing it can improve your match.`;
  const onboardingMode = !backendStatus.loading && !profileStudent;
  const getSkillStatus = (skill) => {
    const evidence = skill.evidence || [];
    const verifiedCount = evidence.filter((item) => item.status === "verified").length;
    if (!verifiedCount) return "PENDING";
    if (verifiedCount === evidence.length) return "VERIFIED";
    return "PARTIALLY VERIFIED";
  };

  const renderAuth = () => (
    <div className="auth-page">
      <div className="auth-aside">
        <div className="auth-brand"><span className="logo-mark">S</span><strong>SkillBridge</strong></div>
        <p className="small-label">VERIFIED TALENT NETWORK</p>
        <h1>Turn your skills into your next opportunity.</h1>
        <p>Build a verified profile, show your evidence and find work that fits what you can do.</p>
        <div className="auth-proof"><span>12</span><small>verified skills<br />ready to match</small></div>
      </div>

      <div className="auth-panel">
        <div className="auth-panel-head">
          <p className="small-label">WELCOME BACK</p>
          <h2>{authMode === "login" ? "Sign in to SkillBridge" : "Create your account"}</h2>
          <p>{authMode === "login" ? "Continue building your verified profile." : "Start proving your potential today."}</p>
        </div>

        <form className="auth-form" onSubmit={handleAuthSubmit}>
          {authMode === "register" && (
            <label>Name<input required name="name" value={authForm.name} onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })} placeholder="Your full name" /></label>
          )}
          <label>Email address<input required type="email" name="email" value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} placeholder="you@example.com" /></label>
          <label>Password<input required minLength="8" type="password" name="password" value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} placeholder="At least 8 characters" /></label>
          {authMessage && <p className="auth-error">{authMessage}</p>}
          <button className="auth-submit" type="submit" disabled={authSubmitting}>{authSubmitting ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"}<span>→</span></button>
        </form>

        <p className="auth-switch">{authMode === "login" ? "New to SkillBridge?" : "Already have an account?"}{" "}<button type="button" onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setAuthMessage(""); }}>{authMode === "login" ? "Create an account" : "Sign in"}</button></p>
      </div>
    </div>
  );

  const renderStudentForm = () => (
    <div className={onboardingMode ? "student-form-card onboarding-form" : "student-form-card"}>
      <div className="section-heading compact-heading">
        <div>
          <p className="small-label">PROFILE ONBOARDING</p>
          <h2>{editingId ? "Update your profile" : "Build your skill passport"}</h2>
        </div>
        {editingId && <button type="button" className="text-btn" onClick={resetForm}>Cancel edit</button>}
      </div>
      <form onSubmit={handleFormSubmit} className="student-form">
        <div className="student-form-grid">
          <label><span>Name</span><input type="text" name="name" value={studentForm.name} onChange={handleInputChange} placeholder="Student name" required /></label>
          <label><span>Branch</span><input type="text" name="branch" value={studentForm.branch} onChange={handleInputChange} placeholder="Computer Science" required /></label>
          <label className="college-autocomplete">
            <span>College / University</span>
            <input type="text" name="college" value={studentForm.college} onChange={(event) => updateCollege(event.target.value)} onFocus={() => setCollegeSuggestionsOpen(Boolean(studentForm.college.trim()))} onBlur={() => setTimeout(() => setCollegeSuggestionsOpen(false), 150)} onKeyDown={handleCollegeKeyDown} placeholder="Search your institution" autoComplete="off" role="combobox" aria-expanded={collegeSuggestionsOpen} aria-controls="college-suggestions" aria-autocomplete="list" required />
            {collegeSuggestionsOpen && studentForm.college.trim() && <div className="college-suggestions" id="college-suggestions" role="listbox">{collegeSuggestions.length ? collegeSuggestions.map((college, index) => <button type="button" className={index === activeCollegeIndex ? "college-option active" : "college-option"} key={college} role="option" aria-selected={index === activeCollegeIndex} onMouseDown={(event) => event.preventDefault()} onClick={() => selectCollege(college)}>{college}</button>) : <div className="college-empty">No colleges found</div>}</div>}
          </label>
          <label><span>Year / Semester</span><input type="text" name="yearSemester" value={studentForm.yearSemester} onChange={handleInputChange} placeholder="3rd year / Semester 6" required /></label>
        </div>
        <div className="skills-builder">
          <div className="section-heading compact-heading"><div><p className="small-label">MY SKILLS</p><h3>Add skills and their evidence</h3></div><button type="button" className="text-btn" onClick={addSkill}>+ Add skill</button></div>
          {studentForm.skills.map((skill, skillIndex) => <div className="skill-builder" key={skill.id || skillIndex}>
            <label><span>Skill</span><input type="text" value={skill.skillName} onChange={(event) => updateSkill(skillIndex, "skillName", event.target.value)} placeholder="React, Java, Python..." required /></label>
            <div className="evidence-builder"><strong>Evidence for {skill.skillName || "this skill"}</strong>
              {skill.evidence.map((item, evidenceIndex) => <div className="evidence-form-row" key={item.id || evidenceIndex}>
                <select disabled={item.status === "verified"} value={item.type} onChange={(event) => updateEvidence(skillIndex, evidenceIndex, "type", event.target.value)}><option value="coursework">Coursework</option><option value="project">Project</option><option value="competition">Competition</option><option value="certificate">Micro-credential / Certificate</option><option value="internship">Internship</option><option value="other">Other verified achievement</option></select>
                <input disabled={item.status === "verified"} value={item.title} onChange={(event) => updateEvidence(skillIndex, evidenceIndex, "title", event.target.value)} placeholder="Evidence title" required />
                <input disabled={item.status === "verified"} value={item.description} onChange={(event) => updateEvidence(skillIndex, evidenceIndex, "description", event.target.value)} placeholder="What did you complete or build?" />
                <input disabled={item.status === "verified"} type="url" value={item.link} onChange={(event) => updateEvidence(skillIndex, evidenceIndex, "link", event.target.value)} placeholder="Evidence link" />
                <span className={`evidence-status ${item.status || "pending"}`}>{item.status === "verified" ? "Verified" : item.status === "rejected" ? "Rejected" : "Pending verification"}</span>
                {item.status === "pending" && <button type="button" className="verify-inline-btn" onClick={() => handleVerifyEvidenceClick(editingId || profileStudent?._id, skill.id || skill._id, item.id || item._id)}>Verify Evidence</button>}
                {item.status === "verified" && <span className="verified-inline-badge">Verified</span>}
              </div>)}
              <button type="button" className="text-btn" onClick={() => addEvidence(skillIndex)}>+ Add evidence to this skill</button>
            </div>
          </div>)}
        </div>
        <div className="form-actions"><button className="primary-btn" type="submit" disabled={submitting}>{submitting ? "Saving..." : editingId ? "Update student" : "Save & Build Passport"}</button></div>
        {formMessage && <p className="form-message">{formMessage}</p>}
      </form>
    </div>
  );

  const renderDashboard = () => (
    <>
      <div className={onboardingMode ? "dashboard-content onboarding-mode" : "dashboard-content"}>
      {onboardingMode && <section className="onboarding-intro"><p className="small-label">STEP 1 · BUILD YOUR PROFILE</p><h1>Build Your Skill Passport</h1><p>Start with your profile, add the skills you want to prove, and attach evidence. Your dashboard will be calculated after you save.</p><div className="onboarding-steps"><span><b>1</b>Your profile</span><span><b>2</b>Your skills</span><span><b>3</b>Your evidence</span></div></section>}
      {onboardingMode && renderStudentForm()}
      <div className="passport-command-center">
        <div className="command-intro">
          <div>
            <p className="small-label">SKILL PASSPORT COMMAND CENTER</p>
            <h1>Evidence in. Opportunity out.</h1>
            <p>See exactly how verification builds your skill strength, closes gaps, and improves your internship readiness.</p>
          </div>
          <button className="primary-btn" onClick={() => setActivePage("passport")}>Open full passport →</button>
        </div>

        <section className="passport-overview">
          <div className="overview-score"><span>Overall passport score</span><strong>{profileStrength}<small>/100</small></strong><p>{profileStrength >= 70 ? "Good foundation" : "Build more verified evidence"}</p></div>
          <div><span>Verified skills</span><strong>{verifiedSkillCount}<small>/{profileSkills.length || 0}</small></strong><p>Skills backed by evidence</p></div>
          <div><span>Verified evidence</span><strong>{verifiedEvidenceCount}</strong><p>Projects, courses, and more</p></div>
          <div><span>Profile completion</span><strong>{profileCompletion}%</strong><p>Core profile details added</p></div>
          <div><span>Internship readiness</span><strong>{internshipReadiness}%</strong><p>Average opportunity fit</p></div>
        </section>

        <section className="skill-map-section">
          <div className="command-section-heading"><div><p className="small-label">EVIDENCE → VERIFICATION → STRENGTH</p><h2>Interactive Skill Map</h2></div><span>Click a node to inspect it</span></div>
          <div className="skill-map-layout">
            <div className="skill-map">
              {Object.entries(skillCategories).length ? Object.entries(skillCategories).map(([category, categorySkills]) => <div className="skill-category" key={category}><h3>{category}</h3><div className="skill-nodes">{categorySkills.map((skill) => { const level = getSkillLevel(skill); const verified = skill.evidence?.filter((item) => item.status === "verified").length || 0; return <button type="button" className={selectedSkill?._id === skill._id ? "skill-node selected" : "skill-node"} key={skill._id || skill.skillName} onClick={() => setSelectedSkill(skill)}><span className="node-icon">{verified ? "✓" : "•"}</span><strong>{skill.skillName}</strong><div className="node-progress"><i style={{ width: `${level}%` }} /></div><span>{level}% · {verified}/{skill.evidence?.length || 0} verified</span></button>; })}</div></div>) : <p className="empty-dashboard">Add a skill to build your map.</p>}
            </div>
            <aside className="skill-detail-panel">{selectedSkill ? <><div className="detail-kicker">SKILL DETAIL</div><h3>{selectedSkill.skillName}</h3><strong className="detail-score">{getSkillLevel(selectedSkill)}%</strong><p>{getSkillLevel(selectedSkill) === 100 ? "Every submitted item is verified." : "Your score reflects verified evidence divided by submitted evidence."}</p><div className="detail-status">{getSkillLevel(selectedSkill) === 100 ? "✓ Fully verified" : `⚠ ${selectedSkill.evidence?.filter((item) => item.status === "verified").length || 0} verified · add more evidence to grow`}</div><h4>Evidence behind this score</h4>{selectedSkill.evidence?.length ? selectedSkill.evidence.map((item) => <button type="button" className="detail-evidence" key={item._id} onClick={() => setSelectedEvidence({ skill: selectedSkill, item })}><span>{item.status === "verified" ? "✓" : "○"}</span><span><b>{item.title}</b><small>{item.type} · {item.status}</small></span></button>) : <p className="empty-dashboard">No evidence submitted yet.</p>}<button className="outline-btn" type="button" onClick={() => setActivePage("dashboard")}>Add evidence →</button></> : <div className="skill-detail-empty"><span>01</span><h3>Select a skill node</h3><p>Explore its verification status, supporting evidence, and the next action that can raise its score.</p></div>}</aside>
          </div>
        </section>

        <section className="evidence-connection-section"><div className="command-section-heading"><div><p className="small-label">TRACEABLE PROOF</p><h2>How your evidence builds your skills</h2></div></div><div className="evidence-connections">{allEvidence.length ? allEvidence.slice(0, 6).map((item) => { const supportedSkills = profileSkills.filter((skill) => skill.evidence?.some((evidence) => evidence._id === item._id)); return <button type="button" className="evidence-connection" key={item._id} onClick={() => setSelectedEvidence({ skill: supportedSkills[0], item })}><span className={`connection-status ${item.status}`}>{item.status === "verified" ? "✓ Verified" : "⏳ Pending"}</span><h3>{item.title}</h3><p>{item.type} · {item.description || "Evidence submitted for review"}</p><div className="supports-line">Supports: {supportedSkills.map((skill) => <b key={skill._id}>{skill.skillName}</b>)}</div><span className="connection-arrow">View proof →</span></button>; }) : <p className="empty-dashboard">Submit evidence to see the proof behind your skills.</p>}</div></section>

        <div className="dashboard-columns">
          <section className="readiness-section"><div className="command-section-heading"><div><p className="small-label">PROFILE STRENGTH</p><h2>Ready for what is next?</h2></div><strong>{profileStrength}%</strong></div><div className="readiness-bar"><i style={{ width: `${profileStrength}%` }} /></div><ul className="readiness-list"><li className={verifiedSkillCount ? "done" : ""}>✓ Skills verified</li><li className={verifiedEvidenceCount ? "done" : ""}>✓ Project evidence</li><li className={profileStudent?.college ? "done" : ""}>✓ Education added</li><li className={skillGapCount ? "" : "done"}>{skillGapCount ? "⚠ More evidence can unlock matches" : "✓ No immediate skill gaps"}</li></ul><div className="next-action"><span>YOUR NEXT BEST ACTION</span><strong>{recommendedActions[0]?.title || "Add your first skill evidence"}</strong><p>{recommendedActions[0]?.reason || "Evidence gives your profile a measurable foundation."}</p><button className="modal-action" type="button" onClick={() => setActivePage("dashboard")}>Add Evidence</button></div></section>
          <section className="activity-section"><div className="command-section-heading"><div><p className="small-label">RECENT VERIFICATION ACTIVITY</p><h2>Trust, in motion</h2></div></div><div className="activity-timeline">{activity.length ? activity.map((item) => <div className="activity-item" key={item._id}><span className={item.status === "verified" ? "activity-dot verified" : "activity-dot pending"}>{item.status === "verified" ? "✓" : "⏳"}</span><div><strong>{item.title} {item.status === "verified" ? "verified" : "pending"}</strong><p>{item.type} · {item.status === "verified" ? "Verified evidence" : "Submitted for review"}</p></div></div>) : <p className="empty-dashboard">Your verification activity will appear here.</p>}</div></section>
        </div>

        <section className="matches-preview-section"><div className="command-section-heading"><div><p className="small-label">OPPORTUNITY SIGNAL</p><h2>Your Best Matches</h2></div><button className="text-btn" onClick={() => setActivePage("matching")}>See all opportunities →</button></div><div className="match-preview-grid">{personalizedMatches.slice(0, 3).map((match) => <article className="match-preview" key={match.company}><div className="preview-top"><div><span>{match.company}</span><h3>{match.role}</h3></div><strong>{match.match}%<small>match</small></strong></div><div className="preview-reasons">{match.skills.map((skill) => <span key={skill}>✓ {skill} verified</span>)}{match.missing.slice(0, 2).map((skill) => <span className="missing-reason" key={skill}>⚠ {skill} needed</span>)}</div><button className="outline-btn" onClick={() => setSelectedMatch(match)}>Why this match?</button></article>)}</div></section>

        <section className="gaps-recommendations"><div><div className="command-section-heading"><div><p className="small-label">SKILL GAP DETECTOR</p><h2>Skills holding you back</h2></div></div>{[...new Set(personalizedMatches.flatMap((match) => match.missing))].slice(0, 4).map((skill) => <div className="gap-row" key={skill}><div><strong>{skill}</strong><p>Not yet verified for your target roles</p></div><button className="modal-action" onClick={() => setActivePage("dashboard")}>Build this skill</button></div>)}</div><div><div className="command-section-heading"><div><p className="small-label">SMART RECOMMENDATIONS</p><h2>Recommended for you</h2></div></div>{(recommendedActions.length ? recommendedActions : [{ title: "Add your first evidence", reason: "Verified proof unlocks more accurate matches." }]).map((action) => <div className="recommendation-row" key={action.title}><span>+</span><div><strong>{action.title}</strong><p>{action.reason}</p></div></div>)}</div></section>
      {!onboardingMode && renderStudentForm()}
      </div>
      <div className="welcome legacy-dashboard-hero">
        <div>
          <p className="small-label">STUDENT DASHBOARD</p>
          <h1>Build your skills.<br />Prove your potential.</h1>
          <p className="subtitle">
            Your verified skills, real evidence and explainable opportunities — all in one place.
          </p>
          <button className="primary-btn" onClick={() => setActivePage("passport")}>
            View My Skill Passport →
          </button>
        </div>

        <div className="profile-card">
          <div className="avatar">{getInitials(authUser.name)}</div>
          <h2>{authUser.name}</h2>
          <p>Computer Science Student</p>
          <div className="profile-score">
            <span>Profile Strength</span>
            <strong>{profileStrength}%</strong>
          </div>
          <div className="progress">
            <div style={{ width: `${profileStrength}%` }}></div>
          </div>
        </div>
      </div>

      <div className="stats legacy-dashboard-stats">
        <div className="stat-card">
          <span>Verified Skills</span>
          <strong>{verifiedSkillCount}</strong>
          <small>Skills with verified evidence</small>
        </div>

        <div className="stat-card">
          <span>Evidence Items</span>
          <strong>{allEvidence.length}</strong>
          <small>{verifiedEvidenceCount} verified</small>
        </div>

        <div className="stat-card">
          <span>Best Match</span>
          <strong>{bestMatchScore}%</strong>
          <small>Based on verified skills</small>
        </div>

        <div className="stat-card">
          <span>Skill Gaps</span>
          <strong>{skillGapCount}</strong>
          <small>Skills missing from matches</small>
        </div>
      </div>

      <div className="live-status-card legacy-dashboard-status">
        <div className="live-status-header">
          <div className="status-pill">
            <span className="status-dot"></span>
            Live backend status
          </div>
          <span className="status-badge">MongoDB</span>
        </div>

        {backendStatus.loading ? (
          <p className="status-text">Connecting to backend and database...</p>
        ) : backendStatus.error ? (
          <p className="status-error">Error: {backendStatus.error}</p>
        ) : (
          <>
            <p className="status-text success">
              Connected successfully — the app is reading live student records from MongoDB.
            </p>
            <ul className="status-list">
              {backendStudents.length > 0 ? (
                backendStudents.map((student) => (
                  <li key={student._id || student.name}>
                    <strong>{student.name}</strong>
                    <span>{student.branch}</span>
                    <em>{student.skills?.length || 0} skills</em>
                  </li>
                ))
              ) : (
                <li>No student records yet.</li>
              )}
            </ul>
          </>
        )}
      </div>

      <div className="backend-list-card legacy-dashboard-records">
        <div className="section-heading compact-heading">
          <div>
            <p className="small-label">DATABASE RECORDS</p>
            <h2>Saved students</h2>
          </div>
        </div>

        <div className="student-list">
          {backendStudents.length > 0 ? (
            backendStudents.map((student) => (
              <div className="student-row" key={student._id || student.name}>
                <div>
                  <strong>{student.name}</strong>
                  <p>{student.branch}</p>
                  <small>
                    {student.skills?.map((skill) => skill.skillName).join(", ") || "No skills"}
                  </small>
                    <em>Verified Skill Level: {student.skills?.[0]?.level ? `${student.skills[0].level}%` : "0% based on verified evidence"}</em>
                </div>
                <div className="student-row-actions">
                  <button type="button" className="outline-btn small-btn" onClick={() => handleEdit(student)}>
                    Edit
                  </button>
                  <button type="button" className="danger-btn small-btn" onClick={() => handleDelete(student._id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="no-data">No student records available.</p>
          )}
        </div>
      </div>

      <div className="section-heading legacy-dashboard-skills-heading">
        <div>
          <p className="small-label">YOUR SKILLS</p>
          <h2>Verified Skill Profile</h2>
        </div>
        <button className="text-btn" onClick={() => setActivePage("passport")}>
          See all skills →
        </button>
      </div>

      <div className="skills-grid legacy-dashboard-skills-grid">
        {profileSkills.length ? profileSkills.map((skill) => (
          <div className="skill-card" key={skill._id || skill.skillName}>
            <div className="skill-top">
              <h3>{skill.skillName}</h3>
              <span>{skill.level ? `${skill.level}%` : "Not yet verified"}</span>
            </div>
            <div className="progress">
              <div style={{ width: `${skill.level}%` }}></div>
            </div>
            <div className="evidence-list">
              {skill.evidence?.map((item) => (
                <p key={item._id}>{item.status === "verified" ? "✓" : "•"} {item.title} ({item.status})</p>
              ))}
            </div>
            {skill.evidence?.some((item) => item.status === "pending") && (
              <button
                type="button"
                className="verify-btn dashboard-verify-btn"
                disabled={verifyingEvidenceId !== null}
                onClick={() => {
                  const pendingEvidence = skill.evidence.find((item) => item.status === "pending");
                  handleVerifyEvidenceClick(profileStudent?._id, skill?._id, pendingEvidence?._id);
                }}
              >
                {verifyingEvidenceId && skill.evidence.some((item) => item._id === verifyingEvidenceId) ? "Verifying..." : "Verify Evidence"}
              </button>
            )}
          </div>
        )) : <p className="no-data">Add skills and evidence to build your verified profile.</p>}
      </div>

      <div className="section-heading legacy-dashboard-matches-heading">
        <div>
          <p className="small-label">RECOMMENDED FOR YOU</p>
          <h2>Top Internship Matches</h2>
        </div>
        <button className="text-btn" onClick={() => setActivePage("matching")}>
          View all →
        </button>
      </div>

      <div className="matches-grid legacy-dashboard-matches-grid">
        {personalizedMatches.map((match) => (
          <div className="match-card" key={match.company}>
            <div className="match-header">
              <div className="company-icon">{match.company.charAt(0)}</div>
              <div>
                <h3>{match.role}</h3>
                <p>{match.company}</p>
              </div>
              <div className="match-score">{match.match}%</div>
            </div>

            <div className="tag-container">
              {match.skills.map((skill) => (
                <span className="tag" key={skill}>✓ {skill}</span>
              ))}
            </div>

            <p className="missing">
              Missing: <strong>{match.missing.join(", ") || "None"}</strong>
            </p>

            <button className="outline-btn" onClick={() => setSelectedMatch(match)}>
              Why this match?
            </button>
          </div>
        ))}
      </div>
      </div>
    </>
  );

  const renderPassport = () => (
    <div className="passport-page">
      <div className="passport-page-header">
        <div><p className="small-label">VERIFIABLE SKILL PASSPORT</p><h1>Skill Passport</h1><p>Your verified skills, evidence and career readiness in one place.</p></div>
        <button className="primary-btn" onClick={() => { setActivePage("dashboard"); setTimeout(() => document.querySelector(".student-form-card")?.scrollIntoView({ behavior: "smooth" }), 0); }}>+ Add Evidence</button>
      </div>
      <div className="passport-stat-strip"><div><span>Skill Passport Score</span><strong>{profileStrength}/100</strong><small>{profileStrength >= 70 ? "Good foundation" : "Build verified proof"}</small></div><div><span>Verified Skills</span><strong>{verifiedSkillCount}</strong><small>of {profileSkills.length || 0} skills verified</small></div><div><span>Verified Evidence</span><strong>{verifiedEvidenceCount}</strong><small>Items supporting your skills</small></div><div><span>Profile Completion</span><strong>{profileCompletion}%</strong><small>Core details completed</small></div><div><span>Internship Readiness</span><strong>{internshipReadiness}%</strong><small>Average match readiness</small></div></div>

      <div className="passport-three-column">
        <aside className="passport-sidebar"><div className="passport-identity"><div className="big-avatar">{getInitials(authUser.name)}</div><h2>{authUser.name}</h2><p>{profileStudent?.branch || "Add your department"}</p><p>{profileStudent?.college || "Add your college"}</p><div className="verified-badge">✓ Profile active</div></div><div className="passport-score-ring"><span>Passport score</span><strong>{profileStrength}%</strong><div className="progress"><div style={{ width: `${profileStrength}%` }} /></div><small>Based on verified evidence</small></div><div className="passport-sidebar-links"><span>Projects <b>{allEvidence.filter((item) => item.type === "project").length}</b></span><span>Certificates <b>{allEvidence.filter((item) => item.type === "certificate").length}</b></span><span>Competitions <b>{allEvidence.filter((item) => item.type === "competition").length}</b></span></div></aside>

        <main className="passport-main-column"><section className="passport-panel skills-panel"><div className="passport-panel-heading"><div><p className="small-label">PROVEN SKILLS</p><h2>Your Skills</h2></div><span>Click a skill for detail</span></div>{profileSkills.length ? <div className="passport-skill-list">{profileSkills.map((skill) => { const level = getSkillLevel(skill); const verified = skill.evidence?.filter((item) => item.status === "verified").length || 0; return <button type="button" className={selectedSkill?._id === skill._id ? "passport-skill-row active" : "passport-skill-row"} key={skill._id || skill.skillName} onClick={() => setSelectedSkill(skill)}><div className="passport-skill-title"><span className="skill-status-dot">{verified ? "✓" : "○"}</span><strong>{skill.skillName}</strong><span className={level === 100 ? "verified" : "evidence-status pending"}>{level === 100 ? "Verified" : level ? "Partially verified" : "Not verified"}</span><b>{level}%</b></div><div className="passport-level-bar"><i style={{ width: `${level}%` }} /></div><small>{verified} verified · {skill.evidence?.length || 0} evidence item(s)</small></button>; })}</div> : <p className="no-data">No skills have been added yet.</p>}</section><section className="passport-panel evidence-build-panel"><div className="passport-panel-heading"><div><p className="small-label">TRACEABLE PROOF</p><h2>How Your Evidence Builds Your Skills</h2></div></div>{allEvidence.length ? <div className="passport-evidence-list">{allEvidence.map((item) => { const linkedSkills = profileSkills.filter((skill) => skill.evidence?.some((evidence) => evidence._id === item._id)); return <button type="button" className="passport-evidence-row" key={item._id} onClick={() => setSelectedEvidence({ skill: linkedSkills[0], item })}><div className={`passport-evidence-icon ${item.status}`}>{item.status === "verified" ? "✓" : "⏳"}</div><div><div className="passport-evidence-title"><strong>{item.title}</strong><span>{item.status === "verified" ? "Verified" : "Pending"}</span></div><p>{item.type} · {item.description || "Evidence submitted for review"}</p><div className="supports-line">Supports: {linkedSkills.map((skill) => <b key={skill._id}>{skill.skillName}</b>)}</div></div><span className="connection-arrow">View →</span></button>; })}</div> : <p className="no-data">No evidence has been submitted yet.</p>}</section></main>

        <aside className="passport-right-column"><section className="passport-panel readiness-panel"><div className="passport-panel-heading"><div><p className="small-label">PROFILE STRENGTH</p><h2>Ready for internships</h2></div><strong>{profileStrength}%</strong></div><div className="passport-level-bar"><i style={{ width: `${profileStrength}%` }} /></div><ul className="passport-check-list"><li className={profileStudent?.college ? "done" : ""}>✓ Education added</li><li className={verifiedSkillCount ? "done" : ""}>✓ Profile evidence added</li><li className={verifiedEvidenceCount ? "done" : ""}>✓ Verified proof available</li><li>⚠ Add another technical project</li><li>⚠ Add teamwork evidence</li></ul><div className="passport-next-action"><span>BEST NEXT ACTION</span><strong>{recommendedActions[0]?.title || "Add a skill evidence item"}</strong><p>{recommendedActions[0]?.reason || "Verified proof strengthens your profile."}</p><button className="modal-action" onClick={() => setActivePage("dashboard")}>Add Evidence</button></div></section><section className="passport-panel gap-panel"><div className="passport-panel-heading"><div><p className="small-label">GAP DETECTOR</p><h2>Skills Holding You Back</h2></div></div>{[...new Set(personalizedMatches.flatMap((match) => match.missing))].slice(0, 4).map((skill) => <div className="passport-gap-row" key={skill}><div><strong>{skill}</strong><p>Not verified for target roles</p></div><button className="modal-action" onClick={() => setActivePage("dashboard")}>Build Skill</button></div>)}</section><section className="passport-panel activity-panel"><div className="passport-panel-heading"><div><p className="small-label">RECENT VERIFICATION</p><h2>Activity</h2></div></div>{activity.length ? activity.map((item) => <div className="passport-activity-row" key={item._id}><span>{item.status === "verified" ? "✓" : "⏳"}</span><div><strong>{item.title}</strong><p>{item.status === "verified" ? "Verified" : "Pending verification"}</p></div></div>) : <p className="no-data">No activity yet.</p>}</section></aside>
      </div>

      <section className="passport-panel passport-matches-panel"><div className="passport-panel-heading"><div><p className="small-label">OPPORTUNITY SIGNAL</p><h2>Your Best Matches</h2></div></div><div className="passport-match-grid">{personalizedMatches.slice(0, 3).map((match) => <article className="passport-match-card" key={match.company}><div className="passport-match-top"><div><span>{match.company}</span><h3>{match.role}</h3></div><strong>{match.match}%<small>Match</small></strong></div><div className="passport-match-skills">{match.skills.map((skill) => <span key={skill}>✓ {skill} · Verified</span>)}{match.missing.slice(0, 2).map((skill) => <span className="missing-reason" key={skill}>⚠ {skill} · Missing</span>)}</div><button className="outline-btn" onClick={() => setSelectedMatch(match)}>Why this match?</button></article>)}</div></section>
    </div>
  );

  const renderMatching = () => (
    <div>
      <div className="page-title">
        <p className="small-label">EXPLAINABLE MATCHING</p>
        <h1>Opportunities Matched to You</h1>
        <p>
          We explain exactly why an internship matches your profile and what skills you may still need.
        </p>
      </div>

      <div className="matches-large">
        {personalizedMatches.map((match) => (
          <div className="large-match-card" key={match.company}>
            <div className="large-match-top">
              <div>
                <p className="company-name">{match.company}</p>
                <h2>{match.role}</h2>
              </div>

              <div className="big-match-score">
                {match.match}%
                <small>Match</small>
              </div>
            </div>

            <div className="explanation">
              <h3>Why you match</h3>
              <p>
                {match.skills.length ? <>Your verified evidence in <strong>{match.skills.join(", ")}</strong> supports this recommendation.</> : "Add verified evidence to unlock a stronger match."}
              </p>
            </div>

            <div className="gap-box">
              <span>SKILL GAP</span>
              <strong>{match.missing.join(", ") || "None"}</strong>
              <p>Improving this skill could increase your match score.</p>
            </div>

            <button
  className="primary-btn"
  onClick={() => setSelectedMatch(match)}
>
  View Opportunity →
</button>
          </div>
        ))}
      </div>
    </div>
  );

  const renderTeams = () => (
    <div>
      <div className="page-title">
        <p className="small-label">MULTIDISCIPLINARY TEAM MATCHING</p>
        <h1>Find Your Perfect Team</h1>
        <p>
          Build stronger teams by combining complementary skills,
          experience and verified evidence.
        </p>
      </div>

      <div className="team-list">
        <div className="team-card">
          <div className="team-header">
            <div>
              <p className="company-name">AI Healthcare Challenge</p>
              <h2>Smart Health Assistant</h2>
            </div>

            <div className="team-score">
              94%
              <small>Team Fit</small>
            </div>
          </div>

          <div className="team-members">
            <div className="team-member">
              <div className="member-avatar">RM</div>
              <div>
                <strong>You</strong>
                <p>React • JavaScript • UI</p>
              </div>
              <span className="member-role">Frontend</span>
            </div>

            <div className="team-member">
              <div className="member-avatar">AK</div>
              <div>
                <strong>Aarav</strong>
                <p>Python • ML • Data Science</p>
              </div>
              <span className="member-role">AI / ML</span>
            </div>

            <div className="team-member">
              <div className="member-avatar">AS</div>
              <div>
                <strong>Ananya</strong>
                <p>Figma • UX • User Research</p>
              </div>
              <span className="member-role">UX Design</span>
            </div>
          </div>

          <div className="team-reason">
            <h3>Why this team?</h3>
            <p>
              Your frontend skills complement Aarav's machine-learning
              expertise and Ananya's UX design skills.
            </p>
          </div>

          <button
  className="primary-btn"
 onClick={() => setSelectedTeam(true)}
>
  View Team →
</button>
        </div>
      </div>
    </div>
  );

  const renderGaps = () => (
    <div>
      <div className="page-title">
        <p className="small-label">PERSONALIZED DEVELOPMENT</p>
        <h1>Your Skill Gaps</h1>
        <p>
          Focus on the skills that can make the biggest difference to your future opportunities.
        </p>
      </div>

      <div className="gap-list">
        <div className="gap-item">
          <div className="gap-number">01</div>
          <div>
            <h2>Advanced React</h2>
            <p>
              Required by 7 of your top internship matches. Your current React proficiency is 72%.
            </p>
          </div>
          <span className="priority high">HIGH PRIORITY</span>
        </div>

        <div className="gap-item">
          <div className="gap-number">02</div>
          <div>
            <h2>SQL</h2>
            <p>
              Strengthen database fundamentals to unlock software and data internships.
            </p>
          </div>
          <span className="priority high">HIGH PRIORITY</span>
        </div>

        <div className="gap-item">
          <div className="gap-number">03</div>
          <div>
            <h2>Spring Boot</h2>
            <p>
              Appears as a requirement in several Java backend opportunities.
            </p>
          </div>
          <span className="priority medium">MEDIUM</span>
        </div>

        <div className="gap-item">
          <div className="gap-number">04</div>
          <div>
            <h2>TypeScript</h2>
            <p>
              A useful addition to your React profile for modern frontend roles.
            </p>
          </div>
          <span className="priority medium">MEDIUM</span>
        </div>
      </div>
    </div>
  );

  if (!authUser) return renderAuth();

  return (
    <div className="app">
      <header className="navbar">
        <div className="logo" onClick={() => setActivePage("dashboard")}>
          <div className="logo-mark">S</div>
          <div>
            <strong>SkillBridge</strong>
            <span>VERIFIED TALENT</span>
          </div>
        </div>

        <nav>
          <button className={activePage === "dashboard" ? "active" : ""} onClick={() => setActivePage("dashboard")}>
            Dashboard
          </button>

          <button className={activePage === "passport" ? "active" : ""} onClick={() => setActivePage("passport")}>
            Skill Passport
          </button>

          <button className={activePage === "matching" ? "active" : ""} onClick={() => setActivePage("matching")}>
            Opportunities
          </button>

          <button className={activePage === "gaps" ? "active" : ""} onClick={() => setActivePage("gaps")}>
            Skill Gaps
          </button>

          <button className={activePage === "teams" ? "active" : ""} onClick={() => setActivePage("teams")}>
            Teams
          </button>
        </nav>

        <div className="nav-profile">
          <div className="mini-avatar">{getInitials(authUser.name)}</div>
          <span>{authUser.name || "Student"}</span>
          <button className="logout-btn" onClick={handleLogout}>Log out</button>
        </div>
      </header>

      <main>
        {activePage === "dashboard" && renderDashboard()}
        {activePage === "passport" && renderPassport()}
        {activePage === "matching" && renderMatching()}
        {activePage === "gaps" && renderGaps()}
        {activePage === "teams" && renderTeams()}
      </main>

      {selectedEvidence && (
        <div className="modal-overlay" onClick={() => setSelectedEvidence(null)}>
          <div className="evidence-detail-modal" onClick={(event) => event.stopPropagation()}>
            <button className="close-btn" onClick={() => setSelectedEvidence(null)}>×</button>
            <p className="small-label">EVIDENCE DETAIL</p>
            <h2>{selectedEvidence.item.title}</h2>
            <p className="evidence-modal-description">{selectedEvidence.item.description || "Evidence submitted for this skill."}</p>
            <div className="evidence-modal-facts"><span>Type<strong>{selectedEvidence.item.type}</strong></span><span>Status<strong className={selectedEvidence.item.status}>{selectedEvidence.item.status === "verified" ? "✓ Verified" : "⏳ Pending"}</strong></span><span>Supports<strong>{selectedEvidence.skill?.skillName || "Profile skill"}</strong></span></div>
            <p className="evidence-method">Verification method: Evidence status recorded by SkillBridge verification workflow.</p>
            {selectedEvidence.item.link && <a className="primary-btn evidence-view-link" href={selectedEvidence.item.link} target="_blank" rel="noreferrer">View evidence ↗</a>}
          </div>
        </div>
      )}

      {selectedMatch && (
        <div className="modal-overlay">
          <div className="match-modal">
            <button className="close-btn" onClick={() => setSelectedMatch(null)}>×</button>
            {(() => {
              const analysis = getMatchAnalysis(selectedMatch);
              const evidence = analysis.matchedSkills.flatMap((skill) => (skill.evidence || [])
                .filter((item) => item.status === "verified")
                .map((item) => ({ skill: skill.skillName, item })));
              return (
                <>
                  <p className="small-label">MATCH REPORT</p>
                  <h2>Your Match Analysis</h2>
                  <div className="match-report-score">
                    <strong>{analysis.score}% Match</strong>
                    <span>{analysis.score ? `Your profile currently meets ${analysis.matchedSkills.length} of ${selectedMatch.requiredSkills.length} key skills required for this role.` : "You currently don't have any verified skills that directly match the key requirements for this role."}</span>
                  </div>

                  <section className="modal-section match-overview">
                    <div className="modal-section-heading"><h3>Match Overview</h3><span className={`match-strength ${analysis.strength.toLowerCase().replace(" ", "-")}`}>{analysis.strength}</span></div>
                    <div className="overview-stats"><span>Match Score <strong>{analysis.score}%</strong></span><span>Requirements <strong>✓ {analysis.matchedSkills.length} matched</strong></span><span><strong>○ {analysis.missingSkills.length} missing</strong></span></div>
                    <div className="match-progress"><div style={{ width: `${analysis.score}%` }} /></div>
                  </section>

                  {analysis.matchedSkills.length > 0 && <section className="modal-section">
                    <h3>✓ Skills That Match</h3>
                    {analysis.matchedSkills.map((skill) => {
                      const verifiedItems = (skill.evidence || []).filter((item) => item.status === "verified");
                      return <div className="report-skill matched-skill" key={skill._id || skill.skillName}>
                        <div className="report-skill-head"><strong>✓ {skill.skillName}</strong><span className="verified-label">Verified</span></div>
                        <p>Evidence: {verifiedItems.length ? verifiedItems.map((item) => `${item.type}: ${item.title}`).join(" • ") : "No verified evidence available."}</p>
                        <small>Why it matters: {getSkillReason(skill.skillName, selectedMatch.role)}</small>
                      </div>;
                    })}
                  </section>}

                  {analysis.missingSkills.length > 0 && <section className="modal-section">
                    <h3>⚠ Missing Skills</h3>
                    {analysis.missingSkills.map((skill) => <div className="report-skill missing-skill" key={skill}>
                      <div className="report-skill-head"><strong>⚠ {skill}</strong><span>Not verified</span></div>
                      <p>Why it matters: {getMissingReason(skill, selectedMatch.role)}</p>
                      <button type="button" className="modal-action" onClick={() => { setSelectedMatch(null); setActivePage("dashboard"); }}>Add verified evidence</button>
                    </div>)}
                  </section>}

                  <section className="modal-section calculation-section">
                    <h3>How Your Score Was Calculated</h3>
                    <p>Required skills: <strong>{selectedMatch.requiredSkills.length}</strong></p>
                    <p>Verified matching skills: <strong>{analysis.matchedSkills.length}</strong></p>
                    <div className="calculation-result">{analysis.matchedSkills.length} / {selectedMatch.requiredSkills.length} = {analysis.score}% match</div>
                    <small>Only verified skills count toward this score.</small>
                  </section>

                  <section className="modal-section">
                    <h3>Evidence Supporting This Match</h3>
                    {evidence.length ? evidence.map(({ skill, item }) => <div className="evidence-row report-evidence" key={item._id}>
                      <strong>✓ {skill}</strong><span>{item.type}: {item.title}<br /><b>Status: Verified</b></span>
                    </div>) : <p className="empty-report">No verified evidence available.</p>}
                  </section>

                  <section className="improve-section">
                    <h3>Improve Your Match</h3>
                    <p>Your fastest way to improve this match is to develop and verify {analysis.missingSkills.join(" and ") || "more relevant evidence"}.</p>
                    {analysis.missingSkills[0] && <strong>Next best step: Build or add verified evidence for {analysis.missingSkills[0]}.</strong>}
                    <button type="button" className="primary-btn modal-action" onClick={() => { setSelectedMatch(null); setActivePage("dashboard"); }}>Add Evidence</button>
                  </section>

                  <div className="fair-match">🔒 <strong>Fair Matching</strong><p>Recommendations are based on verified skills and relevant evidence, not protected or irrelevant personal attributes.</p></div>
                </>
              );
            })()}
          </div>
        </div>
      )}
{selectedTeam && (
  <div className="modal-overlay">
    <div className="match-modal">
      <button
        className="close-btn"
        onClick={() => setSelectedTeam(false)}
      >
        ×
      </button>

      <p className="small-label">TEAM DETAILS</p>

      <h2>Smart Health Assistant</h2>

      <p>
        This team combines frontend, AI/ML and UX design skills.
      </p>

      <div className="evidence-row">
        <strong>You</strong>
        <span>React · JavaScript · UI · Frontend</span>
      </div>

      <div className="evidence-row">
        <strong>Aarav</strong>
        <span>Python · ML · Data Science</span>
      </div>

      <div className="evidence-row">
        <strong>Ananya</strong>
        <span>Figma · UX · User Research</span>
      </div>
    </div>
  </div>
)}
      <footer>
        <div>
          <strong>SkillBridge</strong>
          <p>Evidence-based talent matching for students.</p>
        </div>
        <span>Built for SOA IDEATHON • S30</span>
      </footer>
    </div>
  );
}

export default App;

/* Legacy duplicated component retained below for reference.
  const renderDashboard = () => (
    <>
      <div className="welcome">
        <div>
          <p className="small-label">STUDENT DASHBOARD</p>
          <h1>Build your skills.<br />Prove your potential.</h1>
          <p className="subtitle">
            Your verified skills, real evidence and explainable opportunities
            — all in one place.
          </p>
          <button
            className="primary-btn"
            onClick={() => setActivePage("passport")}
          >
            View My Skill Passport →
          </button>
        </div>

        <div className="profile-card">
          <div className="avatar">RM</div>
          <h2>Rishita Mishra</h2>
          <p>Computer Science Student</p>
          <div className="profile-score">
            <span>Profile Strength</span>
            <strong>82%</strong>
          </div>
          <div className="progress">
            <div style={{ width: "82%" }}></div>
          </div>
        </div>
      </div>

      <div className="stats">
        <div className="stat-card">
          <span>Verified Skills</span>
          <strong>12</strong>
          <small>↑ 3 this month</small>
        </div>

        <div className="stat-card">
          <span>Evidence Items</span>
          <strong>18</strong>
          <small>Projects & coursework</small>
        </div>

        <div className="stat-card">
          <span>Best Match</span>
          <strong>92%</strong>
          <small>InnovateX Internship</small>
        </div>

        <div className="stat-card">
          <span>Skill Gaps</span>
          <strong>4</strong>
          <small>Actionable recommendations</small>
        </div>
      </div>

      <div className="live-status-card">
        <div className="live-status-header">
          <div className="status-pill">
            <span className="status-dot"></span>
            Live backend status
          </div>
          <span className="status-badge">MongoDB</span>
        </div>

        {backendStatus.loading ? (
          <p className="status-text">Connecting to backend and database...</p>
        ) : backendStatus.error ? (
          <p className="status-error">Error: {backendStatus.error}</p>
        ) : (
          <>
            <p className="status-text success">
              Connected successfully — the app is reading live student records from MongoDB.
            </p>
            <ul className="status-list">
              {backendStudents.length > 0 ? (
                backendStudents.map((student) => (
                  <li key={student._id || student.name}>
                    <strong>{student.name}</strong>
                    <span>{student.branch}</span>
                    <em>{student.skills?.length || 0} skills</em>
                  </li>
                ))
              ) : (
                <li>No student records yet.</li>
              )}
            </ul>
          </>
        )}
      </div>

      <div className="student-form-card">
        <div className="section-heading compact-heading">
          <div>
            <p className="small-label">STUDENT DATA ENTRY</p>
            <h2>{editingId ? "Update student record" : "Add a student"}</h2>
          </div>
          {editingId && (
            <button type="button" className="text-btn" onClick={resetForm}>
              Cancel edit
            </button>
          )}
        </div>

        <form onSubmit={handleFormSubmit} className="student-form">
          <div className="student-form-grid">
            <label>
              <span>Name</span>
              <input
                type="text"
                name="name"
                value={studentForm.name}
                onChange={handleInputChange}
                placeholder="Student name"
                required
              />
            </label>

            <label>
              <span>Branch</span>
              <input
                type="text"
                name="branch"
                value={studentForm.branch}
                onChange={handleInputChange}
                placeholder="Computer Science"
                required
              />
            </label>

            <label>
              <span>Skill name</span>
              <input
                type="text"
                name="skillName"
                value={studentForm.skillName}
                onChange={handleInputChange}
                placeholder="React"
                required
              />
            </label>

            <label className="full-width">
              <span>Source</span>
              <input
                type="text"
                name="source"
                value={studentForm.source}
                onChange={handleInputChange}
                placeholder="Coursework, project, competition"
                required
              />
            </label>

            <label className="full-width">
              <span>Evidence link</span>
              <input
                type="url"
                name="evidenceLink"
                value={studentForm.evidenceLink}
                onChange={handleInputChange}
                placeholder="https://example.com/evidence"
              />
            </label>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              name="verified"
              checked={studentForm.verified}
              onChange={handleInputChange}
            />
            <span>Verified credential</span>
          </label>

          <div className="form-actions">
            <button className="primary-btn" type="submit" disabled={submitting}>
              {submitting ? "Saving..." : editingId ? "Update student" : "Save student"}
            </button>
          </div>

          {formMessage && <p className="form-message">{formMessage}</p>}
        </form>
      </div>

      <div className="backend-list-card">
        <div className="section-heading compact-heading">
          <div>
            <p className="small-label">DATABASE RECORDS</p>
            <h2>Saved students</h2>
          </div>
        </div>

        <div className="student-list">
          {backendStudents.length > 0 ? (
            backendStudents.map((student) => (
              <div className="student-row" key={student._id || student.name}>
                <div>
                  <strong>{student.name}</strong>
                  <p>{student.branch}</p>
                  <small>
                    {student.skills?.map((skill) => skill.skillName).join(", ") || "No skills"}
                  </small>
                </div>
                <div className="student-row-actions">
                  <button type="button" className="outline-btn small-btn" onClick={() => handleEdit(student)}>
                    Edit
                  </button>
                  <button type="button" className="danger-btn small-btn" onClick={() => handleDelete(student._id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="no-data">No student records available.</p>
          )}
        </div>
      </div>

      <div className="section-heading">
        <div>
          <p className="small-label">YOUR SKILLS</p>
          <h2>Verified Skill Profile</h2>
        </div>
        <button className="text-btn" onClick={() => setActivePage("passport")}>
          See all skills →
        </button>
      </div>

      <div className="skills-grid">
        {skills.map((skill) => (
          <div className="skill-card" key={skill.name}>
            <div className="skill-top">
              <h3>{skill.name}</h3>
              <span>{skill.level}%</span>
            </div>

            <div className="progress">
              <div style={{ width: `${skill.level}%` }}></div>
            </div>
<div className="evidence-list">
  {skill.evidence.map((item, index) => (
    <p key={index}>✓ {item}</p>
  ))}
</div>
           
          </div>
        ))}
      </div>

      <div className="section-heading">
        <div>
          <p className="small-label">RECOMMENDED FOR YOU</p>
          <h2>Top Internship Matches</h2>
        </div>
        <button className="text-btn" onClick={() => setActivePage("matching")}>
          View all →
        </button>
      </div>

      <div className="matches-grid">
        {matches.map((match) => (
          <div className="match-card" key={match.company}>
            <div className="match-header">
              <div className="company-icon">
                {match.company.charAt(0)}
              </div>
              <div>
                <h3>{match.role}</h3>
                <p>{match.company}</p>
              </div>
              <div className="match-score">{match.match}%</div>
            </div>

            <div className="tag-container">
              {match.skills.map((skill) => (
                <span className="tag" key={skill}>
                  ✓ {skill}
                </span>
              ))}
            </div>

            <p className="missing">
              Missing: <strong>{match.missing.join(", ") || "None"}</strong>
            </p>

           <button
  className="outline-btn"
  onClick={() => setSelectedMatch(match)}
>
  Why this match?
</button> 
          </div>
        ))}
      </div>
    </>
  );

  const renderPassport = () => (
    <div>
      <div className="page-title">
        <p className="small-label">VERIFIABLE SKILL PASSPORT</p>
        <h1>Your Skills, Backed by Evidence</h1>
        <p>
          Every skill in your passport is connected to coursework, projects,
          competitions or other evidence.
        </p>
      </div>

      <div className="passport-layout">
        <div className="passport-profile">
          <div className="big-avatar">RM</div>
          <h2>Rishita Mishra</h2>
          <p>B.Tech Computer Science</p>
          <div className="verified-badge">✓ Verified Profile</div>

          <div className="passport-info">
            <span>Projects</span>
            <strong>6</strong>
          </div>
          <div className="passport-info">
            <span>Certificates</span>
            <strong>4</strong>
          </div>
          <div className="passport-info">
            <span>Competitions</span>
            <strong>3</strong>
          </div>
        </div>

        <div className="passport-skills">
          <h2>Skill Evidence</h2>

          {skills.map((skill) => (
            <div className="evidence-card" key={skill.name}>
              <div>
                <div className="skill-top">
                  <h3>{skill.name}</h3>
                  <span>{skill.level}%</span>
                </div>
                <p>Evidence: {skill.evidence}</p>
              </div>
              <span className="verified">VERIFIED</span>
            </div>
          ))}
        </div>
      </div>
      <div className="evidence-section">
  <div className="section-heading">
    <div>
      <p className="small-label">VERIFIED EVIDENCE</p>
      <h2>Evidence Behind Your Skills</h2>
    </div>
  </div>

  <div className="evidence-grid">

    <div className="evidence-item">
      <div className="evidence-icon">🎓</div>
      <div>
        <h3>Coursework</h3>
        <p>DSA & Java Programming Coursework</p>
        <span className="verified">✓ VERIFIED</span>
      </div>
    </div>

    <div className="evidence-item">
      <div className="evidence-icon">💻</div>
      <div>
        <h3>Projects</h3>
        <p>Web Development & React Project</p>
        <span className="verified">✓ VERIFIED</span>
      </div>
    </div>

    <div className="evidence-item">
      <div className="evidence-icon">🏆</div>
      <div>
        <h3>Competitions</h3>
        <p>Hackathon & Technical Competitions</p>
        <span className="verified">✓ VERIFIED</span>
      </div>
    </div>

    <div className="evidence-item">
      <div className="evidence-icon">📜</div>
      <div>
        <h3>Micro-Credentials</h3>
        <p>Web Development & Programming Certificate</p>
        <span className="verified">✓ VERIFIED</span>
      </div>
    </div>

  </div>
</div>
    </div>
    

  );

  const renderMatching = () => (
    <div>
      <div className="page-title">
        <p className="small-label">EXPLAINABLE MATCHING</p>
        <h1>Opportunities Matched to You</h1>
        <p>
          We explain exactly why an internship matches your profile and what
          skills you may still need.
        </p>
      </div>

      <div className="matches-large">
        {matches.map((match) => (
          <div className="large-match-card" key={match.company}>
            <div className="large-match-top">
              <div>
                <p className="company-name">{match.company}</p>
                <h2>{match.role}</h2>
              </div>

              <div className="big-match-score">
                {match.match}%
                <small>Match</small>
              </div>
            </div>

            <div className="explanation">
              <h3>Why you match</h3>
              <p>
                Your verified experience in{" "}
                <strong>{match.skills.join(", ")}</strong> supports this
                recommendation.
              </p>
            </div>

            <div className="gap-box">
              <span>SKILL GAP</span>
              <strong>{match.missing}</strong>
              <p>Improving this skill could increase your match score.</p>
            </div>

            <button className="primary-btn">
              View Opportunity →
            </button>
          </div>
        ))}
      </div>
    </div>
  );
const renderTeams = () => (
  <div>
    <div className="page-title">
      <p className="small-label">MULTIDISCIPLINARY TEAM MATCHING</p>
      <h1>Find Your Perfect Team</h1>
      <p>
        Build stronger teams by combining complementary skills,
        experience and verified evidence.
      </p>
    </div>

    <div className="team-list">

      <div className="team-card">
        <div className="team-header">
          <div>
            <p className="company-name">AI Healthcare Challenge</p>
            <h2>Smart Health Assistant</h2>
          </div>

          <div className="team-score">
            94%
            <small>Team Fit</small>
          </div>
        </div>

        <div className="team-members">

          <div className="team-member">
            <div className="member-avatar">RM</div>
            <div>
              <strong>You</strong>
              <p>React • JavaScript • UI</p>
            </div>
            <span className="member-role">Frontend</span>
          </div>

          <div className="team-member">
            <div className="member-avatar">AK</div>
            <div>
              <strong>Aarav</strong>
              <p>Python • ML • Data Science</p>
            </div>
            <span className="member-role">AI / ML</span>
          </div>

          <div className="team-member">
            <div className="member-avatar">AS</div>
            <div>
              <strong>Ananya</strong>
              <p>Figma • UX • User Research</p>
            </div>
            <span className="member-role">UX Design</span>
          </div>

        </div>

        <div className="team-reason">
          <h3>Why this team?</h3>
          <p>
            Your frontend skills complement Aarav's machine-learning
            expertise and Ananya's UX design skills.
          </p>
        </div>

        <button className="primary-btn">
          View Team →
        </button>
      </div>

    </div>
  </div>
);
  const renderGaps = () => (
    <div>
      <div className="page-title">
        <p className="small-label">PERSONALIZED DEVELOPMENT</p>
        <h1>Your Skill Gaps</h1>
        <p>
          Focus on the skills that can make the biggest difference to your
          future opportunities.
        </p>
      </div>

      <div className="gap-list">
        <div className="gap-item">
          <div className="gap-number">01</div>
          <div>
            <h2>Advanced React</h2>
            <p>
              Required by 7 of your top internship matches. Your current
              React proficiency is 72%.
            </p>
          </div>
          <span className="priority high">HIGH PRIORITY</span>
        </div>

        <div className="gap-item">
          <div className="gap-number">02</div>
          <div>
            <h2>SQL</h2>
            <p>
              Strengthen database fundamentals to unlock software and data
              internships.
            </p>
          </div>
          <span className="priority high">HIGH PRIORITY</span>
        </div>

        <div className="gap-item">
          <div className="gap-number">03</div>
          <div>
            <h2>Spring Boot</h2>
            <p>
              Appears as a requirement in several Java backend opportunities.
            </p>
          </div>
          <span className="priority medium">MEDIUM</span>
        </div>

        <div className="gap-item">
          <div className="gap-number">04</div>
          <div>
            <h2>TypeScript</h2>
            <p>
              A useful addition to your React profile for modern frontend
              roles.
            </p>
          </div>
          <span className="priority medium">MEDIUM</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="app">
      <header className="navbar">
        <div className="logo" onClick={() => setActivePage("dashboard")}>
          <div className="logo-mark">S</div>
          <div>
            <strong>SkillBridge</strong>
            <span>VERIFIED TALENT</span>
          </div>
        </div>

        <nav>
          <button
            className={activePage === "dashboard" ? "active" : ""}
            onClick={() => setActivePage("dashboard")}
          >
            Dashboard
          </button>

          <button
            className={activePage === "passport" ? "active" : ""}
            onClick={() => setActivePage("passport")}
          >
            Skill Passport
          </button>

          <button
            className={activePage === "matching" ? "active" : ""}
            onClick={() => setActivePage("matching")}
          >
            Opportunities
          </button>

          <button
            className={activePage === "gaps" ? "active" : ""}
            onClick={() => setActivePage("gaps")}
          >
            Skill Gaps
          </button>
          <button
  className={activePage === "teams" ? "active" : ""}
  onClick={() => setActivePage("teams")}
>
  Teams
</button>
        </nav>

        <div className="nav-profile">
          <div className="mini-avatar">RM</div>
          <span>Rishita</span>
        </div>
      </header>

      <main>
        {activePage === "dashboard" && renderDashboard()}
        {activePage === "passport" && renderPassport()}
        {activePage === "matching" && renderMatching()}
        {activePage === "gaps" && renderGaps()}
        {activePage === "teams" && renderTeams()}
      
      </main>
{selectedMatch && (
  <div className="modal-overlay">
    <div className="match-modal">

      <button
        className="close-btn"
        onClick={() => setSelectedMatch(null)}
      >
        ×
      </button>

      <p className="small-label">MATCH EXPLANATION</p>

      <h2>Why are you a {selectedMatch.match}% match?</h2>

      <p>
        This recommendation is based on your verified skills
        and supporting evidence.
      </p>

      <div className="modal-section">
        <h3>✓ Skills supporting this match</h3>

        {selectedMatch.skills.map((skill) => {
          const skillData = skills.find(
            (item) => item.name === skill
          );

          return (
            <div className="evidence-row" key={skill}>
              <strong>{skill}</strong>

              <span>
                {skillData
                  ? skillData.evidence.join(" • ")
                  : "Verified evidence"}
              </span>
            </div>
          );
        })}
      </div>

      <div className="modal-gap">
        <span>SKILL GAP</span>
        <h3>⚠ {selectedMatch.missing}</h3>
        <p>
          Developing this skill could improve your eligibility
          for this opportunity.
        </p>
      </div>

      <div className="fair-match">
        🔒 <strong>Fair matching</strong>
        <p>
          Recommendations are based on skills and relevant evidence,
          not protected or irrelevant personal attributes.
        </p>
      </div>

    </div>
  </div>
)}
      <footer>
        <div>
          <strong>SkillBridge</strong>
          <p>Evidence-based talent matching for students.</p>
        </div>
        <span>Built for SOA IDEATHON • S30</span>
      </footer>
    </div>
  );
}

export default App;
*/
