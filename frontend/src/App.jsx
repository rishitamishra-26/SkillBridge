import { useEffect, useState } from "react";
import "./App.css";
import { indianInstitutions } from "./data/indianInstitutions";
import SkillPassport from "./components/SkillPassport";
import Opportunities from "./components/OpportunityViewEnhanced";
import ResumePage from "./components/ResumePage";
import SkillGaps from "./components/SkillGapsView";
import InternshipLogo from "./components/InternshipLogo";
import ProfilePhoto from "./components/ProfilePhoto";
import AuthCaptcha from "./components/AuthCaptcha";
import OtpInput from "./components/OtpInput";
import SkillIcon from "./components/SkillIcon";
import { expandSkillRecords, formatSkillName, normalizeSkillName, normalizeSkills } from "./utils/skillUtils";

const emptyForm = {
  name: "",
  branch: "",
  college: "",
  yearSemester: "",
  profileHeadline: "",
  city: "",
  state: "",
  country: "India",
  phone: "",
  github: "",
  linkedin: "",
  portfolio: "",
  bio: "",
  careerGoal: "",
  targetRole: "",
  profileImageUrl: "",
  skills: [{ skillName: "", evidence: [{ type: "project", title: "", description: "", link: "" }] }],
};

const getInitials = (name = "Student") => name
  .split(" ")
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => part[0].toUpperCase())
  .join("");

