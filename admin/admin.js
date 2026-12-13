/* Zenvo Academy - Admin Console (v3). Loaded as an ES module from /admin/index.html.
   Security model: every read/write is checked again by firestore.rules, so hiding buttons here is only for convenience. */
const CFG0 = window.ZV_CONFIG, firebaseConfig = CFG0.firebase;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Firebase loading (tries each SDK version) ---------- */
async function loadFirebase(names) {
  let last;
  if (CFG0.appCheckSiteKey) names = [...names, 'app-check'];
  for (const v of CFG0.sdkVersions) {
    try { const mods = await Promise.all(names.map(n => import(`https://www.gstatic.com/firebasejs/${v}/firebase-${n}.js`))); return Object.assign({}, ...mods); }
    catch (e) { last = e; }
  }
  throw last;
}
function startApp(M, name) {
  const app = name ? M.initializeApp(firebaseConfig, name) : M.initializeApp(firebaseConfig);
  if (CFG0.appCheckSiteKey && M.initializeAppCheck) { try { M.initializeAppCheck(app, { provider: new M.ReCaptchaV3Provider(CFG0.appCheckSiteKey), isTokenAutoRefreshEnabled: true }); } catch (e) {} }
  return app;
}

const ST = ['new', 'contacted', 'confirmed', 'completed', 'cancelled'], LB = { new: 'New', contacted: 'Contacted', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' };
const pad = n => String(n).padStart(2, '0'), ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const nice = s => { const p = String(s || '').split('-'); return p.length == 3 ? new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : (s || '-') };
const ago = d => { const m = Math.round((Date.now() - d) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) };
const digits = s => String(s || '').replace(/\D/g, '');
let rows = [], filt = 'all', qs = '', unsub = null, loaded = false, seen = new Set, cur = null, lockY = 0, delT = 0, tt = 0;
function toast(t, ms) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms || 2800) }
function count(el, to) { const st = performance.now(); (function f(t) { const p = Math.min((t - st) / 900, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f) })(st) }

const REDUCE = matchMedia('(prefers-reduced-motion:reduce)').matches;
let M;
try { M = await loadFirebase(['app', 'auth', 'firestore']) }
catch (x) { $('#lm').textContent = 'Could not load Firebase. Open this page from your website (https), not by double-clicking the file.'; throw x }
const A = M, F = M, app = startApp(M), auth = A.getAuth(app);
const db = F.initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
try { await A.setPersistence(auth, A.browserSessionPersistence) } catch (e) {}   // sign-in ends when the tab is closed

let CFG, SY = [], FC = [], FE = [], ME = null, STAFF = [], stUn = null, meUn = null, armT = 0;
const DEF = {
  hero: { tag: 'LEARN · CREATE · GROW', q: 'Ready to create your first AI video?', pre: 'Join the AI ', words: ['Video', 'Image', 'Song', 'Movie', 'Avatar', 'Ad'], post: ' Creation Master Course', lead: 'Become an AI creator, not just a viewer. Images, avatars, ads, songs, voiceovers and movies — all in Tamil.', video: 'intro.mp4', cap: 'Watch the course intro · 57 sec' },
  courses: { video: { price: 499, mrp: 10999 }, live: { price: 3999, mrp: 16999 } },
  syllabus: [{"t": "Foundations", "items": ["Introduction & Welcome", "Basic Fundamentals Of Prompting", "Free AI Tools To Make AI Videos"]}, {"t": "Images, Avatars & Slides", "items": ["How To Create AI Images?", "Canva AI Complete Tutorial", "How To Create AI Avatars?", "How To Make PPT With AI?"]}, {"t": "Video Creation", "items": ["How To Convert AI Image To Video?", "How To Create AI Videos?", "How To Create AI Cinematic Videos?", "How To Create AI Story Videos?"]}, {"t": "Voiceover & Songs", "items": ["How To Create AI Voiceover?", "G Studio AI Voiceover Making Tutorial", "How To Create AI Songs In Suno AI?", "How To Create AI Songs In Gemini?"]}, {"t": "Creative & Viral Videos", "items": ["How To Create AI S-Drama Videos?", "How To Create AI Sheru Bhai Videos?", "How To Create AI God Speak Videos?", "Death Person Alive By AI Videos", "How To Create AI Rhymes Videos?", "How To Create AI Devotional Songs?", "How To Create AI Funny Videos?"]}, {"t": "Ads & Business Videos", "items": ["How To Create AI Neem Soap Ads?", "How To Create AI CCTV Ads?", "How To Create AI Supermarket Ads?", "How To Create AI Saree Ads?", "How To Create AI Motion Graphics?", "How To Edit AI Business Ads?"]}, {"t": "Editing & Movies", "items": ["How To Edit All Types Of AI Videos?", "How To Create AI Movies?"]}],
  form: { title: 'Book your free consultation', sub: 'Choose a day and time. Our team will message you on WhatsApp.', perks: ['No payment', 'You pick the time', 'WhatsApp chat'], courses: [{ t: 'AI Video Creation', s: 'Pre-recorded · ₹499' }, { t: 'AI Video Creation Live', s: '1-to-1 · ₹3,999' }], extra: [], s: 10, e: 20, st: 30, d: 8, ok: 'Thank you, {name}! Our team will contact you on WhatsApp at your selected time (IST).' }
};
const clone = o => JSON.parse(JSON.stringify(o));
const val = id => document.getElementById(id).value;
const csv = s => String(s).split(',').map(x => x.trim()).filter(Boolean);
const fld = (l, id, v = '', x = '') => `<label class="cs-f">${l}<input class="fi" id="${id}" value="${esc(v)}" ${x}></label>`;
const area = (l, id, v = '') => `<label class="cs-f">${l}<textarea class="fi" id="${id}" rows="3">${esc(v)}</textarea></label>`;
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const AM = { 'auth/invalid-credential': 'Wrong email or password.', 'auth/wrong-password': 'Wrong email or password.', 'auth/user-not-found': 'Wrong email or password.', 'auth/invalid-email': 'Enter a valid email address.', 'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.', 'auth/network-request-failed': 'Network problem. Check your internet.', 'auth/user-disabled': 'This account is disabled.' };
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/i.test(u);

