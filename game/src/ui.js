// ui.js — MORPH's DOM layer: renders core.js state, forwards
// keyboard/mouse input, runs the ladder clock. All rules live in
// core.js; this file only draws and listens.

import {
  createRun, startLadder, submitRung, useHint, armWild,
  failLadder, advance, rankFor, lockCount,
} from "./core.js";
import { LADDERS } from "./words.js";

const $ = (id) => document.getElementById(id);
const els = {
  score: $("uiScore"), best: $("uiBest"), hearts: $("hearts"), pips: $("pips"),
  rungs: $("rungs"), targetTiles: $("targetTiles"), startTiles: $("startTiles"),
  goalTiles: $("goalTiles"), editTiles: $("editTiles"), editLabel: $("editLabel"),
  hintGhost: $("hintGhost"), msg: $("msg"), timerFill: $("timerFill"),
  uiTime: $("uiTime"), uiPar: $("uiPar"), comboBig: $("comboBig"),
  comboSub: $("comboSub"), comboFill: $("comboFill"), ladderInfo: $("ladderInfo"),
  kb: $("kb"), floatPts: $("floatPts"),
  title: $("titleScreen"), result: $("resultScreen"),
  btnWild: $("btnWild"), btnHint: $("btnHint"),
};

let run = null;
let edit = [];       // letters currently in the edit row
let sel = 0;         // selected tile index
let timer = null;
let best = Number(localStorage.getItem("morph-best") || 0);
els.best.textContent = best;

function tiles(word, cls, target) {
  return [...word].map((ch, i) => {
    const lock = target && word[i] === target[i] ? " lock" : "";
    return `<div class="wt ${cls}${lock}">${ch}</div>`;
  }).join("");
}

function miniTiles(word, prev, target) {
  return [...word].map((ch, i) => {
    const lock = word[i] === target[i] ? " lock" : "";
    const changed = prev && word[i] !== prev[i] ? " changed" : "";
    return `<div class="mt${lock}${changed}">${ch}</div>`;
  }).join("");
}

function setMsg(text, kind) {
  els.msg.textContent = text;
  els.msg.className = kind || "";
}

function render() {
  if (!run) return;
  const cur = run.current;
  els.score.textContent = run.score;
  els.hearts.innerHTML = [0, 1, 2].map((i) =>
    `<span class="${i < run.hearts ? "" : "lost"}">&#9829;</span>`).join("");
  els.pips.innerHTML = LADDERS.map((_, i) => {
    let cls = "pip";
    const res = run.results[i];
    if (res) cls += res.finished ? " done" : " failed";
    else if (i === run.ladderIndex) cls += " now";
    return `<div class="${cls}">${i + 1}</div>`;
  }).join("");
  if (!cur) return;
  const target = cur.ladder.target;
  els.startTiles.innerHTML = tiles(cur.ladder.start, "", null);
  els.goalTiles.innerHTML = tiles(target, "target", cur.word);
  els.targetTiles.innerHTML = tiles(target, "target", cur.word);
  els.rungs.innerHTML = cur.rungs.map((w, i) => {
    const pts = i === 0 ? "" : `<span class="pts">+${cur.rungPoints[i - 1]}</span>`;
    return `<div class="rungRow"><span class="n">${i}</span><div class="miniTiles">${miniTiles(w, cur.rungs[i - 1], target)}</div>${pts}</div>`;
  }).join("") + (cur.done ? "" :
    `<div class="rungRow ghost"><span class="n">${cur.rungs.length}</span><div class="miniTiles">${miniTiles(edit.join(""), cur.word, target)}</div></div>`);
  els.editTiles.innerHTML = edit.map((ch, i) => {
    const changed = ch !== cur.word[i] ? " changed" : "";
    const lockedNow = ch === target[i] && cur.word[i] !== target[i] ? " lockedNow" : "";
    return `<div class="wt edit${i === sel ? " sel" : ""}${changed}${lockedNow}" data-i="${i}">${ch}</div>`;
  }).join("");
  els.editTiles.querySelectorAll(".wt").forEach((el) => {
    el.addEventListener("click", () => { sel = Number(el.dataset.i); render(); });
  });
  els.editLabel.textContent = cur.wildArmed
    ? "WILD ARMED — CHANGE TWO LETTERS THIS RUNG"
    : "CHANGE ONE LETTER — CLICK A TILE, THEN TYPE";
  els.uiPar.textContent = cur.par;
  els.comboBig.innerHTML = "&times;" + cur.combo.toFixed(1);
  els.comboFill.style.width = ((cur.combo - 1) / 2 * 100) + "%";
  els.comboSub.textContent = cur.comboStreak > 0
    ? `Echo ringing: ${cur.comboStreak} locking rung${cur.comboStreak > 1 ? "s" : ""} in a row. Keep locking to grow it.`
    : "Lock a letter that matches the target to start an echo.";
  els.ladderInfo.innerHTML =
    `<p><b>${cur.ladder.name}</b><br>${cur.ladder.start} &#10132; ${target}<br>` +
    `Par ${cur.par} rungs &middot; rung ${cur.rungs.length - 1} so far<br>` +
    `Hints left ${2 - cur.hintsUsed} &middot; Wild ${cur.wildUsed ? "spent" : cur.wildArmed ? "armed" : "ready"}</p>`;
  els.btnWild.disabled = cur.wildUsed || cur.done;
  els.btnWild.className = "btnSub" + (cur.wildArmed ? " armed" : "");
  els.btnHint.disabled = cur.hintsUsed >= 2 || cur.done;
  renderTimer();
}

