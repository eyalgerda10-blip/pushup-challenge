import { israelDayOfYear, hebDate, memberStats, rangeSummary, weekRange, monthRange, badges, TOTAL_YEAR } from './core.js';
import { makeBackend, DEMO } from './data.js';

const CFG = window.APP_CONFIG || {};
const $app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Number(n).toLocaleString('en-US');
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const COLORS = [['#C6F432', 'ליים'], ['#22D3EE', 'טורקיז'], ['#FF7A1A', 'כתום'], ['#F472B6', 'ורוד'], ['#FFFFFF', 'לבן'], ['#FACC15', 'צהוב'], ['#60A5FA', 'כחול'], ['#F87171', 'אדום'], ['#A78BFA', 'סגול'], ['#34D399', 'ירוק מנטה']];
const ICON = {
  check: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  flame: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-7z"/></svg>',
  bolt: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  turtle: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15c0-4 3.5-7 8-7s8 3 8 7H4z"/><path d="M20 15c1.5 0 2.5-1 2.5-2.5S21.5 10 20.5 10"/><path d="M7 15v3M17 15v3M9 8.5l3 6.5 3-6.5"/></svg>',
  cam: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/></svg>',
  group: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="3.5"/><circle cx="17" cy="10" r="2.5"/><path d="M3 19c1-3.5 3.5-5 6-5s5 1.5 6 5M15 15c2.5-.5 5 .5 6 3.5"/></svg>',
  cal: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  medal: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7"/></svg>',
  lock: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  play: '<svg width="40" height="40" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
  close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
};

const S = {
  be: null, today: 1, year: 2027, data: null, route: 'home', ob: {}, sort: 'total', sumMode: 'week',
  clips: [], stream: null, recorder: null, recBlob: null, recStart: 0, busy: false
};

function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}

// ---------- חישובים לכל הקבוצה ----------
function compute() {
  const { members, checkins, me } = S.data;
  const by = new Map(members.map((m) => [m.id, { done: new Set(), counts: new Map() }]));
  for (const c of checkins) { const x = by.get(c.member_id); if (x) { x.done.add(c.day); x.counts.set(c.day, c.count); } }
  const rows = members.map((m) => {
    const x = by.get(m.id);
    const st = memberStats({ done: x.done, counts: x.counts, joinDay: m.join_day || 1, today: S.today });
    return { ...m, ...x, st, me: m.id === me };
  });
  return { rows, mine: rows.find((r) => r.me) };
}

// יש לי סרטון של היום? בלי סרטון אי אפשר לסמן
const hasClipToday = () => S.clips.some((c) => c.member_id === S.data.me && c.day === S.today);

// ---------- ניווט ----------
function go(route) { S.route = route; location.hash = route; render(); window.scrollTo(0, 0); }
window.addEventListener('hashchange', () => {
  const r = location.hash.slice(1);
  if (r && r !== S.route && S.data && ['home', 'group', 'clips', 'year', 'badges', 'settings'].includes(r)) { stopCamera(); S.route = r; render(); }
});

function nav(active) {
  const t = (r, label, icon) => `<a href="#${r}" class="${active === r ? 'on' : ''}">${icon}${label}</a>`;
  return `<nav class="tabs" aria-label="תפריט">
    ${t('group', 'קבוצה', ICON.group)}${t('clips', 'קליפים', ICON.cam)}
    <a href="#home" class="mid ${active === 'home' ? 'on' : ''}" aria-label="היום, יום ${S.today}"><span>${S.today}</span>היום</a>
    ${t('year', 'השנה', ICON.cal)}${t('badges', 'הישגים', ICON.medal)}
  </nav>`;
}

// ---------- מסכי הצטרפות ----------
const steps = (n) => `<div class="steps" role="img" aria-label="שלב ${n} מתוך 4">${[1, 2, 3, 4].map((i) => `<span class="${i <= n ? 'on' : ''}"></span>`).join('')}</div>`;
const demoNote = () => DEMO ? `<div class="demo">מצב הדגמה: אין עדיין שרת, הכל נשמר רק בטלפון הזה עם חברים מומצאים. קוד הקבוצה בהדגמה: PUSH47</div>` : '';

function vWelcome() {
  const p = S.ob.preview;
  const who = p ? (p.names.length ? `${esc(p.names[0])} הזמין אותך לאתגר השכיבות של ${S.year}` : 'הוזמנת לאתגר השכיבות') : `אתגר השכיבות של ${S.year}`;
  const names = p ? p.names.slice(0, 6) : [];
  return `<div class="screen full">
    ${steps(1)}${demoNote()}
    <div style="display:flex;flex-direction:column;gap:6px">
      <span style="font-size:110px;font-weight:900;line-height:.9;letter-spacing:-5px;color:var(--acc)">365</span>
      <h1>${who}</h1>
    </div>
    ${names.length ? `<div class="row"><div class="faces">${names.map((n, i) => `<span class="av" style="background:${i ? 'var(--chip)' : 'var(--acc)'};color:${i ? '#fff' : 'var(--onacc)'}">${esc(n[0])}</span>`).join('')}</div><span class="md muted">${p.names.length} כבר בקבוצה</span></div>` : ''}
    <div class="card" style="display:flex;flex-direction:column;gap:10px">
      <span class="md" style="font-weight:700">החוקים</span>
      <div class="row md" style="align-items:flex-start"><b style="color:var(--acc)">1</b><span>ביום הראשון שכיבה אחת, וכל יום עוד אחת, עד 365 ב-31 בדצמבר.</span></div>
      <div class="row md" style="align-items:flex-start"><b style="color:var(--acc)">2</b><span>פספסת יום? העונש הוא פי 2, מתפרס על 3 הימים הבאים.</span></div>
      <div class="row md" style="align-items:flex-start"><b style="color:var(--acc)">3</b><span>סרטון הוכחה רשות. רק הקבוצה רואה, ונמחק אחרי 24 שעות.</span></div>
    </div>
    <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px">
      ${S.ob.code ? `<button class="btn" data-act="ob-join">אני בפנים</button>` :
        `<button class="btn" data-act="ob-create">פתח קבוצה חדשה</button><button class="btn ghost" data-act="ob-havecode">יש לי קוד של קבוצה</button>`}
      <button class="link" data-act="ob-recover">כבר הייתי בקבוצה, החלפתי טלפון</button>
    </div>
  </div>`;
}

