-- ==============================================================================
-- TAKE REST: STARTUP FUNDS
-- MIGRATION: 11_STARTUP.SQL
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.startup_settings (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  initial_bank_balance NUMERIC(14, 2) NOT NULL DEFAULT 0
    CHECK (initial_bank_balance >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.startup_cycles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ DEFAULT NULL,
  total_income NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_expense NUMERIC(14, 2) NOT NULL DEFAULT 0,
  profit NUMERIC(14, 2) NOT NULL DEFAULT 0,
  ten_percent NUMERIC(14, 2) NOT NULL DEFAULT 0,
  entry_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.startup_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  cycle_id UUID REFERENCES public.startup_cycles(id) ON DELETE SET NULL,
  type TEXT NOT NULL
    CHECK (type IN ('INCOME', 'EXPENSE', 'BANK_DEPOSIT', 'BANK_WITHDRAWAL')),
  purpose TEXT NOT NULL DEFAULT 'STARTUP'
    CHECK (purpose IN ('STARTUP', 'PERSONAL', 'OTHER')),
  source TEXT NOT NULL DEFAULT 'BANK'
    CHECK (source IN ('BANK', 'CARD', 'CASH')),
  charge_type TEXT NOT NULL DEFAULT 'GENERAL'
    CHECK (charge_type IN ('GENERAL', 'CARD_FEE', 'CONVERSION_FEE')),
  title TEXT NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  date DATE NOT NULL,
  note TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.startup_entries
  ADD COLUMN IF NOT EXISTS cycle_id UUID REFERENCES public.startup_cycles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_startup_cycles_user_ended
  ON public.startup_cycles (user_id, ended_at, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_startup_entries_user_date
  ON public.startup_entries (user_id, date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_startup_entries_cycle_id
  ON public.startup_entries (cycle_id);

ALTER TABLE public.startup_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.startup_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.startup_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own startup settings"
  ON public.startup_settings;
CREATE POLICY "Users can manage own startup settings"
  ON public.startup_settings FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own startup cycles"
  ON public.startup_cycles;
CREATE POLICY "Users can manage own startup cycles"
  ON public.startup_cycles FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own startup entries"
  ON public.startup_entries;
CREATE POLICY "Users can manage own startup entries"
  ON public.startup_entries FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP TRIGGER IF EXISTS trigger_startup_settings_updated_at
  ON public.startup_settings;
CREATE TRIGGER trigger_startup_settings_updated_at
  BEFORE UPDATE ON public.startup_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trigger_startup_cycles_updated_at
  ON public.startup_cycles;
CREATE TRIGGER trigger_startup_cycles_updated_at
  BEFORE UPDATE ON public.startup_cycles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trigger_startup_entries_updated_at
  ON public.startup_entries;
CREATE TRIGGER trigger_startup_entries_updated_at
  BEFORE UPDATE ON public.startup_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

GRANT ALL ON TABLE public.startup_settings TO authenticated;
GRANT ALL ON TABLE public.startup_settings TO service_role;
GRANT ALL ON TABLE public.startup_cycles TO authenticated;
GRANT ALL ON TABLE public.startup_cycles TO service_role;
GRANT ALL ON TABLE public.startup_entries TO authenticated;
GRANT ALL ON TABLE public.startup_entries TO service_role;
