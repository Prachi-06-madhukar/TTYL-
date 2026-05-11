"use client";

import { useEffect, useState } from "react";

const LINES = [
  "Send a voice note, image, or letter\nto your future self.",
  "Text a friend, an ex, your dog.\nWe'll deliver it whenever you say.",
  "Bottle today's brain.\nUncork it on a future Tuesday.",
  "Anonymous? Loud? Sappy?\nYour memo, your rules.",
  "A birthday card to next year.\nA pep talk for the version of you in 2030.",
  "Proof of how far you've come,\nmailed by past-you.",
  "One-way time travel,\nattachment included.",
];

export function RotatingHeadline() {
  const [i, setI] = useState(0);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    const id = window.setInterval(() => {
      setFade(false);
      window.setTimeout(() => {
        setI((n) => (n + 1) % LINES.length);
        setFade(true);
      }, 200);
    }, 2000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <h2
      className={`text-3xl md:text-4xl leading-snug whitespace-pre-line min-h-[5rem] transition-opacity duration-200 ${
        fade ? "opacity-100" : "opacity-0"
      }`}
    >
      {LINES[i]}
    </h2>
  );
}
