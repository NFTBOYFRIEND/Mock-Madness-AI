"use client";

import { useMemo, useState } from "react";
import AuthGate from "@/components/auth-gate";
import StudentOnboarding from "@/components/student-onboarding";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Award, Bell, BookOpen,
  CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, ClipboardCheck, Clock3, Flame, GraduationCap, Home, Layers3,
  Menu, MoreHorizontal, PanelLeftClose, Search, Settings, Sparkles, Target,
  TrendingUp, Trophy, UserRound, X, Flag, Timer, Circle, Play, RotateCcw,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

type Page = "Overview" | "Mocks" | "Learning Units" | "Completions" | "Profile";
type Unit = { id: string; title: string; duration: string; status: "completed" | "in-progress" | "not-started"; score?: number };

const trendData = [
  { day: "Nov 3", score: 43 }, { day: "Nov 7", score: 48 },
  { day: "Nov 11", score: 51 }, { day: "Nov 15", score: 57 },
  { day: "Nov 19", score: 59 }, { day: "Nov 23", score: 64 },
  { day: "Nov 27", score: 68 }, { day: "Dec 1", score: 72.4 },
];
const revisionItems = [
  { name: "Time and Work", subject: "Quantitative Aptitude · Work & Time", score: 42 },
  { name: "Number System", subject: "Quantitative Aptitude · Basics", score: 48 },
  { name: "Noun & Pronoun", subject: "English Language · Grammar", score: 51 },
];
const strengthItems = [
  { name: "HCF & LCM", subject: "Quantitative Aptitude · Number System", score: 92 },
  { name: "Synonyms & Antonyms", subject: "English Language · Vocabulary", score: 88 },
  { name: "Indian Space Programme", subject: "General Awareness · Science & Tech", score: 86 },
];
const recentMocks = [
  { id: "67", name: "SSC CHSL Full Mock – 67", type: "Full length", questions: 100, accuracy: 74, score: "74 / 100", date: "Dec 1, 2026", duration: "60 min" },
  { id: "66", name: "Math (HCF & LCM) – Practice", type: "Learning unit", questions: 50, accuracy: 88, score: "44 / 50", date: "Nov 30, 2026", duration: "30 min" },
  { id: "65", name: "English – Grammar Mix", type: "Subject", questions: 50, accuracy: 68, score: "34 / 50", date: "Nov 29, 2026", duration: "30 min" },
];
const subjects = [
  { name: "Quantitative Aptitude", score: 71.2 },
  { name: "English Language", score: 75.8 },
  { name: "General Awareness", score: 69.1 },
  { name: "Reasoning", score: 73.9 },
];
const navItems: { label: Page; icon: typeof Home }[] = [
  { label: "Overview", icon: Home },
  { label: "Mocks", icon: ClipboardCheck },
  { label: "Learning Units", icon: BookOpen },
  { label: "Completions", icon: CheckCircle2 },
  { label: "Profile", icon: UserRound },
];
const initialUnits: Unit[] = [
  { id: "lu-01", title: "Introduction to HCF and LCM", duration: "12 min", status: "completed", score: 92 },
  { id: "lu-02", title: "Prime factorisation method", duration: "18 min", status: "completed", score: 88 },
  { id: "lu-03", title: "Division method for HCF", duration: "15 min", status: "in-progress" },
  { id: "lu-04", title: "Finding LCM using division", duration: "20 min", status: "not-started" },
  { id: "lu-05", title: "HCF and LCM word problems", duration: "24 min", status: "not-started" },
];
const mockQuestions = [
  { q: "The HCF of 36 and 48 is:", choices: ["6", "12", "18", "24"], answer: 1, explanation: "36 = 2² × 3² and 48 = 2⁴ × 3. The common factors with the lowest powers are 2² × 3 = 12." },
  { q: "The LCM of 12, 15 and 20 is:", choices: ["30", "45", "60", "120"], answer: 2, explanation: "Take the highest powers of all prime factors: 2² × 3 × 5 = 60." },
  { q: "If the product of two numbers is 2160 and their HCF is 12, their LCM is:", choices: ["120", "150", "180", "210"], answer: 2, explanation: "For two positive integers, product = HCF × LCM. Therefore LCM = 2160 ÷ 12 = 180." },
];

