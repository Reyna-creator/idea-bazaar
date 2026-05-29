"use client";

import Link from "next/link";
import { Heart, Eye, Bookmark } from "lucide-react";
import type { IdeaWithAuthor, IdeaCategory } from "@/lib/types";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface IdeaCardProps {
  idea: IdeaWithAuthor;
  variant?: "default" | "compact";
  showActions?: boolean;
  isLiked?: boolean;
  isBookmarked?: boolean;
  onLike?: (id: string) => void;
  onBookmark?: (id: string) => void;
  className?: string;
}

const categoryColors: Record<IdeaCategory, string> = {
  technology: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  business: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  creative: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  social: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  other: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
};

const categoryLabels: Record<IdeaCategory, string> = {
  technology: "科技",
  business: "商业",
  creative: "创意",
  social: "社会",
  other: "其他",
};

export function IdeaCard({
  idea,
  variant = "default",
  showActions = true,
  isLiked = false,
  isBookmarked = false,
  onLike,
  onBookmark,
  className,
}: IdeaCardProps) {
  const isCompact = variant === "compact";

  const formatPrice = (price: number, currency: string) => {
    if (price === 0) return "免费";
    return new Intl.NumberFormat("zh-CN", {
      style: "currency",
      currency: currency || "CNY",
    }).format(price);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) return "今天";
    if (diffInDays === 1) return "昨天";
    if (diffInDays < 7) return `${diffInDays}天前`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)}周前`;
    return `${Math.floor(diffInDays / 30)}个月前`;
  };

  const handleLike = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onLike?.(idea.id);
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onBookmark?.(idea.id);
  };

  return (
    <Link href={`/ideas/${idea.id}`}>
      <Card
        className={cn(
          "h-full cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1",
          isCompact && "gap-2 py-3",
          className
        )}
        size={isCompact ? "sm" : "default"}
      >
        <CardHeader className={cn("pb-2", isCompact && "pb-1")}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3
                className={cn(
                  "font-semibold text-foreground line-clamp-2",
                  isCompact ? "text-sm" : "text-base"
                )}
              >
                {idea.title}
              </h3>
            </div>
            <Badge
              variant="secondary"
              className={cn(
                "shrink-0 text-xs",
                categoryColors[idea.category]
              )}
            >
              {categoryLabels[idea.category]}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className={cn("flex-1", isCompact && "py-1")}>
          <p
            className={cn(
              "text-muted-foreground line-clamp-3",
              isCompact ? "text-xs line-clamp-2" : "text-sm"
            )}
          >
            {idea.description}
          </p>

          {!isCompact && idea.tags && idea.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {idea.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-muted text-muted-foreground"
                >
                  #{tag}
                </span>
              ))}
              {idea.tags.length > 3 && (
                <span className="text-xs text-muted-foreground">
                  +{idea.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </CardContent>

        <CardFooter
          className={cn(
            "flex items-center justify-between pt-3 border-t",
            isCompact && "pt-2"
          )}
        >
          <div className="flex items-center gap-2">
            <Avatar size={isCompact ? "sm" : "default"}>
              <AvatarImage
                src={idea.author?.avatar_url || undefined}
                alt={idea.author?.name || "作者"}
              />
              <AvatarFallback>
                {idea.author?.name?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <span
                className={cn(
                  "font-medium text-foreground truncate",
                  isCompact ? "text-xs" : "text-sm"
                )}
              >
                {idea.author?.name || "匿名用户"}
              </span>
              <span className="text-xs text-muted-foreground">
                {formatDate(idea.created_at)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {showActions && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "h-auto p-1 gap-1",
                    isLiked && "text-red-500 hover:text-red-600"
                  )}
                  onClick={handleLike}
                >
                  <Heart
                    className={cn(
                      "w-4 h-4",
                      isLiked && "fill-current"
                    )}
                  />
                  <span className="text-xs">{idea.like_count}</span>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-1 gap-1"
                >
                  <Eye className="w-4 h-4" />
                  <span className="text-xs">{idea.view_count}</span>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "h-auto p-1",
                    isBookmarked && "text-primary hover:text-primary"
                  )}
                  onClick={handleBookmark}
                >
                  <Bookmark
                    className={cn(
                      "w-4 h-4",
                      isBookmarked && "fill-current"
                    )}
                  />
                </Button>
              </>
            )}

            <div
              className={cn(
                "font-semibold text-primary",
                isCompact ? "text-sm" : "text-base"
              )}
            >
              {formatPrice(idea.price, idea.currency)}
            </div>
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
