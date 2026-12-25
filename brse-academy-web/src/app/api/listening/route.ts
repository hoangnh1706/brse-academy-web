import { readFile } from "node:fs/promises";
import path from "node:path";
import { checkStudyAccess } from "../studyAccess";
import tracks from "@/academy/listening/course";
import transcriptsData from "@/academy/listening/transcripts.json";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
export async function GET(req: Request) {
  const blocked = await checkStudyAccess(req);
  if (blocked) return blocked;
  const params = new URL(req.url).searchParams;
  const transcript = params.get("transcript");
  if (transcript && tracks.some((l) => l.id === transcript)) {
    const record =
      (transcriptsData as Record<string, unknown>)[transcript] ?? null;
    return Response.json(record, { headers });
  }
  const dir =
    process.env.LISTENING_N3_DIR ||
    path.join(process.cwd(), "private/listening");
  const audio = params.get("audio"),
    page = params.get("page");
  try {
    if (!params.size) {
      const times: Record<string, number> = JSON.parse(
        await readFile(path.join(dir, "times.json"), "utf8"),
      );
      return Response.json(
        tracks.map((l) => ({ ...l, seconds: times[l.id] })),
        { headers },
      );
    }
    let file: string, mime: string;
    if (audio && tracks.some((l) => l.id === audio)) {
      file = path.join(dir, audio + ".mp3");
      mime = "audio/mpeg";
    } else if (page && /^[1-9]\d{0,2}$/.test(page) && Number(page) <= 168) {
      file = path.join(dir, "p-" + page.padStart(3, "0") + ".jpg");
      mime = "image/jpeg";
    } else if (params.has("book")) {
      file = path.join(
        process.env.LISTENING_N3_SOURCE ||
          path.resolve(process.cwd(), "../../document/N3/nghe"),
        "N3-mimi kara oboeru nghe.pdf",
      );
      mime = "application/pdf";
    } else return new Response(null, { status: 404 });
    return new Response(new Uint8Array(await readFile(file)), {
      headers: { ...headers, "Content-Type": mime },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