function vProfile() {
  const o = S.ob;
  return `<form class="screen full" data-form="profile">
    ${steps(2)}
    <h1>${o.mode === 'create' ? 'פותחים קבוצה' : 'איך יקראו לך בטבלה?'}</h1>
    ${o.mode === 'create' ? `<div class="field"><label for="gname">שם הקבוצה</label><input class="input" id="gname" name="gname" maxlength="24" placeholder="למשל: החבר'ה מהשכונה"></div>` : ''}
    ${o.mode === 'join' && !o.codeFromLink ? `<div class="field"><label for="code">קוד הקבוצה</label><input class="input" id="code" name="code" required autocapitalize="characters" style="letter-spacing:3px;text-align:center;font-weight:700" value="${esc(o.code || '')}"></div>` : ''}
    <div class="field"><label for="nm">שם או כינוי</label><input class="input" id="nm" name="name" required maxlength="20" autocomplete="nickname"></div>
    <div class="field"><span style="font-size:14px;font-weight:700">הצבע שלך בטבלה</span>
      <div class="colors" style="flex-wrap:wrap">${COLORS.map(([h, n], i) => `<button type="button" data-act="color" data-i="${i}" aria-label="${n}" class="${(o.color || 0) === i ? 'on' : ''}" style="background:${h}"></button>`).join('')}</div></div>
    <div class="field"><label for="pin">קוד שחזור, 4 ספרות שתבחר</label><input class="input" id="pin" name="pin" required inputmode="numeric" pattern="[0-9]{4}" maxlength="4" style="letter-spacing:8px;text-align:center;font-weight:700">
      <span class="sm muted">בלי סיסמה ובלי מייל. הטלפון זוכר אותך. את הקוד צריך רק אם תחליף טלפון.</span></div>
    <button class="btn" type="submit" style="margin-top:auto">המשך</button>
    <button class="link muted" type="button" data-act="ob-back">חזרה</button>
  </form>`;
}

function vRecover() {
  return `<form class="screen full" data-form="recover">
    <h1>חזרה לקבוצה</h1>
    <span class="md muted">מכניסים את קוד הקבוצה, את השם שלך בטבלה ואת קוד השחזור שבחרת.</span>
    <div class="field"><label for="code">קוד הקבוצה</label><input class="input" id="code" name="code" required style="letter-spacing:3px;text-align:center;font-weight:700" value="${esc(S.ob.code || '')}"></div>
    <div class="field"><label for="nm">השם שלך בטבלה</label><input class="input" id="nm" name="name" required></div>
    <div class="field"><label for="pin">קוד שחזור</label><input class="input" id="pin" name="pin" required inputmode="numeric" maxlength="4" style="letter-spacing:8px;text-align:center;font-weight:700"></div>
    <button class="btn" type="submit" style="margin-top:auto">היכנס</button>
    <button class="link muted" type="button" data-act="ob-back">חזרה</button>
  </form>`;
}

function vInstall() {
  const ios = S.ob.os !== 'android';
  const t = ios
    ? ['בספארי, לחץ על כפתור השיתוף, הריבוע עם החץ למעלה', 'גלול ובחר "הוסף למסך הבית"', 'לחץ "הוסף", ותפתח את האתגר מהסמל הירוק']
    : ['בכרום, לחץ על שלוש הנקודות למעלה', 'בחר "התקנת אפליקציה" או "הוספה למסך הבית"', 'לחץ "התקנה", ותפתח את האתגר מהסמל הירוק'];
  return `<div class="screen full">
    ${steps(3)}
    <div class="row" style="gap:16px"><div style="width:72px;height:72px;border-radius:18px;background:var(--acc);color:var(--onacc);display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;flex-shrink:0">365</div><h1 style="font-size:26px">שים את האתגר במסך הבית</h1></div>
    <span class="md muted">ככה זה נפתח כמו אפליקציה, והתזכורת היומית תעבוד.</span>
    <div class="seg" style="grid-template-columns:1fr 1fr"><button class="${ios ? 'on' : ''}" data-act="os" data-os="ios">אייפון</button><button class="${ios ? '' : 'on'}" data-act="os" data-os="android">אנדרואיד</button></div>
    ${t.map((x, i) => `<div class="card row"><span class="av" style="background:var(--acc);color:var(--onacc)">${i + 1}</span><span class="md">${x}</span></div>`).join('')}
    ${ios ? `<div class="demo">פתחת את הקישור מוואטסאפ? לחץ על שלוש הנקודות ובחר "פתח בספארי" קודם.</div>` : ''}
    <button class="btn" data-act="ob-remind" style="margin-top:auto">הוספתי, המשך</button>
    <button class="link muted" data-act="ob-remind">אחר כך</button>
  </div>`;
}

function vRemind(fromSettings) {
  const cur = S.ob.time ?? '19:00';
  const opts = [['07:00', 'בבוקר'], ['16:00', 'אחרי בית ספר'], ['19:00', 'בערב'], ['21:30', 'לפני השינה']];
  const iosNotInstalled = isIOS() && !isStandalone();
  return `<div class="screen full">
    ${fromSettings ? '' : steps(4)}
    <h1>מתי להזכיר לך?</h1>
    <span class="md muted">התזכורת מגיעה רק אם עוד לא סימנת באותו יום.</span>
    <div class="times">${opts.map(([t, l]) => `<button data-act="time" data-t="${t}" class="${cur === t ? 'on' : ''}"><span style="font-size:24px;font-weight:900">${t}</span><span class="sm">${l}</span></button>`).join('')}</div>
    <div class="field"><label for="tm">או שעה אחרת</label><input class="input" id="tm" type="time" step="900" value="${esc(cur)}" data-act="timeinput"></div>
    ${iosNotInstalled ? `<div class="demo">באייפון התזכורת עובדת רק כשפותחים את האתגר מהסמל במסך הבית. אפשר להפעיל אותה אחר כך מההגדרות.</div>` : `<span class="sm muted">אחרי הלחיצה הטלפון ישאל אם לאשר התראות. צריך ללחוץ "אפשר".</span>`}
    <button class="btn" data-act="remind-on" style="margin-top:auto">${fromSettings ? 'שמור' : 'הפעל ובוא נתחיל'}</button>
    <button class="link muted" data-act="remind-off">בלי תזכורות</button>
  </div>`;
}

