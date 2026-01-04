import { createClient, SupabaseClient } from '@supabase/supabase-js'

// 伺服器端使用：以 Service Role Key 建立 admin client（僅在 API Route/Server 環境使用）
export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error("Missing Supabase Admin environment variables (NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY)");
    return null;
  }
  try {
    return createClient(url, key, {
      auth: { persistSession: false }
    })
  } catch (error) {
    console.error("Error creating Supabase Admin client:", error);
    return null;
  }
}

let supabaseClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
    if (supabaseClient) return supabaseClient;

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      console.error("Missing Supabase Client environment variables (NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY)");
      return null;
    }

    try {
        supabaseClient = createClient(url, key, {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true
            },
            global: {
                fetch: (...args) => fetch(...args),
            }
        });

        return supabaseClient;
    } catch (error) {
        console.error("Error creating Supabase Client:", error);
        return null;
    }
}

// 一般匿名 client（若只需讀取公開資料可用；在 Server 環境也可用）
export function getSupabaseAnon(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) {
    console.error("Missing Supabase Anon environment variables (NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY)");
    return null;
  }
  try {
    return createClient(url, key, {
      auth: { persistSession: false }
    })
  } catch (error) {
    console.error("Error creating Supabase Anon client:", error);
    return null;
  }
}
