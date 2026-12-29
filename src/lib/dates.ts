/**
 * Dates du planner. Un jour est une chaîne « 2027-01-31 » (une « clé »),
 * un instant est un Date. Tout est affiché à l'heure de Paris, quel que soit
 * le fuseau du serveur (Vercel tourne en UTC).
 */
export const TIME_ZONE = "Europe/Paris";

const DAY_MS = 86_400_000;
const formatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(timeZone: string) {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(timeZone, f);
  }
  return f;
}

/** Heure affichée par l'horloge murale d'un fuseau, à un instant donné. */
function wallClock(date: Date, timeZone: string) {
  const p: Record<string, string> = {};
  for (const { type, value } of partsFormatter(timeZone).formatToParts(date)) p[type] = value;
  return {
    key: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
    asUtc: Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second),
  };
}

export const isDateKey = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) &&
  new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;

/** Jour (« 2027-01-31 ») d'un instant. */
export const toKey = (date: Date) => wallClock(date, TIME_ZONE).key;
/** Heure (« 14:30 ») d'un instant. */
export const toTime = (date: Date) => wallClock(date, TIME_ZONE).time;
export const todayKey = () => toKey(new Date());

/** Jour + heure locale → instant. Gère le passage heure d'été / heure d'hiver. */
export function fromLocal(key: string, time = "00:00", timeZone = TIME_ZONE): Date {
  const wall = Date.parse(`${key}T${time.length === 5 ? `${time}:00` : time}Z`);
  const offsetAt = (t: number) => wallClock(new Date(t), timeZone).asUtc - t;
  const guess = wall - offsetAt(wall);
  return new Date(wall - offsetAt(guess));
}

const utc = (key: string) => Date.parse(`${key}T00:00:00Z`);
const keyOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const addDays = (key: string, n: number) => keyOf(utc(key) + n * DAY_MS);
export const diffDays = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY_MS);
/** 0 = lundi … 6 = dimanche. */
export const weekday = (key: string) => (new Date(utc(key)).getUTCDay() + 6) % 7;
export const startOfWeek = (key: string) => addDays(key, -weekday(key));
export const weekKeys = (key: string) =>
  Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(key), i));

/** Mois « 2027-01 ». */
export const monthOf = (key: string) => key.slice(0, 7);
export const isMonthKey = (v: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
export function addMonths(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  return keyOf(Date.UTC(y, m - 1 + n, 1)).slice(0, 7);
}
export function daysInMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
/** Jour d'un mois, ramené au dernier jour si le mois est trop court (31 → 28 février). */
export const dayInMonth = (month: string, day: number) =>
  `${month}-${String(Math.min(day, daysInMonth(month))).padStart(2, "0")}`;

/** Toutes les cases d'une vue mois, du lundi au dimanche. */
export function monthGrid(month: string) {
  const first = startOfWeek(`${month}-01`);
  const last = addDays(startOfWeek(dayInMonth(month, 31)), 6);
  return Array.from({ length: diffDays(first, last) + 1 }, (_, i) => addDays(first, i));
}

export const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

/** Met en forme une clé de jour, ex. formatKey(k, { weekday: "long" }). */
export function formatKey(key: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" }).format(
    new Date(utc(key)),
  );
}
export const formatDay = (key: string) =>
  formatKey(key, { weekday: "long", day: "numeric", month: "long" });
export const formatMonth = (month: string) =>
  formatKey(`${month}-01`, { month: "long", year: "numeric" });

/** « aujourd'hui », « demain », « hier » ou la date courte. */
export function relativeDay(key: string, today: string) {
  const d = diffDays(today, key);
  if (d === 0) return "aujourd’hui";
  if (d === 1) return "demain";
  if (d === -1) return "hier";
  return formatKey(key, { weekday: "short", day: "numeric", month: "short" });
}
