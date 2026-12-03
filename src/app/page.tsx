"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Award, Bell, BookOpen,
  CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  ClipboardCheck, Clock3, Flame, GraduationCap, Home, Layers3, Menu,
  MoreHorizontal, PanelLeftClose, Search, Settings, Sparkles, Target,
  TrendingUp, Trophy, X,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

type Page = "Overview" | "Mock" | "Learning" | "Analytics" | "Settings";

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
  { id: "67", name: "SSC CHSL Full Mock – 67", questions: 100, accuracy: 74, score: "74 / 100", date: "Dec 1, 2026" },
  { id: "66", name: "Math (HCF & LCM) – Practice", questions: 50, accuracy: 88, score: "44 / 50", date: "Nov 30, 2026" },
  { id: "65", name: "English – Grammar Mix", questions: 50, accuracy: 68, score: "34 / 50", date: "Nov 29, 2026" },
];

const subjects = [
  { name: "Quantitative Aptitude", score: 71.2 },
  { name: "English Language", score: 75.8 },
  { name: "General Awareness", score: 69.1 },
  { name: "Reasoning", score: 73.9 },
];

const navItems: { label: Page; icon: typeof Home }[] = [
  { label: "Overview", icon: Home },
  { label: "Mock", icon: ClipboardCheck },
  { label: "Learning", icon: BookOpen },
  { label: "Analytics", icon: TrendingUp },
  { label: "Settings", icon: Settings },
];

function ProgressBar({ value, tone = "violet" }: { value: number; tone?: "violet" | "green" | "red" }) {
  return <div className="progress-track"><span className={`progress-fill ${tone}`} style={{ width: `${value}%` }} /></div>;
}

function MetricCard({ icon: Icon, label, value, helper, tone, trend }: {
  icon: typeof CalendarDays; label: string; value: string; helper: string;
  tone: string; trend?: string;
}) {
  return (
    <section className="metric-card">
      <div className={`metric-icon ${tone}`}><Icon size={21} strokeWidth={2.2} /></div>
      <div className="metric-copy">
        <p>{label}</p>
        <div className="metric-value-row"><strong>{value}</strong>{trend && <span className="trend-pill"><ArrowUpRight size={13}/>{trend}</span>}</div>
        <span className="metric-helper">{helper}</span>
      </div>
    </section>
  );
}

function SectionHeading({ title, subtitle, color, icon: Icon, action }: {
  title: string; subtitle: string; color: "red" | "green"; icon: typeof Target; action: () => void;
}) {
  return (
    <div className="section-heading">
      <div className={`section-icon ${color}`}><Icon size={19}/></div>
      <div className="section-title"><h3>{title}</h3><p>{subtitle}</p></div>
      <button className="text-link" onClick={action}>View all <ArrowRight size={14}/></button>
    </div>
  );
}