// ---------- מסכים ראשיים ----------
function vHome() {
  const { rows, mine } = compute();
  const st = mine.st;
  const doneCount = rows.filter((r) => r.done.has(S.today)).length;
  const pen = st.penaltyToday;
  const num = st.doneToday ? (mine.counts.get(S.today) || st.targetToday) : st.targetToday;
  return `<div class="screen">
    ${demoNote()}
    <div class="between">
      <div style="display:flex;flex-direction:column"><span class="sm muted">${hebDate(S.year, S.today, true)}</span><span style="font-size:19px;font-weight:700">יום ${S.today} מתוך 365</span></div>
      <div class="row"><span class="pill" style="color:var(--acc)">${ICON.flame}<span style="color:#fff">${st.streak} ברצף</span></span><button class="iconbtn" data-act="settings" aria-label="הגדרות">${ICON.gear}</button></div>
    </div>
    <div class="center">
      <span class="md muted">${st.doneToday ? 'היום הושלם' : 'היום עושים'}</span>
      <span class="big" style="color:${st.doneToday ? 'var(--acc)' : '#fff'}">${num}</span>
      <span style="font-size:20px;font-weight:700">${pen ? `${S.today} של היום ועוד ${pen} עונש` : 'שכיבות סמיכה'}</span>
    </div>
    ${st.doneToday || hasClipToday()
      ? `<button class="btn ${st.doneToday ? '' : 'ghost'}" data-act="checkin">${ICON.check}${st.doneToday ? `בוצע! מחר ${S.today + 1}` : `סיימתי את כל ה-${num}`}</button>`
      : `<button class="btn ghost" data-act="checkin" aria-disabled="true" style="opacity:.45;border-color:var(--border);color:var(--muted)">${ICON.lock}סיימתי את כל ה-${num}</button>
         <button class="btn" data-act="record">${ICON.cam}שלח סרטון של היום כדי לפתוח</button>`}
    ${st.debtLeft > 0 || pen ? `<div class="debt row" style="gap:12px">
      <span style="color:var(--debt)">${ICON.turtle}</span>
      <div style="display:flex;flex-direction:column;flex:1"><span class="md" style="font-weight:700">אתה על ספסל החובות</span>
      <span class="sm" style="color:var(--debttx)">${pen ? `${pen} מהיום הם עונש. ` : ''}${st.debtLeft ? `נשארו עוד ${st.debtLeft} עונש כולל היום` : 'זה התשלום האחרון'}</span></div>
    </div>` : ''}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <a href="#group" class="card" style="text-decoration:none;color:#fff;display:flex;flex-direction:column;gap:6px">
        <div class="faces">${rows.slice(0, 7).map((r) => `<span class="av" style="background:${r.done.has(S.today) ? 'var(--acc)' : 'var(--chip)'};color:${r.done.has(S.today) ? 'var(--onacc)' : 'var(--muted)'}">${esc(r.name[0])}</span>`).join('')}</div>
        <span class="sm">${doneCount} מתוך ${rows.length} כבר עשו היום</span></a>
      <a href="#record" data-act="record" class="card" style="text-decoration:none;color:#fff;display:flex;flex-direction:column;gap:6px"><span style="color:var(--acc)">${ICON.cam}</span><span class="sm">צלם סרטון הוכחה</span></a>
    </div>
  </div>${nav('home')}`;
}

function vGroup() {
  const { rows } = compute();
  const key = { total: (r) => r.st.total, streak: (r) => r.st.streak, pct: (r) => r.st.pct }[S.sort];
  const sorted = rows.slice().sort((a, b) => key(b) - key(a));
  const val = (r) => S.sort === 'total' ? fmt(r.st.total) : S.sort === 'streak' ? r.st.streak + ' ימים' : r.st.pct + '%';
  const bench = rows.filter((r) => r.st.debtLeft > 0);
  return `<div class="screen">
    <div class="between">
      <div style="display:flex;flex-direction:column"><h1>${esc(S.data.group.name)}</h1><span class="sm muted">${rows.length} חברים · קוד ${esc(S.data.group.code)}</span></div>
      <div class="row"><button class="iconbtn" data-act="settings" aria-label="הגדרות">${ICON.gear}</button><button class="pill" style="border:1px solid var(--border);color:var(--acc);cursor:pointer;height:44px" data-act="invite">${ICON.share}הזמן</button></div>
    </div>
    <div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['total', 'שכיבות'], ['streak', 'רצף'], ['pct', 'אחוז ימים']].map(([k, l]) => `<button class="${S.sort === k ? 'on' : ''}" data-act="sort" data-k="${k}">${l}</button>`).join('')}</div>
    <div style="display:flex;flex-direction:column;gap:6px">${sorted.map((r, i) => `
      <div class="lb ${r.me ? 'me' : ''}">
        <span style="width:16px;font-weight:900;color:${i ? 'var(--muted)' : 'var(--acc)'};text-align:center">${i + 1}</span>
        <span class="av" style="background:${esc(r.color)};color:#0A0A0A">${esc(r.name[0])}</span>
        <span style="flex:1;font-size:16px;font-weight:700">${r.me ? 'אתה' : esc(r.name)}</span>
        <span style="font-size:17px;font-weight:900">${val(r)}</span>
        <span class="chk ${r.done.has(S.today) ? 'on' : ''}" role="img" aria-label="${r.done.has(S.today) ? 'עשה היום' : 'עוד לא היום'}">${r.done.has(S.today) ? ICON.check.replace(/22/g, '12') : ''}</span>
      </div>`).join('')}</div>
    <div class="debt" style="display:flex;flex-direction:column;gap:8px">
      <div class="row"><span style="color:var(--debt)">${ICON.turtle}</span><span style="font-size:17px;font-weight:900">ספסל החובות</span><span class="sm" style="color:var(--debttx);margin-inline-start:auto">פי 2, על 3 ימים</span></div>
      ${bench.length ? bench.map((r) => `<div class="between md"><span>${r.me ? 'אתה' : esc(r.name)}</span><span style="font-weight:700;color:var(--debt)">נשארו ${r.st.debtLeft}${r.st.penaltyToday && !r.st.doneToday ? ` · ${r.st.penaltyToday} היום` : ''}</span></div>`).join('') : `<span class="md">הספסל ריק. כולם עומדים בקצב.</span>`}
    </div>
  </div>${nav('group')}`;
}

