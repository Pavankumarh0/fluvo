import type { RoleId } from "./options";

/**
 * The interviewer character for conversational ("interview") mode.
 *
 * Everything she can say besides the questions themselves is a fixed line from
 * this file. The browser asks for a line by id; the server builds the text, so
 * TTS spend stays bounded and every line is cached and shared across users.
 * The voice is the server's SARVAM_TTS_SPEAKER (a female Indian-English voice
 * by default), so keep the persona consistent with it if you change either.
 */
export const INTERVIEWER = {
  name: "Asha",
  title: "Hiring Manager",
} as const;

const ROLE_PHRASE: Record<RoleId, string> = {
  customer_support: "a customer support role",
  sales: "a sales role",
  bpo: "a BPO voice process role",
  it_fresher: "an entry-level IT role",
  graduate: "your first job",
};

export const LINE_IDS = ["intro", "ack1", "ack2", "ack3", "ack4", "last", "repeat", "elaborate", "nudge", "outro", "beat1", "beat2", "beat3"] as const;
export type LineId = (typeof LINE_IDS)[number];

export function lineText(id: LineId, role: RoleId | null | undefined): string {
  switch (id) {
    case "intro":
      return `Hi, I'm ${INTERVIEWER.name}. Thanks for joining. This is your interview for ${role ? ROLE_PHRASE[role] : "the role"}, so let's get started.`;
    case "ack1":
      return "Thank you.";
    case "ack2":
      return "Okay, got it.";
    case "ack3":
      return "Alright.";
    case "ack4":
      return "Great, thanks.";
    case "last":
      return "Thanks. And my last question.";
    case "repeat":
      return "Sorry, I didn't quite catch that. Could you say that again?";
    case "elaborate":
      return "Could you tell me a little more about that?";
    case "nudge":
      return "Take your time. Whenever you're ready.";
    case "outro":
      return "That's all from my side. Thank you for your time today. Let's see how you did.";
    // Instant "back-channel" beats while she thinks about what you said.
    case "beat1":
      return "Okay.";
    case "beat2":
      return "I see.";
    case "beat3":
      return "Right.";
  }
}

/** Short beat played the instant a turn ends, while the reply is prepared. */
export function beatFor(turn: number): LineId {
  return (["beat1", "beat2", "beat3"] as const)[turn % 3];
}

/** Line spoken before question `i` (0-based) of `total`. */
export function leadInFor(i: number, total: number, isFirstOfVisit: boolean): LineId {
  if (isFirstOfVisit) return "intro";
  if (i === total - 1) return "last";
  return (["ack1", "ack2", "ack3", "ack4"] as const)[i % 4];
}
