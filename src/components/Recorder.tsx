"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  onChange: (blob: Blob | null) => void;
};

export function Recorder({ onChange }: Props) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const tickRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (tickRef.current) window.clearInterval(tickRef.current);
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    recorderRef.current?.stream.getTracks().forEach((t) => t.stop());
  }, [blobUrl]);

  async function start() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        setBlobUrl(URL.createObjectURL(blob));
        onChange(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
      setSeconds(0);
      tickRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch (e) {
      setError("mic access denied");
    }
  }

  function stop() {
    recorderRef.current?.stop();
    setRecording(false);
    if (tickRef.current) window.clearInterval(tickRef.current);
  }

  function reset() {
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    setBlobUrl(null);
    onChange(null);
    setSeconds(0);
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  if (blobUrl) {
    return (
      <div className="flex flex-col items-center gap-4">
        <audio src={blobUrl} controls className="w-full max-w-sm" />
        <button onClick={reset} className="pixel-box px-4 py-2 text-xl">
          re-record
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {error && <p className="text-red-400 text-lg">{error}</p>}
      {recording && <p className="text-2xl tabular-nums">{mm}:{ss}</p>}
      <button
        onClick={recording ? stop : start}
        className="pixel-box pixel-shadow bg-ink px-6 py-3 text-2xl"
      >
        {recording ? "stop" : "start recording"}
      </button>
    </div>
  );
}