function vClips() {
  const { rows } = compute();
  const name = (id) => { const r = rows.find((x) => x.id === id); return r ? (r.me ? 'אתה' : r.name) : ''; };
  const meId = S.data.me;
  const ago = (iso) => { const h = Math.floor((Date.now() - new Date(iso)) / 3600000); return h < 1 ? 'עכשיו' : `לפני ${h} שע'`; };
  return `<div class="screen">
    <div style="display:flex;flex-direction:column"><h1>סרטונים</h1><span class="sm muted">רק הקבוצה רואה · כל סרטון נמחק אחרי 24 שעות</span></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <button class="btn" data-act="record" style="height:56px;font-size:17px"><span style="width:14px;height:14px;border-radius:50%;background:var(--red);box-shadow:0 0 0 3px var(--onacc)"></span>צלם</button>
      <label class="btn dark" style="height:56px;font-size:17px;font-weight:700;cursor:pointer">מהגלריה<input type="file" accept="video/*" data-act="pick" style="display:none"></label>
    </div>
    ${S.clips.length ? `<div class="clips">${S.clips.map((c) => {
      const cnt = (k) => c.reactions.filter((r) => r.kind === k).length;
      const mine = (k) => c.reactions.some((r) => r.kind === k && r.member_id === meId);
      return `<div style="display:flex;flex-direction:column;gap:8px">
        <button class="thumb" data-act="play" data-id="${esc(c.id)}" aria-label="נגן את הסרטון של ${esc(name(c.member_id))}" style="overflow:hidden;padding:0">${thumbHtml(c.id)}<span style="position:relative;display:flex;filter:drop-shadow(0 1px 4px rgba(0,0,0,.6))">${ICON.play}</span><span class="who">${esc(name(c.member_id))}</span><span class="when">${ago(c.created_at)}</span></button>
        ${c.caption ? `<span class="sm">${esc(c.caption)}</span>` : ''}
        <div class="row" style="gap:6px">
          <button class="react ${mine('fire') ? 'on' : ''}" data-act="react" data-id="${esc(c.id)}" data-k="fire" aria-label="אש"><span style="color:#FF9B3D">${ICON.flame}</span>${cnt('fire')}</button>
          <button class="react ${mine('bolt') ? 'on' : ''}" data-act="react" data-id="${esc(c.id)}" data-k="bolt" aria-label="כוח"><span style="color:var(--acc)">${ICON.bolt}</span>${cnt('bolt')}</button>
        </div></div>`;
    }).join('')}</div>` : `<div class="card md muted" style="text-align:center;padding:28px">עוד אין סרטונים היום. תהיה הראשון.</div>`}
  </div>${nav('clips')}`;
}

function vYear() {
  const { mine } = compute();
  const st = mine.st;
  const cells = [];
  for (let d = 1; d <= 365; d++) cells.push(`<i class="${st.status[d] || ''}"></i>`);
  let lines;
  if (S.sumMode === 'week') {
    const [a, b] = weekRange(S.year, S.today);
    const w = rangeSummary(st, mine.counts, Math.max(1, a), b, S.today);
    const p = rangeSummary(st, mine.counts, Math.max(1, a - 7), b - 7, S.today);
    lines = [[`השבוע, ${hebDate(S.year, Math.max(1, a))} עד ${hebDate(S.year, b)}`, `${w.doneN} מתוך ${w.days} ימים${w.pen ? `, כולל ${w.pen} עונש` : ''}`, w.sum]];
    if (a > 1) lines.push(['שבוע שעבר', `${p.doneN} מתוך ${p.days} ימים${p.pen ? `, כולל ${p.pen} עונש` : ''}`, p.sum]);
  } else {
    const [a, b] = monthRange(S.year, S.today);
    const m = rangeSummary(st, mine.counts, a, b, S.today);
    lines = [['החודש עד עכשיו', `${m.doneN} מתוך ${m.days} ימים${m.pen ? `, כולל ${m.pen} עונש` : ''}`, m.sum]];
    if (a > 1) { const [pa, pb] = monthRange(S.year, a - 1); const pm = rangeSummary(st, mine.counts, pa, pb, S.today); lines.push(['חודש שעבר', `${pm.doneN} מתוך ${pm.days} ימים`, pm.sum]); }
  }
  return `<div class="screen">
    <h1>${S.year} במבט אחד</h1>
    <div class="card" style="display:flex;flex-direction:column;gap:8px">
      <div class="between"><span style="font-size:26px;font-weight:900">${fmt(st.total)}</span><span class="sm muted">מתוך ${fmt(TOTAL_YEAR)} שכיבות בשנה</span></div>
      <div class="bar"><i style="width:${Math.max(1, Math.min(100, (st.total / TOTAL_YEAR) * 100)).toFixed(1)}%"></i></div>
    </div>
    <div class="grid21" role="img" aria-label="מפת השנה: ${st.doneDays} ימים סומנו">${cells.join('')}</div>
    <div class="legend"><span><b style="background:var(--acc)"></b>עשיתי</span><span><b style="background:var(--olive)"></b>פספסתי ושילמתי עונש</span><span><b style="background:var(--coral)"></b>פספסתי</span><span><b style="background:var(--bg);box-shadow:0 0 0 2px #fff"></b>היום</span></div>
    <div class="card" style="display:flex;flex-direction:column;gap:10px">
      <div class="seg" style="grid-template-columns:1fr 1fr;background:var(--bg)"><button class="${S.sumMode === 'week' ? 'on' : ''}" data-act="sum" data-m="week">סיכום שבועי</button><button class="${S.sumMode === 'month' ? 'on' : ''}" data-act="sum" data-m="month">סיכום חודשי</button></div>
      ${lines.map(([t, s, n]) => `<div class="between"><div style="display:flex;flex-direction:column"><span class="md" style="font-weight:700">${t}</span><span class="sm muted">${s}</span></div><span style="font-size:22px;font-weight:900;color:var(--acc)">${fmt(n)}</span></div>`).join('')}
    </div>
  </div>${nav('year')}`;
}

