import "server-only";
import type { RoleId } from "@/config/options";

/**
 * Hand-written seed questions. They guarantee practice works even before the
 * AI-generated pool exists (or if the LLM is unavailable), and they are mixed
 * into every pool so quality never depends solely on generation.
 */
type Seed = { text: string; tip: string };

export const HR_SEED: Seed[] = [
  { text: "Tell me about yourself.", tip: "Cover present, past and future in about a minute: who you are, what you've done, why this job." },
  { text: "Why do you want to work with our company?", tip: "Connect something specific about the company to your own goals." },
  { text: "What are your greatest strengths?", tip: "Pick one or two strengths and prove each with a short example." },
  { text: "What is one weakness you are working on?", tip: "Name a real weakness, then explain the steps you are taking to improve it." },
  { text: "Where do you see yourself in three years?", tip: "Show ambition that fits this role and a wish to grow with the company." },
  { text: "Tell me about a time you worked in a team.", tip: "Use STAR: Situation, Task, Action, Result — focus on what you did." },
  { text: "How do you handle pressure or tight deadlines?", tip: "Give a real example and the method you used to stay organised." },
  { text: "Why should we hire you?", tip: "Summarise two strengths that match the job and your eagerness to learn." },
  { text: "Tell me about a challenge you faced and how you overcame it.", tip: "Choose a real challenge, explain your actions and what you learned." },
  { text: "Are you comfortable working in shifts or flexible hours?", tip: "Be honest and positive; mention how you would manage your routine." },
];

export const ROLE_SEED: Record<RoleId, Seed[]> = {
  customer_support: [
    { text: "How would you handle an angry customer?", tip: "Show the steps: listen, apologise, understand, solve, follow up." },
    { text: "What does good customer service mean to you?", tip: "Define it simply, then give an example you experienced or gave." },
    { text: "A customer asks something you don't know. What do you do?", tip: "Be honest, find the answer from the right source and keep them updated." },
    { text: "How would you explain a technical problem to a customer who is not technical?", tip: "Show you can use simple words, check understanding and stay patient." },
    { text: "How do you stay calm when handling many requests at once?", tip: "Explain how you prioritise and keep track of each request." },
  ],
  sales: [
    { text: "Sell me this pen.", tip: "Ask questions about the buyer's needs first, then link features to those needs." },
    { text: "How would you handle a customer who says your product is too expensive?", tip: "Acknowledge the concern, then focus on value and benefits." },
    { text: "How do you deal with rejection?", tip: "Show resilience: what you learn from a 'no' and how you keep going." },
    { text: "How would you achieve a monthly sales target?", tip: "Break the target into daily actions and explain how you'd track progress." },
    { text: "Tell me about a time you convinced someone to agree with you.", tip: "Use STAR and highlight how you understood their point of view." },
  ],
  bpo: [
    { text: "Why do you want to work in a BPO?", tip: "Talk about communication skills, learning and growth, not just salary." },
    { text: "How would you handle a caller who cannot understand your accent?", tip: "Explain slowing down, using simple words and confirming understanding." },
    { text: "What would you do if a customer keeps you on a call for a long time?", tip: "Balance patience with politely guiding the call to a resolution." },
    { text: "How do you handle repetitive work?", tip: "Show how you stay focused and find ways to improve each interaction." },
    { text: "Describe how you would open a customer call.", tip: "Demonstrate a polite greeting, introduction and an offer to help." },
  ],
  it_fresher: [
    { text: "Tell me about a project you worked on in college.", tip: "Explain the problem, your role, the technology used and the result." },
    { text: "How do you approach solving a problem you have never seen before?", tip: "Describe steps: understand, break it down, research, try, test." },
    { text: "How do you keep your technical skills up to date?", tip: "Mention specific resources and something you learned recently." },
    { text: "Tell me about a time a project did not go as planned.", tip: "Be honest about what went wrong and what you would do differently." },
    { text: "How would you explain your final-year project to someone non-technical?", tip: "Use one simple analogy and focus on why the project matters." },
  ],
  graduate: [
    { text: "What did you learn from your college education that will help you in this job?", tip: "Pick one or two skills and connect each to the job." },
    { text: "Tell me about an achievement you are proud of.", tip: "Use STAR and explain why it matters to you." },
    { text: "How do you manage your time?", tip: "Describe a method you actually use and a result it produced." },
    { text: "What motivates you?", tip: "Give a genuine answer and link it to the kind of work this role involves." },
    { text: "How do you handle feedback or criticism?", tip: "Show you listen, reflect and improve, with a short example." },
  ],
};
