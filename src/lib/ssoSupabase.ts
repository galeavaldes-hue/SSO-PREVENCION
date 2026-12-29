import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://zlyyiryuhfndkyequoak.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Qu9dA0Shewkbgk771P4HWg_KCanmIEP';

export const ssoSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