async function loadCfg() {
  CFG = clone(DEF);
  try { const s = await F.getDoc(F.doc(db, 'site', 'content')); if (s.exists()) { const d = s.data(); for (const k of ['hero', 'courses', 'form']) if (d[k]) CFG[k] = Object.assign({}, CFG[k], d[k]); if (Array.isArray(d.syllabus) && d.syllabus.length) CFG.syllabus = d.syllabus } } catch (x) { }
  SY = clone(CFG.syllabus); FC = clone(CFG.form.courses); FE = clone(CFG.form.extra || [])
}
async function saveCfg(part, value, btn) {
  if (!ME || ME.role !== 'admin') { toast('Only Admins can change website content'); return }
  const lab = btn.textContent; btn.disabled = true; btn.textContent = 'Saving…';
  try {
    const ref = F.doc(db, 'site', 'content');
    await F.setDoc(ref, { [part]: value, updatedAt: F.serverTimestamp(), updatedBy: ME.email }, { merge: true });
    const back = await F.getDocFromServer(ref);   // read it back from the server to be sure it is really stored
    if (!back.exists() || !back.data()[part]) { const er = new Error('verify'); er.code = 'verify-failed'; throw er }
    CFG[part] = value; toast('Saved · live on website ✓')
  } catch (x) {
    console.error('[Zenvo admin] save failed', x);
    toast(x.code === 'permission-denied' ? 'Permission denied. Publish the latest firestore.rules in Firebase, then try again.' : 'Save failed (' + (x.code || 'error') + '). Check your internet and try again.', 6000)
  }
  btn.disabled = false; btn.textContent = lab
}

window.rv = (root = document) => { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .05 }); root.querySelectorAll('.rv:not(.in)').forEach(e => io.observe(e)) };

