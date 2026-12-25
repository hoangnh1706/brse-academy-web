// Built-in Romaji -> Hiragana converter & flexible answer grading for N3 Vocabulary Table

const ROMAJI_MAP: Record<string, string> = {
  kya: "きゃ", kyu: "きゅ", kyo: "きょ",
  sha: "しゃ", shu: "しゅ", sho: "しょ",
  sya: "しゃ", syu: "しゅ", syo: "しょ",
  cha: "ちゃ", chu: "ちゅ", cho: "ちょ",
  tya: "ちゃ", tyu: "ちゅ", tyo: "ちょ",
  nya: "にゃ", nyu: "にゅ", nyo: "にょ",
  hya: "ひゃ", hyu: "ひゅ", hyo: "ひょ",
  mya: "みゃ", myu: "みゅ", myo: "みょ",
  rya: "りゃ", ryu: "りゅ", ryo: "りょ",
  gya: "ぎゃ", gyu: "ぎゅ", gyo: "ぎょ",
  ja: "じゃ", ju: "じゅ", jo: "じょ",
  jya: "じゃ", jyu: "じゅ", jyo: "じょ",
  zya: "じゃ", zyu: "じゅ", zyo: "じょ",
  bya: "びゃ", byu: "びゅ", byo: "びょ",
  pya: "ぴゃ", pyu: "ぴゅ", pyo: "ぴょ",
  shi: "し", chi: "ち", tsu: "つ", fu: "ふ",
  ka: "か", ki: "き", ku: "く", ke: "け", ko: "こ",
  sa: "さ", si: "し", su: "す", se: "せ", so: "そ",
  ta: "た", ti: "ち", tu: "つ", te: "て", to: "と",
  na: "な", ni: "に", nu: "ぬ", ne: "ね", no: "の",
  ha: "は", hi: "ひ", hu: "ふ", he: "へ", ho: "ほ",
  ma: "ま", mi: "み", mu: "む", me: "め", mo: "も",
  ya: "や", yu: "ゆ", yo: "よ",
  ra: "ら", ri: "り", ru: "る", re: "れ", ro: "ろ",
  wa: "わ", wo: "を", nn: "ん",
  ga: "が", gi: "ぎ", gu: "ぐ", ge: "げ", go: "ご",
  za: "ざ", zi: "じ", ji: "じ", zu: "ず", ze: "ぜ", zo: "ぞ",
  da: "だ", di: "ぢ", du: "づ", de: "で", do: "ど",
  ba: "ば", bi: "び", bu: "ぶ", be: "べ", bo: "ぼ",
  pa: "ぱ", pi: "ぴ", pu: "ぷ", pe: "ぺ", po: "ぽ",
  a: "あ", i: "い", u: "う", e: "え", o: "お",
};

const KEYS_DESC = Object.keys(ROMAJI_MAP).sort((a, b) => b.length - a.length);

/**
 * Live incremental Romaji -> Hiragana conversion as user types,
 * keeping trailing partial romaji consonant(s) until a vowel completes them.
 */
export function liveRomajiToHiragana(input: string, finalize = false): string {
  const s = input.toLowerCase();
  let out = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    // Pass through existing Japanese kana, slashes, spaces, punctuation
    if (!/[a-z-]/.test(ch)) {
      out += input[i];
      i++;
      continue;
    }
    if (ch === "-") {
      out += "ー";
      i++;
      continue;
    }
    // Double consonant -> っ (except 'nn')
    if (
      i + 1 < s.length &&
      ch === s[i + 1] &&
      /[bcdfghjklmpqrstvwxyz]/.test(ch) &&
      ch !== "n"
    ) {
      out += "っ";
      i++;
      continue;
    }
    // 'n' before non-vowel/non-y
    if (ch === "n") {
      if (i + 1 < s.length) {
        const next = s[i + 1];
        if (next === "'") {
          out += "ん";
          i += 2;
          continue;
        }
        if (next === "n") {
          out += "ん";
          i += 2;
          continue;
        }
        if (!/[aiueoy]/.test(next)) {
          out += "ん";
          i++;
          continue;
        }
      } else if (finalize) {
        out += "ん";
        i++;
        continue;
      }
    }
    let matched = false;
    for (const k of KEYS_DESC) {
      if (s.startsWith(k, i)) {
        out += ROMAJI_MAP[k];
        i += k.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += s[i];
      i++;
    }
  }
  return out;
}

