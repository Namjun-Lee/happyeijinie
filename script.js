/* =====================================================================
   FOODS: add your own here. Each drawing lives in a 100 x 100 box.
   name   label in the tray
   crumb  colour of the crumbs
   say    what she says after eating (one is picked at random)
   mood   "happy" | "sour" | "spicy" | "meh"
   To use a photo instead of a drawing, put it in the photos folder and write:
   art: '<image href="photos/cake.PNG" width="100" height="100"/>'
   ===================================================================== */
const FOODS = [
  { name: "Krispy Kreme", crumb: "#ffffff", mood: "happy", say: ["도넛은 공기임", "다른 맛 더 없어?"],
    art: `<image href="photos/donut.PNG" width="100" height="100"/>`},
  { name: "HiBowl", crumb: "#ff0000", mood: "happy", say: ["개마싯음", "오빠 나 아이스크림도 만들어줘"],
    art: `<image href="photos/malatang.PNG" width="100" height="100"/>`},
  { name: "엽떡", crumb: "#ff0000", mood: "spicy", say: ["와 존맛탱", "오빠도 먹을래?"],
    art: `<image href="photos/tteokbokki.PNG" width="100" height="100"/>`},
  { name: "젤리", crumb: "#ffffff", mood: "sour", say: ["오빠 담에 젤리 얼먹하자", "fresh picked 갈까?"],
    art: `<image href="photos/gummies.PNG" width="100" height="100"/>`},
  { name: "Timbits", crumb: "#ffffff", mood: "happy", say: ["아니 왜 elf snowball 안 사옴", "걍 공기임"],
    art: `<image href="photos/donut-holes.PNG" width="100" height="100"/>`},
  { name: "집밥", crumb: "#ffffff", mood: "love", say: ["난 오빠 밥이 젤 맛있음", "평생 오빠 밥 먹을래"],
    art: `<image href="photos/bulgogi.PNG" width="100" height="100"/>`},
  { name: "ALCOHOL", crumb: "#0439fa", mood: "love", say: ["한병 더 가져오셈", "오늘 무리할거임", "오해하지마 나 술 안 좋아해"],
    art: `<image href="photos/soju.PNG" width="100" height="100"/>`},
    { name: "불닭", crumb: "#ff0000", mood: "spicy", say: ["오빠 나 물 좀 가져다줘", "좀 매운데"],
    art: `<image href="photos/buldak.PNG" width="100" height="100"/>`},
  { name: "greens", crumb: "#08601c", mood: "meh", say: ["개별로임", "다른거 가져와라", "우웩"],
    art: `<image href="photos/greens.PNG" width="100" height="100"/>`},
];

/* ---------- small helpers ---------- */
const $ = s => document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const lastPick = new Map();              // remembers the last line used from each list
const pick = a => {
  const key = a.join("|");
  const fresh = a.filter(x => x !== lastPick.get(key));
  const list = fresh.length ? fresh : a;
  const choice = list[Math.floor(Math.random() * list.length)];
  lastPick.set(key, choice);
  return choice;
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SVG = art => `<svg viewBox="0 0 100 100" aria-hidden="true">${art}</svg>`;

/* ---------- sound (made in code, no audio files) ---------- */
let audio = null, soundOn = true;
function wakeAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!audio && AC) audio = new AC();
  if (audio && audio.state === "suspended") audio.resume();
}
function crunch(volume = .35) {
  if (!audio || !soundOn) return;
  const len = Math.floor(audio.sampleRate * .13);
  const buffer = audio.createBuffer(1, len, audio.sampleRate);
  const d = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .3 ? 1 : .25) * (1 - i / len) ** 2;
  const src = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
  src.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = 1100 + Math.random() * 900;
  filter.Q.value = .7;
  gain.gain.value = volume;
  src.connect(filter).connect(gain).connect(audio.destination);
  src.start();
}
function gulp() {
  if (!audio || !soundOn) return;
  const t = audio.currentTime, osc = audio.createOscillator(), gain = audio.createGain();
  osc.frequency.setValueAtTime(330, t);
  osc.frequency.exponentialRampToValueAtTime(95, t + .16);
  gain.gain.setValueAtTime(.22, t);
  gain.gain.exponentialRampToValueAtTime(.001, t + .2);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + .22);
}
/* ---------- sticky note ---------- */
const wishLine = food => `오빠 나 ${food} 먹고 시펑`;   // what she says

