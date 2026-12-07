/** Shared domain types — mirror the server API payloads (server/*.js). */

export type Held = '' | 'כן' | 'לא';

export interface SlotFields {
  school: string;
  cls: string;
  start: string;
  end: string;
}

export interface BaseSlot extends SlotFields {
  students: string;
  special: string;
  symbol: string;
  contact: string;
}

export interface ActivityReport {
  held: Held;
  topic: string;
  type: string;
  rowNumber: number;
  actualGuide: string;
}

export interface Activity {
  key: string;
  status: 'open' | 'locked';
  tag: string;
  owner: string;
  isAdhoc?: boolean;
  isCover?: boolean;
  base: BaseSlot;
  actual: SlotFields;
  report: ActivityReport;
  /** Client-only: locked card opened for editing by admin/guide. */
  unlocked?: boolean;
}

export interface DayData {
  date: string;
  dayChar: string;
  dayName: string;
  guide: string;
  activities: Activity[];
}

export interface TopicEntry {
  code: string;
  name: string;
  grade: string;
}

export interface Limits {
  min: string;
  max: string;
  today: string;
}

export interface Meta {
  guides: string[];
  schools: string[];
  schoolMeta: Record<string, { symbol: string; contact: string }>;
  classMeta: Record<string, { students: string; special: string; symbol: string; contact: string }>;
  topics: TopicEntry[];
  limits: Limits;
  adminLimits: Limits;
}

export interface SaveItem {
  orig: SlotFields;
  actual: SlotFields;
  held: 'כן' | 'לא';
  topic: string;
  rowNumber: number;
  actualGuide: string;
}

export interface SaveResult {
  ok: boolean;
  count?: number;
  saved?: number;
}

export type ComplianceStatus = 'complete' | 'partial' | 'missing';

export interface ComplianceRow {
  guide: string;
  planned: number;
  reported: number;
  status: ComplianceStatus;
}

export interface ComplianceData {
  date: string;
  total: number;
  completed: number;
  roster: ComplianceRow[];
}

export interface DraftItem {
  key: string;
  held: Held;
  topic: string;
  actual: SlotFields;
}

export interface Draft {
  updatedAt: number;
  dayTopic: string;
  items: DraftItem[];
}