/* ---------- navigation ---------- */
const TB = [['leads', '📞', 'Consultation Applications', 'Leads', 0], ['hero', '🎬', 'Hero & Video', 'Hero', 1], ['courses', '🎓', 'Courses, Prices & Syllabus', 'Courses', 1], ['form', '📝', 'Consultation Form', 'Form', 1], ['team', '👥', 'Team · Admins & Managers', 'Team', 1]];
function go(t) { $$('.pane').forEach(p => p.hidden = p.id !== 'p-' + t); $$('.nv[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === t)); $('#pt').textContent = TB.find(x => x[0] === t)[2]; scrollTo(0, 0) }
$('#nvs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) go(b.dataset.t) });
$('#out').onclick = $('#out2').onclick = () => A.signOut(auth);
$('#noout').onclick = () => A.signOut(auth);

/* ---------- loading overlay (shown from sign-in until the dashboard is ready) ---------- */
const ld = $('#ld'), ldt = $('#ldt'); let ldAt = 0, ldF = 0;
function showLd(t) { ldt.textContent = t; ld.hidden = false; void ld.offsetWidth; ld.classList.add('show'); ldAt = Date.now(); clearTimeout(ldF); ldF = setTimeout(() => hideLd(true), 20000) }
async function hideLd(fast) {
  if (!ld.classList.contains('show')) return;
  if (!fast && !REDUCE) { const w = 1000 - (Date.now() - ldAt); if (w > 0) await new Promise(r => setTimeout(r, w)) }
  clearTimeout(ldF); ld.classList.remove('show'); setTimeout(() => { if (!ld.classList.contains('show')) ld.hidden = true }, 450)
}

/* ---------- sign in (with lock-out after repeated failures) ---------- */
const LK = 'zv_lk';
const lockInfo = () => { try { return JSON.parse(localStorage.getItem(LK)) || { n: 0, until: 0 } } catch (e) { return { n: 0, until: 0 } } };
const setLock = o => { try { localStorage.setItem(LK, JSON.stringify(o)) } catch (e) { } };
$('#pwt').onclick = () => { const p = $('#pw'), s = p.type === 'password'; p.type = s ? 'text' : 'password'; $('#pwt').textContent = s ? 'Hide' : 'Show' };
function shake() { const c = $('#lcard'); c.classList.remove('sh'); void c.offsetWidth; c.classList.add('sh') }
$('#lf').addEventListener('submit', async e => {
  e.preventDefault(); const m = $('#lm'), b = $('#lb'); m.className = 'msg'; m.textContent = '';
  const em = $('#em').value.trim(), pw = $('#pw').value;
  if (!em || !pw) { m.textContent = 'Enter your email and password.'; return }
  const L = lockInfo();
  if (L.until > Date.now()) { m.textContent = 'Too many wrong attempts. Try again in ' + Math.ceil((L.until - Date.now()) / 60000) + ' min.'; shake(); return }
  b.disabled = true; b.textContent = 'Signing in…'; showLd('Signing you in…');
  try { await A.signInWithEmailAndPassword(auth, em, pw); setLock({ n: 0, until: 0 }) }
  catch (x) {
    const n = (L.n || 0) + 1; setLock(n >= 5 ? { n: 0, until: Date.now() + 5 * 60000 } : { n, until: 0 });
    m.textContent = n >= 5 ? 'Too many wrong attempts. Locked for 5 minutes.' : (AM[x.code] || 'Could not sign in. Please try again.'); shake(); hideLd(true); b.disabled = false; b.textContent = 'Sign in'
  }
});
$('#fp').onclick = async () => {
  const m = $('#lm'), em = $('#em').value.trim(); m.className = 'msg';
  if (!/^\S+@\S+\.\S+$/.test(em)) { m.textContent = 'Type your email above first, then tap “Forgot password?”.'; return }
  try { await A.sendPasswordResetEmail(auth, em) } catch (x) { if (x.code === 'auth/too-many-requests' || x.code === 'auth/network-request-failed') { m.textContent = AM[x.code]; return } }
  m.className = 'msg ok'; m.textContent = 'If this email has an account, a password reset link has been sent. Check your inbox and spam folder.'
};
$('#login').addEventListener('pointermove', e => { if (REDUCE) return; const h = e.currentTarget, r = h.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; h.style.setProperty('--mx', x * 100 + '%'); h.style.setProperty('--my', y * 100 + '%') });

/* ---------- idle sign-out (30 min) ---------- */
let idleT = 0;
const IDLE = 30 * 60 * 1000;
function bump() { clearTimeout(idleT); if (auth.currentUser) idleT = setTimeout(() => { A.signOut(auth) }, IDLE) }
['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(ev => addEventListener(ev, bump, { passive: true }));

/* ---------- auth state ---------- */
function showNoAccess(u) {
  $('#login').hidden = false; $('#app').hidden = true;
  $('#lf').hidden = true; $('#lcard .tl').hidden = true; $('#lcard h1').hidden = true; $('#lcard .lead').hidden = true; $('#noacc').hidden = false; $('#uid').textContent = u.uid;
}
function showSignIn() {
  $('#lf').hidden = false; $('#lcard .tl').hidden = false; $('#lcard h1').hidden = false; $('#lcard .lead').hidden = false; $('#noacc').hidden = true;
}
$('#cpuid').onclick = async () => { try { await navigator.clipboard.writeText($('#uid').textContent); toast('ID copied') } catch (e) { toast('Select and copy the ID manually') } };

async function onAuth(u) {
  if (unsub) { unsub(); unsub = null } if (stUn) { stUn(); stUn = null } if (meUn) { meUn(); meUn = null }
  clearTimeout(idleT);
  if (!u) { ME = null; $('#nvs').innerHTML = ''; showSignIn(); $('#login').hidden = false; $('#app').hidden = true; hideLd(true); return }
  if (!ld.classList.contains('show')) showLd('Loading your dashboard…'); else ldt.textContent = 'Verifying your account…';
  let role = null, name = '';
  try { const s = await F.getDoc(F.doc(db, 'staff', u.uid)); if (s.exists()) { role = s.data().role; name = s.data().name || '' } } catch (x) { }
  if (!role) {   // first-time owner: only succeeds if this UID is the owner UID written in firestore.rules
    try { await F.setDoc(F.doc(db, 'staff', u.uid), { email: (u.email || '').toLowerCase(), name: 'Owner', role: 'admin', createdAt: F.serverTimestamp() }); role = 'admin'; name = 'Owner' } catch (x) { }
  }
  if (!role) { showNoAccess(u); hideLd(); return }
  ldt.textContent = 'Loading your dashboard…';
  ME = { uid: u.uid, email: u.email, role, name }; const adm = role === 'admin';
  $('#nvs').innerHTML = TB.filter(t => adm || !t[4]).map(t => `<button class="nv" type="button" data-t="${t[0]}"><span>${t[1]}</span><em class="lg">${t[2].split(' · ')[0].replace('Consultation Applications', 'Applications')}</em><em class="sh">${t[3]}</em></button>`).join('');
  $('#me').innerHTML = `<b>${esc(name || u.email)}</b><br>${esc(u.email)}<br><span class="rl">${adm ? 'Admin' : 'Manager'}</span>`;
  $('#who').textContent = 'Live · ' + u.email;
  bump(); const lp = startLeads(u);
  if (adm) { await loadCfg(); rHero(); rCourses(); rForm(); startTeam() }
  go('leads');
  await Promise.race([lp, new Promise(r => setTimeout(r, 4000))]);   // wait for the first data so the panel opens fully loaded
  ldt.textContent = 'Opening dashboard…';
  showSignIn(); $('#pw').value = ''; $('#lb').disabled = false; $('#lb').textContent = 'Sign in';
  $('#login').hidden = true; $('#app').hidden = false; $('#app').classList.remove('appin'); void $('#app').offsetWidth; $('#app').classList.add('appin');
  // keep checking that this account still has access: removed or changed by an Admin -> acts at once
  meUn = F.onSnapshot(F.doc(db, 'staff', u.uid), s => {
    if (!s.exists()) { toast('Your access was removed.', 5000); A.signOut(auth); return }
    if (ME && s.data().role !== ME.role && auth.currentUser) onAuth(auth.currentUser)
  }, () => { });
  await hideLd();
}

function startLeads(u) {
  rows = []; loaded = false; seen = new Set;
  return new Promise(res => { unsub = F.onSnapshot(F.query(F.collection(db, 'consultations'), F.orderBy('createdAt', 'desc')), { includeMetadataChanges: true }, snap => {
    $('#who').textContent = (snap.metadata.fromCache ? '⚠ Offline (cached) · ' : 'Live · ') + u.email;
    rows = snap.docs.map(d => { const x = d.data(); return { id: d.id, ...x, at: x.createdAt && x.createdAt.toDate ? x.createdAt.toDate() : new Date() } });
    const fresh = new Set(rows.filter(r => loaded && !seen.has(r.id)).map(r => r.id)); rows.forEach(r => seen.add(r.id));
    if (fresh.size) toast('🔔 New consultation: ' + rows.find(r => fresh.has(r.id)).name);
    render(fresh, !loaded); loaded = true; res()
  }, err => { res(); $('#list').innerHTML = '<div class="card deny"><h3>Could not load requests</h3><p>' + esc(err.code || err.message) + ' — publish the latest firestore.rules in Firebase, then refresh.</p></div>' }) })
}

/* ---------- Hero & video ---------- */
function pv() {
  const u = val('h-video').trim(), el = $('#h-pv'), y = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  el.innerHTML = !u ? '' : y ? `<iframe src="https://www.youtube.com/embed/${y[1]}" allowfullscreen referrerpolicy="no-referrer"></iframe>` : (safeUrl(u) ? `<video src="${esc(u)}" controls preload="metadata" playsinline></video>` : '')
}
function rHero() {
  const h = CFG.hero;
  $('#p-hero').innerHTML = `<div class="ed"><div class="card"><h3>Hero text</h3>
 <div class="g2">${fld('Top tag', 'h-tag', h.tag, 'maxlength="60"')}${fld('Question line', 'h-q', h.q, 'maxlength="100"')}</div>
 <div class="g2">${fld('Heading · before rotating word', 'h-pre', h.pre, 'maxlength="60"')}${fld('Heading · after rotating word', 'h-post', h.post, 'maxlength="60"')}</div>
 ${fld('Rotating words (comma separated)', 'h-words', h.words.join(', '), 'maxlength="200"')}${area('Description under heading', 'h-lead', h.lead)}</div>
 <div class="card"><h3>Hero video</h3>${fld('Video URL · direct https .mp4 / .webm link or a YouTube link', 'h-video', h.video, 'placeholder="https://…/video.mp4" maxlength="300"')}${fld('Caption on the video', 'h-cap', h.cap, 'maxlength="100"')}
 <div class="vpv" id="h-pv"></div><p class="hint">Tip: leave “intro.mp4” to keep the video that is uploaded with the website.</p></div>
 <button class="btn g" id="h-sv" type="button">Save hero section</button></div>`; pv()
}

/* ---------- Courses + syllabus ---------- */
const PN = { video: 'AI Video Creation Master Course · Pre-recorded', live: 'AI Video Creation · Live 1-to-1 Class' };
const calc = k => { const p = +val('c-' + k + '-p'), m = +val('c-' + k + '-m'); $('#c-' + k + '-x').textContent = p > 0 && m >= p ? `→ ${Math.round((1 - p / m) * 100)}% OFF · you save ${inr(m - p)}` : 'Original price must be ≥ offer price' };
function rCourses() {
  const K = CFG.courses;
  $('#p-courses').innerHTML = `<div class="ed">${Object.keys(PN).map(k => `<div class="card"><h3>${PN[k]}</h3><div class="g2">${fld('Offer price (₹)', 'c-' + k + '-p', K[k].price, 'type="number" min="1" max="500000" inputmode="numeric"')}${fld('Original price (₹, striked)', 'c-' + k + '-m', K[k].mrp, 'type="number" min="1" max="1000000" inputmode="numeric"')}</div><p class="hint" id="c-${k}-x"></p></div>`).join('')}
 <p class="hint">The offer price is also the amount charged in the Razorpay checkout. Price text inside FAQs, blog pages and the consultation-form course labels is not changed automatically.</p>
 <button class="btn g" id="c-sv" type="button">Save prices</button>
 <div class="card"><h3>Syllabus <small id="sc"></small></h3><div id="sy"></div></div><button class="btn g" id="sy-sv" type="button">Save syllabus</button></div>`;
  Object.keys(PN).forEach(calc); rSy()
}
function rSy() {
  $('#sy').innerHTML = SY.map((m, i) => `<div class="mod"><div class="rw"><input class="fi" data-m="${i}" value="${esc(m.t)}" placeholder="Module name" aria-label="Module name" maxlength="60"><button class="mi" type="button" data-a="mu${i}" title="Move up">↑</button><button class="mi" type="button" data-a="md${i}" title="Move down">↓</button><button class="mi" type="button" data-a="mx${i}" title="Delete module">✕</button></div>${m.items.map((t, j) => `<div class="rw"><b class="no">${j + 1}</b><input class="fi" data-i="${i}.${j}" value="${esc(t)}" placeholder="Lesson title" maxlength="120"><button class="mi" type="button" data-a="tu${i}.${j}">↑</button><button class="mi" type="button" data-a="td${i}.${j}">↓</button><button class="mi" type="button" data-a="tx${i}.${j}">✕</button></div>`).join('')}<button class="btn b-sm" type="button" data-a="ta${i}">+ Add lesson</button></div>`).join('') + '<button class="btn b-sm" type="button" data-a="ma">+ Add module</button>';
  $('#sc').textContent = '· ' + SY.reduce((a, m) => a + m.items.length, 0) + ' lessons in ' + SY.length + ' modules'
}
const mv = (arr, x, d) => { const y = x + d; if (y < 0 || y >= arr.length) return;[arr[x], arr[y]] = [arr[y], arr[x]] };

/* ---------- Consultation form editor ---------- */
function rForm() {
  const f = CFG.form;
  $('#p-form').innerHTML = `<div class="ed"><div class="card"><h3>Form text</h3>${fld('Title', 'f-t', f.title, 'maxlength="80"')}${area('Subtitle', 'f-s', f.sub)}${fld('Perk chips (comma separated)', 'f-pk', f.perks.join(', '), 'maxlength="200"')}${area('Success message · {name} = visitor’s first name', 'f-ok', f.ok)}</div>
 <div class="card"><h3>Course options</h3><div id="fc"></div><button class="btn b-sm" type="button" data-fa="c+">+ Add course</button></div>
 <div class="card"><h3>Extra questions <small>· name, WhatsApp, course, day &amp; time are always asked</small></h3><div id="fe"></div><button class="btn b-sm" type="button" data-fa="e+">+ Add question</button></div>
 <div class="card"><h3>Day &amp; time slots</h3><div class="g2">${fld('First slot hour (0-23)', 'f-s0', f.s, 'type="number" min="0" max="23"')}${fld('Last slot hour (0-23)', 'f-e0', f.e, 'type="number" min="0" max="23"')}</div><div class="g2">${fld('Gap between slots (minutes)', 'f-st', f.st, 'type="number" min="10" max="120"')}${fld('Days shown', 'f-d', f.d, 'type="number" min="1" max="30"')}</div></div>
 <button class="btn g" id="f-sv" type="button">Save form</button></div>`; rFc(); rFe()
}
function rFc() { $('#fc').innerHTML = FC.map((c, i) => `<div class="rw"><input class="fi" data-fc="${i}.t" value="${esc(c.t)}" placeholder="Course name" maxlength="60"><input class="fi" data-fc="${i}.s" value="${esc(c.s)}" placeholder="e.g. 1-to-1 · ₹3,999" maxlength="60"><button class="mi" type="button" data-fa="cx${i}">✕</button></div>`).join('') }
function rFe() { $('#fe').innerHTML = FE.map((x, i) => `<div class="rw"><input class="fi" data-fe="${i}.l" value="${esc(x.l)}" placeholder="Question e.g. Your age" maxlength="40"><select class="fi" data-fe="${i}.ty" style="flex:0 0 130px"><option value="text"${x.ty === 'text' ? ' selected' : ''}>Text</option><option value="select"${x.ty === 'select' ? ' selected' : ''}>Dropdown</option></select><input class="fi" data-fe="${i}.o" value="${esc(x.o || '')}" placeholder="Dropdown options: a, b, c" maxlength="200"><label class="chk"><input type="checkbox" data-fe="${i}.r"${x.r ? ' checked' : ''}>Required</label><button class="mi" type="button" data-fa="ex${i}">✕</button></div>`).join('') || '<p class="hint">No extra questions yet.</p>' }

/* ---------- Team (add / remove admins & managers) ---------- */
function startTeam() { stUn = F.onSnapshot(F.collection(db, 'staff'), s => { STAFF = s.docs.map(d => ({ uid: d.id, ...d.data() })); rTeam() }, () => { }) }
function rTeam() {
  if (!$('#t-add')) {
    $('#p-team').innerHTML = `<div class="ed"><div class="card"><h3>Add team member</h3><p class="lead" style="margin:0">Creates their login and gives access. Share the password privately (WhatsApp / in person) and ask them to change it using “Forgot password”.</p><div class="g2">${fld('Name', 't-n', '', 'autocomplete="off" maxlength="60"')}${fld('Email', 't-e', '', 'type="email" autocomplete="off" maxlength="120"')}</div><div class="g2">${fld('Password (min 10 characters)', 't-p', '', 'autocomplete="new-password" maxlength="128"')}<label class="cs-f">Role<select class="fi" id="t-r"><option value="manager">Manager · consultation requests only</option><option value="admin">Admin · full access</option></select></label></div><p class="msg" id="t-m" role="alert"></p><button class="btn g" id="t-add" type="button">Add member</button></div><div id="tl"></div></div>`
  }
  $('#tl').innerHTML = STAFF.sort((a, b) => (a.email || '').localeCompare(b.email || '')).map(m => {
    const me = m.uid === ME.uid;
    return `<div class="card lc mem"><div class="who"><span class="av">${esc((m.name || m.email || '?')[0].toUpperCase())}</span><div style="min-width:0"><b>${esc(m.name || '—')}${me ? ' (you)' : ''}</b><br><small style="color:var(--mut);overflow-wrap:anywhere">${esc(m.email)}</small></div></div>
  <select class="sel fi" data-role="${esc(m.uid)}" aria-label="Role"${me ? ' disabled' : ''}><option value="admin"${m.role === 'admin' ? ' selected' : ''}>Admin</option><option value="manager"${m.role === 'manager' ? ' selected' : ''}>Manager</option></select>
  <button class="btn b-sm" type="button" data-rs="${esc(m.email)}">Reset password</button>${me ? '' : `<button class="btn b-sm dg" type="button" data-rm="${esc(m.uid)}">Remove</button>`}</div>`
  }).join('')
}
async function addMember(b) {
  const m = $('#t-m'), name = val('t-n').trim(), em = val('t-e').trim(), pw = val('t-p'), role = val('t-r'); m.className = 'msg'; m.textContent = '';
  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(em) || pw.length < 10) { m.textContent = 'Enter a name, a valid email and a password of 10+ characters.'; return }
  if (!['admin', 'manager'].includes(role)) return;
  b.disabled = true; b.textContent = 'Adding…'; let sec; const by = ME.email;
  try {
    sec = M.initializeApp(firebaseConfig, 'sec' + Date.now()); const sa = A.getAuth(sec), c = await A.createUserWithEmailAndPassword(sa, em, pw); await A.signOut(sa);
    await F.setDoc(F.doc(db, 'staff', c.user.uid), { email: em.toLowerCase(), name, role, addedBy: by, createdAt: F.serverTimestamp() });
    toast('Added ' + name + ' as ' + role); ['t-n', 't-e', 't-p'].forEach(i => document.getElementById(i).value = '')
  } catch (x) { m.textContent = x.code === 'auth/email-already-in-use' ? 'This email already has a login. Delete that user in Firebase Authentication first, or use another email.' : x.code === 'auth/weak-password' ? 'Password is too weak.' : x.code === 'permission-denied' ? 'No permission. Publish the latest firestore.rules.' : 'Could not add member.' }
  try { sec && M.deleteApp && M.deleteApp(sec) } catch (x) { } b.disabled = false; b.textContent = 'Add member'
}

/* ---------- events ---------- */
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.m !== undefined) SY[+d.m].t = t.value;
  else if (d.i) { const [a, b] = d.i.split('.'); SY[+a].items[+b] = t.value }
  else if (d.fc) { const [a, k] = d.fc.split('.'); FC[+a][k] = t.value }
  else if (d.fe) { const [a, k] = d.fe.split('.'); FE[+a][k] = k === 'r' ? t.checked : t.value }
  else if (t.id === 'h-video') pv();
  else if (/^c-(video|live)-[pm]$/.test(t.id)) calc(t.id.split('-')[1])
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.role && ME && ME.role === 'admin') { try { await F.updateDoc(F.doc(db, 'staff', t.dataset.role), { role: t.value }); toast('Role updated') } catch (x) { toast('Could not change role') } }
});
document.addEventListener('click', async e => {
  const t = e.target, b = t.closest('button'); if (!b) return; const d = b.dataset;
  if (d.a && b.closest('#sy')) {
    const a = d.a, k = a.slice(0, 2), p = a.slice(2).split('.').map(Number), i = p[0], j = p[1];
    if (a === 'ma') SY.push({ t: 'New module', items: ['New lesson'] });
    else if (k === 'mu') mv(SY, i, -1); else if (k === 'md') mv(SY, i, 1); else if (k === 'mx') { if (SY.length > 1) SY.splice(i, 1); else toast('Keep at least one module') }
    else if (k === 'ta') SY[i].items.push('New lesson'); else if (k === 'tu') mv(SY[i].items, j, -1); else if (k === 'td') mv(SY[i].items, j, 1); else if (k === 'tx') SY[i].items.splice(j, 1);
    rSy(); return
  }
  if (d.fa) { const a = d.fa; if (a === 'c+') FC.push({ t: '', s: '' }); else if (a === 'e+') FE.push({ l: '', ty: 'text', o: '', r: false }); else if (a.startsWith('cx')) { if (FC.length > 1) FC.splice(+a.slice(2), 1); else toast('Keep at least one course') } else FE.splice(+a.slice(2), 1); rFc(); rFe(); return }
  if (d.rs) { try { await A.sendPasswordResetEmail(auth, d.rs); toast('Reset email sent to ' + d.rs) } catch (x) { toast('Could not send reset email') } return }
  if (d.rm) {
    if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'Tap again to confirm'; clearTimeout(armT); armT = setTimeout(() => { b.dataset.arm = ''; b.textContent = 'Remove' }, 3500); return }
    try { await F.deleteDoc(F.doc(db, 'staff', d.rm)); toast('Access removed') } catch (x) { toast('Could not remove') } return
  }
  if (b.id === 't-add') return addMember(b);
  if (b.id === 'h-sv') {
    const words = csv(val('h-words')), vid = val('h-video').trim();
    if (!words.length || !vid) { toast('Add rotating words and a video URL'); return }
    if (vid !== 'intro.mp4' && !safeUrl(vid)) { toast('Video link must start with https://'); return }
    const pre = val('h-pre').trimEnd(), post = val('h-post').trimStart();
    return saveCfg('hero', { tag: val('h-tag').trim(), q: val('h-q').trim(), pre: pre ? pre + ' ' : '', words, post: post ? ' ' + post : '', lead: val('h-lead').trim(), video: vid, cap: val('h-cap').trim() }, b)
  }
  if (b.id === 'c-sv') { const o = {}; for (const k of Object.keys(PN)) { const p = Math.round(+val('c-' + k + '-p')), m = Math.round(+val('c-' + k + '-m')); if (!(p > 0 && m >= p)) { toast('Check ' + PN[k] + ': original price must be ≥ offer price'); return } o[k] = { price: p, mrp: m } } return saveCfg('courses', o, b) }
  if (b.id === 'sy-sv') { const out = [], seen2 = new Set; for (const m of SY) { const t = m.t.trim(), items = m.items.map(x => x.trim()).filter(Boolean); if (!t || !items.length || seen2.has(t)) { toast('Each module needs a unique name and at least one lesson'); return } seen2.add(t); out.push({ t, items }) } SY = clone(out); rSy(); return saveCfg('syllabus', out, b) }
  if (b.id === 'f-sv') {
    const s = +val('f-s0'), en = +val('f-e0'), st = +val('f-st'), dy = +val('f-d'), courses = FC.map(c => ({ t: c.t.trim(), s: c.s.trim() })).filter(c => c.t);
    if (!courses.length || !(s >= 0 && en <= 23 && s < en) || !(st >= 10 && st <= 120) || !(dy >= 1 && dy <= 30)) { toast('Check course options, slot hours (first < last), gap and days'); return }
    const extra = FE.filter(x => x.l.trim()).map(x => ({ l: x.l.trim().replace(/[.\/\[\]*`~]/g, ' ').slice(0, 40), ty: x.ty, o: x.ty === 'select' ? csv(x.o || '').join(', ') : '', r: !!x.r }));
    if (extra.some(x => x.ty === 'select' && !x.o)) { toast('Dropdown questions need options'); return }
    return saveCfg('form', { title: val('f-t').trim(), sub: val('f-s').trim(), perks: csv(val('f-pk')), courses, extra, s, e: en, st, d: dy, ok: val('f-ok').trim() || DEF.form.ok }, b)
  }
});

/* ---------- intro + progress bar ---------- */
(function () { const el = $('#intro'); function done() { if (!el.parentNode) return; document.body.classList.add('introdone'); el.remove() } if (REDUCE) { done(); return } setTimeout(done, 2400); el.onclick = () => { el.style.opacity = 0; setTimeout(done, 250) } })();
addEventListener('scroll', () => { const h = document.documentElement; $('#bar').style.width = scrollY / Math.max(1, h.scrollHeight - innerHeight) * 100 + '%' }, { passive: true });

/* ---------- leads list ---------- */
const today = () => ymd(new Date());
const vis = () => { const k = qs.toLowerCase(); return rows.filter(r => (filt === 'all' || r.status === filt) && (!k || (r.name + ' ' + r.whatsapp + ' ' + r.course).toLowerCase().includes(k))) };
const wa = r => 'https://wa.me/' + digits(r.whatsapp) + '?text=' + encodeURIComponent(`Hi ${r.name}! This is Zenvo Academy. Your free consultation is booked for ${nice(r.consultDate)} at ${r.consultTime} IST. We will message you at that time. Reply here if you want to change the slot.`);
function render(fresh = new Set(), first = false) {
  const t = today(), n = s => rows.filter(r => r.status === s).length, S = { total: rows.length, new: n('new'), today: rows.filter(r => r.consultDate === t && r.status !== 'cancelled').length, done: n('completed') };
  $$('#st [data-k]').forEach(e => { const v = S[e.dataset.k]; if (+e.textContent !== v) count(e, v) });
  $('#ft').innerHTML = ['all', ...ST].map(s => `<button type="button" data-f="${s}" aria-pressed="${filt === s}">${s === 'all' ? 'All' : LB[s]}<b>${s === 'all' ? rows.length : n(s)}</b></button>`).join('');
  const v = vis();
  $('#list').innerHTML = v.length ? v.map((r, i) => { const st = ST.includes(r.status) ? r.status : 'new'; return `<article class="card lc ${fresh.has(r.id) ? 'fresh' : ''} ${first ? 'rv' : ''}" style="${first ? 'transition-delay:' + Math.min(i, 8) * 70 + 'ms' : ''}"><div class="who"><span class="av">${esc(((r.name || '?').trim()[0] || '?').toUpperCase())}</span><div><b>${esc(r.name)}</b><small>${esc(r.whatsapp)} · ${ago(r.at)}</small></div></div><div class="sl"><b>${esc(r.course)}</b><small>${esc(nice(r.consultDate))} · ${esc(r.consultTime)} IST${r.consultDate === t ? ' · Today' : ''}</small></div><div><select class="sel s-${st}" data-s="${esc(r.id)}" aria-label="Status">${ST.map(s => `<option value="${s}"${s === st ? ' selected' : ''}>${LB[s]}</option>`).join('')}</select></div><div class="acts"><a class="ib wa2" title="WhatsApp" href="${esc(wa(r))}" target="_blank" rel="noopener noreferrer">💬</a><a class="ib" title="Call" href="tel:${esc(r.whatsapp)}">📞</a><button class="ib" title="Details & notes" data-o="${esc(r.id)}" type="button">📝</button></div></article>` }).join('') : `<div class="empty"><b>${rows.length ? 'No matches' : 'No consultations yet'}</b>${rows.length ? 'Try another search or filter.' : 'When someone books on your website, it shows up here live.'}</div>`;
  if (first) rv($('#list'))
}
$('#ft').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { filt = b.dataset.f; render() } };
$('#q').oninput = e => { qs = e.target.value.trim(); render() };
$('#list').addEventListener('change', async e => { const s = e.target.closest('[data-s]'); if (!s) return; try { await F.updateDoc(F.doc(db, 'consultations', s.dataset.s), { status: s.value, updatedAt: F.serverTimestamp() }); toast('Status → ' + LB[s.value]) } catch (x) { toast('Could not update'); render() } });
$('#list').addEventListener('click', e => { const o = e.target.closest('[data-o]'); if (o) open(o.dataset.o) });

/* ---------- details modal ---------- */
const box = $('#consult');
function open(id) {
  const r = rows.find(x => x.id === id); if (!r) return; cur = r; lockY = scrollY;
  $('#dav').textContent = (r.name || '?').trim()[0].toUpperCase(); $('#dt').textContent = r.name; $('#ds').textContent = 'Booked ' + ago(r.at); $('#dd').textContent = nice(r.consultDate); $('#dm').textContent = r.consultTime + ' IST'; $('#dc').textContent = r.course; $('#dw').textContent = r.whatsapp;
  $('#ds2').innerHTML = ST.map(s => `<option value="${s}"${s === r.status ? ' selected' : ''}>${LB[s]}</option>`).join(''); $('#dn').value = r.note || ''; $('#dmsg').textContent = '';
  $('#dwa').href = wa(r); $('#dca').href = 'tel:' + r.whatsapp; $('#ddel').textContent = 'Delete request'; $('#ddel').hidden = !ME || ME.role !== 'admin'; delT && clearTimeout(delT);
  $('#dx').innerHTML = Object.entries(r.extra || {}).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join(''); box.hidden = false; document.body.classList.add('cs-lock'); document.body.style.top = -lockY + 'px'; box.querySelector('.cs-card').scrollTop = 0
}
function close() { box.hidden = true; document.body.classList.remove('cs-lock'); document.body.style.top = ''; scrollTo({ top: lockY, behavior: 'instant' }); cur = null }
box.addEventListener('click', e => { if (e.target.closest('[data-close]')) close() }); addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) close() });
$('#dsv').onclick = async () => { if (!cur) return; const b = $('#dsv'); b.disabled = true; try { await F.updateDoc(F.doc(db, 'consultations', cur.id), { status: $('#ds2').value, note: $('#dn').value.trim().slice(0, 500), updatedAt: F.serverTimestamp() }); toast('Saved ✓'); close() } catch (x) { $('#dmsg').textContent = 'Could not save. Check your connection / access.' } b.disabled = false };
$('#ddel').onclick = async () => { const b = $('#ddel'); if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'Tap again to confirm delete'; delT = setTimeout(() => { b.dataset.arm = ''; b.textContent = 'Delete request' }, 3500); return } b.dataset.arm = ''; try { await F.deleteDoc(F.doc(db, 'consultations', cur.id)); toast('Deleted'); close() } catch (x) { $('#dmsg').textContent = 'Could not delete (Admins only).' } };

/* ---------- CSV (spreadsheet-formula safe) ---------- */
const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"' };
$('#csv').onclick = () => {
  const v = vis(); if (!v.length) { toast('Nothing to export'); return }
  const h = ['Name', 'WhatsApp', 'Course', 'Date', 'Time', 'Status', 'Note', 'Extra answers', 'Booked at'];
  const out = [h, ...v.map(r => [r.name, r.whatsapp, r.course, r.consultDate, r.consultTime, LB[r.status] || r.status, r.note || '', Object.entries(r.extra || {}).map(([k, v]) => k + ': ' + v).join(' | '), r.at.toLocaleString('en-IN')])].map(a => a.map(cell).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + out], { type: 'text/csv' })); a.download = 'zenvo-consultations-' + today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
};

A.onAuthStateChanged(auth, onAuth);