function showNote(open) {
  $("#note").classList.toggle("show", open);
  $("#sound").setAttribute("aria-expanded", open);
  if (open) $("#wish").focus();
}
$("#sound").onclick = () => showNote(!$("#note").classList.contains("show"));

$("#note").onsubmit = async e => {
  e.preventDefault();
  const food = $("#wish").value.trim();
  if (!food) return;
  $("#wish").value = "";
  $("#wish").blur();
  showNote(false);
  $("#words").textContent = wishLine(food);
  for (let i = 0; i < 4 && !eating && !active; i++) {   // her lips move while she says it
    face("open");
    await wait(150);
    if (!eating && !active) face("closed");
    await wait(130);
  }
};

/* ---------- the photos ----------
   Three real photos, stacked: closed, open and bite. face("open") shows one of them.
   The numbers are places in the photos, as fractions (0 = left/top, 1 = right/bottom). */
const MOUTH = { x: 0.464, y: 0.676 };     // her lips
const HELD  = { x: 0.529, y: 0.801 };     // the snack she is holding in the bite photo
const FOCUS = { x: 0.52, y: 0.672 };     // keep this near the middle of the screen
const photo = $("#photo"), stage = $("#stage");
const faces = [...photo.children];
const face = name => faces.forEach(i => i.classList.toggle("on", i.dataset.face === name));
let view = { x: 0, y: 0, w: 1, h: 1 };

function fitPhoto() {
  const W = stage.clientWidth, H = stage.clientHeight, iw = faces[0].naturalWidth, ih = faces[0].naturalHeight;
  if (!iw) return;
  const h = H, w = iw * H / ih;          // always show the full height of the photo
  const wide = w < W;                    // laptop: there is room left over on the right
  view = { w, h, x: wide ? 0 : clamp(W / 2 - FOCUS.x * w, W - w, 0), y: 0 };
  Object.assign(photo.style, { width: w + "px", height: h + "px", left: view.x + "px", top: "0px" });
  photo.classList.toggle("wide", wide);
}
faces[0].onload = fitPhoto;
fitPhoto();                              // in case the photo has already loaded
face("closed");
addEventListener("resize", fitPhoto);

function mouthAt() {                     // her mouth, in screen pixels
  const r = stage.getBoundingClientRect();
  return { x: r.left + view.x + MOUTH.x * view.w, y: r.top + view.y + MOUTH.y * view.h, scale: view.w / 650 };
}
function nudge(frames, duration) {       // moves the whole picture a little
  if (calm) return;
  photo.style.transformOrigin = `${MOUTH.x * 100}% ${MOUTH.y * 100}%`;
  photo.animate(frames.map(transform => ({ transform })), { duration, easing: "ease-in-out" });
}

/* ---------- the tray ---------- */
const tray = $("#tray");
FOODS.forEach(food => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "food";
  b.innerHTML = SVG(food.art) + `<span>${food.name}</span>`;
  b.setAttribute("aria-label", `Feed ${food.name}`);
  tray.append(b);
  makeDraggable(b, food);
});

/* ---------- dragging ---------- */
let uid = 0, active = null, eating = false;

function lift(button, food, x, y) {
  const m = mouthAt();
  const size = clamp(165 * m.scale, 90, 300);
  const id = "bite" + uid++;
  const node = document.createElement("div");
  node.className = "flying";
  node.style.width = node.style.height = size + "px";
  node.innerHTML = `<svg viewBox="0 0 100 100"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="120"><rect x="-10" y="-10" width="120" height="120" fill="#fff"/><g class="holes" fill="#000"></g></mask></defs><g mask="url(#${id})">${food.art}</g></svg>`;
  document.body.append(node);
  const f = { node, food, button, size, x, y };
  place(f, x, y);
  return f;
}
function place(f, x, y) {
  f.x = x; f.y = y;
  f.node.style.transform = `translate(${x - f.size / 2}px, ${y - f.size / 2}px) scale(${f.zoom || 1})`;
}
function glide(f, x, y, ms) {
  const x0 = f.x, y0 = f.y, start = performance.now();
  return new Promise(done => {
    (function step(t) {
      const k = clamp((t - start) / ms, 0, 1), e = 1 - (1 - k) ** 3;
      place(f, x0 + (x - x0) * e, y0 + (y - y0) * e);
      k < 1 ? requestAnimationFrame(step) : done();
    })(start);
  });
}

