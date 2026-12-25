const $ = (id) => document.getElementById(id);
const icon = (name) =>
  '<svg aria-hidden="true"><use href="/kaiwa/icons.svg#' + name + '"/></svg>';
const esc = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const account = window.frameElement?.dataset.account;
if (!account) throw new Error("A verified study session is required.");
document.body.classList.add("embedded");
const key = "brsego.kaiwa.v1." + account;
const minutes = [3, 2, 5, 5],
  titles = ["Chọn câu mẫu", "Tách khung", "Tạo 5 câu", "Luyện nói"];
const hints = ["Việc học", "Sức khỏe", "Sinh hoạt", "Công việc", "Bạn bè"];
const state = {
  step: 0,
  id: 0,
  level: 0,
  topic: -1,
  furigana: true,
  speed: 1,
  drafts: {},
  notes: [],
  history: [],
  known: [],
  times: minutes.map((n) => n * 60),
};
let notebook = false,
  cursor = 0,
  revealed = false,
  rating = 0,
  deadline = 0,
  toastTimeout;
try {
  Object.assign(state, JSON.parse(localStorage.getItem(key)));
} catch {
  toast(ui("Không đọc được tiến độ trên thiết bị này."));
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    toast(
      ui("Không lưu được. Hãy kiểm tra dung lượng hoặc quyền lưu dữ liệu."),
    );
    return false;
  }
}
function toast(msg) {
  $("toast").hidden = false;
  $("toast").textContent = msg;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => ($("toast").hidden = true), 3200);
}
function day(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
}
function dashboard() {
  const dates = new Set(state.history.map((h) => h.date)),
    d = new Date();
  let streak = 0;
  if (!dates.has(day(d))) d.setDate(d.getDate() - 1);
  while (dates.has(day(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  $("days").innerHTML =
    icon("Flame") + streak + ("<small>" + ui("ngày") + "</small>");
  $("known").innerHTML =
    icon("Layers") +
    state.known.length +
    ("<small>" + ui("khung") + "</small>");
}
const draft = () =>
  (state.drafts[state.id] ??= hints.map(() => ({ text: "", hint: "" })));
const plain = (s) => s.replace(/\(.*?\)|[[\]]/g, "");
function jp(raw, highlight = false) {
  let html = raw.replace(/([一-龯々]+)\((.*?)\)/g, (_, k, r) =>
    state.furigana ? "<ruby>" + k + "<rt>" + r + "</rt></ruby>" : k,
  );
  html = html.replace(/\[(.*?)\]/g, highlight ? "<mark>$1</mark>" : "$1");
  return (
    '<div class="jp ' +
    (highlight ? "frame" : "") +
    '" lang="ja">' +
    html +
    "</div>"
  );
}
function speak(text) {
  const synth = window.speechSynthesis;
  if (!synth) return toast(ui("Trình duyệt chưa hỗ trợ đọc mẫu."));
  if (recorder?.state === "recording")
    return toast(ui("Hãy dừng ghi âm trước khi nghe mẫu."));
  synth.cancel();
  $("audio")?.pause();
  const u = new SpeechSynthesisUtterance(text);
  const voice = synth.getVoices().find((v) => /^ja/i.test(v.lang));
  if (voice) u.voice = voice;
  u.lang = "ja-JP";
  u.rate = state.speed;
  u.onerror = (e) => {
    if (!["interrupted", "canceled"].includes(e.error))
      toast(ui("Không đọc được mẫu. Hãy cài giọng tiếng Nhật trên thiết bị."));
  };
  synth.speak(u);
}
const listen = (text) =>
  '<button class="listen" aria-label="' +
  ui("Nghe mẫu") +
  '" data-speak="' +
  esc(text) +
  '">' +
  icon("Volume2") +
  "</button>";
const fmt = (t) =>
  [Math.floor(t / 60), t % 60].map((v) => String(v).padStart(2, "0")).join(":");
function clock() {
  const left = state.times[state.step];
  $("clock").textContent = fmt(left);
  $("play").innerHTML = deadline
    ? icon("Pause") + ui("Tạm dừng")
    : icon("Play") +
      (left === 0
        ? ui("Luyện lại")
        : left === minutes[state.step] * 60
          ? ui("Bắt đầu")
          : ui("Tiếp tục"));
}
function tick() {
  if (!deadline) return;
  const t = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  if (state.times[state.step] !== t) {
    state.times[state.step] = t;
    if (!t) {
      deadline = 0;
      toast(ui("Hết giờ bước này. Bạn có thể tiếp tục khi sẵn sàng."));
    }
    clock();
    save();
  }
}
function pause() {
  tick();
  deadline = 0;
  clock();
}
function start() {
  if (!state.times[state.step])
    state.times[state.step] = minutes[state.step] * 60;
  deadline = Date.now() + 1000 * state.times[state.step];
  clock();
}
$("play").onclick = () => (deadline ? pause() : start());
$("reset").onclick = () => {
  pause();
  state.times[state.step] = minutes[state.step] * 60;
  clock();
  save();
};
setInterval(tick, 250);
function go(step) {
  if (step === 3 && draft().some((n) => !n.text.trim())) {
    toast(ui("Hãy viết đủ 5 câu trước khi luyện nói."));
    step = 2;
  }
  const running = !!deadline;
  pause();
  state.step = step;
  cursor = rating = 0;
  revealed = false;
  render();
  if (running) start();
  window.scrollTo(0, 0);
}
function heading(title, extra = "") {
  return (
    '<div class="between"><h2>' +
    title +
    '</h2><div class="tools">' +
    extra +
    (!notebook && state.step !== 3
      ? '<button id="ruby" aria-pressed="' +
        state.furigana +
        '"><span class="toggle ' +
        (state.furigana ? "on" : "") +
        ('"></span>' + ui("Furigana") + "</button>")
      : "") +
    ('<select aria-label="' + ui("Tốc độ đọc") + '" id="speed">') +
    [0.75, 1, 1.2]
      .map(
        (v) =>
          '<option value="' +
          v +
          '" ' +
          (state.speed === v ? "selected" : "") +
          ">" +
          (v === 1 ? "1.0" : v) +
          "x</option>",
      )
      .join("") +
    "</select></div></div>"
  );
}
const filtered = () =>
  bank
    .map((_, i) => i)
    .filter(
      (i) =>
        (!state.level || bank[i][0] === state.level) &&
        (state.topic < 0 || state.topic === bank[i][1]),
    );
function choices() {
  const ids = filtered();
  return (
    heading(ui(titles[0])) +
    '<div class="filters"><div class="levels">' +
    [0, 5, 4, 3, 2, 1]
      .map(
        (n) =>
          '<button data-level="' +
          n +
          '" class="' +
          (state.level === n ? "active" : "") +
          '">' +
          (n ? "N" + n : ui("Tất cả")) +
          "</button>",
      )
      .join("") +
    ('</div><select id="topic" aria-label="' + ui("Chủ đề") + '">') +
    [ui("Tất cả chủ đề"), ...topics]
      .map(
        (t, i) =>
          '<option value="' +
          (i - 1) +
          '" ' +
          (state.topic === i - 1 ? "selected" : "") +
          ">" +
          ui(t) +
          "</option>",
      )
      .join("") +
    "</select><small>" +
    ids.length +
    (" " + ui("câu mẫu") + "</small></div>") +
    ids
      .map((i) => {
        const [level, topic, raw, vi] = bank[i],
          chosen = i === state.id;
        return (
          '<article class="row ' +
          (chosen ? "chosen" : "") +
          '" data-row="' +
          i +
          '"><button class="radio" aria-pressed="' +
          chosen +
          ('" aria-label="' + ui("Chọn câu") + " ") +
          (i + 1) +
          '">' +
          (chosen ? icon("Check") : "") +
          '</button><div class="copy"><div class="tag"><b>N' +
          level +
          "</b>" +
          icon(
            ["Sunrise", "Coffee", "BriefcaseBusiness", "Heart", "Users"][topic],
          ) +
          ui(topics[topic]) +
          "</div>" +
          jp(raw) +
          "<p>" +
          ui(vi) +
          "</p></div>" +
          listen(plain(raw)) +
          "</article>"
        );
      })
      .join("")
  );
}
function model() {
  const [, , raw, vi, , , rule] = bank[state.id];
  return (
    '<section class="panel"><div class="between"><strong class="frame">' +
    ui("Khung cố định") +
    " <mark>" +
    ui("Cụm thay thế") +
    "</mark></strong>" +
    listen(plain(raw)) +
    "</div>" +
    jp(raw, true) +
    "<p>" +
    ui(vi) +
    "</p><br><strong>" +
    ui(rule) +
    "</strong></section>"
  );
}
function drills() {
  const row = bank[state.id];
  return (
    heading(ui(titles[1])) +
    model() +
    ("<h2>" + ui("Thử thay cụm") + "</h2>") +
    row
      .slice(4, 6)
      .map((s) => {
        const parts = s.split("/");
        const raw = row[2].replace(/\[.*?\]/g, () => "[" + parts.shift() + "]");
        return (
          '<div class="panel between drill">' +
          jp(raw, true) +
          listen(plain(raw)) +
          "</div>"
        );
      })
      .join("")
  );
}
function writing() {
  return (
    heading(ui(titles[2])) +
    model() +
    ("<p>" +
      ui(
        "Viết bằng tiếng Nhật, Romaji hoặc tiếng Việt. Gợi ý sẽ hiện khi che chữ.",
      ) +
      '</p><div class="panel">') +
    draft()
      .map(
        (n, i) =>
          '<div class="field"><label for="text' +
          i +
          '">' +
          (i + 1) +
          ". " +
          ui(hints[i]) +
          '</label><input maxlength="500" id="text' +
          i +
          '" data-field="text" data-i="' +
          i +
          '" value="' +
          esc(n.text) +
          ('" placeholder="' +
            ui("Viết câu của bạn") +
            '"><input maxlength="160" aria-label="' +
            ui("Gợi ý") +
            " ") +
          (i + 1) +
          '" data-field="hint" data-i="' +
          i +
          '" value="' +
          esc(n.hint) +
          ('" placeholder="' + ui("Gợi ý tiếng Việt") + '"></div>'),
      )
      .join("") +
    '<button id="save" class="outline">' +
    icon("Bookmark") +
    (ui("Lưu vào sổ tay") + "</button></div>")
  );
}
function addNotes(items) {
  const seen = new Set(state.notes.map((n) => n.text));
  let count = 0;
  for (const n of items) {
    const text = n.text.trim();
    if (!text || seen.has(text)) continue;
    state.notes.unshift({ text, hint: n.hint.trim() });
    seen.add(text);
    count++;
  }
  if (save())
    toast(
      count
        ? ui("Đã thêm") + " " + count + (" " + ui("câu vào sổ tay."))
        : ui("Không có câu mới để thêm."),
    );
}
function notebookView() {
  const log = state.history
    .slice()
    .reverse()
    .map(
      (h) =>
        '<div class="panel"><p>' +
        esc(h.date.split("-").reverse().join("/")) +
        " · N" +
        bank[h.id][0] +
        (h.rating ? " · " + Number(h.rating) + "/5 ★" : "") +
        "</p>" +
        jp(bank[h.id][2]) +
        "</div>",
    )
    .join("");
  return (
    heading(
      ui("Sổ tay") + " · " + state.notes.length,
      '<button id="export">' +
        icon("Download") +
        (ui("Xuất JSON") + '</button><button id="import">') +
        icon("Upload") +
        (ui("Nhập JSON") +
          '</button><input id="file" hidden type="file" accept=".json">'),
    ) +
    (log
      ? "<details><summary>" +
        ui("Lịch sử luyện tập") +
        " (" +
        state.history.length +
        ")</summary>" +
        log +
        "</details>"
      : "") +
    (state.notes.length
      ? state.notes
          .map(
            (n) =>
              '<div class="panel between"><div class="copy"><strong>' +
              esc(n.text) +
              "</strong><p>" +
              esc(n.hint) +
              "</p></div>" +
              listen(n.text) +
              "</div>",
          )
          .join("")
      : '<div class="panel">' +
        ui(
          "Chưa có câu nào. Ở bước 3, chọn “Lưu vào sổ tay” để ôn lại tại đây.",
        ) +
        "</div>")
  );
}
function exportNotes() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(state.notes, null, 2)], {
      type: "application/json",
    }),
  );
  a.download = "kaiwa-15m.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function importNotes(file) {
  if (!file) return;
  try {
    if (file.size > 3000000) throw Error();
    const items = JSON.parse(await file.text());
    if (
      !Array.isArray(items) ||
      items.some(
        (n) =>
          typeof n?.text !== "string" ||
          typeof n.hint !== "string" ||
          n.text.length > 500 ||
          n.hint.length > 160,
      )
    )
      throw Error();
    addNotes(items);
    render();
  } catch {
    toast(
      ui("Tệp không hợp lệ. Hãy dùng JSON đã xuất từ sổ tay (tối đa 3 MB)."),
    );
  }
}
let recorder,
  pending = false,
  generation = 0;
