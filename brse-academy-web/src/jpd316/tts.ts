export function speakJa(
  text: string,
  opts?: { rate?: number; voiceName?: string },
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const clean = text.replace(/[＿_★()（）\[\]～〜~／/]/g, " ").trim();
  if (!clean) return;
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = "ja-JP";
  u.rate = opts?.rate ?? 0.95;
  const voices = synth.getVoices();
  u.voice =
    (opts?.voiceName && voices.find((v) => v.name === opts.voiceName)) ||
    voices.find((v) => /^ja/i.test(v.lang)) ||
    null;
  synth.speak(u);
}
