import { Composer } from "@/components/Composer";
import { Faq } from "@/components/Faq";
import { Mailbox } from "@/components/Mailbox";
import { RotatingHeadline } from "@/components/RotatingHeadline";

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="flex items-center justify-center">
        <h1 className="text-4xl">ttyl</h1>
      </header>

      <section className="mt-16 grid grid-cols-[1fr,auto] items-center gap-6">
        <RotatingHeadline />
        <Mailbox size={120} />
      </section>

      <div className="mt-10">
        <Composer />
      </div>

      <Faq />

      <footer className="mt-24 mb-6 text-center text-sm text-[var(--muted)]">
        Prachi @ ttyl {new Date().getFullYear()}
      </footer>
    </main>
  );
}