const clips = new Map();
const clipKey = () =>
  JSON.stringify([state.id, cursor, cursor ? draft()[cursor - 1].text : ""]);
function stop() {
  generation++;
  pending = false;
  if (recorder?.state === "recording") recorder.stop();
  recorder?.stream.getTracks().forEach((t) => t.stop());
  recorder = null;
}
function cleanup() {
  stop();
  window.speechSynthesis?.cancel();
  $("audio")?.pause();
}
function clearClips() {
  clips.forEach((url) => URL.revokeObjectURL(url));
  clips.clear();
}
async function record() {
  if (pending) return;
  if (recorder) {
    stop();
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
    return toast(
      ui("Cần trình duyệt hỗ trợ micro và kết nối HTTPS hoặc localhost."),
    );
  cleanup();
  const ticket = generation,
    id = clipKey(),
    chunks = [];
  pending = true;
  $("record").textContent = ui("Đang mở micro…");
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (ticket !== generation) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const r = new MediaRecorder(stream);
    recorder = r;
    pending = false;
    r.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (recorder === r) recorder = null;
      if (chunks.length && ticket >= lastClear) {
        if (clips.has(id)) URL.revokeObjectURL(clips.get(id));
        clips.set(
          id,
          URL.createObjectURL(new Blob(chunks, { type: r.mimeType })),
        );
      }
      if (
        !notebook &&
        state.step === 3 &&
        clipKey() === id &&
        !recorder &&
        !pending
      )
        render();
    };
    r.onerror = () => {
      stop();
      toast(ui("Ghi âm bị gián đoạn."));
    };
    r.start();
    $("record").innerHTML = icon("Square") + ui("Dừng ghi âm");
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
    if (ticket === generation) {
      stop();
      render();
      toast(ui("Không mở được micro. Hãy kiểm tra quyền truy cập."));
    }
  }
}
let lastClear = 0;
function speaking() {
  const raw = bank[state.id],
    n = draft()[cursor - 1];
  const hint = cursor ? n.hint.trim() || ui(hints[cursor - 1]) : ui(raw[3]);
  const clip = clips.get(clipKey());
  return (
    heading(ui("Luyện nói · Che chữ")) +
    '<section class="panel center"><p>' +
    (cursor ? ui("Câu của bạn") + " " + cursor + "/5" : ui("Câu mẫu")) +
    "</p><h2>" +
    esc(hint) +
    "</h2>" +
    (revealed
      ? cursor
        ? '<div class="jp">' + esc(n.text) + "</div>"
        : jp(raw[2])
      : "") +
    '<div class="line"><button id="reveal" class="outline">' +
    icon(revealed ? "EyeOff" : "Eye") +
    (revealed ? ui("Che chữ") : ui("Hiện lại chữ")) +
    "</button>" +
    listen(cursor ? n.text : plain(raw[2])) +
    '<button id="record" class="primary">' +
    icon("Mic") +
    (ui("Ghi âm") + "</button></div>") +
    (clip
      ? "<p>" +
        ui("Nghe lại bản ghi") +
        '</p><audio id="audio" controls src="' +
        clip +
        '"></audio>'
      : "<p>" + ui("Bản ghi chỉ giữ trong buổi luyện này.") + "</p>") +
    '<div class="line"><button class="outline" data-cursor="' +
    (cursor - 1) +
    '" ' +
    (!cursor ? "disabled" : "") +
    (">" + ui("Câu trước") + '</button><button class="outline" data-cursor="') +
    (cursor + 1) +
    '" ' +
    (cursor === 5 ? "disabled" : "") +
    (">" +
      ui("Câu tiếp") +
      "</button></div><p>" +
      ui("Độ trôi chảy của buổi luyện (tùy chọn)") +
      '</p><div class="line">') +
    [1, 2, 3, 4, 5]
      .map(
        (i) =>
          '<button data-star="' +
          i +
          '" aria-label="' +
          i +
          ' sao" class="' +
          (i <= rating ? "gold" : "") +
          '">' +
          icon("Star") +
          "</button>",
      )
      .join("") +
    "</div></section>"
  );
}
function finish() {
  cleanup();
  pause();
  lastClear = generation;
  clearClips();
  state.history.push({ date: day(), id: state.id, rating });
  if ($("mastered").checked && !state.known.includes(state.id))
    state.known.push(state.id);
  state.times = minutes.map((n) => n * 60);
  state.step = 0;
  rating = cursor = 0;
  revealed = false;
  render();
  window.scrollTo(0, 0);
  if (save()) toast(ui("Đã hoàn thành buổi luyện hôm nay!"));
}
// Local reminder on the next calendar day. The regular Kaiwa timer stays separate.
function reviewReminder() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const previous = state.history.findLast((h) => h.date === day(yesterday));
  const row = previous && bank[previous.id];
  const banner = $("yesterday");
  banner.hidden = !row || state.step !== 0 || state.reviewedOn === day();
  if (banner.hidden) return;
  banner.innerHTML =
    "<strong>" +
    ui("Bạn còn nhớ khung câu hôm qua?") +
    '</strong><button class="primary">' +
    ui("Ôn lại 2 phút") +
    "</button>";
  banner.querySelector("button").onclick = () => {
    pause();
    const dialog = $("review");
    $("reviewSample").innerHTML =
      jp(row[2], true) +
      "<p>" +
      esc(ui(row[3])) +
      "</p>" +
      listen(plain(row[2]));
    $("reviewTime").textContent = "02:00";
    dialog.showModal();
    const ends = Date.now() + 120000;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
      $("reviewTime").textContent = left ? fmt(left) : ui("Đã ôn xong!");
      if (!left) {
        clearInterval(timer);
        state.reviewedOn = day();
        save();
        banner.hidden = true;
      }
    }, 250);
    $("reviewClose").onclick = () => dialog.close();
    dialog.onclose = () => {
      clearInterval(timer);
      window.speechSynthesis?.cancel();
    };
  };
}
function render() {
  dashboard();
  reviewReminder();
  save();
  clock();
  $("practice").hidden = notebook;
  $("book").classList.toggle("active", notebook);
  $("study").classList.toggle("active", !notebook);
  const step = state.step;
  $("steps").innerHTML = titles
    .map(
      (title, i) =>
        '<button data-step="' +
        i +
        '" class="step ' +
        (step === i ? "active" : "") +
        '"><em>' +
        (i < step ? icon("Check") : i + 1) +
        "</em><span>" +
        ui(title) +
        "<small>" +
        minutes[i] +
        (" " + ui("phút") + "</small></span></button>"),
    )
    .join("<i></i>");
  const back = step
    ? '<button data-step="' +
      (step - 1) +
      '">' +
      icon("ArrowLeft") +
      (ui("Quay lại") + "</button>")
    : '<button id="quickChallenge">' +
      icon("Trophy") +
      (ui("Thử thách 4-3-2") + "</button>");
  const next =
    step === 3
      ? '<label class="line"><input type="checkbox" id="mastered" ' +
        (state.known.includes(state.id) ? "checked disabled" : "") +
        (">" +
          ui("Đã thuộc khung") +
          '</label><button class="primary" id="finish">' +
          ui("Hoàn thành") +
          " ") +
        icon("Check") +
        "</button>"
      : '<button class="primary" data-step="' +
        (step + 1) +
        ('">' + ui("Tiếp theo") + " ") +
        icon("ArrowRight") +
        "</button>";
  $("challenge").hidden = !notebook && state.step === 0;
  $("content").innerHTML = notebook
    ? notebookView()
    : [choices, drills, writing, speaking][step]() +
      '<div class="between dock ' +
      (step ? "inline-dock" : "") +
      '">' +
      back +
      next +
      "</div>";
  if ($("audio"))
    $("audio").onplay = () => {
      window.speechSynthesis?.cancel();
      if (recorder) stop();
    };
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)));
$("study").onclick = () => {
  if (notebook) {
    notebook = false;
    render();
  }
};
$("book").onclick = () => {
  cleanup();
  pause();
  notebook = true;
  render();
};

