import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { ScoreRing, scoreWord } from "@/components/ui/score";
import { BRAND } from "@/config/brand";
import { INTERVIEWER } from "@/config/interviewer";
import { REFERRAL } from "@/config/referral";
import { getPublicShare } from "@/server/services/share-public";

export async function generateMetadata({ params }: PageProps<"/share/[id]">): Promise<Metadata> {
  const share = await getPublicShare((await params).id);
  const title = share
    ? `${share.score}/100 on a ${share.role ? `${share.role} ` : ""}mock interview`
    : "Interview practice score card";
  const description = `Practise your interview out loud with ${INTERVIEWER.name}, an AI interviewer on ${BRAND.name}. Can you beat this score?`;
  return {
    title,
    description,
    // Personal score cards are for sharing, not for search results.
    robots: { index: false, follow: true },
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

async function Card({ params }: { params: PageProps<"/share/[id]">["params"] }) {
  const share = await getPublicShare((await params).id);
  if (!share) notFound();
  const ref = share.code ? `?ref=${share.code}` : "";
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-14 text-center md:py-20">
      <p className="text-sm font-semibold uppercase tracking-widest text-lime-400">Live AI mock interview</p>
      <h1 className="mt-3 font-display text-[2.2rem] font-extrabold leading-tight text-white md:text-5xl">
        {share.role ? `${share.role} interview` : "Interview practice"}
      </h1>
      <div className="mt-8 rounded-[2.5rem] bg-navy-850 p-8 ring-1 ring-navy-700">
        <ScoreRing score={share.score} size={190} label={scoreWord(share.score)} />
        <p className="mt-4 text-sm text-mist-300">
          {share.answered} {share.answered === 1 ? "answer" : "answers"} scored on grammar, fluency, clarity and structure
        </p>
      </div>
      <h2 className="mt-10 font-display text-2xl font-bold text-white">Can you beat it?</h2>
      <p className="mt-2 max-w-md text-mist-300">
        Take a real interview call with {INTERVIEWER.name}. She listens to your answers and asks follow-ups based on what you say,
        then scores you. Free to start, no card needed.
      </p>
      {share.code ? (
        <p className="mt-3 rounded-full bg-lime-400/10 px-4 py-1.5 text-sm font-semibold text-lime-300">
          🎁 Join with this link and get {REFERRAL.friendBonus} bonus practice calls
        </p>
      ) : null}
      <Link href={`/signin${ref}`} className={buttonClass("primary", "lg", "mt-7 w-full max-w-xs")}>
        Take the interview free
      </Link>
      <Link href={`/${ref}`} className="mt-4 text-sm font-semibold text-mist-300 hover:text-white">
        How {BRAND.name} works →
      </Link>
    </div>
  );
}

export default function SharePage({ params }: PageProps<"/share/[id]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <Card params={params} />
    </Suspense>
  );
}
