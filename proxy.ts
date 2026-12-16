import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isConfigured, supabaseKey, supabaseUrl } from "@/lib/env";

// Sends signed-out visitors to the sign-in page. This is a convenience, not a
// lock: what people can read or change is decided by the database rules.
export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isSetupPage = path === "/setup";

  if (!isConfigured) {
    return isSetupPage
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/setup", req.url));
  }
  if (isSetupPage) return NextResponse.redirect(new URL("/", req.url));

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
  const signedIn = Boolean(data?.claims);

  function redirectTo(target: string) {
    const redirect = NextResponse.redirect(new URL(target, req.url));
    // Keep a session that was refreshed during this request.
    res.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  const isAuthPage = path.startsWith("/auth");
  if (!signedIn && !isAuthPage) return redirectTo("/auth");
  if (signedIn && path === "/auth") return redirectTo("/announcements");
  return res;
}

export const config = {
  // Skip Next.js internals and any file with an extension.
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|webmanifest|woff2)$).*)"],
};
