"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AuthGate from "@/components/auth-gate";
import StudentOnboarding from "@/components/student-onboarding";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  Activity, ArrowRight, BookOpen, CalendarDays, Check, CheckCircle2,
  ChevronDown, ChevronRight, Circle, ClipboardCheck, Clock3, Flame,
  GraduationCap, Home, Layers3, Menu, PanelLeftClose, Search,
  Target, UserRound, X,
} from "lucide-react";

type Page = "Overview" | "Mocks" | "Learning Units" | "Completions" | "Profile";
type Profile = { user_id: string; display_name: string | null; avatar_url: string | null };
type Enrollment = {
  id: string; exam_id: string | null; exam_name: string | null; is_primary: boolean;
  status: string; exam_date: string | null; syllabus_target_date: string | null;
};
type Subject = { id: string; name: string };
type Topic = { id: string; subject_id: string; name: string };
type Subtopic = { id: string; topic_id: string; name: string };
type LearningUnit = {
  id: string; subtopic_id: string; name: string; description: string | null;
  concept_notes?: string | null; rules?: unknown; sequence: number | null;
};
type LearningUnitContent = { concept_notes: string | null; rules: unknown };
type LearningProgress = {
  learning_unit_id: string; status: string; is_completed: boolean | null;
  mastery_score: number; questions_attempted: number; correct_count: number; total_study_seconds?: number;
};
type MockRecord = {
  id: string; mock_type: string; status: string; total_questions: number;
  score: number | null; accuracy_percentage: number | null; correct_count: number;
  incorrect_count: number; unanswered_count: number; duration_seconds: number | null;
  created_at: string; submitted_at: string | null; exam_name: string | null;
};
type QuestionAttempt = { is_correct: boolean | null; attempted_at: string };

const navItems: { label: Page; icon: typeof Home }[] = [
  { label: "Overview", icon: Home }, { label: "Mocks", icon: ClipboardCheck },
  { label: "Learning Units", icon: BookOpen }, { label: "Completions", icon: CheckCircle2 },
  { label: "Profile", icon: UserRound },
];

