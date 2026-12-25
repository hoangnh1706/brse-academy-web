const byId = (id) => document.getElementById(id);
const $ = (sel) => document.querySelector(sel);
const locales = ["vi", "ja", "en"];
const key = "brsego.landing.language";
let lang = "vi";
try {
  const saved = localStorage.getItem(key);
  if (locales.includes(saved)) lang = saved;
} catch {}
const arrow =
  '<svg viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
const icons = [
  '<rect x="5" y="5" width="15" height="16" rx="2"/><path d="M2 16V3q0-1 1-1h13M9 10h7m-7 4h5"/>',
  '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/>',
  '<path d="M12 6Q7 2 2 4v15q6-2 10 2 4-4 10-2V4q-6-2-10 2v15"/>',
];
const ids = ["home", "gate", "pathways", "lessons", "eternity"];
const routes = [
  "/learn/cards",
  "/study/kaiwa",
  "/learn/quiz",
  "/specs",
  "/dashboard",
  "/login",
  "/register",
];
const sections = ids.map(byId);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reduced.matches;
function pauseLabel() {
  document.body.classList.toggle("motion-paused", paused);
  const btn = byId("pause");
  btn.title = paused ? coastCopy[lang].play : coastCopy[lang].pause;
  btn.setAttribute("aria-label", btn.title);
  btn.innerHTML =
    '<svg viewBox="0 0 24 24">' +
    (paused
      ? '<path d="m7 4 12 8-12 8Z" fill="currentColor"/>'
      : '<path d="M9 6v12m6-12v12" stroke-width="3"/>') +
    "</svg>";
}
function render() {
  const c = coastCopy[lang];
  document.documentElement.lang = lang;
  applyTheme();
  document.title = "BrSEgo | " + c.title;
  $("meta[name=description]").content = c.footer;
  window.frameElement?.dispatchEvent(new Event("landing-language"));
  byId("language").title = c.change;
  byId("language").setAttribute("aria-label", c.change);
  $("#language span").textContent = { vi: "VI", ja: "日本語", en: "EN" }[lang];
  byId("menu").setAttribute("aria-label", c.menu);
  byId("nav").innerHTML = c.nav
    .map((name, i) => '<a href="#' + ids[i + 1] + '">' + name + "</a>")
    .join("");
  byId("enter").innerHTML = c.start + arrow;
  const stop = (i) =>
    '<div class="kicker"><b>0' + i + "</b>" + c.stops[i - 1] + "</div>";
  const practice = (label) =>
    `<a class="pill practice" href="/study/kaiwa" target="_top">${label}${arrow}</a>`;
  const translated = (text) => (text ? `<small>${text}</small>` : "");
  $(".hero").innerHTML =
    `<div class="kicker"><i></i>${c.tag}<span>N5 — N1</span></div>
    <h1>${c.headline[0]}<br><em>${c.headline[1]}</em>${lang === "ja" ? "" : "<b>.</b>"}</h1>
    <p>${c.sub}</p>${practice(c.speak)}`;
  $(".story").innerHTML = `${stop(1)}<h2>${c.gate}</h2>
    <blockquote><span lang="ja">言葉がひとつ増えると、世界がひとつ広がる。</span>${translated(c.quote)}</blockquote>
    <p>${c.lead}</p>
    <dl>${c.examples.map(([label, text]) => `<div><dt>${label}</dt><dd>${text}</dd></div>`).join("")}</dl>
    <div class="sample"><span lang="ja"><ruby>最初<rt>さいしょ</rt></ruby>は<ruby>難<rt>むずか</rt></ruby>しかったけど、<wbr><span class="phrase"><ruby>新<rt>あたら</rt></ruby>しい<ruby>世界<rt>せかい</rt></ruby>が<ruby>見<rt>み</rt></ruby>えるようになった。</span></span>${translated(c.translation)}</div>
    <a class="text-link" href="#pathways">${c.explore}${arrow}</a>`;
  $(".paths").innerHTML = `${stop(2)}<h2>${c.paths}</h2>
    <div class="choices">${c.cards.map(([name, detail], i) => `<a target="_top" href="${[routes[0], "/learn/talk", routes[3]][i]}"><svg viewBox="0 0 24 24">${icons[i]}</svg><div><strong>${name}</strong><small>${detail}</small></div>${arrow}</a>`).join("")}</div>`;
  $(".routine").innerHTML = `${stop(3)}<h2>${c.routine}</h2><p>${c.guide}</p>
    <div class="drills">${c.drills.map(([title, body, time], i) => `<details ${i === 0 ? "open" : ""} name="drill"><summary>${title}<span>${time}</span></summary><p>${body}</p></details>`).join("")}</div>
    <p class="reminder">${c.reminder}</p>${practice(c.begin)}`;
  $(".final").innerHTML = `${stop(4)}
    <blockquote><span lang="ja">新しい言語を学ぶことは、<wbr>新しい人生を生きることだ。</span>
    <small lang="ja">あたらしい げんごを まなぶことは、<wbr>あたらしい じんせいを いきることだ。</small>
    ${translated(c.nightQuote && "— " + c.nightQuote)}</blockquote>
    <h2>${c.end}</h2><p>${c.closing}</p>${practice(c.try)}`;
  const links = c.links.map(
    (label, i) => `<a target="_top" href="${routes[i]}">${label}</a>`,
  );
  const brand = $("header .logo").cloneNode(true);
  brand.classList.remove("logo");
  brand.classList.add("brse-night");
  $("footer").innerHTML = `<div><p>${c.footer}</p></div>
    <div><strong>${c.quick}</strong>${links.slice(0, 5).join("")}</div>
    <div><strong>${c.account}</strong>${links.slice(5).join("")}</div>
    <a href="#home">${c.top} ↑</a>`;
  $("footer div").prepend(brand);
  $(".down").innerHTML = "<span>" + arrow + "</span>" + c.scroll;
  byId("rail").innerHTML = ids
    .map(
      (id, i) =>
        '<a href="#' +
        id +
        '" aria-label="' +
        [c.home, ...c.stops][i] +
        '"></a>',
    )
    .join("");
  pauseLabel();
  active = -1;
  layout();
}
let active = -1,
  anchors = [],
  target = 0,
  x = 0,
  y = 0,
  mx = 0,
  my = 0,
  p = 0,
  t = 0,
  velocity = 0,
  last = 0;
