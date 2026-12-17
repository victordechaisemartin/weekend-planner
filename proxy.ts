import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { mode, supabaseKey, supabaseUrl } from "@/lib/env";
import { redirectFor } from "@/lib/routes";

// Sends visitors to the right page. This is a convenience, not a lock: what
// people can read or change is decided by the database rules.
export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (mode !== "real") {
    const target = redirectFor(mode, path, false);
    return target ? NextResponse.redirect(new URL(target, req.url)) : NextResponse.next();
  }

  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(supabaseUrl!, supabaseKey!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (cookies) => {
        cookies.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        cookies.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });

  // Checks the session's signature and refreshes it when it has expired.
  const { data } = await supabase.auth.getClaims();
  const target = redirectFor(mode, path, Boolean(data?.claims));
  if (!target) return res;

  const url = new URL(target, req.url);
  // Links in Supabase's emails carry a code that the sign-in page needs.
  if (target === "/auth") url.search = req.nextUrl.search;
  const redirect = NextResponse.redirect(url);
  // Keep a session that was refreshed during this request.
  res.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  // Skip Next.js internals and any file with an extension.
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|webmanifest|woff2)$).*)"],
};
