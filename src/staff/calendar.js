// Spring 2027 program calendar. Edit here; no database needed.
export const PROGRAM_START = "2027-01-05";
export const PROGRAM_END = "2027-05-28";

export const NO_PROGRAM = [
  { from: "2027-01-28", to: "2027-01-29", label: "No school" },
  { from: "2027-02-22", to: "2027-02-26", label: "Winter break" },
  { from: "2027-03-22", to: "2027-03-26", label: "Spring break" },
  { from: "2027-04-19", to: "2027-04-19", label: "No school" },
];

export const STAR_DATES = [
  { date: "2027-02-01", label: "STAR check 1" },
  { date: "2027-03-01", label: "STAR check 2" },
  { date: "2027-04-01", label: "STAR check 3" },
  { date: "2027-05-03", label: "STAR check 4" },
  { date: "2027-05-24", label: "STAR check 5 (end of year)" },
];

export const DAILY_SCHEDULE = [
  { time: "2:50", title: "Recess on the main playground", note: "Students check in with the coordinator; that's attendance." },
  { time: "3:00", title: "Pick up your group outside", note: "On your recess duty day, you're already out there." },
  { time: "3:00", title: "Snack in your classroom", note: "Delivered to your room, 3:00 to 3:10." },
  { time: "3:10", title: "Learning blocks", note: "Math, reading, movement and flex. Your group's rotation." },
  { time: "4:55", title: "Pack up", note: "Walk students to the front of the school." },
  { time: "5:00", title: "Dismissal", note: "Drive-thru pickup and buses. Late parents: leave students with the coordinator." },
];

export function dayStatus(iso) {
  if (iso < PROGRAM_START) return { open: false, label: "Program starts Tuesday, January 5" };
  if (iso > PROGRAM_END) return { open: false, label: "The spring program has ended" };
  const d = new Date(iso + "T12:00:00");
  if (d.getDay() === 0 || d.getDay() === 6) return { open: false, label: "Weekend" };
  const off = NO_PROGRAM.find((n) => iso >= n.from && iso <= n.to);
  if (off) return { open: false, label: off.label + ": no program" };
  const star = STAR_DATES.find((s) => s.date === iso);
  return { open: true, label: star ? `Program day · ${star.label}` : "Program day" };
}