const sky = byId("sky");
function createJourney() {
  try {
    const railway = buildRailway(window.THREE, byId("journey"));
    document.body.classList.add("three-d");
    return railway;
  } catch (error) {
    console.warn("3D unavailable", error);
    return buildIllustration();
  }
}
const railway = createJourney();
function layout() {
  const ratio = innerWidth / innerHeight;
  const w = Math.max(650, Math.min(1980, ratio * 1060));
  const mobile = ratio < 0.92;
  const left = mobile ? 1110 - w * 0.5 : 800 - w * 0.5;
  sky.setAttribute("viewBox", [left, 0, w, 1000].join(" "));
  sky.classList.toggle("portrait", mobile);
  sky.dataset.still = "";
  anchors = sections.map((el) => el.offsetTop);
  update();
}
function update() {
  const i = Math.max(
    0,
    anchors.findLastIndex((a) => scrollY >= a),
  );
  // Hold the camera on a station while a tall text block is still being read.
  const span = (anchors[i + 1] || document.body.scrollHeight) - anchors[i];
  const overflow = Math.max(0, span - innerHeight);
  target = Math.min(
    4,
    i + Math.max(0, scrollY - anchors[i] - overflow) / (span - overflow),
  );
  const current = Math.round(target);
  if (active !== current) {
    active = current;
    sections.forEach((el, n) => el.classList.toggle("visible", n === current));
    document
      .querySelectorAll("#rail a")
      .forEach((el, n) => el.classList.toggle("on", n === current));
    document
      .querySelectorAll("nav a")
      .forEach((el, n) => el.classList.toggle("on", n + 1 === current));
  }
  document.body.classList.toggle("away", scrollY > 40);
  document.body.classList.toggle("evening", target > 2.46);
  document.body.classList.toggle(
    "at-end",
    scrollY + innerHeight > document.querySelector("footer").offsetTop + 40,
  );
}
const veil = $(".veil"),
  main = $("main");