function ProgressBar({ value, tone = "violet" }: { value: number; tone?: "violet" | "green" | "red" }) {
  return <div className="progress-track"><span className={`progress-fill ${tone}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}
function MetricCard({ icon: Icon, label, value, helper, tone, trend }: {
  icon: typeof CalendarDays; label: string; value: string; helper: string; tone: string; trend?: string;
}) {
  return <section className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={21} strokeWidth={2.2} /></div><div className="metric-copy"><p>{label}</p><div className="metric-value-row"><strong>{value}</strong>{trend && <span className="trend-pill"><ArrowUpRight size={13}/>{trend}</span>}</div><span className="metric-helper">{helper}</span></div></section>;
}
function SectionHeading({ title, subtitle, color, icon: Icon, action }: {
  title: string; subtitle: string; color: "red" | "green"; icon: typeof Target; action: () => void;
}) {
  return <div className="section-heading"><div className={`section-icon ${color}`}><Icon size={19}/></div><div className="section-title"><h3>{title}</h3><p>{subtitle}</p></div><button className="text-link" onClick={action}>View all <ArrowRight size={14}/></button></div>;
}
function PageTitle({ page, description }: { page: Page; description: string }) {
  return <div className="page-heading"><div><p className="eyebrow">YOUR STUDY WORKSPACE</p><h1>{page}</h1><p className="page-subtitle">{description}</p></div><div className="heading-date"><span className="live-dot"/> Saturday, December 5, 2026</div></div>;
}
function EmptyState({ title, body }: { title: string; body: string }) {
  return <div className="empty-state"><div className="empty-icon"><Layers3 size={22}/></div><strong>{title}</strong><p>{body}</p></div>;
}

function DashboardContent() {
  const [page, setPage] = useState<Page>("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNav, setMobileNav] = useState(false);
  const [period, setPeriod] = useState("Last 30 days");
  const [exam, setExam] = useState("SSC CHSL");
  const [showExam, setShowExam] = useState(false);
  const [units, setUnits] = useState<Unit[]>(initialUnits);
  const [selectedUnit, setSelectedUnit] = useState("lu-03");
  const [activeSubject, setActiveSubject] = useState("Quantitative Aptitude");
  const [activeTopic, setActiveTopic] = useState("Number System");
  const [completionFilter, setCompletionFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [mockMode, setMockMode] = useState<"list" | "taking" | "result">("list");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(1800);
  const [profileName, setProfileName] = useState("Learner");
  const [profileEmail, setProfileEmail] = useState("");
  const [notice, setNotice] = useState("Preview mode · connect Supabase to load your account data");

  const description = useMemo(() => ({
    Overview: "Your preparation snapshot, progress, and focus areas.",
    Mocks: "Practice with timed tests and review every attempt.",
    "Learning Units": "Learn concepts in sequence, then practise and track mastery.",
    Completions: "Track completion across your complete syllabus.",
    Profile: "Manage your learner profile and exam enrolments.",
  }[page]), [page]);

  const completedCount = units.filter(u => u.status === "completed").length;
  const currentUnit = units.find(u => u.id === selectedUnit) ?? units[0];
  const filteredUnits = units.filter(u => (completionFilter === "All" || (completionFilter === "Completed" ? u.status === "completed" : completionFilter === "In progress" ? u.status === "in-progress" : u.status === "not-started")) && u.title.toLowerCase().includes(search.toLowerCase()));
  const currentQuestion = mockQuestions[questionIndex];
  const correctAnswers = mockQuestions.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);

  function markUnitComplete(id: string) {
    setUnits(prev => prev.map(u => u.id === id ? { ...u, status: "completed" } : u));
    setNotice("Learning-unit completion updated in this preview. Supabase persistence is not connected yet.");
  }
  function bulkComplete() {
    setUnits(prev => prev.map(u => ({ ...u, status: "completed" })));
    setNotice("All displayed learning units marked complete in this preview.");
  }
  function startMock() {
    setAnswers({}); setQuestionIndex(0); setSecondsLeft(1800); setMockMode("taking"); setPage("Mocks");
  }
  function submitMock() { setMockMode("result"); }
  function selectNav(next: Page) { setPage(next); setMobileNav(false); }

  return (
    <main className={`app-shell ${sidebarOpen ? "" : "sidebar-collapsed"}`}>
      <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
        <div className="brand"><div className="brand-mark">M</div>{sidebarOpen && <div><strong>Mock Madness AI</strong><span>SSC CHSL · Govt. Exams</span></div>}<button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle sidebar"><PanelLeftClose size={17}/></button></div>
        <nav className="side-nav"><span className="nav-caption">{sidebarOpen ? "WORKSPACE" : ""}</span>{navItems.map(({ label, icon: Icon }) => <button key={label} className={`nav-item ${page === label ? "active" : ""}`} onClick={() => selectNav(label)}><Icon size={19} strokeWidth={1.9}/>{sidebarOpen && <span>{label}</span>}</button>)}</nav>
        {sidebarOpen && <div className="sidebar-bottom"><div className="target-card"><div className="target-card-top"><div className="target-card-icon"><Target size={18}/></div><span>YOUR EXAM TARGET</span></div><strong>300 <small>days left</small></strong><p>Day 45 of your 345-day plan</p><div className="target-track"><span/></div><div className="target-progress"><span>13% completed</span><span>45 / 345</span></div></div><div className="sidebar-help"><CircleHelp size={16}/><span>Need help?</span><ArrowRight size={14}/></div></div>}
      </aside>
      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <section className="main-area">
        <header className="topbar">
          <div className="mobile-brand-row"><button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={21}/></button><div className="mobile-brand">Mock Madness <span>AI</span></div></div>
          <div className="topbar-spacer"/>
          <div className="exam-select-wrap"><button className="top-chip" onClick={() => setShowExam(!showExam)}><Target size={15}/>{exam}<ChevronDown size={14}/></button>{showExam && <div className="dropdown-menu">{["SSC CHSL", "SSC CGL", "Odisha Govt. Exams"].map(name => <button key={name} onClick={() => { setExam(name); setShowExam(false); }}>{name}{exam === name && <Check size={14}/>}</button>)}</div>}</div>
          <div className="top-chip day-chip"><CalendarDays size={15}/>Day 45 / 345</div><div className="top-chip streak-chip"><Flame size={16}/>12 day streak</div>
          <button className="icon-button notification-button" aria-label="Notifications"><Bell size={18}/><i/></button>
          <button className="profile-button" onClick={() => selectNav("Profile")}><span className="avatar">{profileName.trim().charAt(0).toUpperCase() || "L"}</span><span className="profile-name">{profileName || "Learner"}</span><ChevronDown size={14}/></button>
        </header>
        <div className="page-content">
          <PageTitle page={page} description={description}/>
          {notice && <div className="notice-strip"><Sparkles size={14}/><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss notice"><X size={14}/></button></div>}

          {page === "Overview" && <>
            <div className="metrics-grid">
              <MetricCard icon={CalendarDays} label="Target days" value="300" helper="Remaining to target" tone="violet"/>
              <MetricCard icon={Layers3} label="Learning units" value="965 / 15,846" helper="6.1% completed" tone="purple"/>
              <MetricCard icon={ClipboardCheck} label="Total mocks" value="67" helper="Attempted all time" tone="blue"/>
              <MetricCard icon={Flame} label="Retention" value="12 days" helper="Current learning streak" tone="orange"/>
              <MetricCard icon={Target} label="Overall percentage" value="72.4%" helper="All-time weighted accuracy" tone="green" trend="+4.8%"/>
            </div>
            <div className="overview-charts">
              <section className="panel progress-panel"><div className="panel-heading"><div><h2>Preparation progress</h2><p>Your accuracy trend over time</p></div><select value={period} onChange={e => setPeriod(e.target.value)} className="period-select"><option>Last 30 days</option><option>Last 7 days</option><option>Last 90 days</option><option>All time</option></select></div>
                <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trendData} margin={{ top: 12, right: 10, bottom: 0, left: -18 }}><defs><linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7138ee" stopOpacity={0.2}/><stop offset="100%" stopColor="#7138ee" stopOpacity={0.01}/></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf0f6" strokeDasharray="3 4"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#858ba0", fontSize: 11 }} dy={9}/><YAxis domain={[0,100]} ticks={[0,20,40,60,80,100]} axisLine={false} tickLine={false} tick={{ fill: "#858ba0", fontSize: 11 }}/><Tooltip contentStyle={{ border: "1px solid #e9eaf2", borderRadius: 12, fontSize: 12 }} formatter={value => [`${value}%`, "Accuracy"]}/><Area type="monotone" dataKey="score" stroke="#7138ee" strokeWidth={2.6} fill="url(#scoreFill)" dot={{ r: 3.5, fill: "#fff", stroke: "#7138ee", strokeWidth: 2 }}/></AreaChart></ResponsiveContainer></div>
                <div className="chart-footer"><span><i className="legend-dot"/>Accuracy</span><span>+29.4 points since Nov 3 <ArrowUpRight size={13}/></span></div>
              </section>
              <section className="panel performance-panel"><div className="panel-heading"><div><h2>Mock performance</h2><p>All-time question breakdown</p></div><button className="more-button" aria-label="More options"><MoreHorizontal size={19}/></button></div>
                <div className="donut-layout"><div className="donut"><div className="donut-hole"><strong>72.4%</strong><span>Accuracy</span></div></div><div className="donut-legend"><div><i className="legend-square correct"/> <span>Correct</span><strong>4,924 <small>(72.4%)</small></strong></div><div><i className="legend-square incorrect"/> <span>Incorrect</span><strong>1,632 <small>(24.0%)</small></strong></div><div><i className="legend-square skipped"/> <span>Skipped</span><strong>248 <small>(3.6%)</small></strong></div><div className="total-questions"><span>Total questions</span><strong>6,804</strong></div></div></div>
              </section>
            </div>
            <div className="focus-grid">
              <section className="panel focus-panel revision-panel"><SectionHeading title="Need revision" subtitle="Subtopics that need more attention · below 60%" color="red" icon={Target} action={() => selectNav("Learning Units")}/><div className="focus-list">{revisionItems.map(item => <button className="focus-row" key={item.name} onClick={() => selectNav("Learning Units")}><span className="mini-book red-bg"><BookOpen size={17}/></span><span className="focus-name"><strong>{item.name}</strong><small>{item.subject}</small></span><div className="focus-bar"><ProgressBar value={item.score} tone="red"/></div><span className="score-badge red-badge">{item.score}%</span></button>)}</div></section>
              <section className="panel focus-panel strength-panel"><SectionHeading title="High performing" subtitle="Your strongest subtopics · 80% and above" color="green" icon={Trophy} action={() => selectNav("Completions")}/><div className="focus-list">{strengthItems.map(item => <button className="focus-row" key={item.name} onClick={() => selectNav("Completions")}><span className="mini-book green-bg"><BookOpen size={17}/></span><span className="focus-name"><strong>{item.name}</strong><small>{item.subject}</small></span><div className="focus-bar"><ProgressBar value={item.score} tone="green"/></div><span className="score-badge green-badge">{item.score}%</span></button>)}</div></section>
            </div>
            <div className="bottom-grid">
              <section className="panel recent-panel"><div className="panel-heading"><div><h2><Clock3 size={18}/>Recent mocks</h2><p>Your latest practice sessions</p></div><button className="text-link" onClick={() => selectNav("Mocks")}>View all <ArrowRight size={14}/></button></div><div className="table-scroll"><table><thead><tr><th>#</th><th>Mock name</th><th>Questions</th><th>Accuracy</th><th>Score</th><th>Date</th></tr></thead><tbody>{recentMocks.map(mock => <tr key={mock.id}><td className="muted-cell">{mock.id}</td><td className="mock-name">{mock.name}</td><td>{mock.questions}</td><td><span className={`table-score ${mock.accuracy >= 70 ? "good" : "average"}`}>{mock.accuracy}%</span></td><td className="score-cell">{mock.score}</td><td className="muted-cell">{mock.date}</td></tr>)}</tbody></table></div></section>
              <section className="panel subjects-panel"><div className="panel-heading"><div><h2><GraduationCap size={19}/>Subject-wise performance</h2><p>Accuracy across your subjects</p></div><button className="more-button" aria-label="Subject options"><MoreHorizontal size={19}/></button></div><div className="subject-bars">{subjects.map(subject => <div className="subject-row" key={subject.name}><span>{subject.name}</span><ProgressBar value={subject.score}/><strong>{subject.score}%</strong></div>)}</div></section>
            </div>
          </>}

          {page === "Mocks" && <>
            {mockMode === "list" && <>
              <div className="module-hero"><div><span className="hero-kicker"><Sparkles size={13}/> PRACTICE ARENA</span><h2>Turn preparation into performance.</h2><p>Build speed, accuracy, and exam confidence with focused mocks.</p></div><div className="hero-art"><ClipboardCheck size={52}/></div></div>
              <div className="mock-type-grid">
                {[["Learning unit","10–20 questions","Focused practice after a lesson",BookOpen],["Subtopic mock","20–30 questions","Test one concept in depth",Layers3],["Topic mock","30–50 questions","Measure topic-level mastery",Target],["Full-length mock","100 questions","Simulate the actual exam",Trophy]].map(([name,count,desc,Icon]) => <button className="mock-type-card" key={String(name)} onClick={startMock}><span className="mock-type-icon"><Icon size={19}/></span><span className="mock-type-copy"><strong>{String(name)}</strong><small>{String(desc)}</small><em>{String(count)}</em></span><ArrowUpRight size={16} className="mock-card-arrow"/></button>)}
              </div>
              <section className="panel recent-panel module-panel"><div className="panel-heading"><div><h2>Mock history</h2><p>Your submitted and previous attempts</p></div><span className="muted-count">67 attempts</span></div><div className="table-scroll"><table><thead><tr><th>Mock</th><th>Type</th><th>Questions</th><th>Accuracy</th><th>Score</th><th>Duration</th><th>Date</th></tr></thead><tbody>{recentMocks.map(mock => <tr key={mock.id}><td className="mock-name">{mock.name}</td><td>{mock.type}</td><td>{mock.questions}</td><td><span className={`table-score ${mock.accuracy >= 70 ? "good" : "average"}`}>{mock.accuracy}%</span></td><td className="score-cell">{mock.score}</td><td>{mock.duration}</td><td className="muted-cell">{mock.date}</td></tr>)}</tbody></table></div></section>
            </>}
            {mockMode === "taking" && <section className="panel test-panel">
              <div className="test-top"><div><span className="eyebrow">LEARNING UNIT MOCK · HCF & LCM</span><h2>Practice set</h2><p>Answer each question. You can move back and review before submitting.</p></div><div className="timer-pill"><Timer size={17}/><strong>{Math.floor(secondsLeft/60).toString().padStart(2,"0")}:{(secondsLeft%60).toString().padStart(2,"0")}</strong></div></div>
              <div className="test-progress"><span>Question {questionIndex+1} of {mockQuestions.length}</span><ProgressBar value={(questionIndex+1)/mockQuestions.length*100}/><span>{Object.keys(answers).length} answered</span></div>
              <div className="question-card"><div className="question-meta"><span>QUESTION {String(questionIndex+1).padStart(2,"0")}</span><span>1 mark · No negative marking</span></div><h3>{currentQuestion.q}</h3><div className="answer-options">{currentQuestion.choices.map((choice,i) => <button key={choice} className={`answer-option ${answers[questionIndex] === i ? "selected" : ""}`} onClick={() => setAnswers(prev => ({...prev,[questionIndex]:i}))}><span className="option-letter">{String.fromCharCode(65+i)}</span>{choice}{answers[questionIndex] === i && <Check size={16}/>}</button>)}</div></div>
              <div className="question-nav">{mockQuestions.map((q,i) => <button key={i} onClick={() => setQuestionIndex(i)} className={`question-dot ${i===questionIndex?"current":""} ${answers[i]!==undefined?"answered":""}`}>{i+1}</button>)}</div>
              <div className="test-actions"><button className="secondary-button" onClick={() => setQuestionIndex(Math.max(0,questionIndex-1))} disabled={questionIndex===0}><ChevronLeft size={16}/> Previous</button><button className="secondary-button" onClick={() => setAnswers(prev => {const n={...prev};delete n[questionIndex];return n;})}>Clear response</button>{questionIndex < mockQuestions.length-1 ? <button className="primary-button" onClick={() => setQuestionIndex(questionIndex+1)}>Next question <ChevronRight size={16}/></button> : <button className="primary-button" onClick={submitMock}>Submit mock <Check size={16}/></button>}</div>
            </section>}
            {mockMode === "result" && <section className="panel result-panel"><div className="result-medal"><Trophy size={30}/></div><span className="eyebrow">MOCK SUBMITTED</span><h2>Practice complete</h2><div className="result-score">{correctAnswers} <span>/ {mockQuestions.length}</span></div><p className="result-caption">Correct answers · {Math.round(correctAnswers/mockQuestions.length*100)}% accuracy</p><div className="result-breakdown"><div><strong>{correctAnswers}</strong><span>Correct</span></div><div><strong>{Object.keys(answers).length-correctAnswers}</strong><span>Incorrect</span></div><div><strong>{mockQuestions.length-Object.keys(answers).length}</strong><span>Unanswered</span></div></div><div className="explanation-list">{mockQuestions.map((q,i)=><div className="explanation-row" key={i}><div className="explanation-head"><strong>Q{i+1}. {q.q}</strong>{answers[i]===q.answer?<span className="result-good">Correct</span>:<span className="result-bad">Review</span>}</div><p>{q.explanation}</p></div>)}</div><button className="primary-button" onClick={() => setMockMode("list")}><ArrowRight size={16}/> Back to mock library</button></section>}
          </>}

          {page === "Learning Units" && <div className="learning-layout">
            <aside className="panel syllabus-panel"><div className="syllabus-head"><div><h2>Syllabus</h2><p>Browse learning units</p></div><button className="icon-button" aria-label="Syllabus options"><MoreHorizontal size={18}/></button></div>
              <div className="syllabus-search"><Search size={15}/><input placeholder="Find a topic..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
              <div className="tree-group"><span className="tree-label">SUBJECT</span><button className="tree-row selected" onClick={()=>setActiveSubject("Quantitative Aptitude")}><GraduationCap size={16}/><span>Quantitative Aptitude</span><ChevronDown size={14}/></button><button className="tree-row muted-tree" onClick={()=>setActiveSubject("English Language")}><BookOpen size={16}/><span>English Language</span></button><button className="tree-row muted-tree" onClick={()=>setActiveSubject("General Awareness")}><Layers3 size={16}/><span>General Awareness</span></button><button className="tree-row muted-tree" onClick={()=>setActiveSubject("Reasoning")}><Activity size={16}/><span>Reasoning</span></button></div>
              <div className="tree-group"><span className="tree-label">TOPIC</span><button className="tree-row selected" onClick={()=>setActiveTopic("Number System")}>Number System <ChevronDown size={14}/></button><button className="tree-row muted-tree" onClick={()=>setActiveTopic("Percentage")}>Percentage</button><button className="tree-row muted-tree" onClick={()=>setActiveTopic("Ratio and Proportion")}>Ratio and Proportion</button><button className="tree-row muted-tree" onClick={()=>setActiveTopic("Time and Work")}>Time and Work</button></div>
              <div className="syllabus-summary"><span>Unit completion</span><strong>{completedCount}/{units.length}</strong><ProgressBar value={completedCount/units.length*100}/></div>
            </aside>
            <section className="learning-main"><div className="panel unit-list-panel"><div className="unit-list-head"><div><span className="eyebrow">{activeSubject.toUpperCase()}</span><h2>{activeTopic}</h2><p>Subtopic · HCF and LCM fundamentals</p></div><span className="unit-count">{units.length} learning units</span></div>
              <div className="unit-list">{units.map((unit,i)=><button key={unit.id} onClick={()=>setSelectedUnit(unit.id)} className={`unit-row ${selectedUnit===unit.id?"active":""}`}><span className={`unit-status ${unit.status}`}>{unit.status==="completed"?<Check size={14}/>:unit.status==="in-progress"?<Play size={12}/>:<Circle size={11}/>}</span><span className="unit-index">{String(i+1).padStart(2,"0")}</span><span className="unit-title"><strong>{unit.title}</strong><small><Clock3 size={11}/>{unit.duration}{unit.score ? ` · Last mock ${unit.score}%` : ""}</small></span><span className={`status-label ${unit.status}`}>{unit.status==="in-progress"?"In progress":unit.status==="completed"?"Completed":"Not started"}</span><ChevronRight size={16}/></button>)}</div>
            </div>
            <div className="panel lesson-panel"><div className="lesson-top"><div><span className="eyebrow">LEARNING UNIT</span><h2>{currentUnit.title}</h2><p>AI lesson · Structured concept notes</p></div><span className="lesson-duration"><Clock3 size={13}/>{currentUnit.duration}</span></div>
              <div className="lesson-content"><div className="lesson-callout"><Sparkles size={17}/><div><strong>Learning objective</strong><p>Understand how to calculate HCF and LCM using prime factorisation and apply the relationship between them to solve numerical problems.</p></div></div><h3>1. Understand the concept</h3><p>The <strong>Highest Common Factor (HCF)</strong> is the greatest number that divides each of the given numbers exactly. The <strong>Least Common Multiple (LCM)</strong> is the smallest positive number that is a multiple of every number in the set.</p><h3>2. Prime factorisation method</h3><p>Express each number as a product of prime factors. For HCF, multiply the common prime factors with the smallest powers. For LCM, multiply every prime factor with the greatest power appearing in any number.</p><div className="worked-example"><span>WORKED EXAMPLE</span><p>Find HCF and LCM of 12 and 18.</p><div>12 = 2² × 3</div><div>18 = 2 × 3²</div><strong>HCF = 2 × 3 = 6</strong><strong>LCM = 2² × 3² = 36</strong></div><h3>3. Exam shortcut</h3><p>For two positive integers, the product of the numbers equals the product of their HCF and LCM. This relationship is useful when one of the values is missing.</p></div>
              <div className="lesson-actions"><button className="secondary-button" onClick={startMock}><ClipboardCheck size={15}/> Take unit mock</button>{currentUnit.status!=="completed" && <button className="primary-button" onClick={()=>markUnitComplete(currentUnit.id)}>Mark as completed <Check size={15}/></button>}{currentUnit.status==="completed" && <span className="completed-indicator"><CheckCircle2 size={16}/> Completed</span>}</div>
            </div></section>
          </div>}

          {page === "Completions" && <section className="panel completion-panel"><div className="completion-summary"><div><span className="eyebrow">SYLLABUS CHECKLIST</span><h2>Track your learning progress</h2><p>Manually mark learning units complete as you finish them.</p></div><div className="completion-number"><strong>{completedCount}/{units.length}</strong><span>units completed</span></div></div><div className="completion-progress"><ProgressBar value={completedCount/units.length*100}/><span>{Math.round(completedCount/units.length*100)}% complete</span></div><div className="completion-controls"><div className="filter-pills">{["All","Completed","In progress","Not started"].map(f=><button key={f} className={completionFilter===f?"selected":""} onClick={()=>setCompletionFilter(f)}>{f}</button>)}</div><button className="secondary-button" onClick={bulkComplete}><CheckCircle2 size={15}/> Mark displayed units complete</button></div><div className="completion-table"><div className="completion-table-head"><span>LEARNING UNIT</span><span>STATUS</span><span>LAST MOCK</span><span>ACTION</span></div>{filteredUnits.map(unit=><div className="completion-row" key={unit.id}><div className="completion-unit"><span className={`unit-status ${unit.status}`}>{unit.status==="completed"?<Check size={14}/>:unit.status==="in-progress"?<Play size={12}/>:<Circle size={11}/>}</span><div><strong>{unit.title}</strong><small>Quantitative Aptitude / Number System / HCF & LCM</small></div></div><span className={`status-label ${unit.status}`}>{unit.status==="in-progress"?"In progress":unit.status==="completed"?"Completed":"Not started"}</span><span className="completion-score">{unit.score!==undefined?`${unit.score}%`:"—"}</span><span>{unit.status==="completed"?<span className="completed-indicator"><CheckCircle2 size={15}/> Done</span>:<button className="table-action" onClick={()=>markUnitComplete(unit.id)}>Mark complete</button>}</span></div>)}{filteredUnits.length===0&&<EmptyState title="No units match this filter" body="Try another status or search for a different learning unit."/>}</div><p className="preview-footnote">These checklist updates are held in the current browser session only. Supabase persistence will be connected in the next integration pass.</p></section>}

          {page === "Profile" && <div className="profile-layout"><section className="panel profile-card"><div className="profile-card-head"><div className="large-avatar">{profileName.trim().charAt(0).toUpperCase()||"L"}</div><div><h2>{profileName||"Learner"}</h2><p>Mock Madness learner</p><span className="profile-status"><span className="live-dot"/> Active learner</span></div></div><div className="form-section"><span className="eyebrow">PERSONAL INFORMATION</span><label>Display name<input value={profileName} onChange={e=>setProfileName(e.target.value)} placeholder="Your name"/></label><label>Email address<input value={profileEmail} onChange={e=>setProfileEmail(e.target.value)} placeholder="Your account email" type="email"/></label><button className="primary-button" onClick={()=>setNotice("Profile fields updated in this preview. Connect Supabase Auth/profile table to persist changes.")}>Save profile <Check size={15}/></button></div></section><section className="panel exam-card"><div className="panel-heading"><div><h2><Target size={18}/>Exam enrolments</h2><p>Prepare for multiple exams simultaneously</p></div><button className="text-link" onClick={()=>setNotice("Exam enrolment management will be connected to user_exam_enrollments.")}>Manage <ArrowRight size={14}/></button></div><div className="enrolment-row"><div className="exam-badge">CH</div><div><strong>SSC CHSL</strong><small>Primary target · Active</small></div><span className="enrolment-tag">Primary</span></div><div className="enrolment-row"><div className="exam-badge blue">OD</div><div><strong>Odisha Government Exams</strong><small>Secondary target · Active</small></div><span className="enrolment-tag secondary">Active</span></div><button className="add-exam-button" onClick={()=>setNotice("New exam enrolments will be saved to your account after Supabase integration.")}>+ Add another exam</button></section></div>}
        </div>
      </section>
    </main>
  );
}


export default function HomePage() {
  return <AuthGate><StudentOnboarding><DashboardContent /></StudentOnboarding></AuthGate>;
}
