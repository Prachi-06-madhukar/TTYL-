"use client";

import { useMemo, useRef, useState } from "react";
import { Recorder } from "./Recorder";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const PROMPTS = [
  "what piece of art inspires you?",
  "what are you afraid of right now?",
  "what made you laugh today?",
  "what would you tell your past self?",
  "describe today in one sentence.",
  "what are you grateful for?",
  "what's a small win this week?",
  "who do you miss?",
];

type Mode = "audio" | "image" | "note";

function defaultDate() {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return d;
}

function daysInMonth(m: number, y: number) {
  return new Date(y, m + 1, 0).getDate();
}

export function Composer() {
  const initial = defaultDate();
  const [month, setMonth] = useState(initial.getMonth());
  const [day, setDay] = useState(initial.getDate());
  const [year, setYear] = useState(initial.getFullYear());
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState<Mode>("audio");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [prompt] = useState(() => PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);
  const [surprise, setSurprise] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<null | { deliverAt: string }>(null);
  const [error, setError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const today = new Date();
  const years = useMemo(() => {
    const y = today.getFullYear();
    return Array.from({ length: 51 }, (_, i) => y + i);
  }, [today]);

  const days = useMemo(
    () => Array.from({ length: daysInMonth(month, year) }, (_, i) => i + 1),
    [month, year],
  );

  const canSend =
    /^\S+@\S+\.\S+$/.test(email) &&
    (mode === "audio" ? audioBlob !== null : mode === "image" ? imageFile !== null : note.trim().length > 0) &&
    !submitting;

  function rollSurpriseDate() {
    const min = 7;
    const max = 365 * 3;
    const days = Math.floor(min + Math.random() * (max - min));
    const d = new Date();
    d.setDate(d.getDate() + days);
    setMonth(d.getMonth());
    setDay(d.getDate());
    setYear(d.getFullYear());
    setSurprise(true);
  }

  async function send() {
    if (!canSend) return;
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("recipient_email", email);
      fd.append("prompt", prompt);
      fd.append("media_kind", mode === "note" ? "none" : mode);
      // build deliver_at as local midnight on chosen day
      const deliverAt = new Date(year, month, day, 9, 0, 0); // 9am local
      fd.append("deliver_at", deliverAt.toISOString());
      fd.append("surprise", surprise ? "true" : "false");
      if (mode === "note") fd.append("note", note);
      if (mode === "audio" && audioBlob) {
        fd.append("file", new File([audioBlob], "memory.webm", { type: audioBlob.type }));
      }
      if (mode === "image" && imageFile) {
        fd.append("file", imageFile);
      }
      if (mode !== "audio" && note.trim()) fd.append("note", note);

      const res = await fetch("/api/memories", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "failed to send");
      setDone({ deliverAt: deliverAt.toISOString() });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "something broke");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    const d = new Date(done.deliverAt);
    return (
      <div className="pixel-box p-10 text-center">
        <p className="text-3xl mb-4">sealed.</p>
        <p className="text-xl text-[var(--muted)]">
          {surprise
            ? "we'll surprise you sometime in the future."
            : `we'll email you on ${d.toDateString()}.`}
        </p>
        <button
          onClick={() => { setDone(null); setNote(""); setAudioBlob(null); setImageFile(null); }}
          className="pixel-box pixel-shadow mt-8 px-5 py-2 text-xl"
        >
          send another
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1fr,360px] gap-0 pixel-box">
      {/* LEFT: composer */}
      <div className="p-8 md:p-12 border-b md:border-b-0 md:border-r border-[var(--border)] min-h-[420px] flex flex-col items-center justify-center gap-6">
        <div className="flex gap-4 text-lg">
          {(["audio", "image", "note"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-1 pixel-box ${mode === m ? "bg-bone text-ink" : ""}`}
            >
              {m}
            </button>
          ))}
        </div>

        <p className="text-2xl text-center max-w-md">{prompt}</p>

        {mode === "audio" && <Recorder onChange={setAudioBlob} />}

        {mode === "image" && (
          <div className="flex flex-col items-center gap-3">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            />
            <button
              onClick={() => imageInputRef.current?.click()}
              className="pixel-box pixel-shadow px-6 py-3 text-2xl"
            >
              {imageFile ? "change image" : "pick image"}
            </button>
            {imageFile && <p className="text-lg text-[var(--muted)]">{imageFile.name}</p>}
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="optional caption"
              className="pixel-box w-full max-w-md p-3 text-lg"
              rows={2}
            />
          </div>
        )}

        {mode === "note" && (
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="dear future me..."
            className="pixel-box w-full max-w-md p-3 text-xl"
            rows={6}
          />
        )}
      </div>

      {/* RIGHT: meta */}
      <div className="flex flex-col">
        <div className="p-6 border-b border-[var(--border)]">
          <div className="flex items-center justify-between text-xl mb-3">
            <span>return date</span>
            <button onClick={rollSurpriseDate} className="text-[var(--muted)] underline">
              or surprise me
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={month}
              onChange={(e) => { setMonth(Number(e.target.value)); setSurprise(false); }}
              className="pixel-box px-3 py-2 text-xl"
            >
              {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
            </select>
            <select
              value={day}
              onChange={(e) => { setDay(Number(e.target.value)); setSurprise(false); }}
              className="pixel-box px-3 py-2 text-xl"
            >
              {days.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select
              value={year}
              onChange={(e) => { setYear(Number(e.target.value)); setSurprise(false); }}
              className="pixel-box px-3 py-2 text-xl"
            >
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>

        <div className="p-6 border-b border-[var(--border)]">
          <p className="text-xl mb-3">we&apos;ll email you a link</p>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            className="pixel-box w-full px-3 py-3 text-xl"
          />
          <p className="text-base text-[var(--muted)] mt-3 leading-snug">
            you can send to anyone. by sending, you agree to the{" "}
            <a href="#">terms</a> and <a href="#">privacy policy</a>.
          </p>
        </div>

        <div className="p-6">
          <button
            onClick={send}
            disabled={!canSend}
            className={`pixel-box w-full py-4 text-2xl flex items-center justify-center gap-3 ${
              canSend ? "pixel-shadow" : "opacity-40"
            }`}
          >
            <PaperPlane /> {submitting ? "sending..." : "send it"}
          </button>
          {error && <p className="text-red-400 text-base mt-3">{error}</p>}
          <p className="text-sm text-[var(--muted)] mt-4">
            cooked up by <span className="text-bone">prachi</span>. tell tomorrow-you something true.
          </p>
        </div>
      </div>
    </div>
  );
}

function PaperPlane() {
  return (
    <svg width="28" height="20" viewBox="0 0 28 20" shapeRendering="crispEdges" aria-hidden="true">
      <polygon points="0,18 28,0 22,20 14,12 8,18" fill="#f5f5f0" />
    </svg>
  );
}
