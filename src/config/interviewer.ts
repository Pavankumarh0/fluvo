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

export const LINE_IDS = ["intro", "ack1", "ack2", "ack3", "ack4", "last", "repeat", "elaborate", "nudge", "outro"] as const;
export type LineId = (typeof LINE_IDS)[number];

export function lineText(id: LineId, role: RoleId | null | undefined): string {
  switch (id) {
    case "intro":
      return `Hi, I'm ${INTERVIEWER.name}. I'll be interviewing you today for ${role ? ROLE_PHRASE[role] : "this role"}. Answer the way you would in a real interview, and take your time. Let's begin.`;
    case "ack1":
      return "Thank you.";
    case "ack2":
      return "Okay, thanks for sharing that.";
    case "ack3":
      return "Alright. Let's move on.";
    case "ack4":
      return "Good, thank you.";
    case "last":
      return "Thank you. And here's my last question.";
    case "repeat":
      return "Sorry, I didn't quite catch that. Could you say that again?";
    case "elaborate":
      return "Could you tell me a little more about that?";
    case "nudge":
      return "Take your time. Whenever you're ready.";
    case "outro":
      return "That's all from my side. Thank you for your time today. Let's see how you did.";
  }
}

/** Line spoken before question `i` (0-based) of `total`. */
export function leadInFor(i: number, total: number, isFirstOfVisit: boolean): LineId {
  if (isFirstOfVisit) return "intro";
  if (i === total - 1) return "last";
  return (["ack1", "ack2", "ack3", "ack4"] as const)[i % 4];
}
