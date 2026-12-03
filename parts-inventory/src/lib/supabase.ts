import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

type Cookie = { name: string; value: string; options: CookieOptions };

/** Supabase client acting as the signed-in user, so database security rules apply. */
export async function db() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: Cookie[]) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Components can't set cookies; middleware refreshes the session.
        }
      },
    },
  });
}

export type Me = { id: string; name: string; role: "staff" | "admin"; active: boolean };

/** The signed-in person, verified with Supabase (not just read from the cookie). */
export async function getMe(): Promise<Me | null> {
  const supabase = await db();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: p } = await supabase.from("profiles").select("full_name, role, active").eq("id", data.user.id).single();
  if (!p) return null;
  return { id: data.user.id, name: p.full_name || data.user.email || "", role: p.role, active: p.active };
}
