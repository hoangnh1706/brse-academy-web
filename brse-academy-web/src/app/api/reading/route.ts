import { checkStudyAccess } from "../studyAccess";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import lessons from "@/academy/reading/lessons.json";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const types: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".txt": "text/plain;charset=utf-8",
};

export async function GET(req: Request) {
  const blocked = await checkStudyAccess(req);
  if (blocked) return blocked;
  const root =
    process.env.READING_N3_DIR ||
    path.resolve(process.cwd(), "../../document/N3/reading/Đọc hiểu N3");
  const files = (await readdir(root, { withFileTypes: true }).catch(() => []))
    .filter(
      (file) => file.isFile() && Object.hasOwn(types, path.extname(file.name)),
    )
    .map((file) => file.name)
    .sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  const name = new URL(req.url).searchParams.get("file");
  if (name === null) return Response.json({ lessons, files }, { headers });
  if (!files.includes(name)) return new Response(null, { status: 404 });
  const bytes = await readFile(path.join(root, name));
  return new Response(new Uint8Array(bytes), {
    headers: {
      ...headers,
      "Content-Type": types[path.extname(name)],
      "Content-Disposition":
        "inline; filename*=UTF-8''" + encodeURIComponent(name),
    },
  });
}
