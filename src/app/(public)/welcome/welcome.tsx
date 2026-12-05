"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/brand/logo";
import { FeedbackIllustration, QuestionsIllustration, SpeakIllustration } from "@/components/illustrations";
import { Button } from "@/components/ui/button";

const SLIDES = [
  {
    Illustration: SpeakIllustration,
    title: (
      <>
        Speak better.{" "}
        <span className="relative inline-block -rotate-2 rounded-xl bg-lime-400 px-3 text-navy-900">Get hired.</span>
      </>
    ),
    body: "You know the answers. We help you say them clearly and confidently — out loud, before the real interview.",
  },
  {
    Illustration: QuestionsIllustration,
    title: <>Practise the questions interviewers actually ask</>,
    body: "Short sessions built for your target role: customer support, sales, BPO, IT and more. One question at a time.",
  },
  {
    Illustration: FeedbackIllustration,
    title: <>Get feedback you can use right away</>,
    body: "See your words, your grammar and structure scores, and a better version of your own answer. Then try again.",
  },
];

export function Welcome() {
  const [i, setI] = useState(0);
  const router = useRouter();
  const { user, initialising } = useAuth();
  const slide = SLIDES[i];
  const last = i === SLIDES.length - 1;

  useEffect(() => {
    if (!initialising && user) router.replace("/home");
  }, [initialising, user, router]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))]">
      {/* progress */}
      <div className="flex items-center gap-2" aria-label={`Step ${i + 1} of ${SLIDES.length}`}>
        {SLIDES.map((_, idx) => (
          <span key={idx} className="h-1 flex-1 overflow-hidden rounded-full bg-navy-700">
            <span
              className="block h-full rounded-full bg-lime-400 transition-all duration-500"
              style={{ width: idx <= i ? "100%" : "0%" }}
            />
          </span>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <Logo size={22} />
        <Link href="/signin" className="rounded-full px-3 py-2 text-sm font-semibold text-mist-300 hover:text-white">
          Skip
        </Link>
      </div>

      <div key={i} className="flex flex-1 flex-col">
        <div className="bg-grid relative mt-6 overflow-hidden rounded-[2.25rem] border border-navy-700 bg-navy-850 p-4 animate-fade-up">
          <slide.Illustration className="h-auto w-full" />
        </div>
        <h1
          className="mt-8 font-display text-[2.35rem] font-extrabold leading-[1.08] tracking-tight text-white text-balance animate-fade-up"
          style={{ animationDelay: "80ms" }}
        >
          {slide.title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-mist-300 animate-fade-up" style={{ animationDelay: "160ms" }}>
          {slide.body}
        </p>
      </div>

      <div className="mt-8 flex items-center gap-3">
        {i > 0 ? (
          <Button variant="secondary" size="lg" onClick={() => setI(i - 1)} aria-label="Previous">
            ←
          </Button>
        ) : null}
        <Button
          size="lg"
          className="flex-1"
          onClick={() => (last ? router.push("/signin") : setI(i + 1))}
        >
          {last ? "Get started" : "Next"}
          <span aria-hidden>→</span>
        </Button>
      </div>
    </main>
  );
}