function katakanaToHiragana(str: string): string {
  return str.replace(/[\u30a1-\u30f6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

export function stripVietnameseTones(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export type FieldCheckStatus = "idle" | "correct" | "almost" | "wrong";

export function checkHiragana(userRaw: string, targetRaw: string): FieldCheckStatus {
  const u = katakanaToHiragana(
    liveRomajiToHiragana(userRaw.trim(), true)
  ).replace(/[\s・/、,()（）]/g, "");
  if (!u) return "wrong";
  const variants = targetRaw
    .split(/[/、,・]/)
    .map((v) =>
      katakanaToHiragana(v.replace(/\(.*?\)|（.*?）/g, "").trim()).replace(/\s+/g, "")
    )
    .filter(Boolean);
  const fullClean = katakanaToHiragana(targetRaw).replace(/[\s・/、,()（）]/g, "");
  if (u === fullClean || variants.includes(u)) return "correct";
  return "wrong";
}

export function checkHanViet(userRaw: string, targetRaw: string): FieldCheckStatus {
  // If word has no Kanji (pure Kana word), always treat as correct
  if (!targetRaw.trim()) return "correct";
  const clean = (x: string) =>
    x
      .trim()
      .toUpperCase()
      .replace(/\s+/g, " ");
  const u = clean(userRaw);
  if (!u) return "wrong";

  const variants = targetRaw.split("/").map((v) => clean(v)).filter(Boolean);
  const full = clean(targetRaw);

  if (u === full || variants.includes(u)) return "correct";

  // Check tone-insensitive match (e.g. "hy vong" -> "almost" or handle y/i equivalence like KỲ vs KÌ, HY vs HI, LÝ vs LÍ, KÝ vs KÍ, TỶ vs TỈ, QUY vs QUI)
  const normY = (x: string) =>
    x
      .replace(/Ỳ/g, "Ì")
      .replace(/Ý/g, "Í")
      .replace(/Ỷ/g, "Ỉ")
      .replace(/Ỹ/g, "Ĩ")
      .replace(/Ỵ/g, "Ị")
      .replace(/Y/g, "I");
  if (normY(u) === normY(full) || variants.some((v) => normY(v) === normY(u))) {
    return "correct";
  }

  const uNoTone = stripVietnameseTones(normY(u));
  if (
    uNoTone === stripVietnameseTones(normY(full)) ||
    variants.some((v) => stripVietnameseTones(normY(v)) === uNoTone)
  ) {
    return "almost";
  }
  return "wrong";
}

export function checkMeaning(userRaw: string, targetRaw: string): FieldCheckStatus {
  const norm = (x: string) =>
    x
      .toLowerCase()
      .replace(/\(.*?\)|（.*?）/g, " ")
      .replace(/[.,;:/\-–—!?]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const u = norm(userRaw);
  if (!u || u.length < 2) return "wrong";

  const full = norm(targetRaw);
  if (u === full) return "correct";

  // Split target meaning into individual accepted senses (e.g. "Tiếc nuối, cay cú" -> ["tiếc nuối", "cay cú"])
  const senses = targetRaw
    .replace(/\(.*?\)|（.*?）/g, "")
    .split(/[,;/]/)
    .map((s) => norm(s))
    .filter((s) => s.length >= 2);

  if (senses.some((s) => u === s)) return "correct";

  // Check if user wrote multiple senses or contained a full sense word-boundary match
  const uWords = u.split(" ");
  for (const s of senses) {
    const sWords = s.split(" ");
    if (
      (sWords.length >= 1 && u === s) ||
      (s.length >= 3 && u.includes(s)) ||
      (uWords.length >= 2 && s.includes(u))
    ) {
      return "correct";
    }
  }

  // Tone-insensitive fallback -> "almost"
  const uNoTone = stripVietnameseTones(u);
  if (
    uNoTone === stripVietnameseTones(full) ||
    senses.some((s) => stripVietnameseTones(s) === uNoTone)
  ) {
    return "almost";
  }

  return "wrong";
}
