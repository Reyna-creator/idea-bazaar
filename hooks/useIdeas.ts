"use client";

import { useState, useCallback, useEffect } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import type { Idea, IdeaWithAuthor, IdeaFilters, PaginatedResponse } from "@/lib/types";

interface UseIdeasOptions {
  filters?: IdeaFilters;
  page?: number;
  pageSize?: number;
  enabled?: boolean;
}

interface UseIdeasReturn {
  ideas: IdeaWithAuthor[];
  isLoading: boolean;
  error: Error | null;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  } | null;
  refetch: () => Promise<void>;
  createIdea: (idea: Omit<Idea, "id" | "created_at" | "updated_at" | "view_count" | "like_count" | "author_id">) => Promise<Idea>;
  updateIdea: (id: string, updates: Partial<Idea>) => Promise<Idea>;
  deleteIdea: (id: string) => Promise<void>;
  likeIdea: (id: string) => Promise<void>;
  unlikeIdea: (id: string) => Promise<void>;
}

export function useIdeas(options: UseIdeasOptions = {}): UseIdeasReturn {
  const { filters, page = 1, pageSize = 12, enabled = true } = options;
  const supabase = createClientComponentClient();

  const [ideas, setIdeas] = useState<IdeaWithAuthor[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [pagination, setPagination] = useState<UseIdeasReturn["pagination"]>(null);

  const fetchIdeas = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      let query = supabase
        .from("ideas")
        .select(
          `*,
          author:profiles(id, name, avatar_url)`,
          { count: "exact" }
        )
        .eq("status", "published")
        .order("created_at", { ascending: false });

      // 应用过滤器
      if (filters?.category) {
        query = query.eq("category", filters.category);
      }

      if (filters?.minPrice !== undefined) {
        query = query.gte("price", filters.minPrice);
      }

      if (filters?.maxPrice !== undefined) {
        query = query.lte("price", filters.maxPrice);
      }

      if (filters?.tags && filters.tags.length > 0) {
        query = query.contains("tags", filters.tags);
      }

      // 应用排序
      if (filters?.sortBy) {
        switch (filters.sortBy) {
          case "newest":
            query = query.order("created_at", { ascending: false });
            break;
          case "oldest":
            query = query.order("created_at", { ascending: true });
            break;
          case "price_asc":
            query = query.order("price", { ascending: true });
            break;
          case "price_desc":
            query = query.order("price", { ascending: false });
            break;
          case "popular":
            query = query.order("view_count", { ascending: false });
            break;
        }
      }

      // 应用分页
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, error: supabaseError, count } = await query;

      if (supabaseError) throw supabaseError;

      setIdeas(data || []);
      setPagination({
        page,
        pageSize,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / pageSize),
      });
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch ideas"));
    } finally {
      setIsLoading(false);
    }
  }, [supabase, filters, page, pageSize]);

  useEffect(() => {
    if (enabled) {
      fetchIdeas();
    }
  }, [enabled, fetchIdeas]);

  const createIdea = useCallback(
    async (
      idea: Omit<
        Idea,
        "id" | "created_at" | "updated_at" | "view_count" | "like_count" | "author_id"
      >
    ) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("User not authenticated");

      const { data, error: supabaseError } = await supabase
        .from("ideas")
        .insert({
          ...idea,
          author_id: user.id,
        })
        .select()
        .single();

      if (supabaseError) throw supabaseError;

      return data as Idea;
    },
    [supabase]
  );

  const updateIdea = useCallback(
    async (id: string, updates: Partial<Idea>) => {
      const { data, error: supabaseError } = await supabase
        .from("ideas")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();

      if (supabaseError) throw supabaseError;

      return data as Idea;
    },
    [supabase]
  );

  const deleteIdea = useCallback(
    async (id: string) => {
      const { error: supabaseError } = await supabase
        .from("ideas")
        .delete()
        .eq("id", id);

      if (supabaseError) throw supabaseError;
    },
    [supabase]
  );

  const likeIdea = useCallback(
    async (id: string) => {
      const { error: supabaseError } = await supabase.rpc("like_idea", {
        idea_id: id,
      });

      if (supabaseError) throw supabaseError;
    },
    [supabase]
  );

  const unlikeIdea = useCallback(
    async (id: string) => {
      const { error: supabaseError } = await supabase.rpc("unlike_idea", {
        idea_id: id,
      });

      if (supabaseError) throw supabaseError;
    },
    [supabase]
  );

  return {
    ideas,
    isLoading,
    error,
    pagination,
    refetch: fetchIdeas,
    createIdea,
    updateIdea,
    deleteIdea,
    likeIdea,
    unlikeIdea,
  };
}

// Hook for fetching a single idea
export function useIdea(id: string | null) {
  const supabase = createClientComponentClient();
  const [idea, setIdea] = useState<IdeaWithAuthor | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchIdea = useCallback(async () => {
    if (!id) return;

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: supabaseError } = await supabase
        .from("ideas")
        .select(
          `*,
          author:profiles(id, name, avatar_url)`
        )
        .eq("id", id)
        .single();

      if (supabaseError) throw supabaseError;

      setIdea(data as IdeaWithAuthor);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch idea"));
    } finally {
      setIsLoading(false);
    }
  }, [supabase, id]);

  useEffect(() => {
    fetchIdea();
  }, [fetchIdea]);

  return { idea, isLoading, error, refetch: fetchIdea };
}

// Hook for fetching user's own ideas
export function useMyIdeas() {
  const supabase = createClientComponentClient();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchMyIdeas = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("User not authenticated");

      const { data, error: supabaseError } = await supabase
        .from("ideas")
        .select("*")
        .eq("author_id", user.id)
        .order("created_at", { ascending: false });

      if (supabaseError) throw supabaseError;

      setIdeas(data || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch my ideas"));
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchMyIdeas();
  }, [fetchMyIdeas]);

  return { ideas, isLoading, error, refetch: fetchMyIdeas };
}
