
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ykkmulzqfofhgnsiigpb.supabase.co'.trim();
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlra211bHpxZm9maGduc2lpZ3BiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYwMjgwNjUsImV4cCI6MjA4MTYwNDA2NX0.IsJi1n69_DHTyG8A_FmG_qAPC3AMhlEl38VqVGeOcZk'.trim();

/**
 * Initialize Supabase client with sanitized credentials.
 * This client handles all authentication and database interactions.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
