export type Lang = "en" | "bn";
export type Role = "worker" | "coach";
export type Vehicle = "car" | "hybrid" | "ebike" | "bike" | "foot";
export type Platform = "Uber" | "Lyft" | "DoorDash" | "Instacart" | "Amazon Flex";
export type Block = "morning" | "midday" | "afternoon" | "evening" | "night";
export type Bi = { en: string; bn: string };

export interface UserProfile { id: string; name: string; role: Role; vehicle: Vehicle; hours: number; target: number; note: Bi; own?: boolean }

/** One place + time + app, with SAMPLE pay figures. */
export interface Slot { id: string; platform: Platform; zone: string; days: number[]; block: Block; gross: number; mph: number; vehicles: Vehicle[]; sure: number }

export interface KnowledgeRecord { id: string; topic: "tax" | "cost" | "safety" | "rights" | "work" | "step" | "pay"; title: Bi; body: Bi; keys: string[]; source: string; url?: string; opened: boolean }

export type Field = "hours" | "target" | "vehicle" | "blocks" | "days" | "avoid" | "platforms" | "city" | "goal" | "person";
export interface Intake {
  hours: number | null; target: number | null; vehicle: Vehicle | null; blocks: Block[]; avoid: Block[]; days: number[]; daysOff: number[];
  platforms: Platform[]; city: string | null; goal: "earn" | "rest" | "step"; notPlatforms: Platform[]; only: boolean; union?: boolean; free: { day: number; block: Block }[]; missing: Field[]; conflicts: Bi[]; person: string | null; readBy: "rules" | "model"; understood: boolean;
}
export interface Shift { day: number; block: Block; hours: number; slotId: string; platform: Platform; zone: string; gross: number; miles: number; cost: number; tax: number; kept: number }
export interface Factor { key: string; label: Bi; value: number; weight: number }
export interface PlanOption {
  id: string; style: "most" | "calm" | "drive" | "step"; name: Bi; shifts: Shift[]; hours: number; gross: number; cost: number; tax: number; kept: number; realHour: number; miles: number;
  score: number; confidence: "high" | "medium" | "low"; factors: Factor[]; reasons: Bi[]; cites: string[]; memory?: Bi;
}
export interface Flag { level: "block" | "warn" | "info"; code: string; text: Bi; cite?: string }
export interface AgentStep { agent: string; job: Bi; out: Bi; ms: number; ok: boolean }
export interface Recommendation { intake: Intake; options: PlanOption[]; flags: Flag[]; cites: string[]; steps: AgentStep[]; source: "rules" | "model"; explain?: string; fellBack?: Bi }

export type RequestStatus = "draft" | "sent" | "blocked" | "approved" | "rejected" | "accepted" | "cancelled" | "done";
export const TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  draft: ["sent", "blocked", "cancelled"], sent: ["approved", "rejected", "cancelled"], blocked: ["rejected", "sent"], approved: ["accepted", "cancelled"],
  rejected: [], accepted: ["done", "cancelled"], cancelled: [], done: [],
};
export interface PlanRequest { id: string; userId: string; text: string; status: RequestStatus; rec: Recommendation; chosen: string; createdAt: string; updatedAt: string; coachNote?: string; edited?: boolean }
export interface Approval { id: string; requestId: string; by: string; decision: "approved" | "rejected" | "edited"; note: string; at: string }
export interface Notice { id: string; role: Role; text: Bi; at: string; read: boolean; href: string }
export interface Preferences { on: boolean; likes: Platform[]; avoid: Block[]; pastStyles: Record<string, number>; reserve: number }
export interface Earning { id: string; userId: string; date: string; platform: Platform; hours: number; miles: number; gross: number; tips: number }
export interface Expense { id: string; userId: string; date: string; kind: "fuel" | "repair" | "phone" | "parking" | "food" | "insurance" | "other"; amount: number; note: string; deductible: boolean }
export interface Draft { id: string; userId: string; kind: DraftKind; body: string; status: "draft" | "approved" | "sent"; at: string; by: "rules" | "model" }
export type DraftKind = "deactivation" | "pay" | "coach" | "customer";
export interface StepGoal { userId: string; pathId: string; at: string }
export interface AuditEvent { id: string; at: string; who: string; role: Role | "system"; what: string; target: string; why: string; before: string; after: string }
export interface Db {
  v: number; lang: Lang; userId: string; aiOn: boolean; users: UserProfile[]; requests: PlanRequest[]; approvals: Approval[]; notices: Notice[]; prefs: Record<string, Preferences>;
  earnings: Earning[]; expenses: Expense[]; drafts: Draft[]; goals: StepGoal[]; audit: AuditEvent[]; draftText: string; bills?: Record<string, { rent: number; home: number; other: number }>;
}
