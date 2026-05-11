const ITEMS = [
  {
    q: "Will other people hear my recording?",
    a: "Nope. Your memory is delivered only to the email you send it to. Storage URLs are unguessable; nothing is published.",
  },
  {
    q: "What if I cringe at my own voice?",
    a: "Welcome to the club. Future-you will probably love it anyway. You can also send a written note or an image instead.",
  },
  {
    q: "Is this some sneaky AI thing?",
    a: "No. We don't transcribe, train on, or analyze your memory. It just sits in storage until your delivery date, then gets emailed.",
  },
  {
    q: "Can I send to someone else?",
    a: "Yes. Use any email address — a friend's, an ex's, your dog's. Add a note about who it's from, or stay anonymous.",
  },
];

export function Faq() {
  return (
    <section className="mt-24">
      <h2 className="text-4xl mb-8">faq</h2>
      <div className="space-y-6">
        {ITEMS.map((item) => (
          <details key={item.q} className="pixel-box px-6 py-4 group">
            <summary className="flex justify-between items-center text-xl">
              <span>{item.q}</span>
              <span className="text-2xl group-open:hidden">+</span>
              <span className="text-2xl hidden group-open:inline">−</span>
            </summary>
            <p className="mt-4 text-lg text-[var(--muted)] leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