$("content").oninput = (e) => {
  const { field, i } = e.target.dataset;
  if (field) {
    draft()[i][field] = e.target.value;
    save();
  }
};
function filter() {
  const ids = filtered();
  if (!ids.includes(state.id)) state.id = ids[0];
  render();
}
$("content").onchange = (e) => {
  const el = e.target;
  if (el.id === "topic") {
    state.topic = Number(el.value);
    filter();
  }
  if (el.id === "speed") {
    state.speed = Number(el.value);
    save();
  }
  if (el.id === "file") importNotes(el.files[0]);
};
document.addEventListener("click", (e) => {
  const el = e.target.closest("button,[data-row]");
  if (!el) return;
  const d = el.dataset;
  if (d.speak !== undefined) return speak(d.speak);
  if (d.step !== undefined) {
    cleanup();
    return go(+d.step);
  }
  if (d.level !== undefined) {
    state.level = +d.level;
    return filter();
  }
  if (el.closest("[data-row]")) {
    state.id = +el.closest("[data-row]").dataset.row;
    return render();
  }
  if (d.cursor !== undefined && !el.disabled) {
    cleanup();
    cursor = +d.cursor;
    revealed = false;
    return render();
  }
  if (d.star) {
    rating = +d.star;
    document
      .querySelectorAll("[data-star]")
      .forEach((b) => b.classList.toggle("gold", +b.dataset.star <= rating));
    return;
  }
  switch (el.id) {
    case "quickChallenge":
      $("challenge").click();
      break;
    case "ruby":
      state.furigana = !state.furigana;
      render();
      break;
    case "save":
      addNotes(draft());
      break;
    case "export":
      exportNotes();
      break;
    case "import":
      $("file").click();
      break;
    case "record":
      record();
      break;
    case "reveal":
      cleanup();
      revealed = !revealed;
      render();
      break;
    case "finish":
      finish();
      break;
  }
});
window.addEventListener("pagehide", () => {
  cleanup();
  pause();
  save();
});
let round, remaining, end;
function challengeView() {
  $("round").textContent =
    round === 3
      ? ui("Hoàn thành thử thách!")
      : ui("Vòng") + " " + (round + 1) + " / 3";
  $("counter").textContent = fmt(remaining);
  $("run").innerHTML = end
    ? icon("Pause") + ui("Tạm dừng")
    : icon("Play") + (round === 3 ? ui("Làm lại") : ui("Bắt đầu"));
  $("skip").hidden = round >= 2;
}
function changeRound(i, running) {
  round = i;
  remaining = [240, 180, 120, 0][i];
  end = running && remaining ? Date.now() + remaining * 1000 : 0;
  challengeView();
}
$("challenge").onclick = () => {
  cleanup();
  pause();
  if (state.step === 3) render();
  changeRound(0, false);
  $("modal").showModal();
};
$("close").onclick = () => $("modal").close();
$("modal").onclose = () => {
  end = 0;
};
$("run").onclick = () => {
  if (round === 3) return changeRound(0, true);
  end = end ? 0 : Date.now() + remaining * 1000;
  challengeView();
};
$("skip").onclick = () => changeRound(round + 1, !!end);
setInterval(() => {
  if (!end) return;
  remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
  if (!remaining) changeRound(round + 1, true);
  else $("counter").textContent = fmt(remaining);
}, 250);
render();
