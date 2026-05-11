import { NextResponse } from "next/server";
import { serverSupabase, MEMORIES_BUCKET } from "@/lib/supabase";
import { makeTransport, MAIL_FROM } from "@/lib/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Memory = {
  id: string;
  recipient_email: string;
  sender_email: string | null;
  prompt: string | null;
  note: string | null;
  media_kind: "audio" | "image" | "none";
  media_path: string | null;
  deliver_at: string;
  surprise: boolean;
  created_at: string;
};

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("x-cron-secret");
  const url = new URL(req.url);
  const qs = url.searchParams.get("secret");
  return header === secret || qs === secret;
}

function renderHtml(m: Memory, signedUrl: string | null) {
  const created = new Date(m.created_at).toDateString();
  const sender = m.sender_email ? m.sender_email : "an anonymous past version of someone";
  const promptLine = m.prompt ? `<p style="color:#888"><em>${escape(m.prompt)}</em></p>` : "";
  const noteBlock = m.note
    ? `<blockquote style="border-left:2px solid #aaa;padding-left:12px;margin:16px 0;white-space:pre-wrap">${escape(m.note)}</blockquote>`
    : "";
  let mediaBlock = "";
  if (signedUrl && m.media_kind === "image") {
    mediaBlock = `<p><img src="${signedUrl}" alt="memory" style="max-width:100%;border:1px solid #ccc"/></p>`;
  } else if (signedUrl && m.media_kind === "audio") {
    mediaBlock = `<p><a href="${signedUrl}">listen to your voice note</a></p>`;
  }
  return `<!doctype html>
<html><body style="font-family:ui-monospace,Menlo,monospace;background:#000;color:#f5f5f0;padding:24px">
  <h1 style="font-size:22px">a memory from ${escape(created)}</h1>
  <p>this was sent to you by ${escape(sender)} on <strong>${escape(created)}</strong>.</p>
  ${promptLine}
  ${noteBlock}
  ${mediaBlock}
  <p style="color:#888;font-size:12px;margin-top:32px">— ttyl. talk to your future self.</p>
</body></html>`;
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" }[c]!));
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const sb = serverSupabase();
  const { data: due, error } = await sb
    .from("memories")
    .select("*")
    .lte("deliver_at", new Date().toISOString())
    .is("sent_at", null)
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!due || due.length === 0) return NextResponse.json({ ok: true, sent: 0 });

  let transporter;
  try { transporter = makeTransport(); } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }

  const results: Array<{ id: string; ok: boolean; error?: string }> = [];

  for (const m of due as Memory[]) {
    try {
      let signedUrl: string | null = null;
      if (m.media_path) {
        const { data } = await sb.storage
          .from(MEMORIES_BUCKET)
          .createSignedUrl(m.media_path, 60 * 60 * 24 * 7); // 7-day link
        signedUrl = data?.signedUrl ?? null;
      }
      const html = renderHtml(m, signedUrl);
      await transporter.sendMail({
        from: MAIL_FROM,
        to: m.recipient_email,
        subject: m.surprise ? "a surprise from past-you" : "a memory from your past self",
        html,
        text: m.note || "open in an html-capable mail client to view your memory.",
      });
      const { error: upErr } = await sb
        .from("memories")
        .update({ sent_at: new Date().toISOString() })
        .eq("id", m.id);
      if (upErr) throw upErr;
      results.push({ id: m.id, ok: true });
    } catch (e: unknown) {
      results.push({ id: m.id, ok: false, error: e instanceof Error ? e.message : "unknown" });
    }
  }

  return NextResponse.json({
    ok: true,
    sent: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
    results,
  });
}
