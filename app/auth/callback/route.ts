import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");

  if (code) {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    try {
      await supabase.auth.exchangeCodeForSession(code);
      
      // 获取用户信息并创建/更新 profile
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        // 检查 profile 是否已存在
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", user.id)
          .single();

        if (!existingProfile) {
          // 创建新 profile
          const userMetadata = user.user_metadata;
          await supabase.from("profiles").insert({
            id: user.id,
            name: userMetadata?.name || userMetadata?.full_name || user.email?.split("@")[0] || "",
            email: user.email || "",
            avatar_url: userMetadata?.avatar_url || userMetadata?.picture,
          });
        }
      }
    } catch (error) {
      console.error("Auth callback error:", error);
      // 重定向到登录页面并显示错误
      return NextResponse.redirect(
        new URL("/login?error=auth_callback_failed", request.url)
      );
    }
  }

  // 重定向到 dashboard
  return NextResponse.redirect(new URL("/dashboard", request.url));
}
