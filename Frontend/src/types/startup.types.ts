export type StartupEntryType = "INCOME" | "EXPENSE";

export interface StartupEntry {
  id: string;
  user_id: string;
  cycle_id?: string | null;
  type: StartupEntryType;
  title: string;
  amount: number;
  date: string;
  note?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateStartupEntryPayload {
  type: StartupEntryType;
  title: string;
  amount: number;
  date: string;
  note?: string;
}

export interface UpdateStartupEntryPayload {
  id: string;
  type: StartupEntryType;
  title: string;
  amount: number;
  date: string;
}

export interface StartupCycle {
  id: string;
  user_id?: string;
  started_at: string;
  ended_at: string | null;
  total_income: number;
  total_expense: number;
  profit: number;
  ten_percent: number;
  entry_count?: number;
  created_at?: string;
}

export interface EndStartupCyclePayload {
  total_income: number;
  total_expense: number;
  profit: number;
  ten_percent: number;
  entry_count: number;
}

export interface StartupData {
  activeCycleId: string | null;
  entries: StartupEntry[];
  endedCycles: StartupCycle[];
}