function ProgressBar({ value, tone = "violet" }: { value: number; tone?: "violet" | "green" | "red" }) {
  return <div className="progress-track"><span className={`progress-fill ${tone}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}
function EmptyState({ title, body }: { title: string; body: string }) {
  return <div className="empty-state"><div className="empty-icon"><Layers3 size={22}/></div><strong>{title}</strong><p>{body}</p></div>;
}
function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
function durationLabel(seconds: number | null) {
  if (!seconds) return "—";
  const mins = Math.round(seconds / 60);
  return mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function DashboardContent() {
  const supabase = getSupabaseBrowserClient();
  const [page, setPage] = useState<Page>("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNav, setMobileNav] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [profileName, setProfileName] = useState("");
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [activeEnrollmentId, setActiveEnrollmentId] = useState("");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);
  const [units, setUnits] = useState<LearningUnit[]>([]);
  const [selectedUnitContent, setSelectedUnitContent] = useState<LearningUnitContent | null>(null);
  const [progress, setProgress] = useState<LearningProgress[]>([]);
  const [mocks, setMocks] = useState<MockRecord[]>([]);
  const [attempts, setAttempts] = useState<QuestionAttempt[]>([]);
  const [attemptCount, setAttemptCount] = useState(0);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [search, setSearch] = useState("");
  const [completionFilter, setCompletionFilter] = useState("All");

  const loadDashboard = useCallback(async () => {
    if (!supabase) { setError("Supabase is not configured."); setLoading(false); return; }
    setLoading(true); setError("");
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) { setError(authError?.message || "Your session has expired. Please sign in again."); setLoading(false); return; }
    const user = authData.user;
    setEmail(user.email || "");
    const metadata = user.user_metadata || {};
    const googleName = metadata.full_name || metadata.name || user.email?.split("@")[0] || "Learner";
    const googleAvatar = metadata.avatar_url || metadata.picture || null;

    const [profileResult, enrollmentResult, subjectResult, topicResult, subtopicResult, progressResult, mockResult, attemptResult] = await Promise.all([
      supabase.from("profiles").select("user_id,display_name,avatar_url").eq("user_id", user.id).maybeSingle(),
      supabase.from("user_exam_enrollments").select("id,exam_id,exam_name,is_primary,status,exam_date,syllabus_target_date").eq("user_id", user.id).eq("status", "active").order("is_primary", { ascending: false }).order("enrolled_at", { ascending: true }),
      supabase.from("subjects").select("id,name").eq("active", true).order("name"),
      supabase.from("topics").select("id,subject_id,name").eq("active", true).order("sequence", { ascending: true }),
      supabase.from("subtopics").select("id,topic_id,name").eq("active", true).order("sequence", { ascending: true }),
      supabase.from("user_learning_progress").select("learning_unit_id,status,is_completed,mastery_score,questions_attempted,correct_count,total_study_seconds").eq("user_id", user.id),
      supabase.from("mocks").select("id,mock_type,status,total_questions,score,accuracy_percentage,correct_count,incorrect_count,unanswered_count,duration_seconds,created_at,submitted_at,exam_name").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100),
      supabase.from("user_question_attempts").select("is_correct,attempted_at", { count: "exact" }).eq("user_id", user.id).order("attempted_at", { ascending: false }).limit(2000),
    ]);
    const failed = [profileResult, enrollmentResult, subjectResult, topicResult, subtopicResult, progressResult, mockResult, attemptResult].find(result => result.error);
    if (failed?.error) { setError(failed.error.message); setLoading(false); return; }

    const savedProfile = profileResult.data as Profile | null;
    const name = savedProfile?.display_name || googleName;
    const avatar = savedProfile?.avatar_url || googleAvatar;
    const { error: upsertError } = await supabase.from("profiles").upsert({
      user_id: user.id, display_name: name, avatar_url: avatar, updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (upsertError) { setError(`Could not save your profile: ${upsertError.message}`); setLoading(false); return; }

    setProfile({ user_id: user.id, display_name: name, avatar_url: avatar });
    setProfileName(name);
    setEnrollments((enrollmentResult.data || []) as Enrollment[]);
    setSubjects((subjectResult.data || []) as Subject[]);
    setTopics((topicResult.data || []) as Topic[]);
    setSubtopics((subtopicResult.data || []) as Subtopic[]);
    const { count: unitTotal, error: unitCountError } = await supabase.from("learning_units").select("id", { count: "exact", head: true }).eq("active", true);
    if (unitCountError) { setError(unitCountError.message); setLoading(false); return; }
    const pageSize = 1000;
    const pageStarts = Array.from({ length: Math.ceil((unitTotal || 0) / pageSize) }, (_, index) => index * pageSize);
    const unitPages = await Promise.all(pageStarts.map(start => supabase.from("learning_units").select("id,subtopic_id,name,description,sequence").eq("active", true).order("sequence", { ascending: true }).order("id", { ascending: true }).range(start, start + pageSize - 1)));
    const unitPageError = unitPages.find(page => page.error);
    if (unitPageError?.error) { setError(unitPageError.error.message); setLoading(false); return; }
    setUnits(unitPages.flatMap(page => (page.data || []) as LearningUnit[]));
    setProgress((progressResult.data || []) as LearningProgress[]);
    setMocks((mockResult.data || []) as MockRecord[]);
    setAttempts((attemptResult.data || []) as QuestionAttempt[]);
    setAttemptCount(attemptResult.count || 0);
    const currentEnrollments = (enrollmentResult.data || []) as Enrollment[];
    setActiveEnrollmentId(currentEnrollments.find(item => item.is_primary)?.id || currentEnrollments[0]?.id || "");
    const firstSubject = (subjectResult.data || [])[0] as Subject | undefined;
    setSelectedSubjectId(firstSubject?.id || "");
    const firstTopic = ((topicResult.data || []) as Topic[]).find(item => item.subject_id === firstSubject?.id);
    setSelectedTopicId(firstTopic?.id || "");
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void loadDashboard(); }, [loadDashboard]);

  const activeEnrollment = enrollments.find(item => item.id === activeEnrollmentId) || enrollments[0];
  const activeSubject = subjects.find(item => item.id === selectedSubjectId);
  const activeTopic = topics.find(item => item.id === selectedTopicId);
  const subjectTopics = topics.filter(item => item.subject_id === selectedSubjectId);
  const topicSubtopics = subtopics.filter(item => item.topic_id === selectedTopicId);
  const topicUnits = units.filter(unit => topicSubtopics.some(subtopic => subtopic.id === unit.subtopic_id));
  const progressByUnit = useMemo(() => new Map(progress.map(item => [item.learning_unit_id, item])), [progress]);
  const unitStatus = (unit: LearningUnit) => {
    const item = progressByUnit.get(unit.id);
    if (item?.is_completed || item?.status === "completed") return "completed";
    if (item?.status === "in_progress" || item?.status === "in-progress" || (item?.questions_attempted ?? 0) > 0) return "in-progress";
    return "not-started";
  };
  const completedInCatalogue = units.filter(unit => unitStatus(unit) === "completed").length;
  const accuracy = attempts.length ? Math.round(attempts.filter(item => item.is_correct === true).length / attempts.filter(item => item.is_correct !== null).length * 100) || 0 : 0;
  const correctTotal = attempts.filter(item => item.is_correct === true).length;
  const incorrectTotal = attempts.filter(item => item.is_correct === false).length;
  const answeredTotal = correctTotal + incorrectTotal;
  const unansweredTotal = attempts.filter(item => item.is_correct === null).length;
  const averageMockAccuracy = mocks.filter(item => item.status === "submitted" || item.submitted_at).length
    ? Math.round(mocks.filter(item => item.status === "submitted" || item.submitted_at).reduce((sum, item) => sum + Number(item.accuracy_percentage || 0), 0) / mocks.filter(item => item.status === "submitted" || item.submitted_at).length)
    : 0;
  const submittedMocks = mocks.filter(item => item.status === "submitted" || item.submitted_at);
  const primaryExamDate = activeEnrollment?.exam_date ? new Date(`${activeEnrollment.exam_date}T00:00:00`) : null;
  const daysRemaining = primaryExamDate ? Math.max(0, Math.ceil((primaryExamDate.getTime() - new Date().setHours(0,0,0,0)) / 86400000)) : null;
  const selectedUnit = units.find(item => item.id === selectedUnitId) || topicUnits[0] || units[0];
  useEffect(() => {
    let cancelled = false;
    async function loadLessonContent() {
      if (!supabase || !selectedUnit?.id) { setSelectedUnitContent(null); return; }
      const { data, error: lessonError } = await supabase.from("learning_units").select("concept_notes,rules").eq("id", selectedUnit.id).maybeSingle();
      if (!cancelled) {
        if (lessonError) setError(lessonError.message);
        setSelectedUnitContent(data as LearningUnitContent | null);
      }
    }
    void loadLessonContent();
    return () => { cancelled = true; };
  }, [supabase, selectedUnit?.id]);
  const selectedUnitProgress = selectedUnit ? progressByUnit.get(selectedUnit.id) : undefined;
  const visibleUnits = topicUnits.filter(unit => {
    const state = unitStatus(unit);
    const matchesState = completionFilter === "All" || (completionFilter === "Completed" && state === "completed") || (completionFilter === "In progress" && state === "in-progress") || (completionFilter === "Not started" && state === "not-started");
    return matchesState && unit.name.toLowerCase().includes(search.toLowerCase());
  });

  async function saveProfile() {
    if (!supabase || !profile) return;
    setSaving(true); setError(""); setNotice("");
    const { error: saveError } = await supabase.from("profiles").upsert({
      user_id: profile.user_id, display_name: profileName.trim(), avatar_url: profile.avatar_url, updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (saveError) setError(saveError.message);
    else { setProfile({ ...profile, display_name: profileName.trim() }); setNotice("Profile saved successfully."); }
    setSaving(false);
  }

  async function markUnitComplete(unit: LearningUnit, complete: boolean) {
    if (!supabase || !profile) return;
    setSaving(true); setError(""); setNotice("");
    const existing = progressByUnit.get(unit.id);
    const now = new Date().toISOString();
    const payload = {
      user_id: profile.user_id, learning_unit_id: unit.id,
      mastery_score: existing?.mastery_score || 0, questions_attempted: existing?.questions_attempted || 0,
      correct_count: existing?.correct_count || 0, incorrect_count: Math.max(0, (existing?.questions_attempted || 0) - (existing?.correct_count || 0)),
      status: complete ? "completed" : "not_started", is_completed: complete,
      started_at: existing ? undefined : now, completed_at: complete ? now : null,
      last_studied_at: complete ? now : existing ? undefined : null,
      total_study_seconds: existing?.total_study_seconds || 0, updated_at: now,
    };
    const { error: saveError } = await supabase.from("user_learning_progress").upsert(payload, { onConflict: "user_id,learning_unit_id" });
    if (saveError) setError(saveError.message);
    else {
      setProgress(previous => {
        const next: LearningProgress = { learning_unit_id: unit.id, status: complete ? "completed" : "not_started", is_completed: complete, mastery_score: existing?.mastery_score || 0, questions_attempted: existing?.questions_attempted || 0, correct_count: existing?.correct_count || 0, total_study_seconds: existing?.total_study_seconds || 0 };
        return [...previous.filter(item => item.learning_unit_id !== unit.id), next];
      });
      setNotice(complete ? "Learning unit marked complete and saved." : "Learning unit reopened.");
    }
    setSaving(false);
  }

  function selectPage(next: Page) { setPage(next); setMobileNav(false); }

  const description: Record<Page, string> = {
    Overview: "Your preparation snapshot, progress, and focus areas.",
    Mocks: "Your real mock attempts and performance history.",
    "Learning Units": "Browse the live syllabus and track your learning progress.",
    Completions: "Track completion across the syllabus you have studied.",
    Profile: "Manage your learner profile and exam enrolments.",
  };

  if (loading) return (
    <main className="workspace-loading" role="status" aria-live="polite">
      <div className="workspace-loading-card">
        <div className="workspace-loading-brand">
          <span className="workspace-loading-mark">M</span>
          <span><strong>Mock Madness AI</strong><small>YOUR STUDY WORKSPACE</small></span>
        </div>
        <div className="workspace-loading-spinner" aria-hidden="true" />
        <h1>Preparing your workspace</h1>
        <p>Loading your syllabus, learning progress and exam data…</p>
        <div className="workspace-loading-skeleton" aria-hidden="true">
          <span /><span /><span />
        </div>
        <small className="workspace-loading-foot">This usually takes just a moment</small>
      </div>
    </main>
  );

  return (
    <main className={`app-shell ${sidebarOpen ? "" : "sidebar-collapsed"}`}>
      <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
        <div className="brand"><div className="brand-mark">M</div>{sidebarOpen && <div><strong>Mock Madness AI</strong><span>{activeEnrollment?.exam_name || "Government Exams"}</span></div>}<button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle sidebar"><PanelLeftClose size={17}/></button></div>
        <nav className="side-nav"><span className="nav-caption">{sidebarOpen ? "WORKSPACE" : ""}</span>{navItems.map(({ label, icon: Icon }) => <button key={label} className={`nav-item ${page === label ? "active" : ""}`} onClick={() => selectPage(label)}><Icon size={19}/>{sidebarOpen && <span>{label}</span>}</button>)}</nav>
        {sidebarOpen && <div className="sidebar-bottom"><div className="target-card"><div className="target-card-top"><div className="target-card-icon"><Target size={18}/></div><span>YOUR EXAM TARGET</span></div><strong>{daysRemaining === null ? "—" : daysRemaining} <small>days left</small></strong><p>{activeEnrollment?.syllabus_target_date ? `Syllabus target: ${formatDate(activeEnrollment.syllabus_target_date)}` : "Set an exam and syllabus target date in Profile"}</p><div className="target-track"><span style={{ width: `${units.length ? completedInCatalogue / units.length * 100 : 0}%` }}/></div><div className="target-progress"><span>{units.length ? Math.round(completedInCatalogue / units.length * 100) : 0}% completed</span><span>{completedInCatalogue} / {units.length}</span></div></div></div>}
      </aside>
      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <section className="main-area">
        <header className="topbar">
          <div className="mobile-brand-row"><button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={21}/></button><div className="mobile-brand">Mock Madness <span>AI</span></div></div>
          <div className="topbar-spacer"/>
          <div className="exam-select-wrap"><select className="top-chip" value={activeEnrollmentId} onChange={event => setActiveEnrollmentId(event.target.value)} aria-label="Select active exam">{enrollments.map(item => <option key={item.id} value={item.id}>{item.exam_name || "Custom exam"}</option>)}</select></div>
          <div className="top-chip day-chip"><CalendarDays size={15}/>{daysRemaining === null ? "Exam date not set" : `${daysRemaining} days left`}</div>
          <div className="top-chip streak-chip"><Flame size={16}/>{attempts.length ? `${new Set(attempts.map(item => new Date(item.attempted_at).toDateString())).size} active days` : "No activity yet"}</div>
          <button className="profile-button" onClick={() => selectPage("Profile")}><span className="avatar">{profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : profileName.trim().charAt(0).toUpperCase() || "L"}</span><span className="profile-name">{profileName || "Learner"}</span><ChevronDown size={14}/></button>
        </header>
        <div className="page-content">
          <div className="page-heading"><div><p className="eyebrow">YOUR STUDY WORKSPACE</p><h1>{page}</h1><p className="page-subtitle">{description[page]}</p></div><div className="heading-date"><span className="live-dot"/> {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div></div>
          {error && <div className="notice-strip" role="alert"><X size={14}/><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error"><X size={14}/></button></div>}
          {notice && <div className="notice-strip"><CheckCircle2 size={14}/><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss notice"><X size={14}/></button></div>}

          {page === "Overview" && <>
            <div className="metrics-grid">
              <section className="metric-card"><div className="metric-icon violet"><CalendarDays size={21}/></div><div className="metric-copy"><p>Target days</p><div className="metric-value-row"><strong>{daysRemaining ?? "—"}</strong></div><span className="metric-helper">Until your exam date</span></div></section>
              <section className="metric-card"><div className="metric-icon purple"><Layers3 size={21}/></div><div className="metric-copy"><p>Learning units</p><div className="metric-value-row"><strong>{completedInCatalogue.toLocaleString("en-IN")} / {units.length.toLocaleString("en-IN")}</strong></div><span className="metric-helper">{units.length ? Math.round(completedInCatalogue / units.length * 100) : 0}% of the active syllabus completed</span></div></section>
              <section className="metric-card"><div className="metric-icon blue"><ClipboardCheck size={21}/></div><div className="metric-copy"><p>Total mocks</p><div className="metric-value-row"><strong>{submittedMocks.length}</strong></div><span className="metric-helper">Submitted attempts</span></div></section>
              <section className="metric-card"><div className="metric-icon orange"><Flame size={21}/></div><div className="metric-copy"><p>Question attempts</p><div className="metric-value-row"><strong>{attemptCount.toLocaleString("en-IN")}</strong></div><span className="metric-helper">Recorded answers</span></div></section>
              <section className="metric-card"><div className="metric-icon green"><Target size={21}/></div><div className="metric-copy"><p>Overall accuracy</p><div className="metric-value-row"><strong>{answeredTotal ? `${accuracy}%` : "—"}</strong></div><span className="metric-helper">{answeredTotal.toLocaleString("en-IN")} answered questions</span></div></section>
            </div>
            <div className="overview-charts">
              <section className="panel progress-panel"><div className="panel-heading"><div><h2>Preparation progress</h2><p>Completion across all active learning units</p></div></div><div className="chart-wrap" style={{ height: 230, display: "grid", placeItems: "center" }}><div style={{ width: "80%" }}><strong>{units.length ? Math.round(completedInCatalogue / units.length * 100) : 0}%</strong><ProgressBar value={units.length ? completedInCatalogue / units.length * 100 : 0}/><p>{completedInCatalogue} completed out of {units.length} active units</p></div></div><div className="chart-footer"><span><i className="legend-dot"/>Syllabus completion</span><span>{completedInCatalogue} saved progress records</span></div></section>
              <section className="panel performance-panel"><div className="panel-heading"><div><h2>Mock performance</h2><p>Submitted mock attempts only</p></div></div><div className="donut-layout"><div className="donut" style={{ background: `conic-gradient(#20b47e 0% ${averageMockAccuracy}%, #f06a6a ${averageMockAccuracy}% ${Math.min(100, averageMockAccuracy + 0.1)}%, #edf0f6 ${Math.min(100, averageMockAccuracy + 0.1)}% 100%)` }}><div className="donut-hole"><strong>{submittedMocks.length ? `${averageMockAccuracy}%` : "—"}</strong><span>Avg. accuracy</span></div></div><div className="donut-legend"><div><i className="legend-square correct"/> <span>Correct</span><strong>{correctTotal.toLocaleString("en-IN")}</strong></div><div><i className="legend-square incorrect"/> <span>Incorrect</span><strong>{incorrectTotal.toLocaleString("en-IN")}</strong></div><div><i className="legend-square skipped"/> <span>Unanswered</span><strong>{unansweredTotal.toLocaleString("en-IN")}</strong></div><div className="total-questions"><span>Questions attempted</span><strong>{attemptCount.toLocaleString("en-IN")}</strong></div></div></div></section>
            </div>
            <div className="bottom-grid">
              <section className="panel recent-panel"><div className="panel-heading"><div><h2><Clock3 size={18}/>Recent mocks</h2><p>Latest saved attempts</p></div><button className="text-link" onClick={() => selectPage("Mocks")}>View all <ArrowRight size={14}/></button></div>{submittedMocks.length ? <div className="table-scroll"><table><thead><tr><th>Mock</th><th>Questions</th><th>Accuracy</th><th>Score</th><th>Date</th></tr></thead><tbody>{submittedMocks.slice(0,5).map(mock => <tr key={mock.id}><td className="mock-name">{mock.exam_name || mock.mock_type}</td><td>{mock.total_questions}</td><td><span className="table-score">{Number(mock.accuracy_percentage || 0)}%</span></td><td className="score-cell">{mock.score ?? "—"}</td><td className="muted-cell">{formatDate(mock.submitted_at || mock.created_at)}</td></tr>)}</tbody></table></div> : <EmptyState title="No mock attempts yet" body="Your submitted mocks will appear here after you complete your first test."/>}</section>
              <section className="panel subjects-panel"><div className="panel-heading"><div><h2><GraduationCap size={19}/>Subject-wise progress</h2><p>Completion across the active syllabus</p></div></div><div className="subject-bars">{subjects.map(subject => { const subjectTopicsForRow = topics.filter(topic => topic.subject_id === subject.id); const subjectUnits = units.filter(unit => subtopics.some(subtopic => subjectTopicsForRow.some(topic => topic.id === subtopic.topic_id) && subtopic.id === unit.subtopic_id)); const done = subjectUnits.filter(unit => unitStatus(unit) === "completed").length; const pct = subjectUnits.length ? Math.round(done / subjectUnits.length * 100) : 0; return <div className="subject-row" key={subject.id}><span>{subject.name}</span><ProgressBar value={pct}/><strong>{pct}%</strong></div>; })}{subjects.length === 0 && <EmptyState title="No subjects found" body="Active syllabus subjects will appear here."/>}</div></section>
            </div>
          </>}

          {page === "Mocks" && <section className="panel recent-panel module-panel"><div className="panel-heading"><div><h2>Mock history</h2><p>Real attempts stored in your account</p></div><span className="muted-count">{submittedMocks.length} submitted</span></div>{submittedMocks.length ? <div className="table-scroll"><table><thead><tr><th>Mock</th><th>Type</th><th>Questions</th><th>Accuracy</th><th>Score</th><th>Duration</th><th>Date</th></tr></thead><tbody>{submittedMocks.map(mock => <tr key={mock.id}><td className="mock-name">{mock.exam_name || mock.mock_type}</td><td>{mock.mock_type}</td><td>{mock.total_questions}</td><td><span className="table-score">{Number(mock.accuracy_percentage || 0)}%</span></td><td className="score-cell">{mock.score ?? "—"}</td><td>{durationLabel(mock.duration_seconds)}</td><td className="muted-cell">{formatDate(mock.submitted_at || mock.created_at)}</td></tr>)}</tbody></table></div> : <EmptyState title="No mock history yet" body="There are no submitted mock attempts for this account. We will connect the live mock generator and test-taking workflow to this history next."/>}</section>}

          {page === "Learning Units" && <div className="learning-layout">
            <aside className="panel syllabus-panel"><div className="syllabus-head"><div><h2>Syllabus</h2><p>Browse active subjects and topics</p></div></div>
              <div className="syllabus-search"><Search size={15}/><input placeholder="Find a learning unit..." value={search} onChange={event => setSearch(event.target.value)}/></div>
              <div className="tree-group"><span className="tree-label">SUBJECT</span>{subjects.map(subject => <button key={subject.id} className={`tree-row ${selectedSubjectId === subject.id ? "selected" : "muted-tree"}`} onClick={() => { setSelectedSubjectId(subject.id); const nextTopic = topics.find(topic => topic.subject_id === subject.id); setSelectedTopicId(nextTopic?.id || ""); setSelectedUnitId(""); }}><GraduationCap size={16}/><span>{subject.name}</span></button>)}</div>
              <div className="tree-group"><span className="tree-label">TOPIC</span>{subjectTopics.map(topic => <button key={topic.id} className={`tree-row ${selectedTopicId === topic.id ? "selected" : "muted-tree"}`} onClick={() => { setSelectedTopicId(topic.id); setSelectedUnitId(""); }}>{topic.name}</button>)}</div>
              <div className="syllabus-summary"><span>Active syllabus completion</span><strong>{completedInCatalogue}/{units.length}</strong><ProgressBar value={units.length ? completedInCatalogue / units.length * 100 : 0}/></div>
            </aside>
            <section className="learning-main"><div className="panel unit-list-panel"><div className="unit-list-head"><div><span className="eyebrow">{activeSubject?.name?.toUpperCase() || "SUBJECT"}</span><h2>{activeTopic?.name || "Select a topic"}</h2><p>{topicSubtopics.length} subtopics · live syllabus records</p></div><span className="unit-count">{topicUnits.length} loaded units</span></div>
              <div className="unit-list">{visibleUnits.map((unit,index) => { const state = unitStatus(unit); const unitProgress = progressByUnit.get(unit.id); return <button key={unit.id} onClick={() => setSelectedUnitId(unit.id)} className={`unit-row ${selectedUnit?.id === unit.id ? "active" : ""}`}><span className={`unit-status ${state}`}>{state === "completed" ? <Check size={14}/> : state === "in-progress" ? <Activity size={12}/> : <Circle size={11}/>}</span><span className="unit-index">{String(index + 1).padStart(2,"0")}</span><span className="unit-title"><strong>{unit.name}</strong><small>{unitProgress?.mastery_score ? `Mastery ${unitProgress.mastery_score}%` : unit.description || "Learning unit"}</small></span><span className={`status-label ${state}`}>{state === "in-progress" ? "In progress" : state === "completed" ? "Completed" : "Not started"}</span><ChevronRight size={16}/></button>; })}{visibleUnits.length === 0 && <EmptyState title="No learning units found" body="Choose another topic or change your search. No active units match this topic or search."/>}</div>
            </div>
            <div className="panel lesson-panel">{selectedUnit ? <><div className="lesson-top"><div><span className="eyebrow">LEARNING UNIT</span><h2>{selectedUnit.name}</h2><p>{selectedUnit.description || "Concept notes from the learning-unit database"}</p></div></div><div className="lesson-content">{selectedUnitContent?.concept_notes ? <div style={{ whiteSpace: "pre-wrap" }}>{selectedUnitContent.concept_notes}</div> : <EmptyState title="No lesson notes available" body="This learning unit has no concept_notes saved yet."/>}{Array.isArray(selectedUnitContent?.rules) && selectedUnitContent.rules.length > 0 && <><h3>Rules and key points</h3><ul>{selectedUnitContent.rules.map((rule,index) => <li key={index}>{typeof rule === "string" ? rule : JSON.stringify(rule)}</li>)}</ul></>}</div><div className="lesson-actions">{unitStatus(selectedUnit) === "completed" ? <button className="secondary-button" disabled={saving} onClick={() => void markUnitComplete(selectedUnit,false)}>Reopen unit</button> : <button className="primary-button" disabled={saving} onClick={() => void markUnitComplete(selectedUnit,true)}>Mark as completed <Check size={15}/></button>}</div></> : <EmptyState title="Select a learning unit" body="Choose a unit from the syllabus list to view its saved lesson content."/>}</div></section>
          </div>}

          {page === "Completions" && <section className="panel completion-panel"><div className="completion-summary"><div><span className="eyebrow">SYLLABUS CHECKLIST</span><h2>Track your learning progress</h2><p>Completion records saved to your account.</p></div><div className="completion-number"><strong>{completedInCatalogue}/{units.length}</strong><span>active units completed</span></div></div><div className="completion-progress"><ProgressBar value={units.length ? completedInCatalogue / units.length * 100 : 0}/><span>{units.length ? Math.round(completedInCatalogue / units.length * 100) : 0}%</span></div><div className="completion-controls"><div className="filter-pills">{["All","Completed","In progress","Not started"].map(filter => <button key={filter} className={completionFilter === filter ? "selected" : ""} onClick={() => setCompletionFilter(filter)}>{filter}</button>)}</div></div><div className="completion-table"><div className="completion-table-head"><span>LEARNING UNIT</span><span>STATUS</span><span>MASTERY</span><span>ACTION</span></div>{units.filter(unit => unit.name.toLowerCase().includes(search.toLowerCase())).filter(unit => { const state = unitStatus(unit); return completionFilter === "All" || (completionFilter === "Completed" && state === "completed") || (completionFilter === "In progress" && state === "in-progress") || (completionFilter === "Not started" && state === "not-started"); }).slice(0,150).map(unit => { const state = unitStatus(unit); const unitProgress = progressByUnit.get(unit.id); return <div className="completion-row" key={unit.id}><div className="completion-unit"><span className={`unit-status ${state}`}>{state === "completed" ? <Check size={14}/> : <Circle size={11}/>}</span><div><strong>{unit.name}</strong><small>Learning unit · {unit.id.slice(0,8)}</small></div></div><span className={`status-label ${state}`}>{state === "in-progress" ? "In progress" : state === "completed" ? "Completed" : "Not started"}</span><span className="completion-score">{unitProgress?.mastery_score ?? "—"}</span><span>{state === "completed" ? <span className="completed-indicator"><CheckCircle2 size={15}/> Done</span> : <button className="table-action" disabled={saving} onClick={() => void markUnitComplete(unit,true)}>Mark complete</button>}</span></div>; })}</div><p className="preview-footnote">Showing up to 150 matching units from the active syllabus. Progress is saved in Supabase.</p></section>}

          {page === "Profile" && <div className="profile-layout"><section className="panel profile-card"><div className="profile-card-head"><div className="large-avatar">{profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : profileName.trim().charAt(0).toUpperCase() || "L"}</div><div><h2>{profileName || "Learner"}</h2><p>Mock Madness learner</p><span className="profile-status"><span className="live-dot"/> Active learner</span></div></div><div className="form-section"><span className="eyebrow">PERSONAL INFORMATION</span><label>Display name<input value={profileName} onChange={event => setProfileName(event.target.value)} placeholder="Your name"/></label><label>Email address<input value={email} readOnly type="email"/></label><button className="primary-button" disabled={saving} onClick={() => void saveProfile()}>{saving ? "Saving…" : "Save profile"} <Check size={15}/></button></div></section><section className="panel exam-card"><div className="panel-heading"><div><h2><Target size={18}/>Exam enrolments</h2><p>Your saved active exam targets</p></div></div>{enrollments.map(item => <div className="enrolment-row" key={item.id}><div className="exam-badge">{(item.exam_name || "EX").slice(0,2).toUpperCase()}</div><div><strong>{item.exam_name || "Custom exam"}</strong><small>{item.is_primary ? "Primary target" : "Secondary target"} · {item.status}</small><small>Exam: {formatDate(item.exam_date)} · Syllabus target: {formatDate(item.syllabus_target_date)}</small></div>{item.is_primary && <span className="enrolment-tag">Primary</span>}</div>)}{enrollments.length === 0 && <EmptyState title="No active exam enrolments" body="Complete the exam setup to add your target exams."/>}</section></div>}
        </div>
      </section>
    </main>
  );
}

export default function HomePage() {
  return <AuthGate><StudentOnboarding><DashboardContent /></StudentOnboarding></AuthGate>;
}
