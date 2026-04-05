import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://aaoyjyipxjrxfdbznpod.supabase.co';
const SUPABASE_KEY = 'sb_publishable_KeBPVM37bvpe3ud6DO4wrw_DCj0p-ca';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