function renderTimer() {
  const cur = run && run.current;
  if (!cur) return;
  const pct = Math.max(0, cur.secondsLeft / cur.ladder.seconds * 100);
  els.timerFill.style.width = pct + "%";
  els.timerFill.className = cur.secondsLeft <= 10 ? "low" : "";
  els.uiTime.textContent = Math.max(0, cur.secondsLeft);
}

function floatPoints(text) {
  const r = els.editTiles.getBoundingClientRect();
  els.floatPts.textContent = text;
  els.floatPts.style.left = (r.left + r.width / 2 - 30) + "px";
  els.floatPts.style.top = (r.top - 34) + "px";
  els.floatPts.animate(
    [{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-42px)" }],
    { duration: 900, easing: "ease-out" });
}

function resetEdit() {
  edit = [...run.current.word];
  sel = edit.findIndex((ch, i) => ch !== run.current.ladder.target[i]);
  if (sel < 0) sel = 0;
  els.hintGhost.textContent = "";
}

function beginLadder() {
  startLadder(run);
  resetEdit();
  const cur = run.current;
  setMsg(`Ladder ${run.ladderIndex + 1}: ${cur.ladder.name} — turn ${cur.ladder.start} into ${cur.ladder.target} in ${cur.par} rungs.`);
  render();
  clearInterval(timer);
  timer = setInterval(() => {
    if (!run.current || run.current.done) return;
    run.current.secondsLeft -= 1;
    renderTimer();
    if (run.current.secondsLeft <= 0) {
      failLadder(run, "time");
      setMsg("Time! The ladder clock ran out — one heart gone.", "bad");
      render();
      setTimeout(next, 1400);
    }
  }, 1000);
}

function next() {
  clearInterval(timer);
  const nxt = advance(run);
  if (!nxt || run.over) return showResults();
  beginLadder();
}

function showResults() {
  clearInterval(timer);
  if (run.score > best) { best = run.score; localStorage.setItem("morph-best", best); els.best.textContent = best; }
  const { rank, title } = rankFor(run);
  const finished = run.results.filter((r) => r.finished).length;
  $("resultTitle").textContent = finished === LADDERS.length ? "ALL FIVE LADDERS CLIMBED" : "THE CLIMB ENDS";
  $("rankBig").textContent = rank;
  $("rankName").textContent = title;
  $("resultRows").innerHTML = run.results.map((r) =>
    `<div class="resRow"><span>${r.start} &#10132; ${r.target} <small>(${r.name})</small></span>` +
    (r.finished
      ? `<span class="ok">${r.rungs}/${r.par} rungs &middot; +${r.points}</span>`
      : `<span class="no">${r.why === "time" ? "timed out" : "gave up"} &middot; +${r.points}</span>`) +
    `</div>`).join("");
  $("finalScore").innerHTML = `FINAL SCORE <span>${run.score}</span>`;
  els.result.classList.remove("hidden");
}

function doSubmit() {
  if (!run || !run.current || run.current.done) return;
  const res = submitRung(run, edit.join(""));
  if (!res.ok) {
    setMsg(res.reason, "bad");
    els.editTiles.classList.remove("shake");
    void els.editTiles.offsetWidth;
    els.editTiles.classList.add("shake");
    return;
  }
  floatPoints("+" + res.gained);
  if (res.finished) {
    setMsg(`Ladder climbed! +${res.gained} rung, +${res.bonus} completion bonus.`, "good");
    render();
    setTimeout(next, 1500);
    return;
  }
  setMsg(res.newLocks > 0
    ? `Locked! ${res.newLocks} new letter${res.newLocks > 1 ? "s" : ""} on target — echo at ×${res.combo.toFixed(1)}.`
    : "Rung accepted. Keep morphing.", "good");
  resetEdit();
  render();
}

function typeLetter(ch) {
  if (!run || !run.current || run.current.done) return;
  edit[sel] = ch;
  sel = Math.min(edit.length - 1, sel + 1);
  render();
}

document.addEventListener("keydown", (e) => {
  if (!els.title.classList.contains("hidden")) {
    if (e.key === "Enter") startGame();
    return;
  }
  if (!els.result.classList.contains("hidden")) {
    if (e.key === "Enter") startGame();
    return;
  }
  if (/^[a-zA-Z]$/.test(e.key)) typeLetter(e.key.toUpperCase());
  else if (e.key === "Enter") doSubmit();
  else if (e.key === "ArrowLeft") { sel = Math.max(0, sel - 1); render(); }
  else if (e.key === "ArrowRight") { sel = Math.min(edit.length - 1, sel + 1); render(); }
  else if (e.key === "Backspace") { edit[sel] = run.current.word[sel]; render(); }
});

$("btnSubmit").addEventListener("click", doSubmit);
els.btnWild.addEventListener("click", () => {
  if (armWild(run)) { setMsg("Wild armed: this rung may change two letters (−75).", ""); render(); }
});
els.btnHint.addEventListener("click", () => {
  const hint = useHint(run);
  if (hint) {
    els.hintGhost.textContent = "Try: " + hint;
    setMsg("Hint bought for 40. The ghost word is on a shortest path.", "");
    render();
  } else setMsg("No hints left on this ladder.", "bad");
});
$("btnGiveUp").addEventListener("click", () => {
  if (!run.current || run.current.done) return;
  failLadder(run, "gave up");
  setMsg("Ladder abandoned — one heart gone.", "bad");
  render();
  setTimeout(next, 1200);
});

// On-screen keyboard (mouse/touch play).
const KB_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
els.kb.innerHTML = KB_ROWS.map((row, r) =>
  `<div class="kbRow">${[...row].map((ch) => `<button class="key" data-k="${ch}">${ch}</button>`).join("")}` +
  (r === 2 ? `<button class="key wide" data-k="ENTER">ENTER</button><button class="key wide" data-k="BACK">&#9003;</button>` : "") +
  `</div>`).join("");
els.kb.querySelectorAll(".key").forEach((el) => {
  el.addEventListener("click", () => {
    const k = el.dataset.k;
    if (k === "ENTER") doSubmit();
    else if (k === "BACK") { edit[sel] = run.current.word[sel]; render(); }
    else typeLetter(k);
  });
});

// Title-screen worked example: CAT -> COT -> DOT -> DOG.
$("example").innerHTML = ["CAT", "COT", "DOT", "DOG"].map((w, i) =>
  (i ? `<span class="arr">&#10132;</span>` : "") +
  `<div class="wordTiles">${[...w].map((ch, j) =>
    `<div class="wt" style="width:44px;height:50px;font-size:22px;${w[j] === "DOG"[j] ? "background:var(--teal);color:#06231c;" : ""}">${ch}</div>`).join("")}</div>`
).join("");

function startGame() {
  els.title.classList.add("hidden");
  els.result.classList.add("hidden");
  run = createRun();
  beginLadder();
}
$("btnStart").addEventListener("click", startGame);
$("btnAgain").addEventListener("click", startGame);

// Idle backdrop behind the title sheet: ladder 1 at rest.
run = createRun();
startLadder(run);
resetEdit();
render();
