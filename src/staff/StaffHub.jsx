import * as B from "./blocks.js";
import React, { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import * as db from "./data.js";
import { DAILY_SCHEDULE, NO_PROGRAM, STAR_DATES, PROGRAM_START, PROGRAM_END, dayStatus } from "./calendar.js";
import "./staff.css";

const TABS = [
  { id: "today", label: "Today" },
  { id: "schedule", label: "Schedule" },
  { id: "hours", label: "Hours" },
  { id: "attendance", label: "Attendance" },
  { id: "progress", label: "Progress" },
  { id: "athletics", label: "Athletics" },
  { id: "students", label: "Students" },
  { id: "calendar", label: "Calendar" },
];

export default function StaffHub({ staff, signOut, onOpenOS }) {
  const [tab, setTab] = useState(() => window.location.hash.replace("#", "") || "today");
  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);
  const [logins, setLogins] = useState({});
  const [staffList, setStaffList] = useState([]);
  const [error, setError] = useState(null);
  const isAdmin = staff.role === "admin";

  const load = useCallback(async () => {
    try {
      const [g, s, l, st] = await Promise.all([
        db.fetchGroups(), db.fetchStudents(), db.fetchLogins(), db.fetchStaffList(),
      ]);
      setGroups(g); setStudents(s); setLogins(l); setStaffList(st);
      setError(null);
    } catch (e) {
      setError(e.message || String(e));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => { document.title = "Elevate Edwards · Staff"; }, []);
  useEffect(() => {
    const onHash = () => { const h = window.location.hash.replace("#", ""); if (TABS.some((t) => t.id === h)) setTab(h); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  function go(id) { setTab(id); window.location.hash = id; window.scrollTo(0, 0); }

  const myGroup = groups.find((g) => g.id === staff.group_id);
  const first = (staff.full_name || staff.email || "").split(" ")[0];

  return (
    <div className="ee">
      <nav className="ee-nav">
        <div className="ee-nav-in">
          <span className="ee-brand">Elevate Edwards</span>
          <div className="ee-tabs">
            {TABS.map((t) => (
              <button key={t.id} className={"ee-tab" + (tab === t.id ? " on" : "")} onClick={() => go(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="ee-nav-right">
            {onOpenOS && <button className="ee-link" onClick={onOpenOS}>Learning OS</button>}
            <button className="ee-link" onClick={signOut}>Sign out</button>
          </div>
        </div>
      </nav>

      <main className="ee-main">
        {error && <div className="ee-alert">Something didn't load: {error}. Try refreshing the page.</div>}
        {tab === "today" && <Today staff={staff} first={first} myGroup={myGroup} isAdmin={isAdmin} go={go} students={students} />}
        {tab === "schedule" && <Schedule staff={staff} isAdmin={isAdmin} staffList={staffList} />}
        {tab === "hours" && <Hours staff={staff} isAdmin={isAdmin} staffList={staffList} />}
        {tab === "attendance" && <Attendance staff={staff} isAdmin={isAdmin} groups={groups} students={students} />}
        {tab === "progress" && <Progress staff={staff} isAdmin={isAdmin} groups={groups} students={students} logins={logins} />}
        {tab === "athletics" && <Athletics staff={staff} isAdmin={isAdmin} groups={groups} students={students} />}
        {tab === "students" && <Students staff={staff} isAdmin={isAdmin} groups={groups} students={students} logins={logins} reload={load} />}
        {tab === "calendar" && <Calendar />}
      </main>
      <footer className="ee-foot">Elevate Edwards · Spring 2027 · Questions: Adrienne or Juli</footer>
    </div>
  );
}

// ---------------- Today ----------------
function Today({ staff, first, myGroup, isAdmin, go, students }) {
  const today = db.isoDate(new Date());
  const status = dayStatus(today);
  const mine = students.filter((s) => s.group_id === staff.group_id).length;
  return (
    <section>
      <p className="ee-eyebrow">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} · {status.label}</p>
      <h1 className="ee-h1">Good {greeting()}, {first}.</h1>
      <div className="ee-grid3">
        <div className="ee-card">
          <p className="ee-label">Your group</p>
          <p className="ee-big">{myGroup ? myGroup.name : isAdmin ? "Coordinator" : "Not set"}</p>
          <p className="ee-muted">{myGroup ? `Room ${myGroup.room} · ${mine} students` : isAdmin ? "You see every group" : "Ask Adrienne or Juli"}</p>
        </div>
        <div className="ee-card">
          <p className="ee-label">Recess duty</p>
          <p className="ee-big">{staff.recess_day || "None"}</p>
          <p className="ee-muted">2:50 to 3:00, main playground</p>
        </div>
        <div className="ee-card">
          <p className="ee-label">Today</p>
          <p className="ee-big">{status.open ? "Program day" : "No program"}</p>
          <p className="ee-muted">{status.label}</p>
        </div>
      </div>
      <div className="ee-actions">
        <button className="ee-btn" onClick={() => go("hours")}>Clock in or out</button>
        <button className="ee-btn ghost" onClick={() => go("attendance")}>Take attendance</button>
        <button className="ee-btn ghost" onClick={() => go("schedule")}>My schedule</button>
        <button className="ee-btn ghost" onClick={() => go("progress")}>Student progress</button>
        <button className="ee-btn ghost" onClick={() => go("students")}>Student logins</button>
      </div>
      <h2 className="ee-h2">The day</h2>
      <div className="ee-card ee-list">
        {DAILY_SCHEDULE.map((d, i) => (
          <div key={i} className="ee-row">
            <span className="ee-time">{d.time}</span>
            <div><p className="ee-strong">{d.title}</p><p className="ee-muted">{d.note}</p></div>
          </div>
        ))}
      </div>
      <h2 className="ee-h2">If something happens</h2>
      <div className="ee-grid3">
        <div className="ee-card"><p className="ee-strong">Behavior</p><p className="ee-muted">Make a walkie call. The coordinator responds.</p></div>
        <div className="ee-card"><p className="ee-strong">Hurt or sick</p><p className="ee-muted">Make a walkie call. The coordinator responds.</p></div>
        <div className="ee-card"><p className="ee-strong">Login trouble</p><p className="ee-muted">Tell Sam right away so students don't lose time.</p></div>
      </div>
      <h2 className="ee-h2">Need a substitute?</h2>
      <div className="ee-card"><p className="ee-strong">Tell Adrienne or Juli at least 24 hours ahead.</p><p className="ee-muted">They find and confirm your sub. Sick or an emergency: call or text them as soon as you know. Your sub uses your group's roster and login cards here.</p></div>
    </section>
  );
}

// ---------------- Schedule ----------------
function Schedule({ staff, isAdmin, staffList }) {
  const people = useMemo(() => {
    const list = (staffList || []).filter((p) => p.sched_role && p.active !== false);
    if (!list.some((p) => p.id === staff.id) && staff.sched_role) list.unshift(staff);
    return list.sort((a, b) => (a.full_name || "").localeCompare(b.full_name || ""));
  }, [staffList, staff]);
  const [pick, setPick] = useState(staff.sched_role ? staff.id : "");
  const [all, setAll] = useState(false);
  const current = people.find((p) => p.id === pick) || (isAdmin ? people[0] : staff.sched_role ? staff : null);
  const shown = all ? people : current ? [current] : [];
  return (
    <section>
      <p className="ee-eyebrow">Schedule</p>
      <h1 className="ee-h1">{isAdmin ? "Teacher schedules" : "Your schedule"}</h1>
      <div className="ee-actions noprint">
        {isAdmin && (
          <select className="ee-select" value={current ? current.id : ""} onChange={(e) => { setPick(e.target.value); setAll(false); }}>
            {people.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
        )}
        <button className="ee-btn" onClick={() => window.print()}>Print</button>
        {isAdmin && <button className="ee-btn ghost" onClick={() => { setAll(true); setTimeout(() => window.print(), 50); }}>Print all</button>}
      </div>
      {isAdmin && <ProgramGrid />}
      {shown.length === 0 && <div className="ee-card"><p className="ee-muted">Your schedule isn't set up yet. Ask Adrienne or Juli.</p></div>}
      {shown.map((t) => <ScheduleSheet key={t.id} t={t} />)}
    </section>
  );
}

function ScheduleSheet({ t }) {
  const roving = t.sched_group === "Movement block" || t.sched_group === "Flex block";
  const duty = t.recess_day && t.recess_day !== "None";
  const rows = [
    ["2:50", !duty ? "Students play on the main playground; coordinators supervise." : t.recess_day === "Every day" ? "Recess on the main playground. You help supervise recess every day from 2:50." : `Recess on the main playground. Only on ${t.recess_day}s: you're on recess duty, outside at 2:50. Other days, meet your group at 3:00.`],
    ["3:00", roving ? "Groups go to their rooms. Your blocks rotate through the groups between 3:10 and 4:55." : "Meet your group outside and walk to your room. Day 1 only: everyone meets in the gym first."],
    ["3:00–3:10", "Snack in the classroom (coordinator and an EFEC volunteer bring it)."],
    ["3:10–4:55", "Three learning blocks. Your week, block by block, is in the table above."],
    ["4:55", "Pack up and walk students to the front of the school."],
    ["5:00", "Dismissal: drive-thru pickup lane and buses. Late pickups stay with the coordinator."],
  ];
  return (
    <div className="ee-sheet">
      <p className="ee-sh-eb">Elevate Edwards · Spring 2027 · Schedule</p>
      <p className="ee-sh-name">{t.full_name}</p>
      <p className="ee-muted">{t.sched_role}</p>
      <div className="ee-sh-facts">
        <div><span>Group</span>{t.sched_group || t.group_id || "—"}</div>
        <div><span>Grade</span>{t.sched_grade || "—"}</div>
        <div><span>Room</span>{t.sched_room || "—"}</div>
        <div><span>Recess duty</span>{t.recess_day || "None"}</div>
      </div>
      <WeekGrid t={t} />
      <p><b>Your days:</b> {t.sched_days}{t.sched_apps ? <> · <b>Apps:</b> {t.sched_apps}</> : null}</p>
      {t.sched_partners && <p><b>Shared with:</b> {t.sched_partners}. Partners confirm their days with Adrienne and Juli.</p>}
      <div className="ee-sh-table">
        {rows.map(([a, b]) => <div key={a} className="ee-sh-row"><span>{a}</span><p>{b}</p></div>)}
      </div>
      <div className="ee-sh-two">
        <div className="ee-sh-box"><b>Calendar</b><p>Tue Jan 5 to Fri May 28. No program Jan 28–29, Feb 22–26, Mar 22–26, Apr 19. STAR checks Feb 1, Mar 1, Apr 1, May 3, end of May.</p></div>
        <div className="ee-sh-box o"><b>Need a substitute?</b><p>Tell Adrienne or Juli at least 24 hours ahead; they find and confirm your sub. Sick or an emergency: call or text them as soon as you know.</p></div>
      </div>
      <p className="ee-muted">Coordinators Adrienne Thomas and Juli Cavallo: schedule, subs, families, incidents, dismissal, pay (Adrienne 970.328.3957). Sam Bennett: logins and tech (970.393.1335).</p>
    </div>
  );
}


const KIND_CLS = { math: "k-math", reading: "k-read", movement: "k-move", flex: "k-flex" };

function WeekGrid({ t }) {
  const coach = B.coachKey(t);
  const days = coach
    ? B.DAYS.filter((d) => B.coachDay(coach, d))
    : [...new Set(B.teachingDays(t).map((x) => x.day))].filter(Boolean);
  if (!days.length) return null;
  const byDay = Object.fromEntries(B.teachingDays(t).map((x) => [x.day, x.group]));
  const rotNow = B.rotationGroup();
  return (
    <div className="ee-wk">
      <p className="ee-wk-h">{coach ? "Your movement sessions" : "Your blocks, 3:10 to 4:55"}</p>
      <div className="ee-wk-grid" style={{ gridTemplateColumns: `96px repeat(${days.length}, 1fr)` }}>
        <div />
        {days.map((d) => <div key={d} className="ee-wk-day">{d}{!coach && byDay[d] ? <small>Group {byDay[d]}</small> : null}</div>)}
        {B.BLOCKS.map((b, i) => (
          <Fragment key={b.n}>
            <div className="ee-wk-time">{b.start}–{b.end}</div>
            {days.map((d) => {
              if (coach) {
                const g = B.coachDay(coach, d)[i].group;
                return <div key={d} className="ee-wk-cell k-move"><b>{g === "ROT" ? `Group ${B.ROTATION.join(" or ")}` : `Group ${g}`}</b><span>{g === "ROT" ? `Alternates weekly. This week: Group ${rotNow}` : B.COACH_INFO[coach].where}</span></div>;
              }
              const cell = B.groupDay(byDay[d], d)[i];
              return <div key={d} className={`ee-wk-cell ${KIND_CLS[cell.kind]}`}><b>{B.KIND_LABEL[cell.kind]}</b><span>{cell.kind === "movement" ? `With ${B.COACH_INFO[cell.coach].full.split(" ")[0]}, outside or gym` : cell.note || "In your room"}</span></div>;
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function ProgramGrid() {
  const [day, setDay] = useState(() => { const i = new Date().getDay(); return B.DAYS[i >= 1 && i <= 5 ? i - 1 : 0]; });
  return (
    <div className="ee-card ee-prog noprint-off">
      <div className="ee-actions" style={{ marginTop: 0 }}>
        <b style={{ marginRight: 8 }}>Whole program by block</b>
        <div className="ee-seg">{B.DAYS.map((d) => <button key={d} className={d === day ? "on" : ""} onClick={() => setDay(d)}>{d.slice(0, 3)}</button>)}</div>
      </div>
      <div className="ee-wk-grid" style={{ gridTemplateColumns: `96px repeat(${B.GROUPS.length}, 1fr)` }}>
        <div />
        {B.GROUPS.map((g) => <div key={g} className="ee-wk-day">Group {g}</div>)}
        {B.BLOCKS.map((b, i) => (
          <Fragment key={b.n}>
            <div className="ee-wk-time">{b.start}–{b.end}</div>
            {B.GROUPS.map((g) => {
              const c = B.groupDay(g, day)[i];
              return <div key={g} className={`ee-wk-cell ${KIND_CLS[c.kind]}`}><b>{c.kind === "flex" ? "Flex" : B.KIND_LABEL[c.kind]}</b>{c.kind === "movement" ? <span>{B.COACH_INFO[c.coach].full.split(" ")[0]}</span> : c.note ? <span>Rotation week: movement</span> : null}</div>;
            })}
          </Fragment>
        ))}
      </div>
      <p className="ee-muted" style={{ marginBottom: 0 }}>Wednesday block 3: Zuzana alternates Group {B.ROTATION.join(" and ")} each week (this week: Group {B.rotationGroup()}). Flex is robotics or game time.</p>
    </div>
  );
}

// ---------------- Hours ----------------
function Hours({ staff, isAdmin, staffList }) {
  const [offset, setOffset] = useState(0);
  const period = db.payPeriod(new Date(), offset);
  const [mine, setMine] = useState([]);
  const [all, setAll] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [manual, setManual] = useState({ date: db.isoDate(new Date()), hours: "", notes: "" });

  const load = useCallback(async () => {
    try {
      setMine(await db.fetchTimeEntries(period.from, period.to, staff.id));
      if (isAdmin) setAll(await db.fetchTimeEntries(period.from, period.to));
    } catch (e) { setMsg(e.message); }
  }, [period.from, period.to, staff.id, isAdmin]);
  useEffect(() => { load(); }, [load]);

  const open = mine.find((e) => e.clock_in && !e.clock_out && e.entry_date >= db.isoDate(new Date(Date.now() - 86400000)));
  const total = sum(mine);

  async function act(fn, ok) {
    setBusy(true); setMsg(null);
    try { await fn(); setMsg(ok); await load(); } catch (e) { setMsg("Couldn't save: " + e.message); }
    setBusy(false);
  }

  const byStaff = useMemo(() => {
    const m = {};
    all.forEach((e) => { m[e.staff_id] = (m[e.staff_id] || 0) + Number(e.hours || 0); });
    return staffList.filter((s) => m[s.id]).map((s) => ({ ...s, hours: round(m[s.id]) }));
  }, [all, staffList]);

  function exportCsv() {
    const names = Object.fromEntries(staffList.map((s) => [s.id, s]));
    const lines = [["Name", "Email", "Date", "Clock in", "Clock out", "Hours", "Notes"]];
    [...all].sort((a, b) => a.entry_date.localeCompare(b.entry_date)).forEach((e) => {
      const s = names[e.staff_id] || {};
      lines.push([s.full_name || "", s.email || "", e.entry_date, fmtTime(e.clock_in), fmtTime(e.clock_out), e.hours ?? "", e.notes || ""]);
    });
    const csv = lines.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `elevate-edwards-hours-${period.from}-to-${period.to}.csv`;
    a.click();
  }

  return (
    <section>
      <p className="ee-eyebrow">Hours</p>
      <h1 className="ee-h1">{open ? "You're clocked in." : "Clock in when you arrive."}</h1>
      <div className="ee-clock">
        {open ? (
          <>
            <p className="ee-muted">Since {fmtTime(open.clock_in)}</p>
            <button className="ee-btn big" disabled={busy} onClick={() => act(() => db.clockOut(open), "Clocked out. Thank you!")}>Clock out</button>
          </>
        ) : (
          <button className="ee-btn big" disabled={busy} onClick={() => act(() => db.clockIn(staff.id), "Clocked in. Have a great afternoon!")}>Clock in</button>
        )}
        {msg && <p className="ee-msg">{msg}</p>}
      </div>

      <div className="ee-period">
        <button className="ee-link" onClick={() => setOffset(offset - 1)}>‹ Earlier</button>
        <span className="ee-strong">Pay period {fmtDate(period.start)} to {fmtDate(period.end)}</span>
        <button className="ee-link" onClick={() => setOffset(offset + 1)} disabled={offset >= 0}>Later ›</button>
      </div>
      <div className="ee-card ee-list">
        <div className="ee-row head"><span>Date</span><span>In</span><span>Out</span><span>Hours</span></div>
        {mine.length === 0 && <p className="ee-muted ee-pad">No hours yet in this pay period.</p>}
        {mine.map((e) => (
          <div key={e.id} className="ee-row cols4">
            <span>{fmtDate(new Date(e.entry_date + "T12:00:00"))}</span>
            <span>{fmtTime(e.clock_in) || "—"}</span>
            <span>{fmtTime(e.clock_out) || (e.clock_in ? "open" : "—")}</span>
            <span className="ee-strong">{e.hours ?? "—"}{e.notes ? <span className="ee-muted"> · {e.notes}</span> : null}</span>
          </div>
        ))}
        <div className="ee-row cols4 total"><span>Total</span><span /><span /><span className="ee-strong">{total} hours</span></div>
      </div>

      <details className="ee-details">
        <summary>Forgot to clock in? Add hours by hand</summary>
        <div className="ee-form">
          <input type="date" value={manual.date} onChange={(e) => setManual({ ...manual, date: e.target.value })} />
          <input type="number" step="0.25" min="0" max="12" placeholder="Hours" value={manual.hours} onChange={(e) => setManual({ ...manual, hours: e.target.value })} />
          <input placeholder="Note (optional)" value={manual.notes} onChange={(e) => setManual({ ...manual, notes: e.target.value })} />
          <button className="ee-btn" disabled={busy || !manual.hours} onClick={() => act(() => db.addManualHours(staff.id, manual.date, manual.hours, manual.notes || "Added by hand"), "Hours added.").then(() => setManual({ ...manual, hours: "", notes: "" }))}>Add</button>
        </div>
      </details>

      {isAdmin && (
        <>
          <h2 className="ee-h2">All staff this pay period</h2>
          <div className="ee-card ee-list">
            {byStaff.length === 0 && <p className="ee-muted ee-pad">No hours logged yet.</p>}
            {byStaff.map((s) => (
              <div key={s.id} className="ee-row cols2"><span>{s.full_name || s.email}</span><span className="ee-strong">{s.hours} hours</span></div>
            ))}
            <div className="ee-row cols2 total"><span>Total</span><span className="ee-strong">{sum(all)} hours</span></div>
          </div>
          <div className="ee-actions"><button className="ee-btn" onClick={exportCsv}>Download for EFEC (CSV)</button></div>
        </>
      )}
    </section>
  );
}

// ---------------- Attendance ----------------
function Attendance({ staff, isAdmin, groups, students }) {
  const [date, setDate] = useState(db.isoDate(new Date()));
  const [group, setGroup] = useState(isAdmin ? "all" : staff.group_id);
  const [marks, setMarks] = useState({});
  const [saved, setSaved] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    db.fetchAttendance(date).then((m) => { setSaved(m); setMarks(m); }).catch((e) => setMsg(e.message));
  }, [date]);

  const list = students.filter((s) => group === "all" || s.group_id === group);
  const counts = { present: 0, absent: 0, excused: 0 };
  list.forEach((s) => { if (marks[s.id]) counts[marks[s.id]]++; });
  const dirty = list.filter((s) => marks[s.id] && marks[s.id] !== saved[s.id]);

  async function save() {
    setBusy(true); setMsg(null);
    try {
      await db.saveAttendance(dirty.map((s) => ({ student_id: s.id, attend_date: date, status: marks[s.id] })), staff.id);
      const m = await db.fetchAttendance(date); setSaved(m); setMarks(m);
      setMsg(`Saved ${dirty.length} ${dirty.length === 1 ? "student" : "students"}.`);
    } catch (e) { setMsg("Couldn't save: " + e.message); }
    setBusy(false);
  }

  return (
    <section>
      <p className="ee-eyebrow">Attendance</p>
      <h1 className="ee-h1">Who's here today?</h1>
      <div className="ee-toolbar">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        {isAdmin && (
          <select value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="all">All groups</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        )}
        <button className="ee-btn ghost" onClick={() => { const m = { ...marks }; list.forEach((s) => { if (!m[s.id]) m[s.id] = "present"; }); setMarks(m); }}>Mark the rest present</button>
      </div>
      <p className="ee-muted">{counts.present} present · {counts.absent} absent · {counts.excused} excused · {list.length - counts.present - counts.absent - counts.excused} not marked. {dayStatus(date).label}.</p>
      <div className="ee-card ee-list">
        {list.length === 0 && <p className="ee-muted ee-pad">No students in this group yet.</p>}
        {list.map((s) => (
          <div key={s.id} className="ee-row att">
            <span><span className="ee-strong">{s.first_name} {s.last_name}</span> <span className="ee-muted">Grade {s.grade} · {s.group_id}</span></span>
            <span className="ee-seg">
              {["present", "absent", "excused"].map((k) => (
                <button key={k} className={"ee-segb " + k + (marks[s.id] === k ? " on" : "")} onClick={() => setMarks({ ...marks, [s.id]: k })}>
                  {k === "present" ? "Here" : k === "absent" ? "Absent" : "Excused"}
                </button>
              ))}
            </span>
          </div>
        ))}
      </div>
      <div className="ee-sticky">
        <button className="ee-btn" disabled={busy || dirty.length === 0} onClick={save}>{dirty.length ? `Save ${dirty.length} changes` : "All saved"}</button>
        {msg && <span className="ee-msg">{msg}</span>}
      </div>
    </section>
  );
}


// ---------------- Progress ----------------
const GOALS = { maDay: 30, maWeek: 150, lexiaDay: 20, lexiaWeek: 100 };
function weekOf(d, offset = 0) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (x.getDay() + 6) % 7; // Monday = 0
  const mon = new Date(x.getTime() - dow * 86400000 + offset * 7 * 86400000);
  const fri = new Date(mon.getTime() + 4 * 86400000);
  return { mon, fri, from: db.isoDate(mon), to: db.isoDate(fri) };
}
function Progress({ staff, isAdmin, groups, students, logins }) {
  const [offset, setOffset] = useState(0);
  const [group, setGroup] = useState(isAdmin ? (groups[0]?.id || "all") : staff.group_id);
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState(null);
  const [sort, setSort] = useState("name");
  const wk = weekOf(new Date(), offset);
  const todayIso = db.isoDate(new Date());
  const dayIso = todayIso >= wk.from && todayIso <= wk.to ? todayIso : wk.to;

  const reload = useCallback(() => {
    db.fetchPlatformDaily(wk.from, wk.to).then(setRows).catch((e) => setMsg(e.message));
  }, [wk.from, wk.to]);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { if (isAdmin && group === "all" && groups[0]) setGroup(groups[0].id); }, [groups]); // eslint-disable-line

  const list = students.filter((s) => group === "all" || s.group_id === group);
  const by = {};
  rows.forEach((r) => {
    const o = (by[r.student_id] = by[r.student_id] || { maDay: 0, maWeek: 0, ixlDay: 0, ixlWeek: 0, lxDay: 0, lxWeek: 0, any: false, last: null });
    const isDay = r.day === dayIso;
    if (r.platform === "math_academy") { o.maWeek += Number(r.xp || 0); if (isDay) o.maDay += Number(r.xp || 0); }
    if (r.platform === "ixl") { o.ixlWeek += Number(r.minutes || 0); if (isDay) o.ixlDay += Number(r.minutes || 0); }
    if (r.platform === "lexia") { o.lxWeek += Number(r.minutes || 0); if (isDay) o.lxDay += Number(r.minutes || 0); }
    if (Number(r.xp || 0) > 0 || Number(r.minutes || 0) > 0) { o.any = true; if (!o.last || r.day > o.last) o.last = r.day; }
  });
  const usesMA = (s) => ["4", "5"].includes(String(s.grade)) || !!(logins[s.id] && logins[s.id].math_academy);
  const statusOf = (s) => {
    const o = by[s.id];
    if (!o || !o.any) return { k: "none", t: "No activity" };
    if (usesMA(s)) return o.maDay >= GOALS.maDay ? { k: "ok", t: "Hit today's goal" } : o.maDay > 0 ? { k: "mid", t: "Working" } : { k: "low", t: "Not today" };
    return o.ixlDay + o.lxDay > 0 ? { k: "ok", t: "Active today" } : { k: "low", t: "Not today" };
  };
  let shown = [...list];
  if (sort === "ma") shown.sort((a, b) => (by[b.id]?.maWeek || 0) - (by[a.id]?.maWeek || 0));
  if (sort === "status") { const ord = { none: 0, low: 1, mid: 2, ok: 3 }; shown.sort((a, b) => ord[statusOf(a).k] - ord[statusOf(b).k]); }
  const ma = list.filter(usesMA);
  const hit = ma.filter((s) => (by[s.id]?.maDay || 0) >= GOALS.maDay).length;
  const avg = (arr, f) => (arr.length ? Math.round(arr.reduce((t, s) => t + f(s), 0) / arr.length) : 0);
  const inactive = list.filter((s) => !(by[s.id] && by[s.id].any)).length;
  const last = rows.reduce((m, r) => (!m || r.updated_at > m ? r.updated_at : m), null);
  const dayName = new Date(dayIso + "T12:00:00").toLocaleDateString("en-US", { weekday: "long" });

  return (
    <section>
      <p className="ee-eyebrow">Student progress · {rangeLabel(wk.from, wk.to)}</p>
      <h1 className="ee-h1">Who's on track?</h1>
      <div className="ee-toolbar">
        <button className="ee-btn ghost" onClick={() => setOffset(offset - 1)}>‹ Last week</button>
        <button className="ee-btn ghost" disabled={offset >= 0} onClick={() => setOffset(offset + 1)}>Next week ›</button>
        {isAdmin && (
          <select value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="all">All groups</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name} · Grade {g.grade_band}</option>)}
          </select>
        )}
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="name">Sort by name</option>
          <option value="status">Needs help first</option>
          <option value="ma">Most Math Academy XP</option>
        </select>
      </div>
      <div className="ee-grid4">
        <div className="ee-card"><p className="ee-label">Math Academy goal</p><p className="ee-big">{hit} of {ma.length}</p><p className="ee-muted">hit {GOALS.maDay} XP {dayName}</p></div>
        <div className="ee-card"><p className="ee-label">Math Academy XP</p><p className="ee-big">{avg(ma, (s) => by[s.id]?.maWeek || 0)}</p><p className="ee-muted">average this week · goal {GOALS.maWeek}</p></div>
        <div className="ee-card"><p className="ee-label">IXL time</p><p className="ee-big">{avg(list, (s) => by[s.id]?.ixlWeek || 0)} min</p><p className="ee-muted">average per student this week</p></div>
        <div className="ee-card"><p className="ee-label">Lexia time</p><p className="ee-big">{avg(list, (s) => by[s.id]?.lxWeek || 0)} min</p><p className="ee-muted">average this week · goal {GOALS.lexiaWeek}</p></div>
      </div>
      <div className="ee-card ee-list ee-prog">
        <div className="ee-row prog head"><span>Student</span><span>Math Academy XP<br /><small>{dayName} · week</small></span><span>IXL minutes<br /><small>{dayName} · week</small></span><span>Lexia minutes<br /><small>{dayName} · week</small></span><span>Status</span></div>
        {shown.length === 0 && <p className="ee-muted ee-pad">No students in this group yet.</p>}
        {shown.map((s) => {
          const o = by[s.id] || {}; const st = statusOf(s); const m = usesMA(s);
          return (
            <div key={s.id} className="ee-row prog">
              <span><span className="ee-strong">{s.first_name} {s.last_name}</span><br /><span className="ee-muted">Grade {s.grade} · {s.group_id}</span></span>
              <span>{m ? (<><Meter v={o.maDay || 0} goal={GOALS.maDay} label={`${o.maDay || 0} / ${GOALS.maDay}`} /><Meter v={o.maWeek || 0} goal={GOALS.maWeek} label={`${o.maWeek || 0} / ${GOALS.maWeek} week`} thin /></>) : <span className="ee-muted">Uses IXL for math</span>}</span>
              <span><span className="ee-num">{o.ixlDay || 0}</span><span className="ee-muted"> · {o.ixlWeek || 0} week</span></span>
              <span><Meter v={o.lxWeek || 0} goal={GOALS.lexiaWeek} label={`${o.lxDay || 0} today · ${o.lxWeek || 0} / ${GOALS.lexiaWeek} week`} thin /></span>
              <span><span className={"ee-dot " + st.k} />{st.t}</span>
            </div>
          );
        })}
      </div>
      <p className="ee-muted" style={{ marginTop: 12 }}>
        {inactive ? `${inactive} ${inactive === 1 ? "student has" : "students have"} no activity this week. ` : ""}
        Goals: {GOALS.maDay} Math Academy XP a day ({GOALS.maWeek} a week) and {GOALS.lexiaDay} minutes of Lexia a day.
        {last ? ` Updated ${new Date(last).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" })}.` : " No usage data yet for this week."}
      </p>
      {msg && <div className="ee-alert">{msg}</div>}
      {isAdmin && <ImportUsage students={students} logins={logins} onDone={reload} />}
    </section>
  );
}
function Meter({ v, goal, label, thin }) {
  const pct = Math.min(100, goal ? (v / goal) * 100 : 0);
  return (
    <div className={"ee-meter" + (thin ? " thin" : "")}>
      <div className="ee-meter-bar"><div className={"ee-meter-fill" + (v >= goal ? " done" : "")} style={{ width: pct + "%" }} /></div>
      <span className="ee-meter-l">{label}</span>
    </div>
  );
}
function ImportUsage({ students, logins, onDone }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  function parse() {
    const lines = text.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return { rows: [], bad: [] };
    const head = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const col = (n) => head.findIndex((h) => n.includes(h));
    const ci = { who: col(["student", "student_code", "username", "code"]), day: col(["date", "day"]), plat: col(["platform", "app"]), xp: col(["xp"]), min: col(["minutes", "time", "min"]) };
    const byCode = {}; students.forEach((s) => { byCode[String(s.student_code).toLowerCase()] = s.id; byCode[(s.first_name + " " + s.last_name).toLowerCase()] = s.id; });
    Object.entries(logins).forEach(([id, p]) => Object.values(p).forEach((l) => { if (l && l.username) byCode[String(l.username).toLowerCase()] = id; }));
    const platOf = (v) => { v = String(v || "").toLowerCase(); return v.includes("math") ? "math_academy" : v.includes("ixl") ? "ixl" : v.includes("lexia") ? "lexia" : null; };
    const rows = [], bad = [];
    lines.slice(1).forEach((ln, i) => {
      const c = ln.split(",").map((x) => x.trim());
      const id = byCode[String(c[ci.who] || "").toLowerCase()]; const platform = platOf(c[ci.plat]); const day = c[ci.day];
      if (!id || !platform || !/^\d{4}-\d{2}-\d{2}$/.test(day || "")) { bad.push(i + 2); return; }
      rows.push({ student_id: id, day, platform, xp: ci.xp >= 0 && c[ci.xp] !== "" ? Number(c[ci.xp]) : null, minutes: ci.min >= 0 && c[ci.min] !== "" ? Number(c[ci.min]) : null });
    });
    return { rows, bad };
  }
  async function run() {
    setBusy(true); setMsg(null);
    try {
      const { rows, bad } = parse();
      const n = await db.upsertPlatformDaily(rows);
      setMsg(`Imported ${n} rows.` + (bad.length ? ` Skipped lines ${bad.slice(0, 12).join(", ")}${bad.length > 12 ? "…" : ""} (unknown student, platform or date).` : ""));
      if (n) { setText(""); onDone(); }
    } catch (e) { setMsg("Couldn't import: " + e.message); }
    setBusy(false);
  }
  return (
    <details className="ee-details">
      <summary>Coordinators: import usage from Math Academy, IXL or Lexia</summary>
      <p className="ee-muted" style={{ margin: "10px 0" }}>Paste CSV with a header row: student (code, name or platform username), date (YYYY-MM-DD), platform (Math Academy, IXL or Lexia), xp, minutes. Re-importing a day replaces it.</p>
      <textarea className="ee-ta" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={"student,date,platform,xp,minutes\ncamila62383,2027-01-05,Math Academy,32,\nmiaramos156,2027-01-05,IXL,,24"} />
      <div className="ee-form"><button className="ee-btn" disabled={busy || !text.trim()} onClick={run}>Import</button>{msg && <span className="ee-msg">{msg}</span>}</div>
    </details>
  );
}


// ---------------- Athletics ----------------
const ATH_WINDOWS = [
  { id: "baseline", label: "Baseline", dates: "Jan 13–15" },
  { id: "mid", label: "Mid-term", dates: "Mar 10–12" },
  { id: "end", label: "End of term", dates: "May 19–21" },
];
const SKILLS = [
  { k: "skill_run", label: "Run" },
  { k: "skill_jump", label: "Jump and land" },
  { k: "skill_balance", label: "Balance" },
  { k: "skill_throw", label: "Throw" },
  { k: "skill_catch_kick", label: "Catch or kick" },
];
const LEVELS = ["Initial", "Emerging", "Competent", "Proficient"];
const TESTS = [
  { k: "long_jump_cm", label: "Standing long jump", unit: "cm", min: 1, better: "up", step: "1" },
  { k: "shuttle_4x10_s", label: "4 × 10 m shuttle", unit: "sec", min: 1, better: "down", step: "0.1" },
  { k: "shuttle_20m_laps", label: "20 m shuttle run", unit: "laps", min: 3, better: "up", step: "1" },
];
const FACES = ["Not much", "Okay", "Loved it"];
const gradeNum = (g) => (String(g).toUpperCase() === "K" ? 0 : Number(g) || 0);

function Athletics({ staff, isAdmin, groups, students }) {
  const canEdit = isAdmin || !!staff.can_athletics;
  const [win, setWin] = useState("baseline");
  const [group, setGroup] = useState(canEdit ? (groups[0]?.id || "all") : staff.group_id);
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(null);
  const [msg, setMsg] = useState(null);
  const reload = useCallback(() => { db.fetchAthletics().then(setRows).catch((e) => setMsg(e.message)); }, []);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { if (canEdit && group === "all" && groups[0]) setGroup(groups[0].id); }, [groups]); // eslint-disable-line
  const by = {};
  rows.forEach((r) => { (by[r.student_id] = by[r.student_id] || {})[r.window_key] = r; });
  const list = students.filter((s) => group === "all" || s.group_id === group);
  const done = list.filter((s) => by[s.id] && by[s.id][win]).length;
  const w = ATH_WINDOWS.find((x) => x.id === win);
  return (
    <section>
      <p className="ee-eyebrow">Athletics · {w.label} check · {w.dates}</p>
      <h1 className="ee-h1">Every child, against their own best</h1>
      <div className="ee-toolbar">
        <div className="ee-seg">{ATH_WINDOWS.map((x) => <button key={x.id} className={win === x.id ? "on" : ""} onClick={() => { setWin(x.id); setOpen(null); }}>{x.label}</button>)}</div>
        {canEdit && (
          <select value={group} onChange={(e) => { setGroup(e.target.value); setOpen(null); }}>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name} · Grade {g.grade_band}</option>)}
            <option value="all">All groups</option>
          </select>
        )}
        <span className="ee-muted">{done} of {list.length} checked</span>
      </div>
      <p className="ee-muted" style={{ marginBottom: 16 }}>Results are private to the child, their family and staff. No rankings or leaderboards. A win is beating your own last check.</p>
      <div className="ee-card ee-list">
        {list.length === 0 && <p className="ee-muted ee-pad">No students in this group yet.</p>}
        {list.map((s) => {
          const r = (by[s.id] || {})[win];
          const isOpen = open === s.id;
          return (
            <div key={s.id} className="ee-ath">
              <button className="ee-row ath" onClick={() => setOpen(isOpen ? null : s.id)}>
                <span><span className="ee-strong">{s.first_name} {s.last_name}</span><br /><span className="ee-muted">Grade {s.grade} · {s.group_id}</span></span>
                <span className="ee-skilldots">{SKILLS.map((k) => <span key={k.k} title={k.label} className={"ee-lv lv" + ((r && r[k.k]) || 0)} />)}</span>
                <span className="ee-muted">{r ? summary(r, by[s.id], win, s) : "Not checked yet"}</span>
                <span className="ee-chev">{isOpen ? "–" : "+"}</span>
              </button>
              {isOpen && <AthForm student={s} win={win} row={r} history={by[s.id] || {}} canEdit={canEdit} staff={staff} onSaved={() => { reload(); setMsg(`Saved ${s.first_name}.`); }} />}
            </div>
          );
        })}
      </div>
      {msg && <p className="ee-msg" style={{ marginTop: 12 }}>{msg}</p>}
    </section>
  );
}
function summary(r, hist, win, s) {
  const parts = [];
  const prev = win === "end" ? (hist.mid || hist.baseline) : win === "mid" ? hist.baseline : null;
  TESTS.forEach((t) => {
    if (r[t.k] == null || gradeNum(s.grade) < t.min) return;
    let txt = `${Number(r[t.k])} ${t.unit}`;
    if (prev && prev[t.k] != null) {
      const d = Math.round((Number(r[t.k]) - Number(prev[t.k])) * 10) / 10;
      const good = t.better === "up" ? d > 0 : d < 0;
      if (d !== 0) txt += good ? ` (best yet, ${d > 0 ? "+" : ""}${d})` : ` (${d > 0 ? "+" : ""}${d})`;
    }
    parts.push(txt);
  });
  return parts.join(" · ") || "Skills only";
}
function AthForm({ student, win, row, history, canEdit, staff, onSaved }) {
  const g = gradeNum(student.grade);
  const [f, setF] = useState(() => ({ ...(row || {}) }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const prev = win === "end" ? (history.mid || history.baseline) : win === "mid" ? history.baseline : null;
  async function save() {
    setBusy(true); setErr(null);
    try {
      const out = { student_id: student.id, window_key: win, recorded_by: staff.id, note: f.note || null };
      SKILLS.forEach((k) => { out[k.k] = f[k.k] || null; });
      TESTS.forEach((t) => { out[t.k] = g >= t.min && f[t.k] !== "" && f[t.k] != null ? Number(f[t.k]) : null; });
      out.effort = f.effort || null; out.enjoyment = f.enjoyment || null;
      await db.saveAthletics(out);
      onSaved();
    } catch (e) { setErr("Couldn't save: " + e.message); }
    setBusy(false);
  }
  return (
    <div className="ee-athform">
      <div className="ee-athgrid">
        <div>
          <p className="ee-label">Movement skills</p>
          {SKILLS.map((k) => (
            <div key={k.k} className="ee-skillrow">
              <span>{k.label}</span>
              <div className="ee-seg small">{LEVELS.map((L, i) => <button key={L} disabled={!canEdit} className={f[k.k] === i + 1 ? "on" : ""} onClick={() => set(k.k, i + 1)}>{L}</button>)}</div>
            </div>
          ))}
        </div>
        <div>
          <p className="ee-label">Fitness checks</p>
          {TESTS.filter((t) => g >= t.min).map((t) => (
            <label key={t.k} className="ee-testrow">
              <span>{t.label}{prev && prev[t.k] != null && <span className="ee-muted"> · last {Number(prev[t.k])} {t.unit}</span>}</span>
              <span><input type="number" inputMode="decimal" step={t.step} disabled={!canEdit} value={f[t.k] ?? ""} onChange={(e) => set(t.k, e.target.value)} /> {t.unit}</span>
            </label>
          ))}
          {g < 1 && <p className="ee-muted">Kindergarten: movement skills only.</p>}
          <p className="ee-label" style={{ marginTop: 16 }}>Effort (coach)</p>
          <div className="ee-seg small">{["Some", "Good", "Full"].map((L, i) => <button key={L} disabled={!canEdit} className={f.effort === i + 1 ? "on" : ""} onClick={() => set("effort", i + 1)}>{L}</button>)}</div>
          <p className="ee-label" style={{ marginTop: 12 }}>How much did you like moving? (child)</p>
          <div className="ee-seg small">{FACES.map((L, i) => <button key={L} disabled={!canEdit} className={f.enjoyment === i + 1 ? "on" : ""} onClick={() => set("enjoyment", i + 1)}>{["☹️", "😐", "😄"].at(i)} {L}</button>)}</div>
          <input className="ee-note" placeholder="Note (optional)" disabled={!canEdit} value={f.note || ""} onChange={(e) => set("note", e.target.value)} />
        </div>
      </div>
      {canEdit ? <div className="ee-form"><button className="ee-btn" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save check"}</button>{err && <span className="ee-msg">{err}</span>}</div>
        : <p className="ee-muted">Only the athletics staff and coordinators can enter checks.</p>}
    </div>
  );
}

// ---------------- Students ----------------
function Students({ staff, isAdmin, groups, students, logins, reload }) {
  const [group, setGroup] = useState(isAdmin ? "all" : staff.group_id || "all");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState(null);
  const gName = Object.fromEntries(groups.map((g) => [g.id, g]));
  const list = students
    .filter((s) => group === "all" || s.group_id === group)
    .filter((s) => !q || `${s.first_name} ${s.last_name}`.toLowerCase().includes(q.toLowerCase()));

  async function move(s, g) {
    try { await db.setStudentGroup(s.id, g); setMsg(`${s.first_name} moved to ${gName[g]?.name || g}.`); reload(); }
    catch (e) { setMsg("Couldn't move: " + e.message); }
  }
  async function editLogin(s, platform) {
    const cur = logins[s.id]?.[platform] || {};
    const u = window.prompt(`${platformName(platform)} username for ${s.first_name} ${s.last_name}`, cur.username || "");
    if (u === null) return;
    const p = window.prompt(`${platformName(platform)} password`, cur.password || "");
    if (p === null) return;
    try { await db.saveLogin(s.id, platform, u.trim(), p.trim()); setMsg("Login saved."); reload(); }
    catch (e) { setMsg("Couldn't save: " + e.message); }
  }

  return (
    <section>
      <p className="ee-eyebrow">Students</p>
      <h1 className="ee-h1">Rosters and logins</h1>
      <div className="ee-toolbar noprint">
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          {isAdmin || !staff.group_id ? <option value="all">All groups</option> : null}
          {groups.filter((g) => isAdmin || g.id === staff.group_id).map((g) => <option key={g.id} value={g.id}>{g.name} · Room {g.room}</option>)}
        </select>
        <input placeholder="Search a name" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="ee-btn" onClick={() => window.print()}>Print login cards</button>
      </div>
      {msg && <p className="ee-msg noprint">{msg}</p>}
      <p className="ee-muted noprint">{list.length} students. Math Academy is for grades 4 and 5; everyone uses IXL. Lexia logins will appear here once Lexia is ready.</p>
      <div className="ee-card ee-list noprint">
        <div className="ee-row head stu"><span>Student</span><span>Group</span><span>Math Academy</span><span>IXL</span></div>
        {list.map((s) => (
          <div key={s.id} className="ee-row stu">
            <span><span className="ee-strong">{s.first_name} {s.last_name}</span> <span className="ee-muted">Gr {s.grade}</span></span>
            <span>
              {isAdmin ? (
                <select value={s.group_id || ""} onChange={(e) => move(s, e.target.value)}>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.id}</option>)}
                </select>
              ) : s.group_id}
            </span>
            <LoginCell l={logins[s.id]?.math_academy} na={!["4", "5"].includes(s.grade)} onEdit={isAdmin ? () => editLogin(s, "math_academy") : null} />
            <LoginCell l={logins[s.id]?.ixl} onEdit={isAdmin ? () => editLogin(s, "ixl") : null} />
          </div>
        ))}
      </div>
      <div className="ee-cards">
        {list.map((s) => (
          <div key={s.id} className="ee-lcard">
            <p className="ee-lc-g">{gName[s.group_id]?.name || "Group"} · Room {gName[s.group_id]?.room || "___"}</p>
            <p className="ee-lc-n">{s.first_name} {s.last_name}</p>
            <p className="ee-lc-s">Grade {s.grade}</p>
            {["4", "5"].includes(s.grade) && <CardLogin title="MATH ACADEMY" site="mathacademy.com" l={logins[s.id]?.math_academy} />}
            <CardLogin title="IXL" site="ixl.com · School: elevateedwards" l={logins[s.id]?.ixl} />
            <p className="ee-lc-f">ELEVATE EDWARDS · SPRING 2027 · {s.student_code}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function LoginCell({ l, na, onEdit }) {
  if (na) return <span className="ee-muted">—</span>;
  return (
    <span className="ee-login">
      {l && l.username ? <><code>{l.username}</code> <code className="pw">{l.password || "reset needed"}</code></> : <span className="ee-muted">Not set up</span>}
      {onEdit && <button className="ee-link sm" onClick={onEdit}>Edit</button>}
    </span>
  );
}
function CardLogin({ title, site, l }) {
  return (
    <div className="ee-lc-p">
      <p className="ee-lc-t">{title}</p><p className="ee-lc-site">{site}</p>
      <p className="ee-lc-kv"><span>USER</span><b>{l?.username || "________________"}</b></p>
      <p className="ee-lc-kv"><span>PASS</span><b>{l?.password || "________________"}</b></p>
    </div>
  );
}

// ---------------- Calendar ----------------
function Calendar() {
  const months = [0, 1, 2, 3, 4];
  const today = db.isoDate(new Date());
  return (
    <section>
      <p className="ee-eyebrow">Calendar</p>
      <h1 className="ee-h1">Spring 2027</h1>
      <p className="ee-muted">Monday to Friday, 2:50 to 5:00. Tuesday, January 5 to Friday, May 28.</p>
      <div className="ee-legend"><span className="dot open" />Program day <span className="dot off" />No program <span className="dot star" />STAR check</div>
      <div className="ee-months">
        {months.map((m) => <Month key={m} month={m} today={today} />)}
      </div>
      <h2 className="ee-h2">Key dates</h2>
      <div className="ee-card ee-list">
        <div className="ee-row cols2"><span>First day</span><span className="ee-strong">Tuesday, January 5</span></div>
        {NO_PROGRAM.map((n) => <div key={n.from} className="ee-row cols2"><span>{n.label}</span><span className="ee-strong">{rangeLabel(n.from, n.to)}</span></div>)}
        {STAR_DATES.map((s) => <div key={s.date} className="ee-row cols2"><span>{s.label}</span><span className="ee-strong">{rangeLabel(s.date, s.date)}</span></div>)}
        <div className="ee-row cols2"><span>Last day</span><span className="ee-strong">Friday, May 28</span></div>
      </div>
    </section>
  );
}
function Month({ month, today }) {
  const first = new Date(2027, month, 1);
  const days = new Date(2027, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);
  return (
    <div className="ee-card ee-month">
      <p className="ee-strong">{first.toLocaleDateString("en-US", { month: "long" })}</p>
      <div className="ee-mgrid">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="ee-dow">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const iso = db.isoDate(new Date(2027, month, d));
          const st = dayStatus(iso);
          const star = STAR_DATES.some((s) => s.date === iso);
          const wk = [0, 6].includes(new Date(2027, month, d).getDay());
          const cls = star ? "star" : st.open ? "open" : wk || iso < PROGRAM_START || iso > PROGRAM_END ? "" : "off";
          return <span key={i} title={st.label} className={"ee-day " + cls + (iso === today ? " today" : "")}>{d}</span>;
        })}
      </div>
    </div>
  );
}

// ---------------- helpers ----------------
function greeting() { const h = new Date().getHours(); return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"; }
function round(n) { return Math.round(n * 100) / 100; }
function sum(rows) { return round(rows.reduce((t, e) => t + Number(e.hours || 0), 0)); }
function fmtTime(t) { return t ? new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : ""; }
function fmtDate(d) { return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }); }
function rangeLabel(a, b) {
  const f = (s) => new Date(s + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  return a === b ? f(a) : `${f(a)} to ${f(b)}`;
}
function platformName(p) { return p === "math_academy" ? "Math Academy" : p === "ixl" ? "IXL" : p; }
