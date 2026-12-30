import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const isPublic = path.startsWith("/login") || path.startsWith("/auth") || path.startsWith("/book") || path.startsWith("/api/signup") || path.startsWith("/festive-offer") || path.startsWith("/festive-assets") || path === "/brand-boards" || path.startsWith("/brand-boards/") || path.startsWith("/api/site-agent") || path.startsWith("/api/pay/return") || path.startsWith("/api/pay/health") || path.startsWith("/api/one-to-one/") || path.startsWith("/book-aisha") || path.startsWith("/ig-media/") || path.startsWith("/.netlify/");
  if (!user && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|\\.netlify/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|mp4|txt)$).*)"],
};
