
(function(){
"use strict";
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const store = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
const hl = (src, lang) => lang === "out" ? esc(src) : highlight(src);

/* ---------------- code blocks and labs ---------------- */
mountCode();
$$(".lab[data-w]").forEach(el => {
  const body = document.createElement("div"); body.className = "lab-b";
  const head = document.createElement("div"); head.className = "lab-h"; head.textContent = el.dataset.title || "Lab";
  el.append(head, body);
  try { WIDGETS[el.dataset.w](body, el.dataset); }
  catch(e){ const p = document.createElement("p"); p.className = "cap bad"; p.textContent = "This lab failed to load: " + e.message; body.append(p); console.error(e); }
});

/* ---------------- theme ---------------- */
const root = document.documentElement;
const savedTheme = store.get("ada-theme2", null);
if(savedTheme) root.setAttribute("data-theme", savedTheme);
$("#themeBtn").addEventListener("click", () => {
  const cur = root.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next = cur === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next); store.set("ada-theme2", next);
});

/* ---------------- navigation + progress ---------------- */
const GROUPS = [["found","Foundations"],["trees","Sorting and trees"],["bt","Backtracking"],["graph","Graphs"],["dp","Dynamic programming and greedy"],["solved","Contest patterns and solved questions"],["ladder","The Ladder"],["exam","Exam prep"]];
const sections = $$("section.topic").sort((a, b) => (+a.dataset.order || 0) - (+b.dataset.order || 0));
let done = new Set(store.get("ada-done", []));
const nav = $("#navLines");
GROUPS.forEach(([g, name]) => {
  const secs = sections.filter(s => s.dataset.group === g);
  if(!secs.length) return;
  const wrap = document.createElement("div");
  wrap.className = "line-group"; wrap.dataset.group = g;
  wrap.innerHTML = `<h4>${name}</h4><ul class="stations">${secs.map(s => `<li><a href="#${s.id}" data-id="${s.id}"${s.dataset.num.includes(".") ? ' class="half"' : ""}><span class="dot" aria-hidden="true"></span><span class="num">${s.dataset.num}</span><span>${esc(s.dataset.title)}</span></a></li>`).join("")}</ul>`;
  nav.appendChild(wrap);
});
const studyIds = sections.filter(s => /^(ch|b|c)\d+$/.test(s.id)).map(s => s.id);
function paintProgress(){
  $$("#navLines a").forEach(a => {
    const on = done.has(a.dataset.id);
    a.classList.toggle("done", on);
    a.setAttribute("aria-label", `${a.textContent.trim()}${on ? " (understood)" : ""}`);
  });
  const n = studyIds.filter(id => done.has(id)).length;
  $("#progTxt").textContent = `${n} of ${studyIds.length} stops understood`;
  $("#progBar").style.width = (n / studyIds.length * 100) + "%";
  $$("#mapDots circle[data-id]").forEach(c => c.setAttribute("fill", done.has(c.dataset.id) ? c.dataset.col : "var(--surface)"));
  $$(".done-btn").forEach(b => {
    const on = done.has(b.dataset.id);
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
    b.textContent = on ? "✓ Understood" : "Mark as understood";
  });
}
studyIds.forEach(id => {
  const sec = document.getElementById(id);
  const row = document.createElement("div"); row.className = "done-row";
  row.innerHTML = `<button class="done-btn" data-id="${id}" aria-pressed="false">Mark as understood</button>`;
  sec.appendChild(row);
});
document.addEventListener("click", e => {
  const b = e.target.closest(".done-btn"); if(!b) return;
  const id = b.dataset.id;
  done.has(id) ? done.delete(id) : done.add(id);
  store.set("ada-done", [...done]); paintProgress();
});

/* hero map dots */
const COL = {found:"var(--l-found)",trees:"var(--l-trees)",bt:"var(--l-bt)",graph:"var(--l-graph)",dp:"var(--l-dp)"};
const POS = {ch0:[52,60],b0:[80,60],ch1:[107,60],b1:[135,60],ch2:[162,60],b2:[197,60],ch3:[232,60],b3:[262,60],ch4:[292,60],b4:[322,60],ch5:[352,60],b5:[420,85],ch6:[480,110],b6:[527,110],ch7:[575,110],b7:[612,110],ch8:[650,110],b8:[720,85],ch9:[800,60],b9:[835,60],ch10:[870,60],ch11:[60,148],ch12:[110,148],ch13:[160,148],ch14:[210,148],ch15:[260,148],ch16:[310,148],ch17:[360,148],ch18:[410,148],ch19:[460,148],ch20:[510,148],ch21:[560,148],ch22:[610,148],ch23:[660,148],ch24:[710,148],ch25:[760,148],ch26:[810,148]};
const dots = $("#mapDots");
studyIds.forEach(id => {
  const sec = document.getElementById(id); const col = COL[sec.dataset.group];
  if(!POS[id] || !col) return;
  const [x, y] = POS[id], half = sec.dataset.num.includes(".");
  const a = document.createElementNS("http://www.w3.org/2000/svg","a");
  a.setAttribute("href", "#"+id);
  a.innerHTML = `<title>${sec.dataset.num}. ${esc(sec.dataset.title)}</title><rect class="hit" x="${x - (half ? 11 : 14)}" y="${y - (half ? 14 : 18)}" width="${half ? 22 : 28}" height="${half ? 28 : 52}" rx="8" fill="transparent"/><circle cx="${x}" cy="${y}" r="${half ? 5 : 9}" stroke="${col}" stroke-width="${half ? 3 : 4}" data-id="${id}" data-col="${col}" fill="var(--surface)"/>${half ? "" : `<text x="${x}" y="${y+28}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--muted)">${sec.dataset.num}</text>`}`;
  dots.appendChild(a);
});
paintProgress();

/* active link */
const links = new Map($$("#navLines a").map(a => [a.dataset.id, a]));
if("IntersectionObserver" in window){
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if(en.isIntersecting){
        links.forEach(l => l.classList.remove("active"));
        const l = links.get(en.target.id); if(l) l.classList.add("active");
      }
    });
  }, {rootMargin:"-30% 0px -60% 0px"});
  if (!document.getElementById("adaOffstagePool")) sections.forEach(s => io.observe(s));
}
/* mobile menu */
const rail = $("#rail"), menuBtn = $("#menuBtn");
const setMenu = open => { rail.classList.toggle("open", open); menuBtn.setAttribute("aria-expanded", open); };
menuBtn.addEventListener("click", () => setMenu(!rail.classList.contains("open")));
rail.addEventListener("click", e => { if(e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", e => { if(e.key === "Escape") setMenu(false); });
document.addEventListener("click", e => { if(rail.classList.contains("open") && !rail.contains(e.target) && e.target !== menuBtn && !menuBtn.contains(e.target)) setMenu(false); });

/* ---------------- search + reading bar ---------------- */
const sIn = $("#searchIn"), sMsg = $("#searchMsg");
const idx = sections.map(s => [s, s.textContent.toLowerCase()]);
const introBits = [$("#top"), ...$$(".col > section.box")];
sIn.addEventListener("input", () => {
  const raw = sIn.value.trim(), term = raw.toLowerCase();
  let n = 0;
  idx.forEach(([s, txt]) => {
    const hit = !term || txt.includes(term) || ((window.ADA_SECTION_TEXT || {})[s.id] || "").includes(term);
    s.hidden = !hit; if(hit && term) n++;
    const l = links.get(s.id); if(l) l.parentElement.hidden = !hit;
  });
  introBits.forEach(el => { if(el) el.hidden = !!term; });
  $$(".line-group").forEach(g => g.hidden = !g.querySelector("li:not([hidden])"));
  sMsg.textContent = !term ? "" : n ? `${n} stop${n === 1 ? "" : "s"} mention "${raw}"` : `Nothing mentions "${raw}". Try a shorter word.`;
  if(term) window.scrollTo(0, 0);
});
sIn.addEventListener("keydown", e => { if(e.key === "Escape"){ sIn.value = ""; sIn.dispatchEvent(new Event("input")); } });
const readBar = $("#readBar");
const onScroll = () => { const h = document.documentElement.scrollHeight - innerHeight; readBar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`; };
addEventListener("scroll", onScroll, {passive:true}); addEventListener("resize", onScroll); onScroll();

/* ---------------- quick review mode ---------------- */
const quickBtn = $("#quickBtn");
function setQuick(on){
  document.body.classList.toggle("quick", on);
  quickBtn.setAttribute("aria-pressed", on);
  quickBtn.textContent = on ? "⚡ Quick review on: tap to exit" : "⚡ Quick review (20 min)";
  $("#quickBanner").hidden = !on;
  store.set("ada-quick", on);
}
quickBtn.addEventListener("click", () => { setQuick(!document.body.classList.contains("quick")); window.scrollTo(0, 0); setMenu(false); });
setQuick(store.get("ada-quick", false));

/* ---------------- mistakes deck ---------------- */
let deck = store.get("ada-deck", {});
if(typeof deck !== "object" || deck === null || Array.isArray(deck)) deck = {};
function itemInfo(id){
  const [kind, a, b] = String(id).split(":");
  if(kind === "q"){
    const q = a === "extra" ? EXTRA_QS[+b] : (QUIZ[a] || [])[+b];
    return q ? {topic: a === "extra" ? q.t : TOPIC_NAMES[a]} : null;
  }
  if(kind === "b"){ const d = BLANKS[+a]; return d ? {topic: d.t} : null; }
  if(kind === "g"){ const d = BUGS[+a]; return d ? {topic: d.t} : null; }
  return null;
}
function paintDeck(){
  const ids = Object.keys(deck).filter(itemInfo);
  const link = links.get("mistakes");
  if(link && link.lastElementChild) link.lastElementChild.textContent = ids.length ? `My mistakes (${ids.length})` : "My mistakes";
  const box = $("#deckSummary");
  if(!ids.length){
    box.innerHTML = `<p class="why">No mistakes saved yet. Wrong answers from the stop quizzes, the mock exam, the syntax drills and spot the bug land here automatically.</p>`;
    $("#deckGo").disabled = true; return;
  }
  const by = {};
  ids.forEach(id => { const t = itemInfo(id).topic; by[t] = (by[t] || 0) + 1; });
  const part = ADA_SRS.partition(deck, Date.now(), itemInfo);
  const dueN = part.due.length;
  const nextTxt = !dueN && part.nextDue ? ` Next review: ${new Date(part.nextDue).toLocaleDateString(undefined, {weekday: "short", day: "numeric", month: "short"})}.` : "";
  $("#deckGo").textContent = dueN ? `Practise due (${dueN})` : "Practise anyway (nothing due)";
  box.innerHTML = `<p><b>${dueN} due today, ${ids.length - dueN} scheduled for later.</b>${nextTxt} Answer right and an item returns after 1, 2, 4 and 8 days, then leaves the deck; a miss brings it back today. By topic: ${Object.entries(by).sort((x, y) => y[1] - x[1]).map(([t, n]) => `${esc(t)} (${n})`).join(", ")}.</p>`;
  $("#deckGo").disabled = false;
}
function track(id, ok, review){
  if(!id) return;
  const now = Date.now();
  const fresh = store.get("ada-deck", {});                      // another tab may have changed it since this page loaded
  deck = fresh && typeof fresh === "object" && !Array.isArray(fresh) ? fresh : {};
  if(ok){
    // Only a review round moves an item along, and only when it is due; a right answer elsewhere must not skip the schedule.
    if(!review || !deck[id] || !ADA_SRS.isDue(deck[id], now)) return;
    const nx = ADA_SRS.correct(deck[id], now); if(nx) deck[id] = nx; else delete deck[id];
  }
  else deck[id] = ADA_SRS.miss(deck[id], now);
  store.set("ada-deck", deck); paintDeck();
}

/* ---------------- drill builders ---------------- */
const norm = s => String(s).replace(/[`'’‘]/g, '"').replace(/\s+/g, "").replace(/[−–]/g, "-");
function makeBlank(d, i, onResult){
  const el = document.createElement("div"); el.className = "drill";
  const answers = []; let code = "";
  d.c.split(/\{\{(.*?)\}\}/).forEach((part, k) => {
    if(k % 2 === 0){ code += hl(part, d.lang); return; }
    const alts = part.split("|"); answers.push(alts);
    code += `<input class="blank" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" aria-label="Blank ${answers.length}" style="width:${Math.max(alts[0].length, 3) + 2}ch">`;
  });
  el.innerHTML = `<div class="dh"><span>Drill ${i + 1}: ${esc(d.t)}</span></div><div class="dp">${esc(d.p)}</div><pre><code>${code}</code></pre><div class="row"><button class="btn primary" type="button" data-a="check">Check</button><button class="btn" type="button" data-a="show">Show answers</button><button class="btn" type="button" data-a="again">Try again</button></div><div class="dfb" aria-live="polite"></div>`;
  const inputs = $$("input.blank", el), fb = $(".dfb", el);
  let scored = false;
  const score = ok => { if(!scored){ scored = true; onResult(ok); } };
  const check = () => {
    if(!scored && inputs.some(x => !x.value.trim())){ fb.innerHTML = `Fill every blank first, or press <b>Show answers</b>.`; return; }
    let wrong = 0;
    inputs.forEach((inp, k) => {
      const ok = answers[k].some(a => norm(a) === norm(inp.value));
      inp.classList.toggle("ok", ok); inp.classList.toggle("no", !ok);
      if(!ok) wrong++;
    });
    fb.innerHTML = wrong ? `<span class="bad">✗ ${wrong} blank${wrong === 1 ? "" : "s"} wrong.</span> Fix the red ones, or press Show answers.` : `<span class="good">✓ All correct.</span>`;
    score(wrong === 0);
  };
  el.addEventListener("keydown", e => { if(e.key === "Enter" && e.target.matches("input.blank")){ e.preventDefault(); check(); } });
  $('[data-a="check"]', el).addEventListener("click", check);
  $('[data-a="show"]', el).addEventListener("click", () => {
    score(false);
    inputs.forEach((inp, k) => { if(!answers[k].some(a => norm(a) === norm(inp.value))){ inp.value = answers[k][0]; inp.classList.remove("ok"); inp.classList.add("no"); } else { inp.classList.add("ok"); } });
    fb.innerHTML = `Red blanks now show the answer. Press <b>Try again</b> to type it from memory.`;
  });
  $('[data-a="again"]', el).addEventListener("click", () => {
    inputs.forEach(inp => { inp.value = ""; inp.classList.remove("ok", "no"); });
    fb.innerHTML = scored ? `<span style="color:var(--muted)">Practice round: this won't change your score.</span>` : "";
    inputs[0].focus();
  });
  return el;
}
function makeBug(b, i, onResult){
  const el = document.createElement("div"); el.className = "drill";
  el.innerHTML = `<div class="dh"><span>Bug ${i + 1}: ${esc(b.t)}</span></div><div class="dp">Symptom: ${esc(b.p)}</div><div class="bugbox">${b.c.map((l, k) => `<button type="button" class="bugline" data-k="${k}" aria-label="Line ${k + 1}: ${esc(l)}"><span class="ln">${k + 1}</span>${hl(l)}</button>`).join("")}</div><div class="dfb" aria-live="polite"></div><div class="row"><button class="btn" type="button" data-a="show">Show the bug</button></div>`;
  const fb = $(".dfb", el), lines = $$(".bugline", el);
  let scored = false, solved = false;
  const reveal = () => {
    solved = true;
    b.a.forEach(k => lines[k].classList.add("hit"));
    lines.forEach(x => x.disabled = true);
    fb.innerHTML = `<b>Why:</b> ${esc(b.e)}<pre><code>${hl(b.f)}</code></pre>`;
    $('[data-a="show"]', el).disabled = true;
  };
  lines.forEach(btn => btn.addEventListener("click", () => {
    if(solved) return;
    const k = +btn.dataset.k;
    if(b.a.includes(k)){
      if(!scored){ scored = true; onResult(true); }
      reveal(); fb.insertAdjacentHTML("afterbegin", `<span class="good">✓ Found it.</span> `);
    } else {
      if(!scored){ scored = true; onResult(false); }
      btn.classList.add("miss");
      fb.innerHTML = `<span class="bad">✗ Line ${k + 1} is fine.</span> Look again, or press Show the bug.`;
    }
  }));
  $('[data-a="show"]', el).addEventListener("click", () => { if(!scored){ scored = true; onResult(false); } reveal(); });
  return el;
}

/* ---------------- render drill sections ---------------- */
function renderBlanks(){
  let done = 0, right = 0;
  const list = $("#blankList"); list.innerHTML = "";
  const paint = () => $("#blankScore").textContent = done ? `${right} of ${done} drills correct first time, ${BLANKS.length - done} left` : `${BLANKS.length} drills`;
  BLANKS.forEach((d, i) => list.appendChild(makeBlank(d, i, ok => { done++; if(ok) right++; track("b:" + i, ok); paint(); })));
  paint();
}
function renderBugs(){
  let done = 0, right = 0;
  const list = $("#bugList"); list.innerHTML = "";
  const paint = () => $("#bugScore").textContent = done ? `${right} of ${done} found on the first click, ${BUGS.length - done} left` : `${BUGS.length} bugs`;
  BUGS.forEach((b, i) => list.appendChild(makeBug(b, i, ok => { done++; if(ok) right++; track("g:" + i, ok); paint(); })));
  paint();
}
renderBlanks(); renderBugs();
$("#blankReset").addEventListener("click", renderBlanks);
$("#bugReset").addEventListener("click", renderBugs);

/* ---------------- put the lines in order ---------------- */
function makeParsons(pz, i, onResult){
  const el = document.createElement("div"); el.className = "drill";
  const n = pz.c.length;
  const valid = [pz.c.map((_, k) => k), ...(pz.ok || [])].map(o => o.map(k => pz.c[k]));
  el.innerHTML = `<div class="dh"><span>Puzzle ${i + 1}: ${esc(pz.t)}</span></div><div class="dp">${esc(pz.p)}</div><div class="qscore">Lines to place</div><div class="bugbox" data-r="pool"></div><div class="qscore">Your answer</div><div class="bugbox" data-r="ans"></div><div class="dfb" aria-live="polite"></div><div class="row"><button class="btn primary" type="button" data-a="check">Check</button><button class="btn" type="button" data-a="show">Show answer</button><button class="btn" type="button" data-a="reset">Reset</button></div>`;
  const poolEl = $('[data-r="pool"]', el), ansEl = $('[data-r="ans"]', el), fb = $(".dfb", el);
  let pool, ans, scored = false, locked = false;
  const shuffle = () => {
    let a, tries = 0;
    do {
      a = pz.c.map((_, k) => k);
      for(let k = a.length - 1; k > 0; k--){ const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; }
      tries++;
    } while(tries < 20 && valid.some(v => a.every((k, pos) => pz.c[k] === v[pos])));
    return a;
  };
  const btn = (k, pos, cls) => `<button type="button" class="bugline${cls ? " " + cls : ""}" data-k="${k}" aria-label="${pos != null ? "Placed line " + (pos + 1) + ": " : "Add line: "}${esc(pz.c[k].trim())}"${locked ? " disabled" : ""}>${pos != null ? `<span class="ln">${pos + 1}</span>` : ""}${hl(pz.c[k])}</button>`;
  const paint = marks => {
    poolEl.innerHTML = pool.length ? pool.map(k => btn(k, null)).join("") : `<span class="qscore" style="padding:0 12px">All lines placed.</span>`;
    ansEl.innerHTML = ans.length ? ans.map((k, pos) => btn(k, pos, marks ? marks[pos] : "")).join("") : `<span class="qscore" style="padding:0 12px">Tap lines above to build your answer.</span>`;
  };
  const reset = () => { pool = shuffle(); ans = []; locked = false; fb.innerHTML = ""; paint(); };
  poolEl.addEventListener("click", e => {
    const b = e.target.closest(".bugline"); if(!b || locked) return;
    const k = +b.dataset.k; pool.splice(pool.indexOf(k), 1); ans.push(k); fb.innerHTML = ""; paint();
  });
  ansEl.addEventListener("click", e => {
    const b = e.target.closest(".bugline"); if(!b || locked) return;
    const pos = $$(".bugline", ansEl).indexOf(b); if(pos < 0) return;
    pool.push(ans.splice(pos, 1)[0]); fb.innerHTML = ""; paint();
  });
  $('[data-a="check"]', el).addEventListener("click", () => {
    if(locked) return;
    if(ans.length < n){ fb.innerHTML = `<span class="bad">Place all ${n} lines first</span> (${ans.length} placed).`; return; }
    let best = null;
    valid.forEach(v => { const m = ans.map((k, pos) => pz.c[k] === v[pos] ? "hit" : "miss"); if(!best || m.filter(x => x === "hit").length > best.filter(x => x === "hit").length) best = m; });
    const ok = best.every(m => m === "hit");
    if(!scored){ scored = true; onResult(ok); }
    paint(best);
    fb.innerHTML = `${ok ? '<span class="good">✓ Correct order.</span>' : '<span class="bad">✗ Not quite: red lines are in the wrong place.</span>'} <b>Why:</b> ${esc(pz.why)}`;
  });
  $('[data-a="show"]', el).addEventListener("click", () => {
    if(!scored){ scored = true; onResult(false); }
    pool = []; ans = pz.c.map((_, k) => k); locked = true;
    paint(ans.map(() => "hit"));
    fb.innerHTML = `Correct order shown. <b>Why:</b> ${esc(pz.why)}`;
  });
  $('[data-a="reset"]', el).addEventListener("click", reset);
  reset();
  return el;
}
function renderParsons(){
  let done = 0, right = 0;
  const list = $("#parList"); list.innerHTML = "";
  const paint = () => $("#parScore").textContent = done ? `${right} of ${PARSONS.length} right first time, ${PARSONS.length - done} left` : `${PARSONS.length} puzzles`;
  PARSONS.forEach((pz, i) => list.appendChild(makeParsons(pz, i, ok => { done++; if(ok) right++; paint(); })));
  paint();
}
renderParsons();
$("#parReset").addEventListener("click", renderParsons);

/* ---------------- quizzes ---------------- */
function questionEl(q, onAnswer){
  const d = document.createElement("div"); d.className = "q";
  const order = q.o.map((_, i) => i);
  for(let i = order.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  d.innerHTML = `<div class="qt">${esc(q.q)}</div>${q.c ? `<pre><code>${hl(q.c)}</code></pre>` : ""}<div class="opts">${order.map((i, pos)=>`<button class="opt" type="button" data-i="${i}"><span class="k">${"ABCDEF"[pos]}</span><span>${esc(q.o[i])}</span></button>`).join("")}</div><div class="explain"><b>Why:</b> ${esc(q.e || q.why || "")}</div>`;
  d.querySelectorAll(".opt").forEach(b => b.addEventListener("click", () => {
    if(d.classList.contains("answered")) return;
    const i = +b.dataset.i; d.classList.add("answered");
    d.querySelectorAll(".opt").forEach(x => { x.disabled = true; if(+x.dataset.i === q.a) x.classList.add("right"); });
    if(i !== q.a) b.classList.add("wrong");
    onAnswer(i === q.a);
  }));
  return d;
}
$$(".quiz[data-quiz]").forEach(box => {
  const key = box.dataset.quiz, list = QUIZ[key] || [];
  if(!list.length){ box.remove(); return; }
  let right = 0, answered = 0;
  box.innerHTML = `<div class="qhead"><strong>Check yourself</strong><span class="qscore" aria-live="polite">0 / ${list.length} answered</span></div>`;
  const score = box.querySelector(".qscore");
  list.forEach((q, qi) => box.appendChild(questionEl(Object.assign({}, q, {q: `${qi + 1}. ${q.q}`}), ok => {
    track(`q:${key}:${qi}`, ok);
    answered++; if(ok) right++;
    score.textContent = answered < list.length ? `${right} correct of ${answered} answered` : `Final: ${right} / ${list.length}${right === list.length ? ", perfect" : ". Reread the explanations above"}`;
  })));
  const rb = document.createElement("button"); rb.className = "btn"; rb.type = "button"; rb.textContent = "Reset quiz"; rb.style.marginTop = "8px";
  rb.addEventListener("click", () => {
    right = 0; answered = 0; score.textContent = `0 / ${list.length} answered`;
    box.querySelectorAll(".q").forEach(q => { q.classList.remove("answered"); q.querySelectorAll(".opt").forEach(o => { o.disabled = false; o.classList.remove("right","wrong"); }); });
  });
  box.appendChild(rb);
});

/* ---------------- mock exam ---------------- */
$("#mockStart").addEventListener("click", () => {
  const shuffle = a => { for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pool = [];
  Object.keys(QUIZ).forEach(k => QUIZ[k].forEach((q, qi) => pool.push(Object.assign({topic: TOPIC_NAMES[k] || k, sec: (window.SECMAP || {})[k] || (k.startsWith("s") ? "ch" + k.slice(1) : k), mid: `q:${k}:${qi}`}, q))));
  const EXTRA_SEC = {"Quick Sort":"ch3","Heaps":"ch5","Binary trees and BSTs":"ch4","DFS and BFS":"ch8","Backtracking":"ch6","Complexity":"ch2","Dynamic programming I":"ch9","Dynamic programming II":"ch10","Graphs II":"ch12","Greedy":"ch11","Monotonic stacks":"ch13","Contest toolkit":"ch14","Bridges":"ch15"};
  const extras = shuffle(EXTRA_QS.map((q, qi) => Object.assign({topic: q.t, sec: EXTRA_SEC[q.t] || null, mid: `q:extra:${qi}`}, q))).slice(0, 6);
  const set = shuffle([...extras, ...shuffle(pool).slice(0, 20 - extras.length)]);
  const box = $("#mockBox"); box.innerHTML = ""; $("#mockResult").innerHTML = "";
  const wrap = document.createElement("div"); wrap.className = "quiz"; wrap.dataset.group = "exam";
  wrap.innerHTML = `<div class="qhead"><strong>Mock exam: 20 questions</strong><span class="qscore" id="mockScore">0 / 20 answered</span></div>`;
  let answered = 0, right = 0; const missed = {};
  set.forEach((q, n) => {
    const el = questionEl(Object.assign({}, q, {q: `${n+1}. [${q.topic}] ${q.q}`}), ok => {
      track(q.mid, ok);
      answered++; if(ok) right++; else { missed[q.topic] = missed[q.topic] || {n:0, sec:q.sec}; missed[q.topic].n++; }
      $("#mockScore").textContent = `${answered} / 20 answered`;
      if(answered === 20){
        const pct = Math.round(right / 20 * 100);
        const weak = Object.entries(missed).sort((a,b) => b[1].n - a[1].n);
        const verdict = pct >= 85 ? "Exam-ready. Spend your remaining time on the practice problems, written out by hand." : pct >= 65 ? "Solid. Revisit the topics below, then retake." : "Go back through the topics below, then retake. A new set is drawn each time.";
        $("#mockResult").innerHTML = `<div class="box ${pct >= 65 ? "tip" : "trap"}"><div class="lbl" data-ico="📊">You scored ${right} / 20 (${pct}%)</div><p>${verdict}</p>${weak.length ? `<p><b>Topics to revisit:</b></p><ul>${weak.map(([t, v]) => `<li>${v.sec ? `<a href="#${v.sec}">${esc(t)}</a>` : esc(t)}: ${v.n} missed</li>`).join("")}</ul>` : "<p>No misses. Excellent.</p>"}</div>`;
        $("#mockResult").scrollIntoView({block:"nearest"});
      }
    });
    wrap.appendChild(el);
  });
  box.appendChild(wrap);
  $("#mockLive").textContent = "New set drawn. Good luck.";
});

/* ---------------- deck practice ---------------- */
$("#deckGo").addEventListener("click", () => {
  const dueIds = ADA_SRS.partition(deck, Date.now(), itemInfo).due;
  const ids = (dueIds.length ? dueIds : Object.keys(deck).filter(itemInfo)).sort(() => Math.random() - .5);
  const box = $("#deckBox"); box.innerHTML = "";
  if(!ids.length) return;
  let left = ids.length;
  const status = document.createElement("p"); status.className = "qscore"; status.setAttribute("aria-live", "polite");
  const upd = () => status.textContent = left ? `${left} of ${ids.length} left to clear this round. Items you get right are rescheduled; a miss brings them back today.` : `Round complete: every item cleared.`;
  box.appendChild(status);
  ids.forEach(id => {
    const [kind, a, b] = id.split(":");
    const fin = ok => { track(id, ok, true); if(ok) left--; upd(); };
    if(kind === "q"){
      const q = a === "extra" ? EXTRA_QS[+b] : QUIZ[a][+b];
      const wrap = document.createElement("div"); wrap.className = "quiz";
      wrap.innerHTML = `<div class="qhead"><strong>${esc(a === "extra" ? q.t : TOPIC_NAMES[a])}</strong><span class="qscore">quiz question</span></div>`;
      wrap.appendChild(questionEl(q, fin)); box.appendChild(wrap);
    } else if(kind === "b") box.appendChild(makeBlank(BLANKS[+a], +a, fin));
    else box.appendChild(makeBug(BUGS[+a], +a, fin));
  });
  upd();
  box.scrollIntoView({block: "start"});
});
const clearBtn = $("#deckClear"); let clearArmed = null;
clearBtn.addEventListener("click", () => {
  if(!clearArmed){
    clearBtn.textContent = "Click again to clear everything";
    clearArmed = setTimeout(() => { clearArmed = null; clearBtn.textContent = "Clear the deck"; }, 3000);
    return;
  }
  clearTimeout(clearArmed); clearArmed = null; clearBtn.textContent = "Clear the deck";
  deck = {}; store.set("ada-deck", deck); $("#deckBox").innerHTML = ""; paintDeck();
});
paintDeck();

/* re-index search now that every lab and drill has been built */
idx.splice(0, idx.length, ...sections.map(s => [s, s.textContent.toLowerCase()]));
})();

