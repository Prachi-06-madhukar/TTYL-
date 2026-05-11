import { NextResponse } from "next/server";
import { serverSupabase, MEMORIES_BUCKET } from "@/lib/supabase";

export const runtime = "nodejs";

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const recipient = String(form.get("recipient_email") || "").trim().toLowerCase();
    const sender = String(form.get("sender_email") || "").trim().toLowerCase() || null;
    const prompt = String(form.get("prompt") || "");
    const note = String(form.get("note") || "");
    const mediaKind = String(form.get("media_kind") || "none") as "audio" | "image" | "none";
    const deliverAtRaw = String(form.get("deliver_at") || "");
    const surprise = String(form.get("surprise") || "false") === "true";
    const file = form.get("file") as File | null;

    if (!/^\S+@\S+\.\S+$/.test(recipient)) {
      return NextResponse.json({ error: "invalid recipient email" }, { status: 400 });
    }
    const deliverAt = new Date(deliverAtRaw);
    if (Number.isNaN(deliverAt.getTime()) || deliverAt.getTime() < Date.now() + 60 * 1000) {
      return NextResponse.json({ error: "deliver_at must be a future date" }, { status: 400 });
    }
    if (mediaKind !== "none" && !file) {
      return NextResponse.json({ error: "file required for media kind" }, { status: 400 });
    }
    if (file && file.size > MAX_BYTES) {
      return NextResponse.json({ error: "file too large (25MB max)" }, { status: 413 });
    }
    if (mediaKind === "none" && !note.trim()) {
      return NextResponse.json({ error: "note required" }, { status: 400 });
    }

    const sb = serverSupabase();

    let mediaPath: string | null = null;
    if (file) {
      const rawExt = file.name.includes(".") ? file.name.split(".").pop()! : "";
      const ext = (rawExt || mimeToExt(file.type) || "bin").toLowerCase();
      const key = `${mediaKind}/${crypto.randomUUID()}.${ext}`;
      const arrayBuf = await file.arrayBuffer();
      const { error: upErr } = await sb.storage
        .from(MEMORIES_BUCKET)
        .upload(key, arrayBuf, { contentType: file.type || "application/octet-stream" });
      if (upErr) {
        console.error("[/api/memories] storage upload failed", upErr);
        return NextResponse.json({ error: `upload failed: ${upErr.message}` }, { status: 500 });
      }
      mediaPath = key;
    }

    const { data, error } = await sb
      .from("memories")
      .insert({
        recipient_email: recipient,
        sender_email: sender,
        prompt,
        note: note || null,
        media_kind: mediaKind,
        media_path: mediaPath,
        deliver_at: deliverAt.toISOString(),
        surprise,
      })
      .select("id, deliver_at")
      .single();

    if (error) {
      console.error("[/api/memories] db insert failed", error);
      return NextResponse.json({ error: `db insert failed: ${error.message}` }, { status: 500 });
    }
    return NextResponse.json({ ok: true, id: data.id, deliver_at: data.deliver_at });
  } catch (e: unknown) {
    console.error("[/api/memories] unhandled", e);
    const msg = e instanceof Error ? e.message : "unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

function mimeToExt(mime: string): string {
  if (!mime) return "";
  if (mime.startsWith("audio/webm")) return "webm";
  if (mime.startsWith("audio/ogg")) return "ogg";
  if (mime.startsWith("audio/mpeg")) return "mp3";
  if (mime.startsWith("audio/mp4")) return "m4a";
  if (mime.startsWith("audio/wav")) return "wav";
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/gif") return "gif";
  if (mime === "image/webp") return "webp";
  return "";
}
