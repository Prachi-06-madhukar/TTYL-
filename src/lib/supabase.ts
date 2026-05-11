import { createClient, SupabaseClient } from "@supabase/supabase-js";

function need(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(
      `${name} is not set. Create .env.local from .env.local.example and restart \`npm run dev\`.`,
    );
  }
  return v;
}

export function browserSupabase(): SupabaseClient {
  return createClient(
    need("NEXT_PUBLIC_SUPABASE_URL"),
    need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    { auth: { persistSession: false } },
  );
}

export function serverSupabase(): SupabaseClient {
  const url = need("NEXT_PUBLIC_SUPABASE_URL");
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  return createClient(url, key, { auth: { persistSession: false } });
}

export const MEMORIES_BUCKET = "memories";