function fadeCrossing(progress) {
  const distance = Math.abs(progress - active);
  document.body.classList.toggle(
    "tracking",
    Math.abs(progress - Math.round(progress)) > 0.305,
  );
  const u = Math.min(1, Math.max(0, (0.5 - distance) / 0.23));
  const visibility = u * u * (3 - 2 * u);
  veil.style.opacity = String(0.06 + 0.94 * visibility);
  main.style.opacity = String(visibility);
  main.style.pointerEvents = visibility < 0.25 ? "none" : "";
}
function animate(now) {
  requestAnimationFrame(animate);

  const delta = Math.min(66, now - last);
  last = now;
  if (!paused) t += delta / 1000;

  const follow = 1 - Math.exp(-delta / 195);
  x += (mx - x) * follow;
  y += (my - y) * follow;
  // Exact critically damped response retains velocity when the wheel reverses.
  const dt = delta / 1000,
    rate = 10.8,
    decay = Math.exp(-dt * rate);
  const error = p - target,
    impulse = velocity + rate * error;
  p = target + (error + impulse * dt) * decay;
  velocity = (velocity - impulse * rate * dt) * decay;
  if (
    paused ||
    (Math.abs(p - target) < 0.00001 && Math.abs(velocity) < 0.0001)
  ) {
    p = target;
    velocity = 0;
  }
  if (document.body.classList.contains("three-d")) fadeCrossing(p);

  if (paused && Math.abs(target - p) < 0.001 && sky.dataset.still === String(p))
    return;
  sky.dataset.still = paused ? String(p) : "";
  railway.draw(t, p, paused ? 0 : x, paused ? 0 : y);
}
const prefersDark = matchMedia("(prefers-color-scheme: dark)");
function readTheme(){
  try{return localStorage.getItem("theme") || "light"}catch{return "light"}
}
function applyTheme(theme = readTheme()){
  const dark=theme==="dark" || (theme==="system" && prefersDark.matches);
  document.body.classList.toggle("dark",dark);
  const button=byId("appearance");
  const label={vi:["Chuyển sang giao diện tối","Chuyển sang giao diện sáng"],ja:["ダークモードに切り替える","ライトモードに切り替える"],en:["Switch to dark mode","Switch to light mode"]}[lang][Number(dark)];
  button.title=label;
  button.setAttribute("aria-label",label);
  button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24">'+(dark?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>':'<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>')+'</svg>';
}
byId("appearance").onclick=()=>{
  const next=document.body.classList.contains("dark")?"light":"dark";
  try{localStorage.setItem("theme",next)}catch{}
  applyTheme(next);
};
prefersDark.addEventListener("change",()=>applyTheme());
addEventListener("storage",e=>{
  if(!e.key||e.key==="theme")applyTheme();
  if(!e.key||e.key===key)changeLanguage(locales.includes(e.newValue)?e.newValue:"vi");
});
byId("language").onclick=()=>{
  const next=locales[(locales.indexOf(lang)+1)%locales.length];
  try{localStorage.setItem(key,next)}catch{}
  changeLanguage(next);
};
function changeLanguage(next){
  if(lang===next)return;
  const index = active,
    offset = scrollY - anchors[index];
  const openDrill = Array.from(document.querySelectorAll("details")).findIndex(
    (el) => el.open,
  );
  lang = next;
  render();
  document
    .querySelectorAll("details")
    .forEach((el, i) => (el.open = i === openDrill));
  layout();
  window.scrollTo({ top: anchors[index] + offset, behavior: "instant" });
};
byId("pause").onclick = () => {
  paused = !paused;
  pauseLabel();
};
function menu(open) {
  $("header").classList.toggle("open", open);
  byId("menu").setAttribute("aria-expanded", open);
}
byId("menu").onclick = () => menu(!$("header").classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!e.target.closest("#menu,#language,#appearance")) menu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") menu(false);
});
addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse") {
    mx = e.clientX / innerWidth - 0.5;
    my = e.clientY / innerHeight - 0.5;
  }
});
addEventListener("scroll", update, { passive: true });
addEventListener("resize", layout);
new ResizeObserver(layout).observe(document.body);
render();
p = target;
railway.draw(0, p, 0, 0);
requestAnimationFrame(animate);
