import { InterviewerAvatar } from "@/components/interviewer-avatar";
import { INTERVIEWER } from "@/config/interviewer";

/** Static product shot of the phone-call interview plus a feedback card (decorative, real UI language). */
export function CallMock() {
  return (
    <div className="relative mx-auto w-full max-w-[420px]" aria-hidden>
      <div className="absolute -inset-10 rounded-full bg-lime-400/10 blur-3xl" />
      {/* Phone */}
      <div className="relative rounded-[2.5rem] bg-navy-950 p-3 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)] ring-1 ring-navy-700">
        <div className="bg-grid rounded-[2rem] bg-navy-850 px-6 pb-7 pt-6">
          <div className="flex items-center justify-between text-xs text-mist-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-success" /> On call · 02:14
            </span>
            <span>Question 2 of 5</span>
          </div>
          <div className="mt-8">
            <InterviewerAvatar mood="speaking" voiceLevel={0.45} size={170} />
          </div>
          <p className="mt-5 text-center font-display text-lg font-bold text-white">
            {INTERVIEWER.name} <span className="font-normal text-mist-400">· {INTERVIEWER.title}</span>
          </p>
          <p className="mt-1 text-center text-sm font-semibold text-lime-400">Asking…</p>
          <p className="mx-auto mt-5 max-w-[30ch] rounded-2xl bg-navy-800 px-4 py-3 text-center text-sm leading-relaxed text-mist-100">
            “Okay, got it. How would you handle an angry customer?”
          </p>
          <div className="mt-7 flex items-center justify-center gap-5">
            <span className="grid size-12 place-items-center rounded-full bg-navy-700 text-mist-100">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3" strokeLinecap="round" />
              </svg>
            </span>
            <span className="grid size-14 place-items-center rounded-full bg-danger text-white">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 15.5c5-4.6 13-4.6 18 0l-2.4 2.4-3.4-1.8v-2.6a12 12 0 0 0-6.4 0v2.6l-3.4 1.8z" />
              </svg>
            </span>
            <span className="grid h-12 place-items-center rounded-full bg-navy-700 px-4 text-xs font-semibold text-mist-100">
              I’m done
            </span>
          </div>
        </div>
      </div>

      {/* Floating feedback card */}
      <div className="absolute -bottom-24 -left-4 w-56 rotate-[-3deg] rounded-2xl bg-white p-4 text-navy-900 shadow-2xl sm:-left-14">
        <p className="text-[11px] font-bold uppercase tracking-wider text-navy-500">Your feedback</p>
        <div className="mt-2 flex items-baseline gap-1">
          <span className="font-display text-3xl font-extrabold">7.8</span>
          <span className="text-sm text-navy-500">/ 10</span>
        </div>
        {[
          ["Grammar", 82],
          ["Fluency", 74],
          ["Structure", 68],
        ].map(([label, v]) => (
          <div key={label} className="mt-2">
            <div className="flex justify-between text-[11px] font-semibold text-navy-600">
              <span>{label}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-mist-100">
              <div className="h-full rounded-full bg-navy-800" style={{ width: `${v}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Floating correction chip */}
      <div className="absolute -right-2 -top-6 w-48 rotate-[3deg] rounded-2xl bg-lime-400 p-3 text-navy-900 shadow-2xl sm:-right-12">
        <p className="text-[11px] font-bold uppercase tracking-wider">Fix</p>
        <p className="mt-1 text-xs leading-snug">
          <span className="line-through opacity-60">I am having 1 year experience</span>
          <br />
          <span className="font-semibold">I have one year of experience</span>
        </p>
      </div>
    </div>
  );
}
