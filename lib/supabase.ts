import { createClient } from "@supabase/supabase-js";

// Server-only client (service role bypasses RLS) — never import this from a client component
export const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } }
);
