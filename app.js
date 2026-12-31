/* NEET Prep v2 — Zero-dependency static app (Light mode default)
 * Split subject JSONs + localStorage persistence + seeded option shuffle.
 */
(() => {
  "use strict";

  const STORE_KEY = "neet_prep_v2_state";
  const SUBJECTS = ["physics", "chemistry", "botany", "zoology"];
  const SUBJ_LABEL = { physics: "Physics", chemistry: "Chemistry", botany: "Botany", zoology: "Zoology" };
  const SUBJ_COLOR = { physics: "var(--phy)", chemistry: "var(--che)", botany: "var(--bot)", zoology: "var(--zoo)" };
  const LIST_SIZES = [10, 15, 20, 30, 45];

  const defaultState = () => ({
    version: 2,
    theme: "light",
    listSize: 15,
    customQuestions: [], // {id,s,u,c,t,d,q,o,a,e,k,custom:true}
    attempts: [],        // {id,qId,s,c,t,ok,selOrig,secs,mode,listId,ts}
    listRuns: [],        // {id,listKey,label,size,done,correct,totalSecs,avgSecs,ts}
    tests: [],           // {id,label,mode,qIds,seed,orders,answers,marks,score,maxScore,right,wrong,skip,totalSecs,bySubj,ts}
  });

  let state = loadState();
  let bank = {}; // subject -> Question[]
  let meta = null;
  let allLoaded = false;

  // UI filter state
  let ui = {
    view: "library",
    subj: "all",
    chapter: "all",
    status: "all",
    search: "",
    dataMsg: null,
  };

  // Active sessions
  let practice = null;
  let mock = null;
  let reviewTest = null;
  let tickId = null;

  /* ---------- persistence ---------- */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed };
    } catch {
      return defaultState();
    }
  }
  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Save failed:", e);
    }
  }

  /* ---------- helpers ---------- */
  const $ = (sel) => document.querySelector(sel);
  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (ch) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
    ));
  }
  function fmtTime(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
    return `${m}:${String(r).padStart(2, "0")}`;
  }
  function fmtSec(sec) {
    if (sec == null || !isFinite(sec)) return "—";
    return sec >= 60 ? fmtTime(sec) : `${Math.round(sec)}s`;
  }
  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function seededShuffle(arr, seedStr) {
    let s = hashSeed(seedStr);
    const rand = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function getOrder(qId, seed) {
    return seededShuffle([0, 1, 2, 3], `${seed}|${qId}`);
  }
  function stopTick() {
    if (tickId) { clearInterval(tickId); tickId = null; }
  }

  /* ---------- data loading ---------- */
  async function loadMeta() {
    if (meta) return meta;
    const res = await fetch("data/meta.json");
    if (!res.ok) throw new Error("Failed to load data/meta.json");
    meta = await res.json();
    return meta;
  }
  async function loadSubject(s) {
    if (bank[s]) return bank[s];
    const res = await fetch(`data/${s}.json`);
    if (!res.ok) throw new Error(`Failed to load data/${s}.json`);
    bank[s] = await res.json();
    return bank[s];
  }
  async function loadAllSubjects() {
    await Promise.all(SUBJECTS.map(loadSubject));
    allLoaded = true;
  }
  function allQuestions() {
    const out = [];
    for (const s of SUBJECTS) if (bank[s]) out.push(...bank[s]);
    if (Array.isArray(state.customQuestions)) out.push(...state.customQuestions);
    return out;
  }
  function qByIdMap() {
    const m = new Map();
    for (const q of allQuestions()) m.set(q.id, q);
    return m;
  }

  /* ---------- stats aggregation ---------- */
  function buildStats() {
    const byQ = new Map(); // qId -> {attempts, right, wrong, secs, lastOk}
    const bySubj = {};
    for (const s of SUBJECTS) bySubj[s] = { a: 0, c: 0, secs: 0 };
    const byChap = new Map(); // "subj|chap" -> {s,c,a,cOk,secs}
    let totalA = 0, totalC = 0, totalSecs = 0;

    for (const att of state.attempts) {
      totalA++;
      if (att.ok) totalC++;
      totalSecs += att.secs || 0;

      const qRec = byQ.get(att.qId) || { a: 0, c: 0, w: 0, secs: 0, lastOk: null };
      qRec.a++;
      if (att.ok) qRec.c++; else qRec.w++;
      qRec.secs += att.secs || 0;
      qRec.lastOk = !!att.ok;
      byQ.set(att.qId, qRec);

      if (bySubj[att.s]) {
        bySubj[att.s].a++;
        if (att.ok) bySubj[att.s].c++;
        bySubj[att.s].secs += att.secs || 0;
      }

      const key = `${att.s}|${att.c}`;
      const chRec = byChap.get(key) || { s: att.s, c: att.c, a: 0, ok: 0, secs: 0 };
      chRec.a++;
      if (att.ok) chRec.ok++;
      chRec.secs += att.secs || 0;
      byChap.set(key, chRec);
    }

    const repeatedIds = [];
    for (const [qId, rec] of byQ.entries()) {
      if (rec.w >= 2) repeatedIds.push({ qId, misses: rec.w, attempts: rec.a, lastOk: rec.lastOk });
    }
    repeatedIds.sort((x, y) => y.misses - x.misses || y.attempts - x.attempts);

    const weakChapters = [...byChap.values()]
      .filter((ch) => ch.a >= 2 && (ch.ok / ch.a) < 0.65)
      .sort((a, b) => (a.ok / a.a) - (b.ok / b.a) || b.a - a.a);

    const avgListSecs = state.listRuns.length
      ? state.listRuns.reduce((acc, r) => acc + (r.totalSecs || 0), 0) / state.listRuns.length
      : null;

    return {
      totalA, totalC, totalW: totalA - totalC, totalSecs,
      avgQSecs: totalA ? totalSecs / totalA : null,
      accPct: totalA ? (100 * totalC) / totalA : null,
      avgListSecs,
      byQ, bySubj, byChap, repeatedIds, weakChapters,
    };
  }

  /* ---------- numbered lists builder ---------- */
  function buildLists(stats) {
    const size = LIST_SIZES.includes(state.listSize) ? state.listSize : 15;
    let pool = allQuestions();
    if (ui.subj !== "all") pool = pool.filter((q) => q.s === ui.subj);
    if (ui.chapter !== "all") pool = pool.filter((q) => q.c === ui.chapter);
    if (ui.search.trim()) {
      const needle = ui.search.trim().toLowerCase();
      pool = pool.filter((q) =>
        q.c.toLowerCase().includes(needle) ||
        q.t.toLowerCase().includes(needle) ||
        q.q.toLowerCase().includes(needle)
      );
    }

    // Group sequentially by subject -> chapter so lists stay syllabus-clean
    const grouped = new Map();
    for (const q of pool) {
      const key = `${q.s}|${q.c}`;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(q);
    }

    const lists = [];
    let num = 1;
    for (const [, qs] of grouped.entries()) {
      for (let i = 0; i < qs.length; i += size) {
        const slice = qs.slice(i, i + size);
        const s = slice[0].s;
        const c = slice[0].c;
        const part = qs.length > size ? ` (${Math.floor(i / size) + 1})` : "";
        let done = 0, right = 0, secs = 0, rep = 0;
        for (const q of slice) {
          const rec = stats.byQ.get(q.id);
          if (rec && rec.a > 0) {
            done++;
            if (rec.lastOk) right++;
            secs += rec.secs;
            if (rec.w >= 2) rep++;
          }
        }
        const listKey = `${s}|${c}|${size}|${i}`;
        const acc = done ? Math.round((100 * right) / done) : null;
        const avg = done ? secs / done : null;
        const status = done === 0 ? "unseen" : rep > 0 ? "repeated" : (acc !== null && acc < 65 ? "weak" : (done === slice.length ? "done" : "progress"));

        // Apply status filter cleanly
        if (ui.status === "unseen" && done > 0) continue;
        if (ui.status === "progress" && (done === 0 || done === slice.length)) continue;
        if (ui.status === "weak" && !(acc !== null && acc < 65)) continue;
        if (ui.status === "repeated" && rep === 0) continue;

        lists.push({
          num: num++,
          listKey,
          label: `${c}${part}`,
          subj: s,
          chap: c,
          qs: slice,
          done,
          right,
          secs,
          avg,
          acc,
          rep,
          status,
        });
      }
    }
    return lists;
  }

  /* ---------- navigation & theme ---------- */
  function applyTheme() {
    document.documentElement.dataset.theme = state.theme === "dark" ? "dark" : "light";
    $("#themeBtn").textContent = state.theme === "dark" ? "Light mode" : "Dark mode";
  }
  function setView(v) {
    stopTick();
    ui.view = v;
    const navKey = (v === "practice") ? "library" : (v === "mock" || v === "review") ? "tests" : v;
    document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("on", b.dataset.v === navKey));
    render();
    window.scrollTo(0, 0);
  }

  /* ---------- views ---------- */
  function render() {
    const app = $("#app");
    if (ui.view === "library") renderLibrary(app);
    else if (ui.view === "practice") renderPractice(app);
    else if (ui.view === "tests") renderTests(app);
    else if (ui.view === "mock") renderMock(app);
    else if (ui.view === "review") renderReview(app);
    else if (ui.view === "insights") renderInsights(app);
    else if (ui.view === "data") renderData(app);
  }

  function renderLibrary(el) {
    const stats = buildStats();
    const lists = buildLists(stats);
    const allQs = allQuestions();
    const chapters = [...new Set(
      (ui.subj === "all" ? allQs : allQs.filter((q) => q.s === ui.subj)).map((q) => q.c)
    )].sort();

    const customCount = (state.customQuestions || []).length;
    el.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">Question Library · NMC NEET-UG 2026 · ${allQs.length} Qs${customCount ? ` (${customCount} custom)` : ""}</div>
          <h1>Numbered question lists</h1>
          <p>Grouped by ${state.listSize} questions per list. Every attempt records per-question and per-list time automatically.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${stats.repeatedIds.length ? `<button class="danger" id="retryRepBtn">Retry repeated (${stats.repeatedIds.length})</button>` : ""}
          <button class="primary" id="openAddBtn">+ Add Question</button>
        </div>
      </div>

      <div class="controls">
        <div class="seg" id="subjSeg">
          ${["all", ...SUBJECTS].map((s) => `<button data-s="${s}" class="${ui.subj === s ? "on" : ""}">${s === "all" ? "All" : SUBJ_LABEL[s]}</button>`).join("")}
        </div>
        <select id="chapSel" aria-label="Filter by chapter">
          <option value="all">All chapters (${chapters.length})</option>
          ${chapters.map((c) => `<option value="${esc(c)}" ${ui.chapter === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
        </select>
        <select id="statusSel" aria-label="Filter by status">
          <option value="all" ${ui.status === "all" ? "selected" : ""}>All statuses</option>
          <option value="unseen" ${ui.status === "unseen" ? "selected" : ""}>Unseen</option>
          <option value="progress" ${ui.status === "progress" ? "selected" : ""}>In progress</option>
          <option value="weak" ${ui.status === "weak" ? "selected" : ""}>Weak (&lt;65%)</option>
          <option value="repeated" ${ui.status === "repeated" ? "selected" : ""}>Repeated mistakes (2+)</option>
        </select>
        <input type="search" id="searchInp" placeholder="Search chapter or topic…" value="${esc(ui.search)}" style="min-width:215px;">
        <div class="right">
          <span class="lbl">List size</span>
          <select id="listSizeSel" aria-label="Questions per list">
            ${LIST_SIZES.map((n) => `<option value="${n}" ${state.listSize === n ? "selected" : ""}>${n} / list</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>List</th>
              <th>Subject &amp; Chapter</th>
              <th>Progress</th>
              <th class="r">Avg / Q</th>
              <th class="r">List Time</th>
              <th class="r">Accuracy</th>
              <th class="r">Action</th>
            </tr>
          </thead>
          <tbody>
            ${lists.length ? lists.map((l) => {
              const pct = l.qs.length ? Math.round((100 * l.done) / l.qs.length) : 0;
              const badge = l.rep > 0
                ? `<span class="badge bad">${l.rep} repeated</span>`
                : l.acc !== null && l.acc < 65
                ? `<span class="badge warn">weak</span>`
                : l.done === l.qs.length
                ? `<span class="badge good">done</span>`
                : "";
              const barCls = l.acc === null ? "" : l.acc >= 75 ? "good" : l.acc < 65 ? "bad" : "";
              return `<tr>
                <td class="mono"><b>${String(l.num).padStart(2, "0")}</b></td>
                <td><i class="subj-tag" style="background:${SUBJ_COLOR[l.subj]}"></i><b>${SUBJ_LABEL[l.subj]}</b> · ${esc(l.label)}${badge}</td>
                <td class="mono">${l.done}/${l.qs.length}<span class="mini-bar"><i class="${barCls}" style="width:${pct}%"></i></span></td>
                <td class="r mono">${l.avg != null ? fmtSec(l.avg) : "—"}</td>
                <td class="r mono">${l.done ? fmtTime(l.secs) : "—"}</td>
                <td class="r mono">${l.acc != null ? l.acc + "%" : "—"}</td>
                <td class="r"><div class="actions">
                  <button class="primary sm" data-prac="${esc(l.listKey)}">Practice</button>
                  <button class="sm" data-test="${esc(l.listKey)}">Test</button>
                </div></td>
              </tr>`;
            }).join("") : `<tr><td colspan="7" class="muted" style="padding:28px 0;">No lists match those filters.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    const listMap = new Map(lists.map((l) => [l.listKey, l]));
    el.querySelectorAll("#subjSeg button").forEach((b) => (b.onclick = () => {
      ui.subj = b.dataset.s;
      ui.chapter = "all";
      render();
    }));
    $("#chapSel").onchange = (e) => { ui.chapter = e.target.value; render(); };
    $("#statusSel").onchange = (e) => { ui.status = e.target.value; render(); };
    $("#listSizeSel").onchange = (e) => { state.listSize = +e.target.value; saveState(); render(); };
    $("#searchInp").oninput = (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const ni = $("#searchInp");
      if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
    };
    $("#openAddBtn").onclick = () => openAddModal();
    const repBtn = $("#retryRepBtn");
    if (repBtn) repBtn.onclick = () => {
      const m = qByIdMap();
      const qs = stats.repeatedIds.map((r) => m.get(r.qId)).filter(Boolean);
      if (qs.length) startPractice(qs, "Repeated mistakes", "repeated");
    };
    el.querySelectorAll("[data-prac]").forEach((b) => (b.onclick = () => {
      const l = listMap.get(b.dataset.prac);
      if (l) startPractice(l.qs, `List ${String(l.num).padStart(2, "0")} · ${l.label}`, l.listKey);
    }));
    el.querySelectorAll("[data-test]").forEach((b) => (b.onclick = () => {
      const l = listMap.get(b.dataset.test);
      if (l) startMock(l.qs, `List Test · ${l.label}`, l.qs.length * 60);
    }));
  }

  /* ---------- practice ---------- */
  function startPractice(qs, label, listKey) {
    const seed = `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    practice = {
      label,
      listKey,
      qs,
      seed,
      i: 0,
      qSecs: 0,
      listSecs: 0,
      done: false,
      selDisplay: null,
      right: 0,
      order: getOrder(qs[0].id, seed),
      finished: false,
    };
    setView("practice");
    startPracticeTimer();
  }
  function startPracticeTimer() {
    stopTick();
    tickId = setInterval(() => {
      if (!practice || practice.finished || document.hidden) return;
      if (!practice.done) {
        practice.qSecs++;
        practice.listSecs++;
        const qt = $("#qTimer"), lt = $("#lTimer");
        if (qt) qt.textContent = fmtTime(practice.qSecs);
        if (lt) lt.textContent = fmtTime(practice.listSecs);
      }
    }, 1000);
  }
  function renderPractice(el) {
    if (!practice) return setView("library");
    if (practice.finished) {
      const avg = practice.qs.length ? practice.listSecs / practice.qs.length : 0;
      const acc = Math.round((100 * practice.right) / practice.qs.length);
      el.innerHTML = `<div class="drill-wrap">
        <div class="eyebrow">List complete · ${esc(practice.label)}</div>
        <h1 style="margin:6px 0 18px;font-size:28px;">${practice.right} / ${practice.qs.length} correct (${acc}%)</h1>
        <div class="kpi-strip" style="grid-template-columns:repeat(3,1fr);">
          <div class="kpi"><div class="lbl">List Total Time</div><div class="k-val num">${fmtTime(practice.listSecs)}</div></div>
          <div class="kpi"><div class="lbl">Avg / Question</div><div class="k-val num">${fmtSec(avg)}</div></div>
          <div class="kpi"><div class="lbl">Accuracy</div><div class="k-val num">${acc}%</div></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="primary" id="pBackBtn">Back to Library</button>
          <button id="pTestSameBtn">Take this list as a Test</button>
          <button id="pInsightsBtn">View Insights</button>
        </div>
      </div>`;
      $("#pBackBtn").onclick = () => setView("library");
      $("#pTestSameBtn").onclick = () => startMock(practice.qs, `List Test · ${practice.label}`, practice.qs.length * 60);
      $("#pInsightsBtn").onclick = () => setView("insights");
      return;
    }

    const q = practice.qs[practice.i];
    const order = practice.order;
    const rightPos = order.indexOf(q.a);
    el.innerHTML = `<div class="drill-wrap">
      <div class="drill-top">
        <div>
          <button class="sm" id="backLibBtn" style="margin-bottom:8px;">← Back to lists</button>
          <div class="eyebrow">${esc(practice.label)} · ${SUBJ_LABEL[q.s]} · ${esc(q.c)}${q.custom ? " · CUSTOM" : ""}</div>
          <div style="font-weight:700;font-size:15px;">Question <span class="num">${practice.i + 1}</span> / <span class="num">${practice.qs.length}</span></div>
        </div>
        <div class="timers">
          <div class="timer-box"><small>This Q</small><b id="qTimer">${fmtTime(practice.qSecs)}</b></div>
          <div class="timer-box"><small>List total</small><b id="lTimer">${fmtTime(practice.listSecs)}</b></div>
        </div>
      </div>
      <div class="q-stem">${esc(q.q)}</div>
      <div class="opts">
        ${order.map((origIdx, dispIdx) => {
          let cls = "opt";
          if (practice.done) {
            if (dispIdx === rightPos) cls += " right";
            else if (dispIdx === practice.selDisplay) cls += " wrong";
          }
          return `<button class="${cls}" data-opt="${dispIdx}" ${practice.done ? "disabled" : ""}><span class="k">${"ABCD"[dispIdx]}</span><span>${esc(q.o[origIdx])}</span></button>`;
        }).join("")}
      </div>
      ${practice.done ? `<div class="exp ${practice.selDisplay === rightPos ? "good" : "bad"}"><b>${practice.selDisplay === rightPos ? "Correct" : "Incorrect"} · ${fmtTime(practice.qSecs)}</b> — ${esc(q.e)}${q.k ? ` <span class="muted">(${esc(q.k)})</span>` : ""}</div>` : ""}
      <div class="drill-foot">
        <div>Keys: <kbd>1–4</kbd> or <kbd>A–D</kbd> answer · <kbd>Enter</kbd> next${q.custom ? ` · <button class="sm danger" id="delCustomBtn" style="margin-left:8px;">Delete custom Q</button>` : ""}</div>
        <button class="primary" id="pNextBtn" ${practice.done ? "" : "disabled"}>${practice.i === practice.qs.length - 1 ? "Finish list →" : "Next question →"}</button>
      </div>
    </div>`;

    $("#backLibBtn").onclick = () => setView("library");
    el.querySelectorAll("[data-opt]").forEach((b) => (b.onclick = () => answerPractice(+b.dataset.opt)));
    $("#pNextBtn").onclick = nextPractice;
    const delBtn = $("#delCustomBtn");
    if (delBtn) delBtn.onclick = () => {
      if (!confirm("Delete this custom question from your library?")) return;
      state.customQuestions = state.customQuestions.filter((x) => x.id !== q.id);
      saveState();
      practice.qs.splice(practice.i, 1);
      if (!practice.qs.length) return setView("library");
      if (practice.i >= practice.qs.length) practice.i = practice.qs.length - 1;
      practice.done = false; practice.qSecs = 0; practice.order = getOrder(practice.qs[practice.i].id, practice.seed);
      render();
    };
  }
  function answerPractice(dispIdx) {
    if (!practice || practice.done) return;
    const q = practice.qs[practice.i];
    const origIdx = practice.order[dispIdx];
    const ok = origIdx === q.a;
    practice.done = true;
    practice.selDisplay = dispIdx;
    if (ok) practice.right++;
    state.attempts.push({
      id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      qId: q.id,
      s: q.s,
      c: q.c,
      t: q.t,
      ok,
      selOrig: origIdx,
      secs: practice.qSecs,
      mode: "practice",
      listId: practice.listKey,
      ts: Date.now(),
    });
    saveState();
    render();
  }
  function nextPractice() {
    if (!practice || !practice.done) return;
    if (practice.i < practice.qs.length - 1) {
      practice.i++;
      practice.qSecs = 0;
      practice.done = false;
      practice.selDisplay = null;
      practice.order = getOrder(practice.qs[practice.i].id, practice.seed);
      render();
    } else {
      stopTick();
      practice.finished = true;
      state.listRuns.unshift({
        id: `lr-${Date.now()}`,
        listKey: practice.listKey,
        label: practice.label,
        size: practice.qs.length,
        done: practice.qs.length,
        correct: practice.right,
        totalSecs: practice.listSecs,
        avgSecs: practice.qs.length ? practice.listSecs / practice.qs.length : 0,
        ts: Date.now(),
      });
      state.listRuns = state.listRuns.slice(0, 200);
      saveState();
      render();
    }
  }

  /* ---------- tests ---------- */
  function renderTests(el) {
    const allQs = allQuestions();
    const chapters = [...new Set(allQs.map((q) => `${q.s}|${q.c}`))].sort();
    el.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">Tests · Same Question Library</div>
          <h1>Timed tests &amp; score tracker</h1>
          <p>Official NEET-UG marking: <span class="mono">+4</span> correct · <span class="mono">−1</span> wrong · <span class="mono">0</span> unattempted. Answers stay hidden until submit.</p>
        </div>
      </div>

      <div class="launch-grid">
        <div class="launch-item">
          <div class="eyebrow">Chapter Test</div>
          <h3>Single Chapter Drill</h3>
          <p>Timed test on all questions in any chapter under strict +4 / −1 / 0 exam scoring.</p>
          <div class="launch-row">
            <select id="tChapSel" style="max-width:100%;">
              ${chapters.map((k) => { const [s, c] = k.split("|"); return `<option value="${esc(k)}">${SUBJ_LABEL[s]}: ${esc(c)}</option>`; }).join("")}
            </select>
            <button class="primary sm" id="startChapTestBtn">Start Test</button>
          </div>
        </div>
        <div class="launch-item">
          <div class="eyebrow">Sectional · 45 min</div>
          <h3>Subject Test (45 Q)</h3>
          <p>45 randomly sampled questions from Physics, Chemistry, Botany, or Zoology.</p>
          <div class="launch-row">
            <select id="tSubjSel">
              ${SUBJECTS.map((s) => `<option value="${s}">${SUBJ_LABEL[s]} (45 Q)</option>`).join("")}
            </select>
            <button class="sm" id="startSubjTestBtn">Start Test</button>
          </div>
        </div>
        <div class="launch-item">
          <div class="eyebrow">Full Mock · 180 min · 720 Marks</div>
          <h3>NEET-UG Full Paper</h3>
          <p>180 compulsory questions (45 each P / C / B / Z), NTA color palette, no Section B.</p>
          <div class="launch-row">
            <button class="accent" id="startFullMockBtn">Launch Full Mock</button>
          </div>
        </div>
      </div>

      <div class="eyebrow" style="margin-bottom:8px;">Test &amp; Score History (${state.tests.length})</div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Test</th>
              <th class="r">Score</th>
              <th class="r">+4 / −1 / 0</th>
              <th class="r">Avg / Q</th>
              <th class="r">Total Time</th>
              <th class="r">Review</th>
            </tr>
          </thead>
          <tbody>
            ${state.tests.length ? state.tests.map((t) => `<tr>
              <td class="mono">${esc(t.date)}</td>
              <td><b>${esc(t.label)}</b></td>
              <td class="r mono"><b>${t.score} / ${t.maxScore}</b></td>
              <td class="r mono">${t.right} / ${t.wrong} / ${t.skip}</td>
              <td class="r mono">${fmtSec(t.qIds.length ? t.totalSecs / t.qIds.length : 0)}</td>
              <td class="r mono">${fmtTime(t.totalSecs)}</td>
              <td class="r"><button class="sm" data-rev="${esc(t.id)}">Review</button></td>
            </tr>`).join("") : `<tr><td colspan="7" class="muted" style="padding:24px 0;">No tests taken yet. Launch a list, chapter, subject, or full 180-Q mock above.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    $("#startChapTestBtn").onclick = () => {
      const [s, c] = $("#tChapSel").value.split("|");
      const qs = allQuestions().filter((q) => q.s === s && q.c === c);
      if (qs.length) startMock(qs, `Chapter Test · ${c}`, qs.length * 60);
    };
    $("#startSubjTestBtn").onclick = () => {
      const s = $("#tSubjSel").value;
      const pool = allQuestions().filter((q) => q.s === s);
      const qs = seededShuffle(pool, `st-${Date.now()}`).slice(0, 45);
      startMock(qs, `${SUBJ_LABEL[s]} Sectional (${qs.length} Q)`, qs.length * 60);
    };
    $("#startFullMockBtn").onclick = () => {
      const picked = [];
      const seed = `mock-${Date.now()}`;
      for (const s of SUBJECTS) {
        const pool = allQuestions().filter((q) => q.s === s);
        picked.push(...seededShuffle(pool, `${seed}-${s}`).slice(0, 45));
      }
      startMock(picked, `NEET-UG Full Mock #${state.tests.filter((t) => t.qIds.length === 180).length + 1}`, 180 * 60);
    };
    el.querySelectorAll("[data-rev]").forEach((b) => (b.onclick = () => {
      reviewTest = state.tests.find((t) => t.id === b.dataset.rev) || null;
      if (reviewTest) setView("review");
    }));
  }

  function startMock(qs, label, durationSecs) {
    const seed = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const orders = {};
    for (const q of qs) orders[q.id] = getOrder(q.id, seed);
    mock = {
      label,
      seed,
      qs,
      orders,
      i: 0,
      answers: Array(qs.length).fill(null),   // original option index
      visited: Array(qs.length).fill(false),
      marked: Array(qs.length).fill(false),
      qSecs: Array(qs.length).fill(0),
      leftSecs: durationSecs,
      elapsedSecs: 0,
    };
    mock.visited[0] = true;
    setView("mock");
    startMockTimer();
  }
  function startMockTimer() {
    stopTick();
    tickId = setInterval(() => {
      if (!mock || document.hidden) return;
      mock.elapsedSecs++;
      mock.qSecs[mock.i]++;
      mock.leftSecs = Math.max(0, mock.leftSecs - 1);
      const el = $("#mTimer");
      if (el) {
        el.textContent = fmtTime(mock.leftSecs);
        el.classList.toggle("warn", mock.leftSecs <= 300);
      }
      if (mock.leftSecs <= 0) submitMock();
    }, 1000);
  }
  function palClass(idx) {
    const ans = mock.answers[idx] !== null;
    const mk = mock.marked[idx];
    const vis = mock.visited[idx];
    if (ans && mk) return "ans-mark";
    if (mk) return "mark";
    if (ans) return "ans";
    if (vis) return "skip";
    return "";
  }
  function renderMock(el) {
    if (!mock) return setView("tests");
    const q = mock.qs[mock.i];
    const order = mock.orders[q.id];
    const curAns = mock.answers[mock.i];
    el.innerHTML = `<div class="mock-grid">
      <div>
        <div class="drill-top">
          <div>
            <div class="eyebrow">${esc(mock.label)} · +4 / −1 / 0 · ANSWERS HIDDEN</div>
            <div style="font-weight:700;font-size:15px;">Q <span class="num">${mock.i + 1}</span> / ${mock.qs.length} · <span style="color:${SUBJ_COLOR[q.s]}">${SUBJ_LABEL[q.s]}</span> · ${esc(q.c)}</div>
          </div>
          <div class="timers">
            <div class="timer-box"><small>Time left</small><b id="mTimer" class="${mock.leftSecs <= 300 ? "warn" : ""}">${fmtTime(mock.leftSecs)}</b></div>
          </div>
        </div>
        <div class="q-stem">${esc(q.q)}</div>
        <div class="opts">
          ${order.map((origIdx, dispIdx) => `<button class="opt ${curAns === origIdx ? "sel" : ""}" data-mopt="${origIdx}"><span class="k">${"ABCD"[dispIdx]}</span><span>${esc(q.o[origIdx])}</span></button>`).join("")}
        </div>
        <div class="drill-foot">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="mMarkBtn">${mock.marked[mock.i] ? "Unmark review" : "Mark for review"}</button>
            <button id="mClearBtn">Clear</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="mPrevBtn" ${mock.i === 0 ? "disabled" : ""}>← Prev</button>
            <button id="mNextBtn" class="primary">${mock.i === mock.qs.length - 1 ? "Save" : "Save & Next →"}</button>
            <button id="mSubmitBtn" class="accent">Submit Test</button>
          </div>
        </div>
      </div>
      <aside class="palette-box">
        <div class="eyebrow">Question Palette</div>
        <div class="pal-grid">
          ${mock.qs.map((_, idx) => `<button class="pal-btn ${palClass(idx)} ${idx === mock.i ? "cur" : ""}" data-jump="${idx}">${idx + 1}</button>`).join("")}
        </div>
        <div class="legend">
          <span><i style="background:var(--nta-green)"></i>Answered (${mock.answers.filter((a) => a !== null).length})</span>
          <span><i style="background:var(--nta-red)"></i>Skipped</span>
          <span><i style="background:var(--nta-purple)"></i>Marked (${mock.marked.filter(Boolean).length})</span>
          <span><i style="background:var(--nta-grey);border:1px solid var(--line)"></i>Not visited</span>
        </div>
      </aside>
    </div>`;

    el.querySelectorAll("[data-mopt]").forEach((b) => (b.onclick = () => { mock.answers[mock.i] = +b.dataset.mopt; render(); }));
    el.querySelectorAll("[data-jump]").forEach((b) => (b.onclick = () => { mock.i = +b.dataset.jump; mock.visited[mock.i] = true; render(); }));
    $("#mMarkBtn").onclick = () => { mock.marked[mock.i] = !mock.marked[mock.i]; render(); };
    $("#mClearBtn").onclick = () => { mock.answers[mock.i] = null; render(); };
    $("#mPrevBtn").onclick = () => { if (mock.i > 0) { mock.i--; mock.visited[mock.i] = true; render(); } };
    $("#mNextBtn").onclick = () => { if (mock.i < mock.qs.length - 1) { mock.i++; mock.visited[mock.i] = true; render(); } };
    $("#mSubmitBtn").onclick = () => {
      const unans = mock.answers.filter((a) => a === null).length;
      if (mock.leftSecs > 0 && unans > 0 && !confirm(`Submit test with ${unans} unanswered question(s)?`)) return;
      submitMock();
    };
  }
  function submitMock() {
    if (!mock) return;
    stopTick();
    let right = 0, wrong = 0, skip = 0;
    const bySubj = {};
    for (const s of SUBJECTS) bySubj[s] = { r: 0, w: 0, sk: 0, score: 0, secs: 0 };

    const ts = Date.now();
    for (let idx = 0; idx < mock.qs.length; idx++) {
      const q = mock.qs[idx];
      const ans = mock.answers[idx];
      const secs = mock.qSecs[idx] || 0;
      bySubj[q.s].secs += secs;
      if (ans === null) {
        skip++;
        bySubj[q.s].sk++;
      } else {
        const ok = ans === q.a;
        if (ok) { right++; bySubj[q.s].r++; bySubj[q.s].score += 4; }
        else { wrong++; bySubj[q.s].w++; bySubj[q.s].score -= 1; }
        state.attempts.push({
          id: `ta-${ts}-${idx}`,
          qId: q.id, s: q.s, c: q.c, t: q.t, ok,
          selOrig: ans, secs, mode: "test", listId: mock.label, ts,
        });
      }
    }
    const score = right * 4 - wrong;
    const maxScore = mock.qs.length * 4;
    const rec = {
      id: `test-${ts}`,
      date: todayISO(),
      label: mock.label,
      qIds: mock.qs.map((q) => q.id),
      seed: mock.seed,
      orders: mock.orders,
      answers: mock.answers,
      score, maxScore, right, wrong, skip,
      totalSecs: mock.elapsedSecs,
      bySubj,
      ts,
    };
    state.tests.unshift(rec);
    state.tests = state.tests.slice(0, 100);
    saveState();
    reviewTest = rec;
    mock = null;
    setView("review");
  }

  function renderReview(el) {
    if (!reviewTest) return setView("tests");
    const t = reviewTest;
    const map = qByIdMap();
    const acc = (t.right + t.wrong) ? Math.round((100 * t.right) / (t.right + t.wrong)) : 0;
    el.innerHTML = `
      <div class="page-head">
        <div>
          <button class="sm" id="revBackBtn" style="margin-bottom:8px;">← Back to Tests</button>
          <div class="eyebrow">Test Result · ${esc(t.date)}</div>
          <h1>${esc(t.label)}</h1>
        </div>
        <div class="mono" style="font-size:32px;font-weight:700;">${t.score} <span class="muted" style="font-size:18px;">/ ${t.maxScore}</span></div>
      </div>

      <div class="kpi-strip">
        <div class="kpi"><div class="lbl">+4 / −1 / 0</div><div class="k-val num">${t.right} / ${t.wrong} / ${t.skip}</div></div>
        <div class="kpi"><div class="lbl">Accuracy (attempted)</div><div class="k-val num">${acc}%</div></div>
        <div class="kpi"><div class="lbl">Avg / Question</div><div class="k-val num">${fmtSec(t.qIds.length ? t.totalSecs / t.qIds.length : 0)}</div></div>
        <div class="kpi"><div class="lbl">Total Time</div><div class="k-val num">${fmtTime(t.totalSecs)}</div></div>
      </div>

      <div class="eyebrow" style="margin-bottom:8px;">Per-Subject Breakdown</div>
      <div style="margin-bottom:28px;">
        ${SUBJECTS.filter((s) => (t.bySubj[s].r + t.bySubj[s].w + t.bySubj[s].sk) > 0).map((s) => {
          const b = t.bySubj[s];
          const tot = b.r + b.w + b.sk;
          return `<div class="subj-row" style="grid-template-columns:120px 1fr 120px 80px;">
            <span><i class="subj-tag" style="background:${SUBJ_COLOR[s]}"></i>${SUBJ_LABEL[s]}</span>
            <span class="mono small muted">${b.r} right · ${b.w} wrong · ${b.sk} skip</span>
            <span class="mono r"><b>${b.score} / ${tot * 4}</b></span>
            <span class="mono r muted">${fmtSec(tot ? b.secs / tot : 0)}/Q</span>
          </div>`;
        }).join("")}
      </div>

      <div class="eyebrow" style="margin-bottom:8px;">Question-by-Question Review (exact option order answered)</div>
      ${t.qIds.map((qId, idx) => {
        const q = map.get(qId);
        if (!q) return "";
        const order = t.orders[qId] || [0, 1, 2, 3];
        const selOrig = t.answers[idx];
        const tag = selOrig === null ? `<span class="badge">unattempted (0)</span>` : selOrig === q.a ? `<span class="badge good">+4</span>` : `<span class="badge bad">−1</span>`;
        return `<div class="review-item">
          <div class="eyebrow">Q${idx + 1} · ${SUBJ_LABEL[q.s]} · ${esc(q.c)} ${tag}</div>
          <div style="font-weight:500;max-width:68ch;margin:4px 0 8px;">${esc(q.q)}</div>
          <div class="review-opts">
            ${order.map((origIdx, dispIdx) => {
              let cls = "review-opt";
              if (origIdx === q.a) cls += " right";
              else if (origIdx === selOrig) cls += " wrong";
              return `<div class="${cls}"><b class="mono" style="margin-right:8px;">${"ABCD"[dispIdx]}</b>${esc(q.o[origIdx])}</div>`;
            }).join("")}
          </div>
          <div class="small muted" style="max-width:68ch;">${esc(q.e)}</div>
        </div>`;
      }).join("")}
    `;
    $("#revBackBtn").onclick = () => setView("tests");
  }

  /* ---------- insights ---------- */
  function renderInsights(el) {
    const stats = buildStats();
    const qMap = qByIdMap();
    const maxSubjSec = Math.max(1, ...SUBJECTS.map((s) => stats.bySubj[s].a ? stats.bySubj[s].secs / stats.bySubj[s].a : 0));

    el.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">Timing Telemetry · Weakness Detection</div>
          <h1>Insights</h1>
          <p>Computed live from your Practice lists and Timed Tests (${stats.totalA} total attempts).</p>
        </div>
        ${stats.repeatedIds.length ? `<button class="danger" id="insRetryBtn">Retry repeated (${stats.repeatedIds.length})</button>` : ""}
      </div>

      <div class="kpi-strip">
        <div class="kpi"><div class="lbl">Avg List Time</div><div class="k-val num">${stats.avgListSecs != null ? fmtTime(stats.avgListSecs) : "—"}</div><div class="k-sub">${state.listRuns.length} completed list(s)</div></div>
        <div class="kpi"><div class="lbl">Avg / Question</div><div class="k-val num">${stats.avgQSecs != null ? fmtSec(stats.avgQSecs) : "—"}</div><div class="k-sub">across ${stats.totalA} attempt(s)</div></div>
        <div class="kpi"><div class="lbl">Overall Accuracy</div><div class="k-val num">${stats.accPct != null ? stats.accPct.toFixed(1) + "%" : "—"}</div><div class="k-sub">${stats.totalC} right · ${stats.totalW} wrong</div></div>
        <div class="kpi"><div class="lbl">Repeated Mistakes</div><div class="k-val num" style="color:${stats.repeatedIds.length ? "var(--bad)" : "inherit"}">${stats.repeatedIds.length}</div><div class="k-sub">missed ≥ 2 times</div></div>
      </div>

      <div class="two-col">
        <div>
          <div class="eyebrow" style="margin-bottom:8px;">Avg Time &amp; Accuracy by Subject</div>
          ${SUBJECTS.map((s) => {
            const b = stats.bySubj[s];
            const avg = b.a ? b.secs / b.a : 0;
            const acc = b.a ? Math.round((100 * b.c) / b.a) : null;
            return `<div class="subj-row">
              <span><i class="subj-tag" style="background:${SUBJ_COLOR[s]}"></i>${SUBJ_LABEL[s]}</span>
              <div class="track"><i style="width:${b.a ? Math.max(4, Math.round((100 * avg) / maxSubjSec)) : 0}%;background:${SUBJ_COLOR[s]}"></i></div>
              <span class="mono r">${b.a ? fmtSec(avg) + "/Q" : "—"}</span>
              <span class="mono r">${acc != null ? acc + "%" : "—"}</span>
            </div>`;
          }).join("")}

          <div class="eyebrow" style="margin:28px 0 8px;">Recent Per-List Timing</div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>List</th><th class="r">Total</th><th class="r">Avg / Q</th><th class="r">Acc</th></tr></thead>
              <tbody>
                ${state.listRuns.length ? state.listRuns.slice(0, 10).map((r) => `<tr>
                  <td>${esc(r.label)}</td>
                  <td class="r mono">${fmtTime(r.totalSecs)}</td>
                  <td class="r mono">${fmtSec(r.avgSecs)}</td>
                  <td class="r mono">${Math.round((100 * r.correct) / r.size)}%</td>
                </tr>`).join("") : `<tr><td colspan="4" class="muted" style="padding:18px 0;">Complete a practice list to record per-list timing.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div class="eyebrow" style="margin-bottom:8px;">Weak Topics (&lt; 65% accuracy, min 2 attempts)</div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Chapter</th><th class="r">Acc</th><th class="r">Avg</th><th class="r">Action</th></tr></thead>
              <tbody>
                ${stats.weakChapters.length ? stats.weakChapters.map((ch) => `<tr>
                  <td><i class="subj-tag" style="background:${SUBJ_COLOR[ch.s]}"></i>${esc(ch.c)}</td>
                  <td class="r mono" style="color:var(--bad)">${Math.round((100 * ch.ok) / ch.a)}%</td>
                  <td class="r mono">${fmtSec(ch.secs / ch.a)}</td>
                  <td class="r"><button class="sm" data-wchap="${esc(ch.s + "|" + ch.c)}">Practice</button></td>
                </tr>`).join("") : `<tr><td colspan="4" class="muted" style="padding:18px 0;">No weak chapters flagged yet.</td></tr>`}
              </tbody>
            </table>
          </div>

          <div class="eyebrow" style="margin:28px 0 8px;">Repeated Mistakes (Missed ≥ 2 Times)</div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Question</th><th class="r">Misses</th><th class="r">Retry</th></tr></thead>
              <tbody>
                ${stats.repeatedIds.length ? stats.repeatedIds.slice(0, 12).map((r) => {
                  const q = qMap.get(r.qId);
                  return `<tr>
                    <td class="small">${esc(q ? q.q.slice(0, 90) + (q.q.length > 90 ? "…" : "") : r.qId)}</td>
                    <td class="r mono" style="color:var(--bad)">${r.misses}×</td>
                    <td class="r"><button class="sm" data-rq="${esc(r.qId)}">Retry</button></td>
                  </tr>`;
                }).join("") : `<tr><td colspan="3" class="muted" style="padding:18px 0;">No repeated mistakes yet.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const rb = $("#insRetryBtn");
    if (rb) rb.onclick = () => {
      const qs = stats.repeatedIds.map((r) => qMap.get(r.qId)).filter(Boolean);
      if (qs.length) startPractice(qs, "Repeated mistakes", "repeated");
    };
    el.querySelectorAll("[data-wchap]").forEach((b) => (b.onclick = () => {
      const [s, c] = b.dataset.wchap.split("|");
      const qs = allQuestions().filter((q) => q.s === s && q.c === c);
      if (qs.length) startPractice(qs, `Weak chapter · ${c}`, `weak|${s}|${c}`);
    }));
    el.querySelectorAll("[data-rq]").forEach((b) => (b.onclick = () => {
      const q = qMap.get(b.dataset.rq);
      if (q) startPractice([q], "Repeated mistake retry", `retry|${q.id}`);
    }));
  }

  /* ---------- data ---------- */
  function renderData(el) {
    const msg = ui.dataMsg ? `<div class="notice ${ui.dataMsg.ok ? "good" : "bad"}">${esc(ui.dataMsg.text)}</div>` : "";
    el.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">No Password · Local-First Storage</div>
          <h1>Data &amp; backups</h1>
          <p>All attempts, timings, test scores, and custom questions stay in this browser (<span class="mono">localStorage</span>). Export JSON anytime to back up or move devices.</p>
        </div>
      </div>
      ${msg}
      <div class="table-wrap">
        <table>
          <tbody>
            <tr>
              <td><b>Export full backup</b><div class="small muted">Downloads ${state.attempts.length} attempts, ${state.listRuns.length} list runs, ${state.tests.length} tests, and ${state.customQuestions.length} custom questions.</div></td>
              <td class="r"><button class="primary" id="exportBtn">Export JSON</button></td>
            </tr>
            <tr>
              <td><b>Import backup or bulk questions JSON</b><div class="small muted">Accepts a full backup JSON or an array of custom question objects (<code>{s,c,t,d,q,o:[4],a:0-3,e}</code>).</div></td>
              <td class="r">
                <input type="file" id="importFile" accept=".json,application/json" hidden>
                <button id="importBtn">Import JSON</button>
              </td>
            </tr>
            <tr>
              <td><b>Reset progress only</b><div class="small muted">Clears attempts, list runs, and test history. Keeps the 1,221 syllabus questions &amp; your custom questions.</div></td>
              <td class="r"><button class="danger" id="resetProgBtn">Reset progress</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
    $("#exportBtn").onclick = () => {
      const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...state }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `neet-prep-backup-${todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      ui.dataMsg = { ok: true, text: "Backup JSON downloaded." };
      render();
    };
    $("#importBtn").onclick = () => $("#importFile").click();
    $("#importFile").onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      file.text().then((txt) => {
        try {
          const data = JSON.parse(txt);
          if (Array.isArray(data)) {
            let added = 0;
            for (const row of data) {
              if (!SUBJECTS.includes(row.s) || !row.c || !row.q || !Array.isArray(row.o) || row.o.length !== 4 || ![0, 1, 2, 3].includes(+row.a)) continue;
              state.customQuestions.push({
                id: row.id || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                s: row.s, u: row.u || row.c, c: String(row.c).trim(), t: String(row.t || "Custom").trim(),
                d: ["easy", "medium", "hard"].includes(row.d) ? row.d : "medium",
                q: String(row.q).trim(), o: row.o.map((x) => String(x).trim()), a: +row.a,
                e: String(row.e || "").trim(), k: String(row.k || "").trim(), custom: true,
              });
              added++;
            }
            saveState();
            ui.dataMsg = { ok: added > 0, text: added ? `Imported ${added} custom question(s).` : "No valid question rows found." };
          } else if (data && typeof data === "object") {
            state = { ...defaultState(), ...data, version: 2 };
            saveState();
            applyTheme();
            ui.dataMsg = { ok: true, text: `Restored backup (${state.attempts.length} attempts, ${state.tests.length} tests, ${state.customQuestions.length} custom Qs).` };
          } else {
            throw new Error("Invalid JSON structure");
          }
        } catch (err) {
          ui.dataMsg = { ok: false, text: `Import failed: ${err.message}` };
        }
        render();
      });
    };
    $("#resetProgBtn").onclick = () => {
      if (!confirm("Reset all attempts, list timings, and test history? Your custom questions and syllabus bank stay safe.")) return;
      state.attempts = [];
      state.listRuns = [];
      state.tests = [];
      saveState();
      ui.dataMsg = { ok: true, text: "Progress reset. Question bank intact." };
      render();
    };
  }

  /* ---------- add question modal ---------- */
  function fillChapterDatalist() {
    const subj = $("#aqSubj").value;
    const chs = [...new Set(allQuestions().filter((q) => q.s === subj).map((q) => q.c))].sort();
    $("#chapDatalist").innerHTML = chs.map((c) => `<option value="${esc(c)}">`).join("");
  }
  function openAddModal() {
    $("#aqErr").textContent = "";
    $("#addForm").reset();
    if (ui.subj !== "all") $("#aqSubj").value = ui.subj;
    if (ui.chapter !== "all") $("#aqChap").value = ui.chapter;
    fillChapterDatalist();
    $("#addModal").classList.add("on");
    $("#aqStem").focus();
  }
  function closeAddModal() {
    $("#addModal").classList.remove("on");
  }
  $("#aqSubj").onchange = fillChapterDatalist;
  $("#closeAddBtn").onclick = closeAddModal;
  $("#addModal").onclick = (e) => { if (e.target === $("#addModal")) closeAddModal(); };
  $("#addForm").onsubmit = (e) => {
    e.preventDefault();
    const opts = [0, 1, 2, 3].map((i) => $(`#aqO${i}`).value.trim());
    if (new Set(opts).size !== 4) {
      $("#aqErr").textContent = "All 4 options must be distinct.";
      return;
    }
    const q = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      s: $("#aqSubj").value,
      u: $("#aqChap").value.trim(),
      c: $("#aqChap").value.trim(),
      t: $("#aqTopic").value.trim() || "Custom",
      d: $("#aqDiff").value,
      q: $("#aqStem").value.trim(),
      o: opts,
      a: +$("#aqAns").value,
      e: $("#aqExp").value.trim(),
      k: $("#aqConcept").value.trim(),
      custom: true,
    };
    state.customQuestions.push(q);
    saveState();
    closeAddModal();
    render();
  };

  /* ---------- keyboard shortcuts ---------- */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if ($("#addModal").classList.contains("on")) return closeAddModal();
      if (ui.view === "practice") return setView("library");
      return;
    }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $("#addModal").classList.contains("on")) return;
    if (ui.view === "practice" && practice && !practice.finished) {
      const k = e.key.toLowerCase();
      if (!practice.done) {
        if (/^[1-4]$/.test(k)) return answerPractice(+k - 1);
        if ("abcd".includes(k)) return answerPractice("abcd".indexOf(k));
      } else if (e.key === "Enter") {
        return nextPractice();
      }
    }
  });

  /* ---------- wire header + SW ---------- */
  document.querySelectorAll("#nav button").forEach((b) => (b.onclick = () => setView(b.dataset.v)));
  $("#themeBtn").onclick = () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveState();
    applyTheme();
  };

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").then((reg) => {
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              $("#updateBar").classList.add("on");
              $("#reloadBtn").onclick = () => nw.postMessage("SKIP_WAITING");
            }
          });
        });
        navigator.serviceWorker.addEventListener("controllerchange", () => location.reload());
      }).catch(() => {});
    });
  }

  /* ---------- boot ---------- */
  async function boot() {
    applyTheme();
    try {
      await Promise.all([loadMeta(), loadAllSubjects()]);
      render();
    } catch (err) {
      $("#app").innerHTML = `<div class="notice bad"><b>Failed to load question bank:</b> ${esc(err.message)}</div>`;
    }
  }
  boot();
})();
