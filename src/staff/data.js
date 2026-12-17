// =====================================================
// Elevate Edwards staff hub — data layer (Supabase, RLS-scoped).
// Tables: sp_staff, sp_groups, sp_students, sp_student_logins,
// sp_time_entries, sp_attendance_records. Spring 2027 rows only:
// groups A–G and students with an EE27- code.
// =====================================================
import { supabase } from "../services/supabaseClient.js";

export const SPRING_GROUPS = ["A", "B", "C", "D", "E", "F", "G"];

export async function fetchCurrentStaff() {
  const { data, error } = await supabase.rpc("sp_current_staff");
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  const { data: full } = await supabase
    .from("sp_staff")
    .select("id,email,full_name,role,group_id,recess_day,is_substitute,sched_role,sched_grade,sched_group,sched_room,sched_days,sched_apps,sched_partners,can_athletics")
    .eq("id", row.id)
    .maybeSingle();
  return full || row;
}

export async function fetchGroups() {
  const { data, error } = await supabase
    .from("sp_groups")
    .select("id,name,grade_band,room,room_owner,teacher_label")
    .in("id", SPRING_GROUPS)
    .order("id");
  if (error) throw error;
  return data || [];
}

export async function fetchStaffList() {
  const { data, error } = await supabase
    .from("sp_staff")
    .select("id,email,full_name,role,group_id,recess_day,is_substitute,active,sched_role,sched_grade,sched_group,sched_room,sched_days,sched_apps,sched_partners")
    .eq("active", true)
    .order("full_name");
  if (error) throw error;
  return data || [];
}

export async function fetchStudents() {
  const { data, error } = await supabase
    .from("sp_students")
    .select("id,student_code,first_name,last_name,grade,group_id")
    .eq("active", true)
    .like("student_code", "EE27-%")
    .order("last_name");
  if (error) throw error;
  return data || [];
}

export async function fetchLogins() {
  const { data, error } = await supabase
    .from("sp_student_logins")
    .select("student_id,platform,username,password");
  if (error) throw error;
  const map = {};
  (data || []).forEach((l) => {
    (map[l.student_id] = map[l.student_id] || {})[l.platform] = l;
  });
  return map;
}

export async function saveLogin(studentId, platform, username, password) {
  const { error } = await supabase
    .from("sp_student_logins")
    .upsert(
      { student_id: studentId, platform, username, password, updated_at: new Date().toISOString() },
      { onConflict: "student_id,platform" }
    );
  if (error) throw error;
}

export async function setStudentGroup(studentId, groupId) {
  const { error } = await supabase
    .from("sp_students")
    .update({ group_id: groupId })
    .eq("id", studentId);
  if (error) throw error;
}

export async function fetchTimeEntries(from, to, staffId) {
  let q = supabase
    .from("sp_time_entries")
    .select("id,staff_id,entry_date,hours,notes,clock_in,clock_out")
    .gte("entry_date", from)
    .lte("entry_date", to)
    .order("entry_date", { ascending: false });
  if (staffId) q = q.eq("staff_id", staffId);
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}

export async function clockIn(staffId) {
  const { error } = await supabase.from("sp_time_entries").insert({
    staff_id: staffId,
    entered_by: staffId,
    entry_date: isoDate(new Date()),
    clock_in: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function clockOut(entry) {
  const out = new Date();
  const hours = Math.max(
    0,
    Math.round(((out - new Date(entry.clock_in)) / 3600000) * 100) / 100
  );
  const { error } = await supabase
    .from("sp_time_entries")
    .update({ clock_out: out.toISOString(), hours })
    .eq("id", entry.id);
  if (error) throw error;
}

export async function addManualHours(staffId, date, hours, notes) {
  const { error } = await supabase.from("sp_time_entries").insert({
    staff_id: staffId,
    entered_by: staffId,
    entry_date: date,
    hours: Number(hours),
    notes: notes || null,
  });
  if (error) throw error;
}

export async function fetchAttendance(date) {
  const { data, error } = await supabase
    .from("sp_attendance_records")
    .select("student_id,status,notes")
    .eq("attend_date", date);
  if (error) throw error;
  const map = {};
  (data || []).forEach((r) => (map[r.student_id] = r.status));
  return map;
}

export async function saveAttendance(rows, staffId) {
  if (!rows.length) return;
  const { error } = await supabase.from("sp_attendance_records").upsert(
    rows.map((r) => ({ ...r, taken_by: staffId, updated_at: new Date().toISOString() })),
    { onConflict: "student_id,attend_date" }
  );
  if (error) throw error;
}


// ---------- platform usage (Math Academy XP, IXL and Lexia minutes) ----------
export async function fetchPlatformDaily(from, to) {
  const { data, error } = await supabase
    .from("sp_platform_daily")
    .select("student_id,day,platform,xp,minutes,updated_at")
    .gte("day", from)
    .lte("day", to);
  if (error) throw error;
  return data || [];
}

export async function upsertPlatformDaily(rows) {
  if (!rows.length) return 0;
  const now = new Date().toISOString();
  const { error } = await supabase.from("sp_platform_daily").upsert(
    rows.map((r) => ({ ...r, source: r.source || "import", updated_at: now })),
    { onConflict: "student_id,day,platform" }
  );
  if (error) throw error;
  return rows.length;
}


// ---------- athletics checks (movement skills, fitness checks, effort, enjoyment) ----------
export const ATH_TERM = "spring-2027";
export async function fetchAthletics(term = ATH_TERM) {
  const { data, error } = await supabase.from("sp_athletics_checks").select("*").eq("term", term);
  if (error) throw error;
  return data || [];
}
export async function saveAthletics(row) {
  const { data, error } = await supabase
    .from("sp_athletics_checks")
    .upsert({ ...row, term: row.term || ATH_TERM, updated_at: new Date().toISOString() }, { onConflict: "student_id,term,window_key" })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ---------- dates ----------
export function isoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Two-week pay periods, Monday to Sunday, anchored on Mon Jan 4, 2027.
const ANCHOR = new Date(2027, 0, 4);
export function payPeriod(d = new Date(), offset = 0) {
  const ms = 14 * 86400000;
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const idx = Math.floor((day - ANCHOR) / ms) + offset;
  const start = new Date(ANCHOR.getTime() + idx * ms);
  const end = new Date(start.getTime() + 13 * 86400000);
  return { start, end, from: isoDate(start), to: isoDate(end) };
}