export default function HomePage() {
  const [page, setPage] = useState<Page>("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [period, setPeriod] = useState("Last 30 days");
  const [mobileNav, setMobileNav] = useState(false);
  const [exam, setExam] = useState("SSC CHSL");
  const [showExam, setShowExam] = useState(false);

  const pageDescription = useMemo(() => ({
    Overview: "Your preparation snapshot, progress, and focus areas.",
    Mock: "Practice with timed tests and build exam-day confidence.",
    Learning: "Build concepts one learning unit at a time.",
    Analytics: "Understand your accuracy, consistency, and improvement.",
    Settings: "Customize your preparation workspace.",
  }[page]), [page]);

  return (
    <main className={`app-shell ${sidebarOpen ? "" : "sidebar-collapsed"}`}>
      <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">M</div>
          {sidebarOpen && <div><strong>Mock Madness AI</strong><span>SSC CHSL · Govt. Exams</span></div>}
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle sidebar"><PanelLeftClose size={17}/></button>
        </div>
        <nav className="side-nav">
          <span className="nav-caption">{sidebarOpen ? "WORKSPACE" : ""}</span>
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${page === label ? "active" : ""}`} onClick={() => { setPage(label); setMobileNav(false); }}>
              <Icon size={19} strokeWidth={1.9}/>{sidebarOpen && <span>{label}</span>}
            </button>
          ))}
        </nav>
        {sidebarOpen && <div className="sidebar-bottom">
          <div className="target-card">
            <div className="target-card-top"><div className="target-card-icon"><Target size={18}/></div><span>YOUR EXAM TARGET</span></div>
            <strong>300 <small>days left</small></strong>
            <p>Day 45 of your 345-day plan</p>
            <div className="target-track"><span/></div>
            <div className="target-progress"><span>13% completed</span><span>45 / 345</span></div>
          </div>
          <div className="sidebar-help"><CircleHelp size={16}/><span>Need help?</span><ArrowRight size={14}/></div>
        </div>}
      </aside>

      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <section className="main-area">
        <header className="topbar">
          <div className="mobile-brand-row">
            <button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={21}/></button>
            <div className="mobile-brand">Mock Madness <span>AI</span></div>
          </div>
          <div className="topbar-spacer"/>
          <div className="exam-select-wrap">
            <button className="top-chip" onClick={() => setShowExam(!showExam)}><Target size={15}/>{exam}<ChevronDown size={14}/></button>
            {showExam && <div className="dropdown-menu">{["SSC CHSL", "SSC CGL", "Odisha Govt. Exams"].map((name) => <button key={name} onClick={() => {setExam(name);setShowExam(false);}}>{name}{exam === name && <Check size={14}/>}</button>)}</div>}
          </div>
          <div className="top-chip day-chip"><CalendarDays size={15}/>Day 45 / 345</div>
          <div className="top-chip streak-chip"><Flame size={16}/>12 day streak</div>
          <button className="icon-button notification-button" aria-label="Notifications"><Bell size={18}/><i/></button>
          <button className="profile-button"><span className="avatar">D</span><span className="profile-name">Learner</span><ChevronDown size={14}/></button>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div><p className="eyebrow">YOUR STUDY WORKSPACE</p><h1>{page}</h1><p className="page-subtitle">{pageDescription}</p></div>
            <div className="heading-date"><span className="live-dot"/> Tuesday, December 1, 2026</div>
          </div>

          {page === "Overview" ? (
            <>
              <div className="metrics-grid">
                <MetricCard icon={CalendarDays} label="Target days" value="300" helper="Remaining to target" tone="violet"/>
                <MetricCard icon={Layers3} label="Learning units" value="965 / 15,846" helper="6.1% completed" tone="purple"/>
                <MetricCard icon={ClipboardCheck} label="Total mocks" value="67" helper="Attempted all time" tone="blue"/>
                <MetricCard icon={Flame} label="Retention" value="12 days" helper="Current learning streak" tone="orange"/>
                <MetricCard icon={Target} label="Overall percentage" value="72.4%" helper="All-time weighted accuracy" tone="green" trend="+4.8%"/>
              </div>

              <div className="overview-charts">
                <section className="panel progress-panel">
                  <div className="panel-heading"><div><h2>Preparation progress</h2><p>Your accuracy trend over time</p></div><select value={period} onChange={(e) => setPeriod(e.target.value)} className="period-select"><option>Last 30 days</option><option>Last 7 days</option><option>Last 90 days</option><option>All time</option></select></div>
                  <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trendData} margin={{ top: 12, right: 10, bottom: 0, left: -18 }}><defs><linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7138ee" stopOpacity={0.2}/><stop offset="100%" stopColor="#7138ee" stopOpacity={0.01}/></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf0f6" strokeDasharray="3 4"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#858ba0", fontSize: 11 }} dy={9}/><YAxis domain={[0,100]} ticks={[0,20,40,60,80,100]} axisLine={false} tickLine={false} tick={{ fill: "#858ba0", fontSize: 11 }}/><Tooltip contentStyle={{ border: "1px solid #e9eaf2", borderRadius: 12, fontSize: 12, boxShadow: "0 8px 24px #1d174015" }} formatter={(value) => [`${value}%`, "Accuracy"]}/><Area type="monotone" dataKey="score" stroke="#7138ee" strokeWidth={2.6} fill="url(#scoreFill)" dot={{ r: 3.5, fill: "#fff", stroke: "#7138ee", strokeWidth: 2 }} activeDot={{ r: 5 }}/></AreaChart></ResponsiveContainer></div>
                  <div className="chart-footer"><span><i className="legend-dot"/>Accuracy</span><span>+29.4 points since Nov 3 <ArrowUpRight size={13}/></span></div>
                </section>

                <section className="panel performance-panel">
                  <div className="panel-heading"><div><h2>Mock performance</h2><p>All-time question breakdown</p></div><button className="more-button" aria-label="More options"><MoreHorizontal size={19}/></button></div>
                  <div className="donut-layout"><div className="donut"><div className="donut-hole"><strong>72.4%</strong><span>Accuracy</span></div></div><div className="donut-legend"><div><i className="legend-square correct"/> <span>Correct</span><strong>4,924 <small>(72.4%)</small></strong></div><div><i className="legend-square incorrect"/> <span>Incorrect</span><strong>1,632 <small>(24.0%)</small></strong></div><div><i className="legend-square skipped"/> <span>Skipped</span><strong>248 <small>(3.6%)</small></strong></div><div className="total-questions"><span>Total questions</span><strong>6,804</strong></div></div></div>
                </section>
              </div>

              <div className="focus-grid">
                <section className="panel focus-panel revision-panel">
                  <SectionHeading title="Need revision" subtitle="Subtopics that need more attention · below 60%" color="red" icon={Target} action={() => setPage("Learning")}/>
                  <div className="focus-list">{revisionItems.map((item) => <button className="focus-row" key={item.name} onClick={() => setPage("Learning")}><span className="mini-book red-bg"><BookOpen size={17}/></span><span className="focus-name"><strong>{item.name}</strong><small>{item.subject}</small></span><div className="focus-bar"><ProgressBar value={item.score} tone="red"/></div><span className="score-badge red-badge">{item.score}%</span></button>)}</div>
                </section>
                <section className="panel focus-panel strength-panel">
                  <SectionHeading title="High performing" subtitle="Your strongest subtopics · 80% and above" color="green" icon={Trophy} action={() => setPage("Analytics")}/>
                  <div className="focus-list">{strengthItems.map((item) => <button className="focus-row" key={item.name} onClick={() => setPage("Analytics")}><span className="mini-book green-bg"><BookOpen size={17}/></span><span className="focus-name"><strong>{item.name}</strong><small>{item.subject}</small></span><div className="focus-bar"><ProgressBar value={item.score} tone="green"/></div><span className="score-badge green-badge">{item.score}%</span></button>)}</div>
                </section>
              </div>

              <div className="bottom-grid">
                <section className="panel recent-panel">
                  <div className="panel-heading"><div><h2><Clock3 size={18}/>Recent mocks</h2><p>Your latest practice sessions</p></div><button className="text-link" onClick={() => setPage("Mock")}>View all <ArrowRight size={14}/></button></div>
                  <div className="table-scroll"><table><thead><tr><th>#</th><th>Mock name</th><th>Questions</th><th>Accuracy</th><th>Score</th><th>Date</th></tr></thead><tbody>{recentMocks.map((mock) => <tr key={mock.id}><td className="muted-cell">{mock.id}</td><td className="mock-name">{mock.name}</td><td>{mock.questions}</td><td><span className={`table-score ${mock.accuracy >= 70 ? "good" : "average"}`}>{mock.accuracy}%</span></td><td className="score-cell">{mock.score}</td><td className="muted-cell">{mock.date}</td></tr>)}</tbody></table></div>
                </section>
                <section className="panel subjects-panel">
                  <div className="panel-heading"><div><h2><GraduationCap size={19}/>Subject-wise performance</h2><p>Accuracy across your subjects</p></div><button className="more-button" aria-label="Subject options"><MoreHorizontal size={19}/></button></div>
                  <div className="subject-bars">{subjects.map((subject) => <div className="subject-row" key={subject.name}><span>{subject.name}</span><ProgressBar value={subject.score}/><strong>{subject.score}%</strong></div>)}</div>
                </section>
              </div>
              <div className="demo-note"><Sparkles size={14}/> Preview data is illustrative. Connect your Supabase schema to display your real preparation statistics.</div>
            </>
          ) : (
            <section className="coming-panel panel">
              <div className="coming-icon">{page === "Mock" ? <ClipboardCheck/> : page === "Learning" ? <BookOpen/> : page === "Analytics" ? <TrendingUp/> : <Settings/>}</div>
              <p className="eyebrow">WORKSPACE MODULE</p><h2>{page}</h2>
              <p>{page === "Mock" ? "The timed mock experience will live here, with question navigation, review flags, and result analysis." : page === "Learning" ? "Choose a subject, topic, subtopic, and learning unit. Study the knowledge record, then practice and mark it complete." : page === "Analytics" ? "Detailed subject trends, time management, retention, and mock history will be available here." : "Manage your profile, exam target, and the source mix for future mock generation."}</p>
              <button className="primary-button" onClick={() => setPage("Overview")}><ChevronLeft size={16}/> Back to overview</button>
            </section>
          )}
        </div>
      </section>
    </main>
  );
}