function vBadges() {
  const { mine } = compute();
  const list = badges(mine.st, mine.done, S.year);
  return `<div class="screen">
    <div class="between"><h1>הישגים</h1><span class="md muted"><b style="color:var(--acc);font-size:20px">${list.filter((b) => b.got).length}</b> מתוך ${list.length}</span></div>
    <div class="badges">${list.map((b) => `<div class="badge ${b.got ? 'got' : ''}"><span class="ic">${b.got ? ICON.medal : ICON.lock}</span><span style="font-size:14px;font-weight:700;line-height:1.2">${b.title}</span><span class="sm" style="color:${b.got ? 'var(--acc)' : 'var(--muted)'}">${b.got ? 'הושג' : esc(b.left)}</span></div>`).join('')}</div>
  </div>${nav('badges')}`;
}

function vSettings() {
  const { rows, mine } = compute();
  const admin = mine.is_admin;
  return `<div class="screen">
    <div class="between"><h1>הגדרות</h1><a href="#home" class="iconbtn" aria-label="סגור">${ICON.close}</a></div>
    <span class="sm muted">אתה בקבוצה ${esc(S.data.group.name)} בשם ${esc(mine.name)}</span>
    <div class="card between"><div style="display:flex;flex-direction:column"><span class="md" style="font-weight:700">תזכורת יומית</span><span class="sm muted">${mine.remind_time ? 'כל יום ב-' + String(mine.remind_time).slice(0, 5) : 'כבויה'}</span></div><button class="pill" style="border:none;color:var(--acc);cursor:pointer;height:44px" data-act="edit-remind">שנה</button></div>
    <div class="card between"><div style="display:flex;flex-direction:column"><span class="md" style="font-weight:700">התראות בטלפון</span><span class="sm muted">${S.pushOn ? 'פועלות' : 'כבויות. בלי זה התזכורת לא תגיע'}</span></div>${S.pushOn ? '' : `<button class="pill" style="border:none;color:var(--acc);cursor:pointer;height:44px" data-act="push-on">הפעל</button>`}</div>
    <div class="card between"><div style="display:flex;flex-direction:column"><span class="md" style="font-weight:700">קוד הקבוצה</span><span class="sm muted">${esc(S.data.group.code)}</span></div><button class="pill" style="border:none;color:var(--acc);cursor:pointer;height:44px" data-act="invite">${ICON.share}שלח קישור</button></div>
    ${admin ? `<span class="md" style="font-weight:700;margin-top:8px">חברים בקבוצה</span>${rows.filter((r) => !r.me).map((r) => `<div class="card between"><span class="md">${esc(r.name)}</span><button class="link" style="color:var(--coral)" data-act="kick" data-id="${esc(r.id)}" data-name="${esc(r.name)}">הוצא</button></div>`).join('')}` : ''}
    <button class="link" data-act="ob-recover">להיכנס לקבוצה אחרת עם קוד שחזור</button>
    ${DEMO ? `<button class="link muted" data-act="reset-demo">אפס את ההדגמה</button>` : ''}
  </div>${nav('')}`;
}