function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [onboardingFinished, setOnboardingFinished] = useState(false);
  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [authUser, setAuthUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("skillbridge_user")) || null;
    } catch {
      return null;
    }
  });
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", confirmPassword: "", captchaToken: "" });
  const [authMessage, setAuthMessage] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authFlow, setAuthFlow] = useState("auth");
  const [authOtp, setAuthOtp] = useState("");
  const [authOtpEmail, setAuthOtpEmail] = useState("");
  const [authPasswordVisible, setAuthPasswordVisible] = useState(false);
  const [authConfirmVisible, setAuthConfirmVisible] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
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
  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [profilePhotoRemoved, setProfilePhotoRemoved] = useState(false);
  const [evidenceFiles, setEvidenceFiles] = useState({});
  const [evidenceUploadOpen, setEvidenceUploadOpen] = useState({});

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
      if (authMode === "register" && authForm.password !== authForm.confirmPassword) throw new Error("Passwords do not match");
      const endpoint = authMode === "login" ? "login" : "register";
      const response = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authForm),
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "Authentication failed");

      if (data.verificationRequired) { setAuthOtpEmail(authForm.email); setAuthFlow("verify-email"); setAuthMessage("Check your email for a 6-digit verification code."); return; }
      localStorage.setItem("skillbridge_token", data.token); localStorage.setItem("skillbridge_user", JSON.stringify(data.user)); setAuthUser(data.user);
      setAuthForm({ name: "", email: "", password: "", confirmPassword: "", captchaToken: "" });
    } catch (error) {
      setAuthMessage(error.message || "Authentication failed");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const submitAuthFlow = async (endpoint, body) => { setAuthSubmitting(true); setAuthMessage(""); try { const response = await fetch(`${API_URL}/auth/${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Authentication request failed"); return data; } catch (error) { setAuthMessage(error.message); return null; } finally { setAuthSubmitting(false); } };
  const verifyAuthEmail = async () => { const data = await submitAuthFlow("verify-email", { email: authOtpEmail, code: authOtp }); if (data?.token) { localStorage.setItem("skillbridge_token", data.token); localStorage.setItem("skillbridge_user", JSON.stringify(data.user)); setAuthUser(data.user); } };
  const resendAuthEmail = async () => { await submitAuthFlow("resend-verification", { email: authOtpEmail }); };
  const passwordStrength = (password) => password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password) ? "Strong" : password.length >= 8 ? "Fair" : "Weak";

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
    setProfilePhotoFile(null);
    setProfilePhotoRemoved(false);
    setEvidenceFiles({});
    setEvidenceUploadOpen({});
    setShowProfileEditor(false);
  };

  const getEvidenceKey = (skill, skillIndex) => skill.id || skill._id || `${skill.skillName || "skill"}-${skillIndex}`;
  const handleEvidenceFiles = (skill, skillIndex, event) => {
    const selectedFiles = Array.from(event.target.files || []);
    if (!selectedFiles.length) return;
    const acceptedFiles = selectedFiles.filter((file) => ["application/pdf", "image/jpeg", "image/png"].includes(file.type));
    const key = getEvidenceKey(skill, skillIndex);
    setEvidenceFiles((current) => ({ ...current, [key]: [...(current[key] || []), ...acceptedFiles.map((file) => ({ file, name: file.name, type: file.type, preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : "" }))] }));
    event.target.value = "";
  };
  const removeEvidenceFile = (skill, skillIndex, fileIndex) => {
    const key = getEvidenceKey(skill, skillIndex);
    setEvidenceFiles((current) => ({ ...current, [key]: (current[key] || []).filter((_, index) => index !== fileIndex) }));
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
      profileHeadline: studentForm.profileHeadline,
      city: studentForm.city,
      state: studentForm.state,
      country: studentForm.country,
      phone: studentForm.phone,
      github: studentForm.github,
      linkedin: studentForm.linkedin,
      portfolio: studentForm.portfolio,
      bio: studentForm.bio,
      careerGoal: studentForm.careerGoal,
      targetRole: studentForm.targetRole,
      profileImageUrl: studentForm.profileImageUrl,
      skills: studentForm.skills.filter((skill) => skill.skillName.trim()).map((skill) => ({
        id: skill.id,
        skillName: skill.skillName,
        evidence: skill.evidence.filter((item) => item.title.trim()).map((item) => ({ ...item, id: item.id })),
      })),
    };

    try {
      const onboardingStudentId = onboardingMode ? profileStudent?._id : null;
      const targetId = editingId || onboardingStudentId;
      const method = targetId ? "PUT" : "POST";
      const url = targetId ? `${API_URL}/students/${targetId}` : `${API_URL}/students`;
      if (onboardingMode) payload.onboardingCompleted = onboardingStep === 2;
      if (onboardingMode) payload.onboardingStep = onboardingStep === 1 ? 2 : 3;

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save student");
      }

      const savedStudentId = data._id || targetId;
      if (savedStudentId && (profilePhotoFile || profilePhotoRemoved)) {
        if (profilePhotoRemoved && !profilePhotoFile) {
          await fetch(`${API_URL}/students/${savedStudentId}/profile-image`, { method: "DELETE", headers: getAuthHeaders() });
        } else if (profilePhotoFile) {
          const photoPayload = new FormData();
          photoPayload.append("profileImage", profilePhotoFile);
          const photoResponse = await fetch(`${API_URL}/students/${savedStudentId}/profile-image`, { method: "POST", headers: getAuthHeaders(), body: photoPayload });
          const photoData = await photoResponse.json();
          if (!photoResponse.ok) throw new Error(photoData.error || "Profile photo upload failed");
          data.profileImageUrl = photoData.profileImageUrl;
        }
      }

      if (onboardingMode) {
        setBackendStudents([data]);
        if (onboardingStep === 1) {
          setOnboardingStep(2);
          setFormMessage("Personal information saved. Add skills and evidence, or continue with an empty profile.");
        } else {
          setOnboardingFinished(true);
          setFormMessage("Profile saved. Welcome to your dashboard.");
        }
      } else {
        setFormMessage(editingId ? "Student updated successfully." : "Student added successfully.");
        resetForm();
        await fetchStudents();
        setShowProfileEditor(false);
      }
    } catch (error) {
      setFormMessage(error.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (student, focusSkill = "") => {
    const savedSkills = student.skills?.length ? student.skills.flatMap((skill) => normalizeSkills(skill.skillName).map((skillName) => ({
      id: skill._id,
      skillName: formatSkillName(skillName),
      category: skill.category || "Other",
      proficiency: skill.proficiency || "Beginner",
      experience: skill.experience || "",
      learningSource: skill.learningSource || "",
      description: skill.description || "",
      evidence: (skill.evidence || []).map((item) => ({ id: item._id, type: item.type, title: item.title, description: item.description, link: item.link, source: item.source, issuer: item.issuer, credentialId: item.credentialId, issueDate: item.issueDate, fileUrl: item.fileUrl, verificationMessage: item.verificationMessage, verificationSignals: item.verificationSignals, status: item.status })),
    }))) : emptyForm.skills;
    setEditingId(student._id);
    setStudentForm({
      name: student.name || "",
      branch: student.branch || "",
      college: student.college || "",
      yearSemester: student.yearSemester || "",
      profileHeadline: student.profileHeadline || "",
      city: student.city || "",
      state: student.state || "",
      country: student.country || "India",
      phone: student.phone || "",
      github: student.github || "",
      linkedin: student.linkedin || "",
      portfolio: student.portfolio || "",
      bio: student.bio || "",
      careerGoal: student.careerGoal || "",
      targetRole: student.targetRole || "",
      profileImageUrl: student.profileImageUrl || "",
      skills: focusSkill ? [{ ...(savedSkills.find((skill) => normalizeSkillName(skill.skillName) === normalizeSkillName(focusSkill)) || { evidence: [{ type: "project", title: "", description: "", link: "" }] }), skillName: formatSkillName(focusSkill) }, ...savedSkills.filter((skill) => normalizeSkillName(skill.skillName) !== normalizeSkillName(focusSkill))] : savedSkills,
    });
    setFormMessage("Editing existing student.");
    setActivePage("dashboard");
    setShowProfileEditor(true);
  };

  const openEvidenceFlow = (skillName = "") => {
    if (profileStudent) handleEdit(profileStudent, skillName);
    else setShowProfileEditor(true);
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
      const response = await fetch(`${API_URL}/students/${studentId}/skills/${skillId}/evidence/${evidenceId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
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
            evidence: skill.evidence.map((item) => {
              const updatedSkill = data.skills?.find((savedSkill) => savedSkill._id === skillId);
              const updatedEvidence = updatedSkill?.evidence?.find((savedItem) => savedItem._id === evidenceId);
              return item.id === evidenceId || item._id === evidenceId ? { ...item, ...updatedEvidence, status: updatedEvidence?.status || "processing" } : item;
            }),
          };
        }),
      }));
      await fetchStudents();
      setFormMessage(data.skills?.some((skill) => skill.evidence?.some((item) => item.status === "verified")) ? "Verification completed and your Skill Passport was updated." : "Evidence submitted for review. It was not marked verified automatically.");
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
  const profileSkills = expandSkillRecords(profileStudent?.skills || []);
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
    skillName: skill.skillName,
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
  const profileHasPersonalInfo = Boolean(profileStudent?.name && profileStudent?.branch && profileStudent?.college && profileStudent?.yearSemester);
  const legacyProfileComplete = profileHasPersonalInfo && profileStudent?.skills?.length > 0 && profileStudent?.onboardingStep !== 2;
  const onboardingMode = !backendStatus.loading && Boolean(profileStudent) && !onboardingFinished && profileStudent?.onboardingCompleted !== true && !legacyProfileComplete;
  useEffect(() => {
    if (profileStudent?.onboardingCompleted !== true && profileStudent) {
      setOnboardingStep(profileStudent.onboardingStep === 2 || profileHasPersonalInfo ? 2 : 1);
    }
  }, [profileHasPersonalInfo, profileStudent]);
  useEffect(() => {
    if (!onboardingMode || editingId || !profileStudent) return;
    setStudentForm((current) => ({
      ...current,
      name: current.name || profileStudent.name || authUser?.name || "",
      branch: current.branch || profileStudent.branch || "",
      college: current.college || profileStudent.college || "",
      yearSemester: current.yearSemester || profileStudent.yearSemester || "",
      skills: profileStudent.skills?.length ? profileStudent.skills : current.skills,
    }));
  }, [authUser, editingId, onboardingMode, profileStudent]);
  const getSkillStatus = (skill) => {
    const evidence = skill.evidence || [];
    const verifiedCount = evidence.filter((item) => item.status === "verified").length;
    if (!verifiedCount) return "PENDING";
    if (verifiedCount === evidence.length) return "VERIFIED";
    return "PARTIALLY VERIFIED";
  };

  const renderAuth = () => {
    const isVerify = authFlow === "verify-email";
    const isResetVerify = authFlow === "verify-reset";
    const isForgot = authFlow === "forgot";
    const isReset = authFlow === "reset";
    return <div className="auth-page"><div className="auth-aside"><div className="auth-brand"><span className="logo-mark">S</span><strong>SkillBridge</strong></div><p className="small-label">VERIFIED TALENT NETWORK</p><h1>Build verified skills.<br />Prove what you know.<br />Unlock opportunities.</h1><p>Build credibility, verify your skills, and connect with opportunities that match your potential.</p><div className="auth-benefits"><span>✓ <b>Verify Your Skills</b><small>Add evidence and get verified</small></span><span>◌ <b>Build Your Profile</b><small>Create a profile that stands out</small></span><span>↗ <b>Find Opportunities</b><small>Match with the right opportunities</small></span></div></div><div className="auth-panel">{(isVerify || isResetVerify) ? <><div className="auth-flow-icon">{isResetVerify ? "⌘" : "✉"}</div><div className="auth-panel-head"><p className="small-label">{isResetVerify ? "PASSWORD RECOVERY" : "EMAIL VERIFICATION"}</p><h2>{isResetVerify ? "Verify reset code" : "Verify your email"}</h2><p>We sent a 6-digit code to <strong>{authOtpEmail.replace(/(^.).*(@.*$)/, "$1***$2")}</strong>.</p></div><OtpInput value={authOtp} onChange={setAuthOtp} />{authMessage && <p className="auth-error">{authMessage}</p>}<button className="auth-submit" type="button" onClick={isVerify ? verifyAuthEmail : async () => { const data = await submitAuthFlow("verify-reset-code", { email: authOtpEmail, code: authOtp }); if (data) { setAuthFlow("reset"); setAuthMessage(""); } }} disabled={authSubmitting || authOtp.length !== 6}>{authSubmitting ? "Verifying..." : isVerify ? "Verify Email" : "Verify Code"}<span>→</span></button>{!isResetVerify && <button className="auth-link-button" type="button" onClick={resendAuthEmail} disabled={authSubmitting}>Resend Code</button>}<button className="auth-link-button" type="button" onClick={() => { setAuthFlow("auth"); setAuthMode("login"); setAuthMessage(""); }}>Back to Sign In</button></> : <><div className="auth-panel-head"><p className="small-label">{isReset ? "PASSWORD RECOVERY" : isForgot ? "PASSWORD RECOVERY" : authMode === "login" ? "WELCOME BACK" : "GET STARTED"}</p><h2>{isReset ? "Reset your password" : isForgot ? "Forgot Password?" : authMode === "login" ? "Sign in to SkillBridge" : "Create your SkillBridge account"}</h2><p>{isReset ? "Choose a new password for your account." : isForgot ? "Enter your email and we will send a reset code." : authMode === "login" ? "Continue building your verified profile." : "Join thousands of learners and professionals."}</p></div><form className="auth-form" onSubmit={isReset ? async (event) => { event.preventDefault(); const data = await submitAuthFlow("reset-password", { email: authOtpEmail, code: authOtp, password: authForm.password, confirmPassword: authForm.confirmPassword }); if (data) { setAuthFlow("auth"); setAuthMode("login"); setAuthMessage(data.message); } } : isForgot ? async (event) => { event.preventDefault(); const data = await submitAuthFlow("forgot-password", { email: authForm.email, captchaToken: authForm.captchaToken }); if (data) { setAuthOtpEmail(authForm.email); setAuthFlow("verify-reset"); setAuthMessage(data.message); } } : handleAuthSubmit}>{!isReset && authMode === "register" && <label>Full name<input required name="name" value={authForm.name} onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })} placeholder="Your full name" /></label>}{!isReset && <label>Email address<input required type="email" name="email" value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} placeholder="Your email address" /></label>}<label>{isReset ? "New password" : "Password"}<span className="password-field"><input required minLength="8" type={authPasswordVisible ? "text" : "password"} name="password" value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} placeholder="At least 8 characters" /><button type="button" onClick={() => setAuthPasswordVisible(!authPasswordVisible)} aria-label="Toggle password visibility">◉</button></span></label>{(authMode === "register" || isReset) && <><small className={`password-strength ${passwordStrength(authForm.password).toLowerCase()}`}>Password strength: {passwordStrength(authForm.password)}</small><label>Confirm password<span className="password-field"><input required type={authConfirmVisible ? "text" : "password"} name="confirmPassword" value={authForm.confirmPassword} onChange={(event) => setAuthForm({ ...authForm, confirmPassword: event.target.value })} placeholder="Confirm your password" /><button type="button" onClick={() => setAuthConfirmVisible(!authConfirmVisible)} aria-label="Toggle confirm password visibility">◉</button></span></label></>}{!isReset && <AuthCaptcha onToken={(captchaToken) => setAuthForm((current) => ({ ...current, captchaToken }))} />}{authMessage && <p className="auth-error">{authMessage}</p>}<button className="auth-submit" type="submit" disabled={authSubmitting}>{authSubmitting ? (isForgot ? "Sending reset code..." : isReset ? "Resetting password..." : authMode === "login" ? "Signing in..." : "Creating account...") : isForgot ? "Send Reset Code" : isReset ? "Reset Password" : authMode === "login" ? "Sign In" : "Create Account"}<span>→</span></button></form>{authMode === "login" && !isForgot && <button className="auth-link-button auth-forgot" type="button" onClick={() => { setAuthFlow("forgot"); setAuthMessage(""); }}>Forgot Password?</button>}{!isForgot && !isReset && <p className="auth-switch">{authMode === "login" ? "New to SkillBridge?" : "Already have an account?"}{" "}<button type="button" onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setAuthMessage(""); }}>{authMode === "login" ? "Create an account" : "Sign in"}</button></p>}{(isForgot || isReset) && <button className="auth-link-button" type="button" onClick={() => { setAuthFlow("auth"); setAuthMode("login"); setAuthMessage(""); }}>Back to Sign In</button>}</>}</div></div>;
  };

  const renderStudentForm = () => (
    <div className={onboardingMode ? "student-form-card onboarding-form" : "student-form-card"}>
      <div className="section-heading compact-heading">
        <div>
          <p className="small-label">{onboardingMode ? `STEP ${onboardingStep} OF 2` : "PROFILE"}</p>
          <h2>{onboardingMode ? (onboardingStep === 1 ? "Personal information" : "My skills & evidence") : editingId ? "Update your profile" : "Build your skill passport"}</h2>
          {onboardingMode && <div className="onboarding-progress-label"><span className={onboardingStep === 1 ? "active" : "complete"}>1 Personal Info</span><i>→</i><span className={onboardingStep === 2 ? "active" : ""}>2 My Skills</span><i>→</i><span>3 Dashboard</span></div>}
        </div>
        {editingId && <button type="button" className="text-btn" onClick={resetForm}>Cancel edit</button>}
      </div>
      <div className="profile-builder-header">
        <div className="profile-builder-intro"><p className="small-label">PROFILE SETUP</p><h1>{onboardingMode ? "Complete your profile" : "Professional profile builder"}</h1><p>Build a verified profile for opportunities, your Skill Passport and your resume.</p></div>
        <ProfilePhoto name={studentForm.name || authUser?.name} imageUrl={studentForm.profileImageUrl ? `${API_URL.replace(/\/api$/, "")}${studentForm.profileImageUrl}` : ""} onChange={(file) => { setProfilePhotoFile(file); setProfilePhotoRemoved(false); }} onRemove={() => { setProfilePhotoFile(null); setProfilePhotoRemoved(true); }} disabled={submitting} />
        <div className="profile-completion"><div><span>Profile completion</span><strong>{Math.round(([studentForm.name, studentForm.branch, studentForm.college, studentForm.yearSemester, studentForm.targetRole, studentForm.bio, studentForm.github || studentForm.linkedin || studentForm.portfolio, studentForm.skills.some((skill) => skill.skillName.trim())].filter(Boolean).length / 8) * 100)}%</strong></div><i><em style={{ width: `${Math.round(([studentForm.name, studentForm.branch, studentForm.college, studentForm.yearSemester, studentForm.targetRole, studentForm.bio, studentForm.github || studentForm.linkedin || studentForm.portfolio, studentForm.skills.some((skill) => skill.skillName.trim())].filter(Boolean).length / 8) * 100)}%` }} /></i></div>
      </div>
      <form onSubmit={handleFormSubmit} className="student-form">
        {(!onboardingMode || onboardingStep === 1) && <div className="profile-form-sections"><section className="profile-form-section"><div className="profile-section-heading"><span>01</span><div><h3>Profile identity</h3><p>Your name and professional headline.</p></div></div><div className="student-form-grid">
          <label><span>Name</span><input type="text" name="name" value={studentForm.name} onChange={handleInputChange} placeholder="Student name" required /></label>
          <label><span>Branch</span><input type="text" name="branch" value={studentForm.branch} onChange={handleInputChange} placeholder="Computer Science" required /></label>
          <label><span>Profile headline</span><input type="text" name="profileHeadline" value={studentForm.profileHeadline} onChange={handleInputChange} placeholder="Frontend developer in training" /></label>
          <label><span>City</span><input type="text" name="city" value={studentForm.city} onChange={handleInputChange} placeholder="Bhubaneswar" /></label>
          </div></section><section className="profile-form-section"><div className="profile-section-heading"><span>02</span><div><h3>Academic &amp; career details</h3><p>Keep your education and career direction clear.</p></div></div><div className="student-form-grid"><label className="college-autocomplete">
            <span>College / University</span>
            <input type="text" name="college" value={studentForm.college} onChange={(event) => updateCollege(event.target.value)} onFocus={() => setCollegeSuggestionsOpen(Boolean(studentForm.college.trim()))} onBlur={() => setTimeout(() => setCollegeSuggestionsOpen(false), 150)} onKeyDown={handleCollegeKeyDown} placeholder="Search your institution" autoComplete="off" role="combobox" aria-expanded={collegeSuggestionsOpen} aria-controls="college-suggestions" aria-autocomplete="list" required />
            {collegeSuggestionsOpen && studentForm.college.trim() && <div className="college-suggestions" id="college-suggestions" role="listbox">{collegeSuggestions.length ? collegeSuggestions.map((college, index) => <button type="button" className={index === activeCollegeIndex ? "college-option active" : "college-option"} key={college} role="option" aria-selected={index === activeCollegeIndex} onMouseDown={(event) => event.preventDefault()} onClick={() => selectCollege(college)}>{college}</button>) : <div className="college-empty">No colleges found</div>}</div>}
          </label>
          <label><span>Year / Semester</span><input type="text" name="yearSemester" value={studentForm.yearSemester} onChange={handleInputChange} placeholder="3rd year / Semester 6" required /></label>
          <label><span>State</span><input type="text" name="state" value={studentForm.state} onChange={handleInputChange} placeholder="Odisha" /></label>
          <label><span>Country</span><input type="text" name="country" value={studentForm.country} onChange={handleInputChange} /></label>
          <label><span>Phone (optional)</span><input type="tel" name="phone" value={studentForm.phone} onChange={handleInputChange} placeholder="Optional phone number" /></label>
          <label><span>Career goal</span><input type="text" name="careerGoal" value={studentForm.careerGoal} onChange={handleInputChange} placeholder="Find a frontend internship" /></label>
          <label><span>Target role</span><input type="text" name="targetRole" value={studentForm.targetRole} onChange={handleInputChange} placeholder="Frontend Developer Intern" /></label>
          </div></section><section className="profile-form-section"><div className="profile-section-heading"><span>03</span><div><h3>Professional links</h3><p>Share the work you want employers to see.</p></div></div><div className="student-form-grid"><label><span>GitHub URL</span><input type="url" name="github" value={studentForm.github} onChange={handleInputChange} placeholder="https://github.com/..." /></label>
          <label><span>LinkedIn URL</span><input type="url" name="linkedin" value={studentForm.linkedin} onChange={handleInputChange} placeholder="https://linkedin.com/in/..." /></label>
          <label><span>Portfolio URL</span><input type="url" name="portfolio" value={studentForm.portfolio} onChange={handleInputChange} placeholder="https://..." /></label>
          </div></section><section className="profile-form-section"><div className="profile-section-heading"><span>04</span><div><h3>About you</h3><p>A concise introduction helps your profile feel complete.</p></div></div><div className="student-form-grid"><label className="full-width-field"><span>Bio</span><textarea name="bio" value={studentForm.bio} onChange={handleInputChange} placeholder="Write a short introduction about your skills, interests and career goals." maxLength="500" /><small className="character-count">{studentForm.bio.length} / 500</small></label></div></section></div>}
        {(!onboardingMode || onboardingStep === 2) && <div className="skills-builder">
          <div className="section-heading compact-heading"><div><p className="small-label">MY SKILLS</p><h3>Add skills and their evidence</h3></div><button type="button" className="text-btn" onClick={addSkill}>+ Add skill</button></div>
          {onboardingMode && <p className="onboarding-helper">Add what you have now. Projects, certificates, competitions, internships and courses are optional.</p>}
          {onboardingMode && <div className="verification-workflow"><span className="active">✓ Evidence received</span><span>○ File/link validated</span><span>○ Skill relevance checked</span><span>○ Final verification</span></div>}
          {studentForm.skills.map((skill, skillIndex) => <div className="skill-builder" key={skill.id || skillIndex}>
            <div className="skill-builder-heading"><SkillIcon skillName={skill.skillName} /><label><span>Skill</span><input type="text" value={skill.skillName} onChange={(event) => updateSkill(skillIndex, "skillName", event.target.value)} placeholder="React, Java, Python..." required={!onboardingMode} /></label></div>
            <label><span>Category</span><input type="text" value={skill.category || "Other"} onChange={(event) => updateSkill(skillIndex, "category", event.target.value)} placeholder="Programming, Web Development..." /></label>
            <label><span>Proficiency</span><select value={skill.proficiency || "Beginner"} onChange={(event) => updateSkill(skillIndex, "proficiency", event.target.value)}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
            <label><span>Experience</span><input type="text" value={skill.experience || ""} onChange={(event) => updateSkill(skillIndex, "experience", event.target.value)} placeholder="Coursework, personal projects..." /></label>
            <div className="evidence-builder"><strong>Evidence for {skill.skillName || "this skill"}</strong>
              {skill.evidence.map((item, evidenceIndex) => <div className="evidence-form-row" key={item.id || evidenceIndex}>
                <select disabled={item.status === "verified"} value={item.type} onChange={(event) => updateEvidence(skillIndex, evidenceIndex, "type", event.target.value)}><option value="coursework">Coursework</option><option value="project">Project</option><option value="competition">Competition</option><option value="certificate">Certificate</option><option value="internship">Internship</option><option value="github">GitHub Repository</option><option value="portfolio">Portfolio</option><option value="coding_profile">Coding Profile</option><option value="hackathon">Hackathon Project</option><option value="credential">Credential URL</option><option value="other">Other evidence</option></select>
                <input disabled={item.status === "verified"} value={item.title} onChange={(event) => updateEvidence(skillIndex, evidenceIndex, "title", event.target.value)} placeholder="Evidence title" required={!onboardingMode} />
                <input disabled={item.status === "verified"} value={item.description} onChange={(event) => updateEvidence(skillIndex, evidenceIndex, "description", event.target.value)} placeholder="What did you complete or build?" />
                <input disabled={item.status === "verified"} type="url" value={item.link} onChange={(event) => updateEvidence(skillIndex, evidenceIndex, "link", event.target.value)} placeholder="Evidence link" />
                <input disabled={item.status === "verified"} value={item.issuer || ""} onChange={(event) => updateEvidence(skillIndex, evidenceIndex, "issuer", event.target.value)} placeholder="Issuer / company (optional)" />
                <input disabled={item.status === "verified"} value={item.credentialId || ""} onChange={(event) => updateEvidence(skillIndex, evidenceIndex, "credentialId", event.target.value)} placeholder="Credential ID (optional)" />
                <input disabled={item.status === "verified"} type="date" value={item.issueDate ? String(item.issueDate).slice(0, 10) : ""} onChange={(event) => updateEvidence(skillIndex, evidenceIndex, "issueDate", event.target.value)} />
                <span className={`evidence-status ${item.status || "pending"}`}>{item.status === "verified" ? "Verified" : item.status === "rejected" ? "Rejected" : "Pending verification"}</span>
                {item.verificationMessage && <small className="verification-message">{item.verificationMessage}</small>}
                {item.status === "pending" && <button type="button" className="verify-inline-btn" onClick={() => handleVerifyEvidenceClick(editingId || profileStudent?._id, skill.id || skill._id, item.id || item._id)}>Verify Evidence</button>}
                {item.status === "verified" && <span className="verified-inline-badge">Verified</span>}
              </div>)}
              <button type="button" className="text-btn" onClick={() => { addEvidence(skillIndex); setEvidenceUploadOpen((current) => ({ ...current, [getEvidenceKey(skill, skillIndex)]: true })); }}>+ Add evidence to this skill</button>
              {evidenceUploadOpen[getEvidenceKey(skill, skillIndex)] && <div className="evidence-file-upload"><label className="evidence-file-picker"><span>Certificate files</span><input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" multiple onChange={(event) => handleEvidenceFiles(skill, skillIndex, event)} /><small>PDF, JPG, JPEG, or PNG</small></label>{(evidenceFiles[getEvidenceKey(skill, skillIndex)] || []).map((uploadedFile, fileIndex) => <div className="evidence-file-card" key={`${uploadedFile.name}-${fileIndex}`}>{uploadedFile.preview ? <img src={uploadedFile.preview} alt="" /> : <span className="evidence-file-type">PDF</span>}<span className="evidence-file-name">{uploadedFile.name}</span><button type="button" onClick={() => removeEvidenceFile(skill, skillIndex, fileIndex)} aria-label={`Remove ${uploadedFile.name}`}>×</button></div>)}</div>}
            </div>
          </div>)}
        </div>}
        <div className="form-actions">{onboardingMode && onboardingStep === 2 && <button type="button" className="text-btn" onClick={() => setOnboardingStep(1)}>← Back</button>}{!onboardingMode && <button type="button" className="outline-btn" onClick={resetForm}>Cancel</button>}<button className="primary-btn" type="submit" disabled={submitting}>{submitting ? "Saving..." : onboardingMode ? onboardingStep === 1 ? "Continue →" : "Continue to Dashboard →" : editingId ? "Save Changes" : "Save & Build Passport"}</button></div>
        {formMessage && <p className="form-message">{formMessage}</p>}
      </form>
    </div>
  );

  const renderSetup = () => (
    <main className="onboarding-page">
      <div className="onboarding-shell">
        {onboardingMode && <section className="onboarding-intro"><p className="small-label">QUICK SETUP</p><h1>Build Your Skill Passport</h1><p>Complete two short setup steps. You can add evidence now or continue with an empty profile and return later.</p><div className="onboarding-steps"><span><b>1</b>Personal Info</span><span>→</span><span><b>2</b>My Skills</span><span>→</span><span><b>3</b>Dashboard</span></div></section>}
        {showProfileEditor && !onboardingMode && <div className="setup-editor-heading"><p className="small-label">PROFILE SETTINGS</p><h1>Edit Personal Information</h1><p>Update your saved details without changing your skills or evidence.</p></div>}
        {renderStudentForm()}
      </div>
    </main>
  );

  const renderDashboard = () => (
    <>
      <div className="dashboard-content">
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
            <aside className="skill-detail-panel">{selectedSkill ? <><div className="detail-kicker">SKILL DETAIL</div><h3>{selectedSkill.skillName}</h3><strong className="detail-score">{getSkillLevel(selectedSkill)}%</strong><p>{getSkillLevel(selectedSkill) === 100 ? "Every submitted item is verified." : "Your score reflects verified evidence divided by submitted evidence."}</p><div className="detail-status">{getSkillLevel(selectedSkill) === 100 ? "✓ Fully verified" : `⚠ ${selectedSkill.evidence?.filter((item) => item.status === "verified").length || 0} verified · add more evidence to grow`}</div><h4>Evidence behind this score</h4>{selectedSkill.evidence?.length ? selectedSkill.evidence.map((item) => <button type="button" className="detail-evidence" key={item._id} onClick={() => setSelectedEvidence({ skill: selectedSkill, item })}><span>{item.status === "verified" ? "✓" : "○"}</span><span><b>{item.title}</b><small>{item.type} · {item.status}</small></span></button>) : <p className="empty-dashboard">No evidence submitted yet.</p>}<button className="outline-btn" type="button" onClick={() => openEvidenceFlow()}>Add evidence →</button></> : <div className="skill-detail-empty"><span>01</span><h3>Select a skill node</h3><p>Explore its verification status, supporting evidence, and the next action that can raise its score.</p></div>}</aside>
          </div>
        </section>

        <section className="evidence-connection-section"><div className="command-section-heading"><div><p className="small-label">TRACEABLE PROOF</p><h2>How your evidence builds your skills</h2></div></div><div className="evidence-connections">{allEvidence.length ? allEvidence.slice(0, 6).map((item) => { const supportedSkills = profileSkills.filter((skill) => skill.evidence?.some((evidence) => evidence._id === item._id)); return <button type="button" className="evidence-connection" key={item._id} onClick={() => setSelectedEvidence({ skill: supportedSkills[0], item })}><span className={`connection-status ${item.status}`}>{item.status === "verified" ? "✓ Verified" : "⏳ Pending"}</span><h3>{item.title}</h3><p>{item.type} · {item.description || "Evidence submitted for review"}</p><div className="supports-line">Supports: {supportedSkills.map((skill) => <b key={skill._id}>{skill.skillName}</b>)}</div><span className="connection-arrow">View proof →</span></button>; }) : <p className="empty-dashboard">Submit evidence to see the proof behind your skills.</p>}</div></section>

        <div className="dashboard-columns">
          <section className="readiness-section"><div className="command-section-heading"><div><p className="small-label">PROFILE STRENGTH</p><h2>Ready for what is next?</h2></div><strong>{profileStrength}%</strong></div><div className="readiness-bar"><i style={{ width: `${profileStrength}%` }} /></div><ul className="readiness-list"><li className={verifiedSkillCount ? "done" : ""}>✓ Skills verified</li><li className={verifiedEvidenceCount ? "done" : ""}>✓ Project evidence</li><li className={profileStudent?.college ? "done" : ""}>✓ Education added</li><li className={skillGapCount ? "" : "done"}>{skillGapCount ? "⚠ More evidence can unlock matches" : "✓ No immediate skill gaps"}</li></ul><div className="next-action"><span>YOUR NEXT BEST ACTION</span><strong>{recommendedActions[0]?.title || "Add your first skill evidence"}</strong><p>{recommendedActions[0]?.reason || "Evidence gives your profile a measurable foundation."}</p><button className="modal-action" type="button" onClick={() => openEvidenceFlow(recommendedActions[0]?.skillName)}>Add Evidence</button></div></section>
          <section className="activity-section"><div className="command-section-heading"><div><p className="small-label">RECENT VERIFICATION ACTIVITY</p><h2>Trust, in motion</h2></div></div><div className="activity-timeline">{activity.length ? activity.map((item) => <div className="activity-item" key={item._id}><span className={item.status === "verified" ? "activity-dot verified" : "activity-dot pending"}>{item.status === "verified" ? "✓" : "⏳"}</span><div><strong>{item.title} {item.status === "verified" ? "verified" : "pending"}</strong><p>{item.type} · {item.status === "verified" ? "Verified evidence" : "Submitted for review"}</p></div></div>) : <p className="empty-dashboard">Your verification activity will appear here.</p>}</div></section>
        </div>

        <section className="gaps-recommendations"><div><div className="command-section-heading"><div><p className="small-label">SKILL GAP DETECTOR</p><h2>Skills holding you back</h2></div></div>{[...new Set(personalizedMatches.flatMap((match) => match.missing))].slice(0, 4).map((skill) => <div className="gap-row" key={skill}><div><strong>{skill}</strong><p>Not yet verified for your target roles</p></div><button className="modal-action" onClick={() => openEvidenceFlow(skill)}>Build this skill</button></div>)}</div><div><div className="command-section-heading"><div><p className="small-label">SMART RECOMMENDATIONS</p><h2>Recommended for you</h2></div></div>{(recommendedActions.length ? recommendedActions : [{ title: "Add your first evidence", reason: "Verified proof unlocks more accurate matches." }]).map((action) => <div className="recommendation-row" key={action.title}><span>+</span><div><strong>{action.title}</strong><p>{action.reason}</p></div></div>)}</div></section>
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
              <InternshipLogo organizationName={match.company} size="compact" />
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

  const renderPassport = () => <SkillPassport
    authUser={authUser}
    student={profileStudent}
    matches={personalizedMatches}
    profileCompletion={profileCompletion}
    internshipReadiness={internshipReadiness}
    onAddEvidence={() => openEvidenceFlow()}
    onNavigate={setActivePage}
    selectedSkill={selectedSkill}
    onSelectSkill={setSelectedSkill}
    onSelectEvidence={setSelectedEvidence}
    onSelectMatch={setSelectedMatch}
  />;

  const renderLegacyPassport = () => (
    <div className="passport-page">
      <div className="passport-page-header">
        <div><p className="small-label">VERIFIABLE SKILL PASSPORT</p><h1>Skill Passport</h1><p>Your verified skills, evidence and career readiness in one place.</p></div>
        <button className="primary-btn" onClick={() => openEvidenceFlow()}>+ Add Evidence</button>
      </div>
      <div className="passport-stat-strip"><div><span>Skill Passport Score</span><strong>{profileStrength}/100</strong><small>{profileStrength >= 70 ? "Good foundation" : "Build verified proof"}</small></div><div><span>Verified Skills</span><strong>{verifiedSkillCount}</strong><small>of {profileSkills.length || 0} skills verified</small></div><div><span>Verified Evidence</span><strong>{verifiedEvidenceCount}</strong><small>Items supporting your skills</small></div><div><span>Profile Completion</span><strong>{profileCompletion}%</strong><small>Core details completed</small></div><div><span>Internship Readiness</span><strong>{internshipReadiness}%</strong><small>Average match readiness</small></div></div>

      <div className="passport-three-column">
        <aside className="passport-sidebar"><div className="passport-identity"><div className="big-avatar">{getInitials(authUser.name)}</div><h2>{authUser.name}</h2><p>{profileStudent?.branch || "Add your department"}</p><p>{profileStudent?.college || "Add your college"}</p><div className="verified-badge">✓ Profile active</div></div><div className="passport-score-ring"><span>Passport score</span><strong>{profileStrength}%</strong><div className="progress"><div style={{ width: `${profileStrength}%` }} /></div><small>Based on verified evidence</small></div><div className="passport-sidebar-links"><span>Projects <b>{allEvidence.filter((item) => item.type === "project").length}</b></span><span>Certificates <b>{allEvidence.filter((item) => item.type === "certificate").length}</b></span><span>Competitions <b>{allEvidence.filter((item) => item.type === "competition").length}</b></span></div></aside>

        <main className="passport-main-column"><section className="passport-panel skills-panel"><div className="passport-panel-heading"><div><p className="small-label">PROVEN SKILLS</p><h2>Your Skills</h2></div><span>Click a skill for detail</span></div>{profileSkills.length ? <div className="passport-skill-list">{profileSkills.map((skill) => { const level = getSkillLevel(skill); const verified = skill.evidence?.filter((item) => item.status === "verified").length || 0; return <button type="button" className={selectedSkill?._id === skill._id ? "passport-skill-row active" : "passport-skill-row"} key={skill._id || skill.skillName} onClick={() => setSelectedSkill(skill)}><div className="passport-skill-title"><span className="skill-status-dot">{verified ? "✓" : "○"}</span><strong>{skill.skillName}</strong><span className={level === 100 ? "verified" : "evidence-status pending"}>{level === 100 ? "Verified" : level ? "Partially verified" : "Not verified"}</span><b>{level}%</b></div><div className="passport-level-bar"><i style={{ width: `${level}%` }} /></div><small>{verified} verified · {skill.evidence?.length || 0} evidence item(s)</small></button>; })}</div> : <p className="no-data">No skills have been added yet.</p>}</section><section className="passport-panel evidence-build-panel"><div className="passport-panel-heading"><div><p className="small-label">TRACEABLE PROOF</p><h2>How Your Evidence Builds Your Skills</h2></div></div>{allEvidence.length ? <div className="passport-evidence-list">{allEvidence.map((item) => { const linkedSkills = profileSkills.filter((skill) => skill.evidence?.some((evidence) => evidence._id === item._id)); return <button type="button" className="passport-evidence-row" key={item._id} onClick={() => setSelectedEvidence({ skill: linkedSkills[0], item })}><div className={`passport-evidence-icon ${item.status}`}>{item.status === "verified" ? "✓" : "⏳"}</div><div><div className="passport-evidence-title"><strong>{item.title}</strong><span>{item.status === "verified" ? "Verified" : "Pending"}</span></div><p>{item.type} · {item.description || "Evidence submitted for review"}</p><div className="supports-line">Supports: {linkedSkills.map((skill) => <b key={skill._id}>{skill.skillName}</b>)}</div></div><span className="connection-arrow">View →</span></button>; })}</div> : <p className="no-data">No evidence has been submitted yet.</p>}</section></main>

        <aside className="passport-right-column"><section className="passport-panel readiness-panel"><div className="passport-panel-heading"><div><p className="small-label">PROFILE STRENGTH</p><h2>Ready for internships</h2></div><strong>{profileStrength}%</strong></div><div className="passport-level-bar"><i style={{ width: `${profileStrength}%` }} /></div><ul className="passport-check-list"><li className={profileStudent?.college ? "done" : ""}>✓ Education added</li><li className={verifiedSkillCount ? "done" : ""}>✓ Profile evidence added</li><li className={verifiedEvidenceCount ? "done" : ""}>✓ Verified proof available</li><li>⚠ Add another technical project</li><li>⚠ Add teamwork evidence</li></ul><div className="passport-next-action"><span>BEST NEXT ACTION</span><strong>{recommendedActions[0]?.title || "Add a skill evidence item"}</strong><p>{recommendedActions[0]?.reason || "Verified proof strengthens your profile."}</p><button className="modal-action" onClick={() => openEvidenceFlow(recommendedActions[0]?.skillName)}>Add Evidence</button></div></section><section className="passport-panel gap-panel"><div className="passport-panel-heading"><div><p className="small-label">GAP DETECTOR</p><h2>Skills Holding You Back</h2></div></div>{[...new Set(personalizedMatches.flatMap((match) => match.missing))].slice(0, 4).map((skill) => <div className="passport-gap-row" key={skill}><div><strong>{skill}</strong><p>Not verified for target roles</p></div><button className="modal-action" onClick={() => setActivePage("dashboard")}>Build Skill</button></div>)}</section><section className="passport-panel activity-panel"><div className="passport-panel-heading"><div><p className="small-label">RECENT VERIFICATION</p><h2>Activity</h2></div></div>{activity.length ? activity.map((item) => <div className="passport-activity-row" key={item._id}><span>{item.status === "verified" ? "✓" : "⏳"}</span><div><strong>{item.title}</strong><p>{item.status === "verified" ? "Verified" : "Pending verification"}</p></div></div>) : <p className="no-data">No activity yet.</p>}</section></aside>
      </div>

      <section className="passport-panel passport-matches-panel"><div className="passport-panel-heading"><div><p className="small-label">OPPORTUNITY SIGNAL</p><h2>Your Best Matches</h2></div></div><div className="passport-match-grid">{personalizedMatches.slice(0, 3).map((match) => <article className="passport-match-card" key={match.company}><div className="passport-match-top"><div><span>{match.company}</span><h3>{match.role}</h3></div><strong>{match.match}%<small>Match</small></strong></div><div className="passport-match-skills">{match.skills.map((skill) => <span key={skill}>✓ {skill} · Verified</span>)}{match.missing.slice(0, 2).map((skill) => <span className="missing-reason" key={skill}>⚠ {skill} · Missing</span>)}</div><button className="outline-btn" onClick={() => setSelectedMatch(match)}>Why this match?</button></article>)}</div></section>
    </div>
  );

  const renderLegacyMatching = () => (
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

  const renderMatching = () => <Opportunities
    opportunities={personalizedMatches}
    selectedOpportunity={selectedOpportunity}
    onSelectOpportunity={setSelectedOpportunity}
    onBack={() => setSelectedOpportunity(null)}
    onNavigate={navigateFromSkillGap}
  />;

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

  const renderLegacyGaps = () => (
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

  const navigateFromSkillGap = (page, skillName) => page === "dashboard" ? openEvidenceFlow(skillName) : setActivePage(page);

  const renderGaps = () => <SkillGaps
    opportunities={personalizedMatches}
    profileSkills={profileSkills}
    profileReadiness={profileStrength}
    onNavigate={navigateFromSkillGap}
  />;

  if (!authUser) return renderAuth();
  if (onboardingMode || showProfileEditor) return renderSetup();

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

          <button className={activePage === "resume" ? "active" : ""} onClick={() => setActivePage("resume")}>
            Career / Resume
          </button>
        </nav>

        <div className="nav-profile">
          <div className="mini-avatar">{getInitials(authUser.name)}</div>
          <span>{authUser.name || "Student"}</span>
          <button className="profile-edit-link" type="button" onClick={() => handleEdit(profileStudent)}>Edit Profile</button>
          <button className="logout-btn" onClick={handleLogout}>Log out</button>
        </div>
      </header>

      <main>
        {activePage === "dashboard" && renderDashboard()}
        {activePage === "passport" && renderPassport()}
        {activePage === "matching" && renderMatching()}
        {activePage === "gaps" && renderGaps()}
        {activePage === "teams" && renderTeams()}
        {activePage === "resume" && <ResumePage apiUrl={API_URL} authHeaders={getAuthHeaders} />}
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
                      <button type="button" className="modal-action" onClick={() => { setSelectedMatch(null); openEvidenceFlow(); }}>Add verified evidence</button>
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
                    <button type="button" className="primary-btn modal-action" onClick={() => { setSelectedMatch(null); openEvidenceFlow(); }}>Add Evidence</button>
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

  const renderLegacyPassport = () => (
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

  const renderPassport = () => <SkillPassport
    authUser={authUser}
    student={profileStudent}
    matches={personalizedMatches}
    profileCompletion={profileCompletion}
    internshipReadiness={internshipReadiness}
    onAddEvidence={() => openEvidenceFlow()}
    onNavigate={setActivePage}
    selectedSkill={selectedSkill}
    onSelectSkill={setSelectedSkill}
    onSelectEvidence={setSelectedEvidence}
    onSelectMatch={setSelectedMatch}
  />;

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
  const renderGaps = () => <SkillGaps
    opportunities={personalizedMatches}
    profileSkills={profileSkills}
    profileReadiness={profileStrength}
    onNavigate={setActivePage}
  />;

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
