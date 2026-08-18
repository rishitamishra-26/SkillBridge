

import { useEffect, useState } from "react";
import "./App.css";
function App() {
  useEffect(() => {
  fetch("http://localhost:5000/api/student")
    .then((res) => res.json())
  .then((data) => setStudentData(data))
    .catch((err) => console.error(err));
}, []);

  const [activePage, setActivePage] = useState("dashboard");
const [selectedMatch, setSelectedMatch] = useState(null);
const [studentData, setStudentData] = useState(null);
  const skills = [
  {
    name: "Java",
    level: 88,
    evidence: [
      "DSA Coursework",
      "3 Projects",
      "Coding Assessment"
    ]
  },
  {
    name: "React",
    level: 72,
    evidence: [
      "Web Development Project",
      "React Coursework"
    ]
  },
  {
    name: "HTML & CSS",
    level: 90,
    evidence: [
      "2 Verified Projects",
      "Web Development Coursework"
    ]
  },
  {
    name: "SQL",
    level: 45,
    evidence: [
      "Database Coursework"
    ]
  }
];
  const matches = [//shows matches data
    {
      company: "TechNova",
      role: "Frontend Developer Intern",
      match: 87,
      skills: ["React", "JavaScript", "HTML/CSS"],
      missing: "Advanced React",
    },
    {
      company: "DataSphere",
      role: "Software Developer Intern",
      match: 74,
      skills: ["Java", "SQL", "DSA"],
      missing: "Spring Boot",
    },
    {
      company: "InnovateX",
      role: "Web Development Intern",
      match: 92,
      skills: ["React", "HTML/CSS", "JavaScript"],
      missing: "TypeScript",
    },
  ];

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
              Missing: <strong>{match.missing}</strong>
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