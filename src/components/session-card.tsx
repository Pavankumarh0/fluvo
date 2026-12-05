import Link from "next/link";
import { INTERVIEW_TYPES, ROLES, labelFor } from "@/config/options";
import { formatTime, relativeDay } from "@/lib/format";
import type { SessionSummary } from "@/lib/types";
import { scoreTone } from "./ui/score";

export function SessionCard({ s }: { s: SessionSummary }) {
  const resume = s.status === "active" && s.answeredCount < s.questionCount;
  return (
    <Link
      href={resume ? `/practice/${s.id}` : `/history/${s.id}`}
      className="flex items-center gap-4 rounded-3xl border border-navy-700 bg-navy-850 p-4 transition hover:border-navy-500"
    >
      <div
        className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-navy-800 font-display"
        aria-label={s.averageScore != null ? `Average score ${s.averageScore}` : "Not scored yet"}
      >
        <span className="text-lg font-extrabold" style={{ color: s.averageScore != null ? scoreTone(s.averageScore) : undefined }}>
          {s.averageScore ?? "—"}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display font-semibold text-white">{labelFor(ROLES, s.role)}</p>
        <p className="truncate text-sm text-mist-400">
          {labelFor(INTERVIEW_TYPES, s.interviewType)} · {s.answeredCount}/{s.questionCount} answered
        </p>
        <p className="text-xs text-mist-500">
          {relativeDay(s.createdAt)}, {formatTime(s.createdAt)}
        </p>
      </div>
      {resume ? (
        <span className="rounded-full bg-lime-400 px-3 py-1 font-display text-xs font-bold text-navy-900">Resume</span>
      ) : (
        <span className="text-mist-500" aria-hidden>→</span>
      )}
    </Link>
  );
}
