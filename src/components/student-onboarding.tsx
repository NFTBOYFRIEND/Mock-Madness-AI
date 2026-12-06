"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Check, Plus, Trash2, GraduationCap, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Exam = { id: string; name: string; short_name: string | null; conducting_body: string | null };
type Draft = { key: string; examId: string; customName: string; examDate: string; syllabusDate: string };

export default function StudentOnboarding({ children }: { children: React.ReactNode }) {
  const supabase = getSupabaseBrowserClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [profileName, setProfileName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [exams, setExams] = useState<Exam[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [selectedExam, setSelectedExam] = useState("");
  const [customExam, setCustomExam] = useState("");
  const [customMode, setCustomMode] = useState(false);
  const [complete, setComplete] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) { setError("Supabase is not configured."); setLoading(false); return; }
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) { setError(authError?.message || "Please sign in again."); setLoading(false); return; }
    const currentUser = authData.user;
    setUser(currentUser);
    const metadata = currentUser.user_metadata || {};
    const googleName = metadata.full_name || metadata.name || currentUser.email?.split("@")[0] || "";
    const googleAvatar = metadata.avatar_url || metadata.picture || "";
    const { data: existingProfile, error: existingProfileError } = await supabase
      .from("profiles")
      .select("display_name,avatar_url")
      .eq("user_id", currentUser.id)
      .maybeSingle();
    if (existingProfileError) {
      setError("Could not load your saved profile: " + existingProfileError.message);
      setLoading(false);
      return;
    }
    const savedName = existingProfile?.display_name || googleName;
    const savedAvatar = googleAvatar || existingProfile?.avatar_url || "";
    setProfileName(savedName);
    setAvatarUrl(savedAvatar);

    const { error: profileError } = await supabase.from("profiles").upsert({
      user_id: currentUser.id,
      display_name: savedName,
      avatar_url: savedAvatar || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (profileError) { setError("Could not save your profile: " + profileError.message); setLoading(false); return; }

    const [{ data: examRows, error: examError }, { data: enrollments, error: enrollmentError }] = await Promise.all([
      supabase.from("target_exams").select("id,name,short_name,conducting_body").eq("active", true).order("name"),
      supabase.from("user_exam_enrollments").select("id").eq("user_id", currentUser.id).eq("status", "active").limit(1),
    ]);
    if (examError) { setError("Could not load examination options: " + examError.message); setLoading(false); return; }
    if (enrollmentError) { setError("Could not check your exam enrolments: " + enrollmentError.message); setLoading(false); return; }
    setExams(examRows || []);
    if (enrollments && enrollments.length > 0) setComplete(true);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void load(); }, [load]);

  const addExam = () => {
    if (customMode && !customExam.trim()) { setError("Enter the name of your examination."); return; }
    if (!customMode && !selectedExam) { setError("Select an examination first."); return; }
    const examId = customMode ? "" : selectedExam;
    const customName = customMode ? customExam.trim() : "";
    const duplicate = drafts.some(d => (examId && d.examId === examId) || (customName && d.customName.toLowerCase() === customName.toLowerCase()));
    if (duplicate) { setError("That examination is already in your list."); return; }
    setDrafts(prev => [...prev, { key: crypto.randomUUID(), examId, customName, examDate: "", syllabusDate: "" }]);
    setSelectedExam("");
    setCustomExam("");
    setCustomMode(false);
    setError("");
  };

  const updateDraft = (key: string, field: "examDate" | "syllabusDate", value: string) => {
    setDrafts(prev => prev.map(d => d.key === key ? { ...d, [field]: value } : d));
  };

  const save = async () => {
    if (!supabase || !user) return;
    if (!profileName.trim()) { setError("Please enter your name."); return; }
    if (drafts.length === 0) { setError("Add at least one target examination to continue."); return; }
    for (const draft of drafts) {
      if (draft.examDate && draft.syllabusDate && draft.syllabusDate > draft.examDate) {
        setError("The syllabus target date should be on or before the exam date."); return;
      }
    }
    setSaving(true); setError("");
    const { error: profileError } = await supabase.from("profiles").upsert({
      user_id: user.id,
      display_name: profileName.trim(),
      avatar_url: avatarUrl || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (profileError) { setError("Profile save failed: " + profileError.message); setSaving(false); return; }

    const rows = drafts.map(d => {
      const exam = exams.find(e => e.id === d.examId);
      return {
        user_id: user.id,
        exam_id: d.examId || null,
        exam_name: exam?.short_name || exam?.name || d.customName,
        exam_date: d.examDate || null,
        syllabus_target_date: d.syllabusDate || null,
        is_primary: drafts[0].key === d.key,
        status: "active",
      };
    });
    const { error: enrolmentError } = await supabase.from("user_exam_enrollments").insert(rows);
    if (enrolmentError) { setError("Your profile was saved, but exam enrolment failed: " + enrolmentError.message); setSaving(false); return; }
    setComplete(true);
    setSaving(false);
  };

  if (loading) return <div className="onboarding-loading">Preparing your student workspace…</div>;
  if (complete) return <>{children}</>;

  return (
    <main className="onboarding-screen">
      <section className="onboarding-card">
        <div className="onboarding-brand"><span className="onboarding-mark">M</span><span>MOCK MADNESS <small>STUDENT SETUP</small></span></div>
        <div className="onboarding-intro"><span className="onboarding-kicker"><Sparkles size={13}/> LET’S SET UP YOUR STUDY PLAN</span><h1>Welcome aboard{profileName ? `, ${profileName.split(" ")[0]}` : ""}.</h1><p>Set up your learner profile and add the examinations you’re preparing for. You can enrol in more than one.</p></div>
        <div className="onboarding-profile">
          {avatarUrl ? <img src={avatarUrl} alt="Google profile" referrerPolicy="no-referrer"/> : <div className="onboarding-avatar-fallback">{profileName.charAt(0).toUpperCase() || "S"}</div>}
          <div><strong>{profileName || "Your name"}</strong><small>{user?.email}</small><span>Google profile photo and name imported</span></div>
        </div>
        <label className="onboarding-label">Your display name<input value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Enter your name"/></label>
        <div className="onboarding-section-head"><div><span className="onboarding-step">01</span><div><h2>Target examinations</h2><p>Select one or more examinations</p></div></div></div>
        <div className="onboarding-add-row">
          <select value={customMode ? "__custom__" : selectedExam} onChange={e => { setCustomMode(e.target.value === "__custom__"); setSelectedExam(e.target.value === "__custom__" ? "" : e.target.value); }}>
            <option value="">Choose an examination</option>
            {exams.map(exam => <option key={exam.id} value={exam.id}>{exam.short_name || exam.name}</option>)}
            <option value="__custom__">Other / enter a custom exam</option>
          </select>
          {customMode && <input value={customExam} onChange={e => setCustomExam(e.target.value)} placeholder="Examination name"/>}
          <button type="button" className="onboarding-add" onClick={addExam}><Plus size={16}/> Add</button>
        </div>
        {drafts.length > 0 && <div className="onboarding-drafts">{drafts.map((draft, index) => {
          const exam = exams.find(e => e.id === draft.examId);
          return <div className="onboarding-exam" key={draft.key}>
            <div className="onboarding-exam-title"><span className="onboarding-exam-icon"><GraduationCap size={17}/></span><div><strong>{exam?.short_name || exam?.name || draft.customName}</strong><small>{index === 0 ? "Primary target" : "Additional target"}</small></div><button type="button" aria-label="Remove examination" onClick={() => setDrafts(prev => prev.filter(d => d.key !== draft.key))}><Trash2 size={15}/></button></div>
            <div className="onboarding-date-grid">
              <label>Expected exam date<input type="date" value={draft.examDate} onChange={e => updateDraft(draft.key, "examDate", e.target.value)}/></label>
              <label>Syllabus completion target<input type="date" value={draft.syllabusDate} onChange={e => updateDraft(draft.key, "syllabusDate", e.target.value)}/></label>
            </div>
          </div>;
        })}</div>}
        {error && <div className="onboarding-error">{error}</div>}
        <button type="button" className="onboarding-submit" onClick={save} disabled={saving || drafts.length === 0}>{saving ? "Saving your setup…" : "Save and open my dashboard"} <Check size={17}/></button>
        <p className="onboarding-footnote">You can add more examinations later. Dates can be left blank if they haven’t been announced.</p>
      </section>
    </main>
  );
}
