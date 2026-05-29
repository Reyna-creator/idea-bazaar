"use client";

import { useState, useCallback } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import type { IdeaWithAuthor, IdeaFilters } from "@/lib/types";
import { useIdeas } from "@/hooks/useIdeas";
import { IdeaCard } from "./IdeaCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface IdeaListProps {
  filters?: IdeaFilters;
  pageSize?: number;
  className?: string;
  emptyState?: React.ReactNode;
  onIdeaClick?: (idea: IdeaWithAuthor) => void;
}

export function IdeaList({
  filters,
  pageSize = 12,
  className,
  emptyState,
  onIdeaClick,
}: IdeaListProps) {
  const [page, setPage] = useState(1);
  const [likedIdeas, setLikedIdeas] = useState<Set<string>>(new Set());
  const [bookmarkedIdeas, setBookmarkedIdeas] = useState<Set<string>>(new Set());

  const {
    ideas,
    isLoading,
    error,
    pagination,
    refetch,
    likeIdea,
    unlikeIdea,
  } = useIdeas({
    filters,
    page,
    pageSize,
  });

  const handleLike = useCallback(
    async (id: string) => {
      const isLiked = likedIdeas.has(id);
      
      try {
        if (isLiked) {
          await unlikeIdea(id);
          setLikedIdeas((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
        } else {
          await likeIdea(id);
          setLikedIdeas((prev) => new Set(prev).add(id));
        }
      } catch (error) {
        console.error("Failed to toggle like:", error);
      }
    },
    [likedIdeas, likeIdea, unlikeIdea]
  );

  const handleBookmark = useCallback((id: string) => {
    setBookmarkedIdeas((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleLoadMore = () => {
    if (pagination && page < pagination.totalPages) {
      setPage((prev) => prev + 1);
    }
  };

  // 默认空状态
  const defaultEmptyState = (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 mb-4 rounded-full bg-muted flex items-center justify-center">
        <svg
          className="w-8 h-8 text-muted-foreground"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">
        暂无灵感
      </h3>
      <p className="text-sm text-muted-foreground max-w-sm">
        还没有符合条件的灵感，试试调整筛选条件或稍后再来查看
      </p>
    </div>
  );

  // 错误状态
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-16 h-16 mb-4 rounded-full bg-destructive/10 flex items-center justify-center">
          <svg
            className="w-8 h-8 text-destructive"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">
          加载失败
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          {error.message || "获取灵感列表时出错"}
        </p>
        <Button variant="outline" onClick={() => refetch()}>
          <RefreshCw className="w-4 h-4 mr-2" />
          重试
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* 灵感网格 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {ideas.map((idea) => (
          <IdeaCard
            key={idea.id}
            idea={idea}
            isLiked={likedIdeas.has(idea.id)}
            isBookmarked={bookmarkedIdeas.has(idea.id)}
            onLike={handleLike}
            onBookmark={handleBookmark}
          />
        ))}
      </div>

      {/* 加载状态 */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="ml-2 text-sm text-muted-foreground">加载中...</span>
        </div>
      )}

      {/* 空状态 */}
      {!isLoading && ideas.length === 0 && (emptyState || defaultEmptyState)}

      {/* 加载更多 */}
      {!isLoading &&
        ideas.length > 0 &&
        pagination &&
        page < pagination.totalPages && (
          <div className="flex justify-center pt-4">
            <Button
              variant="outline"
              onClick={handleLoadMore}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  加载中...
                </>
              ) : (
                "加载更多"
              )}
            </Button>
          </div>
        )}

      {/* 分页信息 */}
      {!isLoading && ideas.length > 0 && pagination && (
        <div className="text-center text-sm text-muted-foreground pt-2">
          共 {pagination.total} 个灵感，当前显示 {ideas.length} 个
        </div>
      )}
    </div>
  );
}

// 骨架屏组件
export function IdeaListSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 animate-pulse"
        >
          <div className="flex items-start justify-between gap-2 mb-3">
            <div className="h-5 bg-muted rounded w-3/4" />
            <div className="h-5 bg-muted rounded w-12" />
          </div>
          <div className="space-y-2 mb-4">
            <div className="h-3 bg-muted rounded w-full" />
            <div className="h-3 bg-muted rounded w-5/6" />
            <div className="h-3 bg-muted rounded w-4/6" />
          </div>
          <div className="flex items-center justify-between pt-3 border-t">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-muted" />
              <div className="space-y-1">
                <div className="h-3 bg-muted rounded w-16" />
                <div className="h-2 bg-muted rounded w-10" />
              </div>
            </div>
            <div className="h-5 bg-muted rounded w-12" />
          </div>
        </div>
      ))}
    </div>
  );
}
