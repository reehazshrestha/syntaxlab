import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseUrl } from "@/lib/supabase/url";

const PROTECTED = ["/learn", "/admin", "/project"];

export async function middleware(request: NextRequest) {
  const url = supabaseUrl();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const response = NextResponse.next({ request });

  if (request.nextUrl.pathname === "/unavailable" || request.nextUrl.pathname === "/api/internal/project-reviews") return response;
  const unavailable = () => request.nextUrl.pathname.startsWith("/api/")
    ? NextResponse.json({ error: "The server is temporarily unavailable. Please try again shortly." }, { status: 503 })
    : NextResponse.rewrite(new URL("/unavailable", request.url), { status: 503 });

  const adminApi = request.nextUrl.pathname.startsWith("/api/admin/");
  if (!url || !key) return adminApi ? NextResponse.json({ error: "Admin access required" }, { status: 403 }) : response;

  try {
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user }, error: authError,
  } = await supabase.auth.getUser();

  if (authError && (!authError.status || authError.status >= 500)) return unavailable();

  if (user && ["/login", "/register"].includes(request.nextUrl.pathname)) {
    const redirect = NextResponse.redirect(new URL("/", request.url));
    // A refreshed session must survive the redirect too.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

  if (adminApi || request.nextUrl.pathname === "/admin" || request.nextUrl.pathname.startsWith("/admin/")) {
    const { data: profile, error: profileError } = user ? await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle() : { data: null, error: null };
    if (profileError) return unavailable();
    if (profile?.role !== "admin") return new NextResponse("Admin access required", { status: 403 });
  }
  const needsAuth = PROTECTED.some((p) => request.nextUrl.pathname.startsWith(p));
  if (!user && needsAuth) {
    const redirect = request.nextUrl.clone();
    redirect.pathname = "/login";
    redirect.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(redirect);
  }

  return response;
  } catch { return unavailable(); }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|pyodide-worker.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
