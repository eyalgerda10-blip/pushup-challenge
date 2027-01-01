// החישובים של האתגר. בלי שרת ובלי מסך, רק מספרים.

export const TOTAL_YEAR = 66795; // 1+2+...+365

// היום בשנה לפי שעון ישראל (1 בינואר = 1)
export function israelDayOfYear(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(date).reduce((o, p) => (o[p.type] = p.value, o), {});
  const y = +parts.year, m = +parts.month, d = +parts.day;
  const start = Date.UTC(y, 0, 1);
  return { year: y, day: Math.round((Date.UTC(y, m - 1, d) - start) / 86400000) + 1 };
}

export function daysInYear(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365; }

export function dateOfDay(year, day) { return new Date(Date.UTC(year, 0, day)); }

const HEB_MONTHS = ['בינואר', 'בפברואר', 'במרץ', 'באפריל', 'במאי', 'ביוני', 'ביולי', 'באוגוסט', 'בספטמבר', 'באוקטובר', 'בנובמבר', 'בדצמבר'];
const HEB_DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
export function hebDate(year, day, withWeekday = false) {
  const d = dateOfDay(year, day);
  const s = d.getUTCDate() + ' ' + HEB_MONTHS[d.getUTCMonth()];
  return withWeekday ? 'יום ' + HEB_DAYS[d.getUTCDay()] + ' · ' + s : s;
}

// עונש: פספוס יום N = 2N, מתחלק שווה על 3 הימים הבאים.
export function penaltyParts(n) {
  const total = 2 * n, base = Math.floor(total / 3), r = total % 3;
  return [base + (r > 0 ? 1 : 0), base + (r > 1 ? 1 : 0), base];
}

// מחשב את כל המצב של חבר אחד.
// done: Set של ימים שסומנו. counts: Map יום -> כמה שכיבות נרשמו.
export function memberStats({ done, counts, joinDay, today, lastDay = 365 }) {
  const due = {};
  const add = (d, n) => { if (d <= lastDay && n > 0) due[d] = (due[d] || 0) + n; };
  const status = {};
  for (let d = 1; d < Math.min(today, lastDay + 1); d++) {
    if (d < joinDay) { status[d] = 'before'; continue; }
    if (done.has(d)) { status[d] = 'done'; continue; }
    status[d] = 'missed';
    add(d + 1, due[d] || 0); // עונש שלא שולם עובר למחר
    penaltyParts(d).forEach((p, i) => add(d + 1 + i, p));
  }
  // יום שפוספס: העונש שלו שולם? (כל 3 הימים אחריו סומנו)
  for (let d = joinDay; d < today; d++) {
    if (status[d] !== 'missed') continue;
    const after = [d + 1, d + 2, d + 3].filter((x) => x <= lastDay);
    const closed = after.every((x) => x < today || (x === today && done.has(today)));
    if (closed && after.every((x) => done.has(x))) status[d] = 'missedPaid';
    else if (!closed) status[d] = 'missedOpen';
  }
  const doneToday = done.has(today);
  if (today <= lastDay) status[today] = doneToday ? 'done' : 'today';
  const penaltyToday = due[today] || 0;
  const targetToday = today + penaltyToday;
  let debtLeft = 0;
  for (const k in due) { const d = +k; if (d > today || (d === today && !doneToday)) debtLeft += due[d]; }
  // רצף
  let streak = 0;
  for (let d = doneToday ? today : today - 1; d >= joinDay && done.has(d); d--) streak++;
  let best = 0, run = 0;
  for (let d = joinDay; d <= today; d++) { if (done.has(d)) { run++; best = Math.max(best, run); } else if (d < today) run = 0; }
  let total = 0; for (const [, c] of counts) total += c;
  const doneDays = done.size;
  const elapsed = Math.max(0, today - joinDay) + (doneToday ? 1 : 0);
  const pct = elapsed ? Math.round((doneDays / elapsed) * 100) : 100;
  return { due, status, doneToday, penaltyToday, targetToday, debtLeft, streak, best, total, doneDays, pct, joinDay };
}

// סיכום לטווח ימים
export function rangeSummary(stats, counts, from, to, today) {
  let days = 0, doneN = 0, sum = 0, pen = 0;
  for (let d = from; d <= Math.min(to, today); d++) {
    if (d < stats.joinDay) continue;
    if (d < today || stats.doneToday) days += (d === today && !stats.doneToday) ? 0 : 1;
    if (counts.has(d)) { doneN++; sum += counts.get(d); pen += counts.get(d) - d; }
  }
  return { days, doneN, sum, pen };
}

export function weekRange(year, day) {
  const dow = dateOfDay(year, day).getUTCDay(); // 0 = ראשון
  return [day - dow, day - dow + 6];
}

export function monthRange(year, day) {
  const d = dateOfDay(year, day);
  const first = Math.round((Date.UTC(year, d.getUTCMonth(), 1) - Date.UTC(year, 0, 1)) / 86400000) + 1;
  const last = Math.round((Date.UTC(year, d.getUTCMonth() + 1, 0) - Date.UTC(year, 0, 1)) / 86400000) + 1;
  return [first, last, d.getUTCMonth()];
}

export function badges(stats, done, year) {
  const need = (cond, left) => ({ got: !!cond, left });
  const months = [];
  for (let m = 0; m < 12; m++) {
    const a = Math.round((Date.UTC(year, m, 1) - Date.UTC(year, 0, 1)) / 86400000) + 1;
    const b = Math.round((Date.UTC(year, m + 1, 0) - Date.UTC(year, 0, 1)) / 86400000) + 1;
    let all = true; for (let d = a; d <= b; d++) if (!done.has(d)) { all = false; break; }
    months.push(all);
  }
  const t = stats.total, s = stats.best;
  const daysTo = (n) => 'עוד ' + Math.max(0, n) + ' ימים';
  const pushTo = (n) => 'עוד ' + Math.max(0, n).toLocaleString('en-US');
  const today = Math.max(...[0, ...done]);
  return [
    ['יום ראשון', need(stats.doneDays >= 1, 'סמן יום אחד')],
    ['שבוע ברצף', need(s >= 7, daysTo(7 - stats.streak))],
    ['חודש שלם', need(months.some(Boolean), 'חודש בלי פספוס')],
    ['1,000 שכיבות', need(t >= 1000, pushTo(1000 - t))],
    ['חצי מאה', need(done.has(50), daysTo(50 - today))],
    ['רצף של 30', need(s >= 30, daysTo(30 - stats.streak))],
    ['5,000 שכיבות', need(t >= 5000, pushTo(5000 - t))],
    ['100 ביום', need(done.has(100), daysTo(100 - today))],
    ['10,000 שכיבות', need(t >= 10000, pushTo(10000 - t))],
    ['חצי שנה', need(done.has(183), daysTo(183 - today))],
    ['רצף של 100', need(s >= 100, daysTo(100 - stats.streak))],
    ['365', need(done.has(365), daysTo(365 - today))]
  ].map(([title, b]) => ({ title, ...b }));
}
