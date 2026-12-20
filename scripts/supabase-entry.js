// Browser-only bundle; use the official Supabase client library.
import { createClient } from '@supabase/supabase-js';
window.createVerduraSupabaseClient = createClient;
