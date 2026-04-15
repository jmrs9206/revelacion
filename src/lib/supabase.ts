// src/lib/supabase.ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

// Evitamos que createClient lance un error fatal si las keys están vacías
export const supabase = (supabaseUrl && supabaseAnonKey) 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : (null as any); 

if (!supabase) {
  console.warn("⚠️ Supabase: Credenciales no detectadas. La App funcionará en modo offline/local.");
}