function makeDraggable(button, food) {
  let start = null, dragged = false;

  button.addEventListener("pointerdown", e => {
    if (e.button || active) return;
    wakeAudio();
    dragged = false;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener("pointermove", e => {
    if (!start || e.pointerId !== start.id) return;
    if (!active) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
      button.setPointerCapture(e.pointerId);
      active = lift(button, food, e.clientX, e.clientY);
      dragged = true;
      button.classList.add("lifted");
      document.body.classList.add("dragging");
    }
    place(active, e.clientX, e.clientY);
    if (!eating && !full) {              // she opens up when food gets close
      const m = mouthAt();
      face(Math.hypot(e.clientX - m.x, e.clientY - m.y) < 210 * m.scale ? "open" : "closed");
    }
  });
  const drop = e => {
    if (!start || e.pointerId !== start.id) return;
    start = null;
    if (!active) return;
    const f = active, m = mouthAt();
    active = null;
    button.classList.remove("lifted");
    document.body.classList.remove("dragging");
    const near = Math.hypot(f.x - m.x, f.y - m.y) < 125 * m.scale + 30;
    if (e.type === "pointerup" && near) feed(f);
    else putBack(f);
  };
  button.addEventListener("pointerup", drop);
  button.addEventListener("pointercancel", drop);
  button.addEventListener("dragstart", e => e.preventDefault());

  // a tap, or Enter on the keyboard, feeds it too
  button.addEventListener("click", () => {
    if (dragged) { dragged = false; return; }
    wakeAudio();
    const r = button.getBoundingClientRect();
    feed(lift(button, food, r.left + r.width / 2, r.top + r.height / 2));
  });
}

async function putBack(f) {
  if (!eating) face("closed");
  const r = f.button.getBoundingClientRect();
  await glide(f, r.left + r.width / 2, r.top + r.height / 2, 260);
  f.node.remove();
}

/* ---------- personality ---------- */
// greetings: [starting hour, lines]. 17 means from 5 pm until the next one starts
const GREETINGS = [
  [0,  ["이 시간에 배고픈 거 실화?", "잠이 안 와... 배고파"]],
  [5,  ["아침 뭐 먹지", "배고픔"]],
  [11, ["점심 뭐 먹을까", "배고프다 밥 가져와"]],
  [15, ["간식 타임", "단 거 땡김"]],
  [17, ["저녁 뭐임", "배고프다 밥 가져와"]],
  [21, ["야식 먹을까", "딱 하나만 먹자"]]
];
const REPEAT_AT = 3;                     // same food this many times in a row
const REPEAT = name => [`또 ${name}?`, `딴 거 없음?`];

const FULL_AT = 5;                       // full after this many foods
const REST = 5;                         // seconds until she is hungry again
const FULL = ["아 배불러...", "더 못 먹겠음"];
const REFUSE = ["배부르다니까", "좀만 쉬자", "배 터짐"];
const HUNGRY_AGAIN = ["소화 다 됐다, 더 줘", "디저트 배는 따로 있음"];

let lastFood = "", streak = 0, belly = 0, full = false;

$("#words").textContent = pick(GREETINGS.filter(g => g[0] <= new Date().getHours()).pop()[1]);

function whatSheSays(food) {             // chooses her line after each food
  streak = food.name === lastFood ? streak + 1 : 1;
  lastFood = food.name;
  belly++;
  if (belly >= FULL_AT) {
    full = true;
    setTimeout(askQuestion, 2000);
    return pick(FULL);
  }
  if (streak >= REPEAT_AT) return pick([].concat(food.again || REPEAT(food.name)));
  return pick(food.say);
}
function refuse(f) {                     // too full: shakes her head, food goes back
  $("#words").textContent = pick(REFUSE);
  nudge([0, -7, 7, -7, 7, 0].map(x => `translateX(${x}px)`), 700);
  return putBack(f);
}
/* ---------- love quiz ---------- */
const ME = ["남준", "오빠"];             // add your name and nicknames here
const QUESTIONS = [
  { ask: "예진이가 세상에서 젤 좋아하는 사람은?", answers: ME },
  { ask: "예진이가 나중에 결혼할 사람은?", answers: ME },
  { ask: "세상에서 가장 멋지고 잘생긴 사람은?", answers: ME }, 
  { ask: "우리가 처음 만난 곳은?", answers: ["튜토리얼", "tutorial"] },
    { ask: "우리가 사귀기 시작한 날은?", answers: ["9월 30일", "9/30", "2026.9.30", "sep 30", "sept 30", "september 30"]},
  { ask: "첫 데이트때 먹은 음식은?", answers: ["피자", "파스타", "pizza", "pasta"]}
];
const WRONG = ["엄...", "밥 안 준다?", "다시 생각해보렴"];
const RIGHT = ["밥 주세염", "감사합니다", "또 배고픔"];
let question;

const tidy = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");   // ignores spaces, !, hearts

function askQuestion() {
  showNote(false);
  question = pick(QUESTIONS.filter(q => q !== question || QUESTIONS.length === 1));
  $("#question").textContent = question.ask;
  $("#answer").value = $("#answer").placeholder = "";
  $("#quiz").classList.add("show");
  $("#answer").focus();
}
$("#quiz").onsubmit = e => {
  e.preventDefault();
  const said = tidy($("#answer").value);
  if (!said) return;
  if (!question.answers.some(a => said.includes(tidy(a)))) {   // wrong
    $("#answer").value = "";
    $("#answer").placeholder = pick(WRONG);
    $("#quiz").animate([0, -10, 10, -8, 8, 0].map(x => ({ transform: `translateX(${x}px)` })), 400);
    return;
  }
  $("#answer").blur();                                          // right: start over
  $("#quiz").classList.remove("show");
  clearTimeout(moreTimer);
  fed = belly = streak = 0;
  lastFood = "";
  full = false;
  $("#count").hidden = true;
  $("#words").textContent = pick(RIGHT);
  burst("heart", 14, true);
};
/* ---------- eating ---------- */
const MORE = ["오빠 더 줘", "다음 음식은?", "나 아직 배고픔", "빨리 가져오셈"];   // what she says while waiting
let moreTimer;
let line = Promise.resolve(), fed = 0;
function feed(f) { line = line.then(() => eat(f)).catch(() => { f.node.remove(); eating = false; face("closed"); }); }

// where each bite lands on the 100 x 100 food, and how big it is
// (from the left, because she faces right)
const BITES = [{ x: 14, y: 46, r: 23 }, { x: 40, y: 50, r: 28 }, { x: 80, y: 50, r: 75 }];

function bite(f, b) {
  const ring = [[0, 0, 1], [-.75, .1, .62], [-.45, .62, .62], [.1, .8, .62], [.7, -.5, .8], [-.55, -.6, .8], [.6, .55, .7]];
  f.node.querySelector(".holes").insertAdjacentHTML("beforeend",
    ring.map(([x, y, r]) => `<circle cx="${b.x + x * b.r}" cy="${b.y + y * b.r}" r="${b.r * r}"/>`).join(""));
}

async function eat(f) {
  if (full) return refuse(f);
  eating = true;
  const isBiscuit = f.food.name === "choco biscuit";
  for (let i = 0; i < BITES.length; i++) {
    const b = BITES[i], m = mouthAt();
    const x = m.x + (50 - b.x) / 100 * f.size, y = m.y + (50 - b.y) / 100 * f.size;
    face("open");
    await wait(i ? 200 : 60);
    await glide(f, x, y, i ? 170 : 260); // line up the part being bitten with her mouth
    if (i === 0 || isBiscuit) {          // big bite photo
      const r = stage.getBoundingClientRect();
      face("bite");
      $("#words").textContent = "떵개중...";
      if (isBiscuit) f.node.style.visibility = "hidden";   // the real one is in the photo
      else {
        f.zoom = 1.6;
        place(f, r.left + view.x + HELD.x * view.w, r.top + view.y + HELD.y * view.h);
      }
      crunch();
      await wait(380);
      f.zoom = 1;
      f.node.style.visibility = "";
      place(f, x, y);
    }
    face("closed");
    bite(f, b);
    crunch();
    burst(f.food.crumb, 9);
    await wait(170);
  }
  f.node.remove();

  for (let i = 0; i < 4; i++) {          // chewing
    face("open");
    await wait(120 + Math.random() * 90);
    face("closed");
    crunch(.08 + Math.random() * .08);
    await wait(170 + Math.random() * 160);
  }
  await wait(200);
  gulp();
  await wait(200);

  fed++;
  $("#count").hidden = false;
  $("#count").textContent = `${fed}개`;
  $("#words").textContent = whatSheSays(f.food);
  await react(f.food.mood);
   eating = false;
  if (!active) face("closed");

  const said = $("#words").textContent;  // after a few seconds, she asks for more
  clearTimeout(moreTimer);
  moreTimer = setTimeout(() => {
  if (!eating && !full && $("#words").textContent === said) $("#words").textContent = pick(MORE);
  }, 3000);
}

async function react(mood) {
  if (mood === "sour") {
    nudge([0, -9, 9, -7, 7, -4, 0].map(x => `translateX(${x}px)`), 520);
    await wait(700);
  } else if (mood === "spicy") {
    for (let i = 0; i < 4; i++) {
      burst("#fffdf8", 6, true);
      nudge([0, -5, 5, 0].map(x => `translateX(${x}px)`), 260);
      await wait(280);
    }
  } else if (mood === "meh") {
    nudge([0, -6, 6, -6, 6, 0].map(x => `translateX(${x}px)`), 900);
    await wait(1000);
  } else if (mood === "love") {
    face("open");
    for (let i = 0; i < 4; i++) {
      burst("heart", 12, true);
      await wait(300);
    }
  } else {
    face("open");
    burst("heart", 7, true);
    await wait(900);
  }
}

/* ---------- crumbs, steam and hearts ---------- */
function burst(kind, n, rise = false) {
  if (calm) return;
  const m = mouthAt();
  for (let i = 0; i < n; i++) {
    const p = document.createElement("div"), heart = kind === "heart";
    const size = (heart ? 26 : rise ? 20 : 6 + Math.random() * 8) * clamp(m.scale, .6, 1.4);
    p.className = "bit";
    p.style.width = p.style.height = size + "px";
    if (heart) p.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 21C2 14 2 4 8 4c2 0 4 2 4 3 0-1 2-3 4-3 6 0 6 10-4 17z" fill="#c9343f"/></svg>`;
    else { p.style.background = kind; p.style.borderRadius = rise ? "50%" : "35%"; }
    document.body.append(p);
    const side = (Math.random() - .5) * 2;
    const x = m.x - size / 2 + (heart ? side * 130 * m.scale : 0), y = m.y - (heart ? 60 * m.scale : 0);
    const dx = side * (rise ? 50 : 95) * m.scale, dy = (rise ? -190 : 170 + Math.random() * 90) * m.scale;
    p.animate(rise
      ? [{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: .95 },
         { transform: `translate(${x + dx}px,${y + dy}px) scale(1.4)`, opacity: 0 }]
      : [{ transform: `translate(${x}px,${y}px)`, opacity: 1 },
         { transform: `translate(${x + dx * .6}px,${y - 34 * m.scale}px) rotate(120deg)`, opacity: 1, offset: .3 },
         { transform: `translate(${x + dx}px,${y + dy}px) rotate(330deg)`, opacity: 0 }],
      { duration: rise ? 950 : 700, delay: rise ? i * 70 : 0, easing: "ease-out", fill: "both" }
    ).onfinish = () => p.remove();
  }
}

/* ---------- days together ---------- */
const START = "2026-09-30";              // the day you started dating

function showDays() {
  const [y, m, d] = START.split("-").map(Number), now = new Date();
  const day = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d)) / 86400000) + 1;
  $("#days").textContent = `💕 ${day}일째 떵개중`;
}
showDays();
document.addEventListener("visibilitychange", showDays);   // stays right after midnight