"use client";

import { useState, useCallback, useEffect } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import type { User } from "@/lib/types";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export function useAuth() {
  const supabase = createClientComponentClient();
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });

  // 获取当前会话
  const refreshSession = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single();

        setAuthState({
          user: {
            id: session.user.id,
            name: profile?.name || session.user.email?.split("@")[0] || "",
            email: session.user.email || "",
            avatar: profile?.avatar_url,
          },
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        setAuthState({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    } catch (error) {
      console.error("Error refreshing session:", error);
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  }, [supabase]);

  // 初始化时获取会话
  useEffect(() => {
    refreshSession();

    // 监听认证状态变化
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === "SIGNED_IN" && session) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", session.user.id)
            .single();

          setAuthState({
            user: {
              id: session.user.id,
              name: profile?.name || session.user.email?.split("@")[0] || "",
              email: session.user.email || "",
              avatar: profile?.avatar_url,
            },
            isAuthenticated: true,
            isLoading: false,
          });
        } else if (event === "SIGNED_OUT") {
          setAuthState({
            user: null,
            isAuthenticated: false,
            isLoading: false,
          });
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase, refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .single();

        setAuthState({
          user: {
            id: data.user.id,
            name: profile?.name || data.user.email?.split("@")[0] || "",
            email: data.user.email || "",
            avatar: profile?.avatar_url,
          },
          isAuthenticated: true,
          isLoading: false,
        });
      }
    } catch (error) {
      console.error("Login error:", error);
      setAuthState((prev) => ({ ...prev, isLoading: false }));
      throw error;
    }
  }, [supabase]);

  const logout = useCallback(async () => {
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    
    try {
      await supabase.auth.signOut();
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    } catch (error) {
      console.error("Logout error:", error);
      setAuthState((prev) => ({ ...prev, isLoading: false }));
      throw error;
    }
  }, [supabase]);

  const register = useCallback(async (name: string, email: string, password: string) => {
    setAuthState((prev) => ({ ...prev, isLoading: true }));
    
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
          },
        },
      });

      if (error) throw error;

      if (data.user) {
        // 创建用户资料
        await supabase.from("profiles").insert({
          id: data.user.id,
          name,
          email,
        });

        setAuthState({
          user: {
            id: data.user.id,
            name,
            email: data.user.email || "",
            avatar: undefined,
          },
          isAuthenticated: true,
          isLoading: false,
        });
      }
    } catch (error) {
      console.error("Register error:", error);
      setAuthState((prev) => ({ ...prev, isLoading: false }));
      throw error;
    }
  }, [supabase]);

  const signInWithOAuth = useCallback(async (provider: "github" | "google") => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;
    } catch (error) {
      console.error("OAuth error:", error);
      throw error;
    }
  }, [supabase]);

  return {
    ...authState,
    login,
    logout,
    register,
    signInWithOAuth,
    refreshSession,
  };
}
