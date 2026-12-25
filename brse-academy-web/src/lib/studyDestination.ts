import { topics } from "@/academy/nav";
export function studyDestination() {
  const next = new URLSearchParams(window.location.search).get("next");
  if (next && /^\/specs\/[a-zA-Z0-9_-]+$/.test(next)) return next;
  return next &&
    [
      "/study",
      "/study/kaiwa",
      "/study/flashcards",
      "/study/quiz",
      "/vocab",
      "/quiz",
      "/specs",
      "/training",
      "/admin",
      ...Object.keys(topics).map((k) => "/learn/" + k),
    ].includes(next)
    ? next
    : "/dashboard";
}