function vRecord() {
  const on = !!S.recorder && S.recorder.state === 'recording';
  return `<div class="screen full" style="gap:14px">
    <div class="between"><button class="iconbtn" data-act="cam-close" aria-label="סגור">${ICON.close}</button><span class="md" style="font-weight:700">סרטון הוכחה · יום ${S.today}</span><span style="width:44px"></span></div>
    <div class="cam"><video id="live" playsinline muted autoplay></video>
      <span id="timer" style="position:absolute;top:14px;right:14px;background:${on ? 'var(--red)' : '#262626'};border-radius:999px;padding:4px 12px;font-size:14px;font-weight:700">0:00</span>
      ${S.stream ? '' : `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:40px;text-align:center" class="md muted">שים את הטלפון על הרצפה, מהצד, שרואים את כל הגוף. לא חייבים לראות פנים.</div>`}
    </div>
    <div class="between" style="padding:0 12px">
      <label class="iconbtn" style="width:56px;height:56px;border-radius:14px;cursor:pointer" aria-label="בחר מהגלריה">${ICON.cal.replace('rect x="4" y="5" width="16" height="15"', 'rect x="3" y="4" width="18" height="16"')}<input type="file" accept="video/*" data-act="pick" style="display:none"></label>
      <button class="rec ${on ? 'on' : ''}" data-act="rec" aria-label="${on ? 'עצור צילום' : 'התחל צילום'}"><span></span></button>
      <span style="width:56px"></span>
    </div>
    <span class="sm muted" style="text-align:center">אפשר לצלם את כל האימון. הסרטון מוקטן לפני השליחה.</span>
  </div>`;
}

function vSend() {
  const url = S.recUrl;
  const p = S.upload;
  return `<div class="screen full">
    <div class="between"><button class="iconbtn" data-act="send-back" aria-label="חזרה">${ICON.close}</button><span class="md" style="font-weight:700">שליחה לקבוצה</span><span style="width:44px"></span></div>
    <video src="${url}" controls playsinline style="width:100%;max-height:46vh;border-radius:16px;background:#000"></video>
    <div class="field"><label for="cap">מה לכתוב? (לא חובה)</label><input class="input" id="cap" maxlength="80" placeholder="למשל: הסט האחרון היה קשה"></div>
    <div class="card sm" style="display:flex;flex-direction:column;gap:6px"><span>רואים רק ${S.data.members.length} חברי הקבוצה</span><span>נמחק לבד אחרי 24 שעות</span><span>גודל: ${(S.recBlob.size / 1048576).toFixed(1)} מגה</span></div>
    ${p != null ? `<div class="bar"><i style="width:${p}%"></i></div><span class="sm" style="color:var(--acc)">${S.upMsg || ''}</span>` : ''}
    <button class="btn" data-act="send" style="margin-top:auto" ${p != null ? 'disabled' : ''}>שלח לקבוצה</button>
  </div>`;
}

// ---------- רינדור ----------
async function render() {
  const r = S.route;
  const views = { welcome: vWelcome, profile: vProfile, recover: vRecover, install: vInstall, remind: () => vRemind(false), remindEdit: () => vRemind(true), home: vHome, group: vGroup, clips: vClips, year: vYear, badges: vBadges, settings: vSettings, record: vRecord, send: vSend };
  $app.innerHTML = (views[r] || vHome)();
  if (r === 'record' && S.stream) { const v = document.getElementById('live'); v.srcObject = S.stream; }
}

async function refresh() { S.data = await S.be.load(); await loadClips(); render(); }

// תמונה קטנה מתוך כל סרטון. לסרטונים בלי תמונה מציגים פריים מהסרטון עצמו.
S.thumbs = {};
function thumbHtml(id) {
  const t = S.thumbs[id];
  if (!t) return '';
  const st = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
  return t.kind === 'img' ? `<img src="${esc(t.url)}" alt="" style="${st}">` : `<video src="${esc(t.url)}#t=0.5" preload="metadata" muted playsinline style="${st};pointer-events:none"></video>`;
}
async function loadClips() {
  S.clips = await S.be.listClips().catch(() => S.clips || []);
  const need = S.clips.map((c) => c.id).filter((id) => !S.thumbs[id]);
  if (need.length) S.be.thumbs(need).then((m) => { Object.assign(S.thumbs, m); if (S.route === 'clips') render(); }).catch(() => {});
}
async function makeThumb(blob) {
  try {
    const url = URL.createObjectURL(blob);
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    await withTimeout(new Promise((r, j) => { v.onloadeddata = r; v.onerror = j; }), 8000);
    v.currentTime = Math.min(1, (v.duration || 2) / 2);
    await withTimeout(new Promise((r) => (v.onseeked = r)), 5000);
    const w = 360, h = Math.round((w * v.videoHeight) / (v.videoWidth || w)) || 360;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(v, 0, 0, w, h);
    URL.revokeObjectURL(url);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.7));
    return b && b.size > 2000 ? b : null;
  } catch (e) { return null; }
}

// ---------- מצלמה וסרטונים ----------
// איכות הסרטונים: בערך 480p ו-0.7 מגה-ביט לשנייה, כדי לחסוך בתעבורה ועדיין לראות ברור את השכיבה
const VIDEO_BPS = 700000, AUDIO_BPS = 48000, MAX_SIDE = 854;
function pickMime() {
  const list = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
  return list.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
}
async function openCamera() {
  try {
    S.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } }, audio: true });
  } catch (e) { toast('אין גישה למצלמה. אפשר לבחור סרטון מהגלריה'); }
  render();
}
function stopCamera() {
  if (S.recorder && S.recorder.state === 'recording') S.recorder.stop();
  if (S.stream) S.stream.getTracks().forEach((t) => t.stop());
  S.stream = null; clearInterval(S.timer);
}
function toggleRec() {
  if (!S.stream) return toast('המצלמה לא פתוחה');
  if (S.recorder && S.recorder.state === 'recording') { S.recorder.stop(); return; }
  const chunks = [];
  const mime = pickMime();
  S.recorder = new MediaRecorder(S.stream, { mimeType: mime || undefined, videoBitsPerSecond: VIDEO_BPS, audioBitsPerSecond: AUDIO_BPS });
  S.recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  S.recorder.onstop = () => {
    clearInterval(S.timer);
    const blob = new Blob(chunks, { type: (mime || 'video/mp4').split(';')[0] });
    stopCamera();
    if (blob.size < 20000) { toast('הצילום לא נשמר. נסה שוב, או בחר סרטון מהגלריה'); openCamera(); return; }
    setRecording(blob);
  };
  S.recorder.start(1000); S.recStart = Date.now();
  render();
  S.timer = setInterval(() => { const s = Math.floor((Date.now() - S.recStart) / 1000); const el = document.getElementById('timer'); if (el) el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, 500);
}
function setRecording(blob) {
  S.recBlob = blob; if (S.recUrl) URL.revokeObjectURL(S.recUrl); S.recUrl = URL.createObjectURL(blob); S.upload = null; go('send');
}

// הקטנה של סרטון מהגלריה: מנגנים אותו ומקליטים מחדש באיכות טלפון. לוקח בערך כמו אורך הסרטון.
async function shrinkVideo(file, onProgress) {
  const src = URL.createObjectURL(file);
  const v = document.createElement('video'); v.src = src; v.playsInline = true; v.muted = false;
  await new Promise((r, j) => { v.onloadedmetadata = r; v.onerror = j; });
  const scale = Math.min(1, MAX_SIDE / Math.max(v.videoWidth, v.videoHeight));
  const c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * scale / 2) * 2; c.height = Math.round(v.videoHeight * scale / 2) * 2;
  const ctx = c.getContext('2d');
  const stream = c.captureStream(24);
  try {
    const ac = new AudioContext(); const srcNode = ac.createMediaElementSource(v); const dest = ac.createMediaStreamDestination();
    srcNode.connect(dest); dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  } catch (e) { /* בלי סאונד אם הדפדפן לא מאפשר */ }
  const mime = pickMime(); const chunks = [];
  const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: VIDEO_BPS, audioBitsPerSecond: AUDIO_BPS });
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  let raf; const draw = () => { ctx.drawImage(v, 0, 0, c.width, c.height); onProgress && onProgress(Math.round((v.currentTime / v.duration) * 100)); raf = requestAnimationFrame(draw); };
  rec.start(1000); await v.play(); draw();
  await new Promise((r) => (v.onended = r));
  cancelAnimationFrame(raf); rec.stop(); await done; URL.revokeObjectURL(src);
  return new Blob(chunks, { type: (mime || 'video/mp4').split(';')[0] });
}

const MAX_UPLOAD = 300 * 1048576;
const TOO_BIG = 'הסרטון גדול מדי, מעל 300 מגה. צלם בתוך האפליקציה או קצר אותו בגלריה';
async function pickFile(file) {
  if (!file) return;
  stopCamera();
  if (window.MediaRecorder && HTMLCanvasElement.prototype.captureStream) {
    S.recBlob = file; S.recUrl = URL.createObjectURL(file); S.upload = 0; S.upMsg = 'מקטין את הסרטון... אל תסגור את המסך'; go('send');
    try {
      const small = await shrinkVideo(file, (p) => { S.upload = p; const el = document.querySelector('.bar i'); if (el) el.style.width = p + '%'; });
      S.upMsg = '';
      // בחלק מהטלפונים ההקטנה מחזירה קובץ ריק. אז שולחים את המקורי
      if (!small || small.size < 50000 || small.size >= file.size) { if (file.size > MAX_UPLOAD) { S.upload = null; toast(TOO_BIG); go('clips'); return; } setRecording(file); return; }
      setRecording(small);
    } catch (e) { S.upload = null; S.upMsg = ''; if (file.size > MAX_UPLOAD) { toast(TOO_BIG); go('clips'); } else { toast('לא הצלחתי להקטין, נשלח את המקורי'); setRecording(file); } }
    return;
  }
  if (file.size > MAX_UPLOAD) return toast(TOO_BIG);
  if (file.size < 20000) return toast('הקובץ ריק. בחר סרטון אחר');
  setRecording(file);
}

async function sendClip() {
  const cap = (document.getElementById('cap') || {}).value || '';
  S.upload = 0; S.upMsg = 'מעלה...'; render();
  try {
    const thumb = await makeThumb(S.recBlob);
    await S.be.uploadClip(S.recBlob, S.today, cap.trim(), (p) => { S.upload = p; const el = document.querySelector('.bar i'); if (el) el.style.width = p + '%'; }, thumb);
    S.upload = null; await loadClips(); toast('הסרטון נשלח. עכשיו אפשר לסמן שסיימת'); go('home');
  } catch (e) { S.upload = null; toast(e.message); render(); }
}

async function playClip(id) {
  let url;
  try { url = await S.be.clipUrl(id); } catch (e) { return toast(e.message); }
  if (!url) return toast('הסרטון כבר לא זמין');
  const o = document.createElement('div'); o.className = 'overlay';
  const t = S.thumbs[id];
  o.innerHTML = `<video src="${esc(url)}" ${t && t.kind === 'img' ? `poster="${esc(t.url)}"` : ''} preload="none" controls autoplay playsinline></video><button class="btn ghost" style="max-width:200px;margin-top:16px">סגור</button>`;
  o.querySelector('button').onclick = () => o.remove();
  document.body.appendChild(o);
}

// ---------- התראות ----------
function b64ToUint8(b64) { const p = '='.repeat((4 - (b64.length % 4)) % 4); const raw = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...raw].map((c) => c.charCodeAt(0))); }
// מחזיר טקסט שמסביר מה קרה. את בקשת ההרשאה חייבים לשלוח מיד בלחיצה, לפני כל המתנה, אחרת האייפון לא מציג את החלון.
function askPermissionNow() {
  if (!('Notification' in window)) return Promise.resolve('unsupported');
  if (Notification.permission !== 'default') return Promise.resolve(Notification.permission);
  return Notification.requestPermission();
}
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error('timeout')), ms))]);
async function finishPush(permPromise) {
  if (isIOS() && !isStandalone()) return 'באייפון ההתראות עובדות רק כשפותחים את האתגר מהסמל במסך הבית';
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return 'הטלפון הזה לא תומך בהתראות מהאתגר. באייפון צריך גרסה 16.4 ומעלה';
  const perm = await permPromise;
  if (perm === 'denied') return isIOS() ? 'ההתראות חסומות. פותחים הגדרות בטלפון, יורדים ל-365, נכנסים להתראות ומדליקים' : 'ההתראות חסומות. צריך לאפשר אותן בהגדרות של הדפדפן';
  if (perm !== 'granted') return 'לא אישרת התראות. אפשר לנסות שוב מההגדרות';
  let reg;
  try { reg = await withTimeout(navigator.serviceWorker.ready, 8000); } catch (e) { return 'ההתראות לא הצליחו להתחבר. סגור את האתגר לגמרי ופתח שוב'; }
  if (DEMO || !CFG.vapidPublicKey) { reg.showNotification('היום ' + S.today + ' שכיבות', { body: 'ככה תיראה התזכורת', icon: 'icons/icon-192.png' }); return 'ok'; }
  try {
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(CFG.vapidPublicKey) }));
    await S.be.savePush(sub);
  } catch (e) { return e.message && /שרת/.test(e.message) ? e.message : 'ההרשמה להתראות נכשלה. נסה שוב מההגדרות'; }
  return 'ok';
}
async function hasPushSub() {
  try { const reg = await withTimeout(navigator.serviceWorker.ready, 3000); return !!(await reg.pushManager.getSubscription()); } catch (e) { return false; }
}

// ---------- אירועים ----------
$app.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (S.busy) return;
  const run = async (f) => { S.busy = true; try { await f(); } catch (err) { toast(err.message || 'משהו השתבש'); } finally { S.busy = false; } };
  switch (a) {
    case 'ob-join': S.ob.mode = 'join'; go('profile'); break;
    case 'ob-create': S.ob.mode = 'create'; go('profile'); break;
    case 'ob-havecode': S.ob.mode = 'join'; S.ob.codeFromLink = false; go('profile'); break;
    case 'ob-recover': go('recover'); break;
    case 'ob-back': go(S.data ? 'settings' : 'welcome'); break;
    case 'color': e.preventDefault(); S.ob.color = +el.dataset.i; document.querySelectorAll('.colors button').forEach((b, i) => b.classList.toggle('on', i === S.ob.color)); break;
    case 'os': S.ob.os = el.dataset.os; render(); break;
    case 'ob-remind': go('remind'); break;
    case 'time': S.ob.time = el.dataset.t; render(); break;
    case 'remind-on': {
      const permP = askPermissionNow(); // חייב לקרות מיד בלחיצה
      await run(async () => {
        const t = S.ob.time || '19:00';
        await S.be.setReminder(t);
        const res = await finishPush(permP);
        toast(res === 'ok' ? 'התזכורת מופעלת כל יום ב-' + t : 'השעה נשמרה. ' + res);
        await refresh(); go('home');
      });
      break;
    }
    case 'push-on': {
      const permP = askPermissionNow();
      await run(async () => { const res = await finishPush(permP); toast(res === 'ok' ? 'ההתראות פועלות' : res); render(); });
      break;
    }
    case 'remind-off': await run(async () => { await S.be.setReminder(null); await refresh(); go('home'); }); break;
    case 'checkin': await run(async () => {
      const { mine } = compute();
      if (!mine.st.doneToday && !hasClipToday()) { toast('קודם שולחים סרטון של היום'); return; }
      if (mine.st.doneToday) { if (!confirm('לבטל את הסימון של היום?')) return; await S.be.undo(S.today); }
      else await S.be.checkin(S.today, mine.st.targetToday);
      await refresh();
      if (!mine.st.doneToday) toast('יפה! ' + mine.st.targetToday + ' בפנים');
    }); break;
    case 'sort': S.sort = el.dataset.k; render(); break;
    case 'sum': S.sumMode = el.dataset.m; render(); break;
    case 'settings': go('settings'); hasPushSub().then((v) => { S.pushOn = v; if (S.route === 'settings') render(); }); break;
    case 'edit-remind': { const { mine } = compute(); S.ob.time = mine.remind_time ? String(mine.remind_time).slice(0, 5) : '19:00'; go('remindEdit'); break; }
    case 'invite': {
      const url = location.origin + location.pathname + '?g=' + encodeURIComponent(S.data.group.code);
      const text = 'בוא לאתגר 365 שכיבות! ' + url;
      if (navigator.share) navigator.share({ title: 'אתגר 365', text: 'בוא לאתגר 365 שכיבות!', url }).catch(() => {});
      else { await navigator.clipboard.writeText(text).catch(() => {}); toast('הקישור הועתק. תדביק בקבוצה'); }
      break;
    }
    case 'kick': if (confirm('להוציא את ' + el.dataset.name + ' מהקבוצה?')) await run(async () => { await S.be.removeMember(el.dataset.id); await refresh(); }); break;
    case 'reset-demo': await S.be.leave(); location.href = location.pathname; break;
    case 'record': e.preventDefault(); S.route = 'record'; render(); openCamera(); break;
    case 'cam-close': stopCamera(); go('clips'); break;
    case 'rec': toggleRec(); break;
    case 'send-back': go('clips'); break;
    case 'send': await run(sendClip); break;
    case 'play': playClip(el.dataset.id); break;
    case 'react': await run(async () => {
      const c = S.clips.find((x) => x.id === el.dataset.id); const k = el.dataset.k;
      const on = !c.reactions.some((r) => r.kind === k && r.member_id === S.data.me);
      await S.be.react(c.id, k, on); await loadClips(); render();
    }); break;
  }
});
$app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.act === 'pick') pickFile(el.files[0]);
  if (el.dataset.act === 'timeinput') { S.ob.time = el.value; document.querySelectorAll('.times button').forEach((b) => b.classList.toggle('on', b.dataset.t === el.value)); }
});
$app.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const name = String(f.get('name') || '').trim(); const pin = String(f.get('pin') || '').trim();
  if (!/^\d{4}$/.test(pin)) return toast('קוד שחזור צריך להיות 4 ספרות');
  S.busy = true;
  try {
    if (e.target.dataset.form === 'recover') {
      await S.be.recover(String(f.get('code')).trim(), name, pin);
      S.data = await S.be.load(); go('home'); return;
    }
    const color = COLORS[S.ob.color || 0][0];
    if (S.ob.mode === 'create') await S.be.createGroup(String(f.get('gname') || ''), name, color, pin);
    else await S.be.joinGroup(String(f.get('code') || S.ob.code || '').trim(), name, color, pin);
    S.data = await S.be.load();
    go(isStandalone() ? 'remind' : 'install');
  } catch (err) { toast(err.message || 'משהו השתבש'); } finally { S.busy = false; }
});

// ---------- התחלה ----------
async function start() {
  const { year, day } = israelDayOfYear();
  S.year = CFG.year || 2027;
  const realDay = year === S.year ? day : (year < S.year ? 1 : 365);
  S.be = await makeBackend(realDay);
  S.today = S.be.today;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  const code = new URLSearchParams(location.search).get('g');
  if (code) { S.ob.code = code.toUpperCase(); S.ob.codeFromLink = true; S.ob.mode = 'join'; }
  const sess = await S.be.session();
  if (sess) {
    S.data = await S.be.load();
    const r = location.hash.slice(1);
    S.route = ['group', 'clips', 'year', 'badges'].includes(r) ? r : 'home';
    await loadClips();
    render();
    return;
  }
  if (S.ob.code) S.ob.preview = await S.be.preview(S.ob.code).catch(() => null);
  S.route = 'welcome'; render();
}
window.addEventListener('hashchange', async () => { if (location.hash === '#clips' && S.be && S.data) { await loadClips(); render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.data && !['record', 'send'].includes(S.route)) refresh().catch(() => {}); });
start().catch((e) => { $app.innerHTML = `<div class="screen full"><h1>משהו השתבש</h1><p class="muted">${esc(e.message)}</p><button class="btn" onclick="location.reload()">נסה שוב</button></div>`; });
