// Spring 2027 learning-block plan, 3:10 to 4:55. Edit here; no database needed.
// Three blocks a day. Each group gets math and reading every day. The third block
// is movement on the days the group has a movement session, otherwise flex
// (robotics or game time for students who hit their daily goal).

export const BLOCKS = [
  { n: 1, start: "3:10", end: "3:45" },
  { n: 2, start: "3:45", end: "4:20" },
  { n: 3, start: "4:20", end: "4:55" },
];

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
export const GROUPS = ["A", "B", "C", "D", "E", "F", "G"];

// Movement sessions: day -> coach -> group in block 1, 2, 3. "ROT" = rotating group.
export const MOVEMENT = {
  Monday: { Zuzana: ["A", "B", "C"] },
  Tuesday: { Zuzana: ["D", "A", "B"] },
  Wednesday: { Zuzana: ["C", "D", "ROT"], Teddy: ["E", "F", "G"] },
  Thursday: { Teddy: ["E", "F", "G"] },
  Friday: { Teddy: ["E", "F", "G"] },
};
export const ROTATION = ["A", "B"]; // C and D already have movement on Wednesday
const WEEK0 = new Date("2027-01-04T12:00:00"); // Monday of the first program week

export const COACH_INFO = {
  Zuzana: { full: "Zuzana Hychalk", where: "Outside and gym" },
  Teddy: { full: "Teddy Schulz", where: "Outside and gym" },
};

export function rotationGroup(date = new Date()) {
  const weeks = Math.floor((date - WEEK0) / (7 * 86400000));
  return ROTATION[((weeks % ROTATION.length) + ROTATION.length) % ROTATION.length];
}

// Returns [{block, kind: "math"|"reading"|"movement"|"flex", coach?, note?}] for one group on one day.
export function groupDay(group, day) {
  const plan = MOVEMENT[day] || {};
  let moveBlock = -1, coach = null, rot = null;
  for (const [c, list] of Object.entries(plan)) {
    list.forEach((g, i) => {
      if (g === group) { moveBlock = i; coach = c; }
      if (g === "ROT" && ROTATION.includes(group)) rot = { block: i, coach: c };
    });
  }
  const order = ["math", "reading", "flex"];
  let k = 0;
  return BLOCKS.map((b, i) => {
    if (i === moveBlock) return { block: b, kind: "movement", coach };
    const kind = order[k++];
    const note = kind === "flex" && rot && rot.block === i ? `Movement with ${rot.coach} instead, on Group ${group}'s rotation week` : null;
    return { block: b, kind, note };
  });
}

// Coach's sessions for a day: [{block, group}].
export function coachDay(coach, day) {
  const list = (MOVEMENT[day] || {})[coach];
  if (!list) return null;
  return list.map((g, i) => ({ block: BLOCKS[i], group: g }));
}

export const KIND_LABEL = { math: "Math", reading: "Reading", movement: "Movement", flex: "Flex: robotics or game time" };

// Which days and groups a staff member teaches, from their schedule fields.
export function teachingDays(t) {
  const out = [];
  const sg = t.sched_group || "";
  const m = [...sg.matchAll(/([A-G])\s*\((Mon|Tue|Wed|Thu|Fri)\w*\)/g)];
  if (m.length) {
    m.forEach(([, g, d]) => out.push({ day: DAYS.find((x) => x.startsWith(d)), group: g }));
    return out;
  }
  const group = /^[A-G]$/.test(sg) ? sg : /^[A-G]$/.test(t.group_id || "") ? t.group_id : null;
  if (!group) return out;
  const sd = (t.sched_days || "").toLowerCase();
  const days = /monday to friday|every day|mon.*fri/.test(sd) && !/,/.test(sd) ? DAYS : DAYS.filter((d) => sd.includes(d.toLowerCase()) || sd.includes(d.slice(0, 3).toLowerCase() + ","));
  (days.length ? days : DAYS).forEach((d) => out.push({ day: d, group }));
  return out;
}

export function coachKey(t) {
  const n = (t.full_name || "").toLowerCase();
  if (n.includes("zuzana")) return "Zuzana";
  if (n.includes("teddy") || n.includes("schulz")) return "Teddy";
  return null;
}
