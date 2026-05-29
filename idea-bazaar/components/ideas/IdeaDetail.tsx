"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Heart,
  Eye,
  Bookmark,
  Share2,
  ArrowLeft,
  Lock,
  Unlock,
  CreditCard,
  CheckCircle,
  Loader2,
  MessageCircle,
  Calendar,
  Tag,
  User,
} from "lucide-react";
import type { IdeaWithAuthor, IdeaCategory } from "@/lib/types";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface IdeaDetailProps {
  idea: IdeaWithAuthor;
  hasPurchased: boolean;
  isAuthor: boolean;
  canViewFullContent: boolean;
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

export function IdeaDetail({
  idea,
  hasPurchased,
  isAuthor,
  canViewFullContent,
}: IdeaDetailProps) {
  const router = useRouter();
  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isPurchaseDialogOpen, setIsPurchaseDialogOpen] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  const [showFullContent, setShowFullContent] = useState(canViewFullContent);

  const formatPrice = (price: number, currency: string) => {
    if (price === 0) return "免费";
    return new Intl.NumberFormat("zh-CN", {
      style: "currency",
      currency: currency || "CNY",
    }).format(price);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // 生成预览摘要（前200个字符）
  const generatePreview = (content: string, maxLength: number = 200) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + "...";
  };

  const handleLike = useCallback(async () => {
    try {
      const response = await fetch(`/api/ideas/${idea.id}/like`, {
        method: isLiked ? "DELETE" : "POST",
      });

      if (response.ok) {
        setIsLiked(!isLiked);
      }
    } catch (error) {
      console.error("Failed to toggle like:", error);
    }
  }, [idea.id, isLiked]);

  const handleBookmark = useCallback(async () => {
    try {
      const response = await fetch(`/api/ideas/${idea.id}/bookmark`, {
        method: isBookmarked ? "DELETE" : "POST",
      });

      if (response.ok) {
        setIsBookmarked(!isBookmarked);
      }
    } catch (error) {
      console.error("Failed to toggle bookmark:", error);
    }
  }, [idea.id, isBookmarked]);

  const handleShare = useCallback(async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: idea.title,
          text: idea.description,
          url: window.location.href,
        });
      } catch (error) {
        console.error("Failed to share:", error);
      }
    } else {
      // 复制链接到剪贴板
      navigator.clipboard.writeText(window.location.href);
      // 可以在这里添加一个 toast 提示
    }
  }, [idea.title, idea.description]);

  const handlePurchase = useCallback(async () => {
    setIsPurchasing(true);
    setPurchaseError(null);

    try {
      // Call Stripe checkout API
      const response = await fetch(`/api/payment/stripe/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ideaId: idea.id,
          successUrl: `${window.location.origin}/idea/${idea.id}?payment=success`,
          cancelUrl: `${window.location.origin}/idea/${idea.id}?payment=cancelled`,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "创建支付会话失败");
      }

      // Redirect to Stripe Checkout
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("支付链接无效");
      }
    } catch (error) {
      setPurchaseError(
        error instanceof Error ? error.message : "购买过程中发生错误"
      );
    } finally {
      setIsPurchasing(false);
    }
  }, [idea.id]);

  // 渲染内容区域
  const renderContent = () => {
    if (showFullContent) {
      return (
        <div className="prose prose-gray dark:prose-invert max-w-none">
          <div className="whitespace-pre-wrap text-foreground leading-relaxed">
            {idea.content}
          </div>
        </div>
      );
    }

    return (
      <div className="relative">
        {/* 预览内容 */}
        <div className="prose prose-gray dark:prose-invert max-w-none">
          <div className="whitespace-pre-wrap text-foreground leading-relaxed">
            {generatePreview(idea.content)}
          </div>
        </div>

        {/* 遮罩和解锁提示 */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background via-background/95 to-transparent pt-20 pb-4">
          <div className="text-center">
            <div className="inline-flex flex-col items-center gap-4 p-6 bg-card border rounded-2xl shadow-lg">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Lock className="w-6 h-6 text-primary" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  解锁完整内容
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  购买后即可查看完整的灵感详情
                </p>
                <div className="text-2xl font-bold text-primary mb-4">
                  {formatPrice(idea.price, idea.currency)}
                </div>
              </div>
              <Button
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => setIsPurchaseDialogOpen(true)}
              >
                <Unlock className="w-4 h-4 mr-2" />
                立即解锁
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* 返回按钮 */}
      <div className="mb-6">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/explore">
            <ArrowLeft className="w-4 h-4 mr-2" />
            返回探索
          </Link>
        </Button>
      </div>

      {/* 主内容区 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左侧主要内容 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 标题区 */}
          <div>
            <div className="flex items-start justify-between gap-4 mb-4">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                {idea.title}
              </h1>
              <Badge
                variant="secondary"
                className={cn("shrink-0", categoryColors[idea.category])}
              >
                {categoryLabels[idea.category]}
              </Badge>
            </div>
            <p className="text-muted-foreground text-lg">{idea.description}</p>
          </div>

          {/* 内容区 */}
          <Card>
            <CardContent className="p-6">
              {renderContent()}
            </CardContent>
          </Card>

          {/* 标签 */}
          {idea.tags && idea.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {idea.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/explore?tag=${encodeURIComponent(tag)}`}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-muted text-muted-foreground hover:bg-muted/80 transition-colors"
                >
                  <Tag className="w-3 h-3 mr-1" />
                  {tag}
                </Link>
              ))}
            </div>
          )}

          {/* 互动按钮 */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className={cn(isLiked && "text-red-500 border-red-200")}
              onClick={handleLike}
            >
              <Heart
                className={cn("w-4 h-4 mr-2", isLiked && "fill-current")}
              />
              {idea.like_count}
            </Button>

            <Button variant="outline" size="sm">
              <Eye className="w-4 h-4 mr-2" />
              {idea.view_count}
            </Button>

            <Button
              variant="outline"
              size="sm"
              className={cn(isBookmarked && "text-primary border-primary")}
              onClick={handleBookmark}
            >
              <Bookmark
                className={cn("w-4 h-4 mr-2", isBookmarked && "fill-current")}
              />
              收藏
            </Button>

            <Button variant="outline" size="sm" onClick={handleShare}>
              <Share2 className="w-4 h-4 mr-2" />
              分享
            </Button>
          </div>
        </div>

        {/* 右侧边栏 */}
        <div className="space-y-6">
          {/* 作者信息 */}
          <Card>
            <CardHeader className="pb-3">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                创作者
              </h3>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex items-center gap-3">
                <Avatar size="lg">
                  <AvatarImage
                    src={idea.author?.avatar_url || undefined}
                    alt={idea.author?.name || "作者"}
                  />
                  <AvatarFallback>
                    {idea.author?.name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-foreground">
                    {idea.author?.name || "匿名用户"}
                  </p>
                  <p className="text-sm text-muted-foreground">创作者</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 购买信息 */}
          {!isAuthor && (
            <Card>
              <CardHeader className="pb-3">
                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                  购买信息
                </h3>
              </CardHeader>
              <CardContent className="pt-0 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">价格</span>
                  <span className="text-2xl font-bold text-primary">
                    {formatPrice(idea.price, idea.currency)}
                  </span>
                </div>

                {hasPurchased ? (
                  <div className="flex items-center gap-2 text-green-600 bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">已购买</span>
                  </div>
                ) : idea.price === 0 ? (
                  <div className="flex items-center gap-2 text-green-600 bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                    <Unlock className="w-5 h-5" />
                    <span className="font-medium">免费内容</span>
                  </div>
                ) : (
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => setIsPurchaseDialogOpen(true)}
                  >
                    <CreditCard className="w-4 h-4 mr-2" />
                    立即购买
                  </Button>
                )}

                <div className="text-xs text-muted-foreground space-y-1">
                  <p>• 购买后可永久访问完整内容</p>
                  <p>• 支持创作者持续创作</p>
                  <p>• 7天内可申请退款</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 元信息 */}
          <Card>
            <CardHeader className="pb-3">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                发布信息
              </h3>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">发布于</span>
                <span className="ml-auto">
                  {formatDate(idea.published_at || idea.created_at)}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <User className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">状态</span>
                <span className="ml-auto capitalize">
                  {idea.status === "published"
                    ? "已发布"
                    : idea.status === "draft"
                    ? "草稿"
                    : idea.status === "sold"
                    ? "已售出"
                    : "已归档"}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 购买对话框 */}
      <Dialog open={isPurchaseDialogOpen} onOpenChange={setIsPurchaseDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>确认购买</DialogTitle>
            <DialogDescription>
              您即将购买以下灵感，请确认订单信息
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold text-foreground mb-1">
                {idea.title}
              </h4>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {idea.description}
              </p>
            </div>

            <div className="flex items-center justify-between py-2 border-t">
              <span className="text-muted-foreground">价格</span>
              <span className="text-xl font-bold text-primary">
                {formatPrice(idea.price, idea.currency)}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-t text-sm">
              <span className="text-muted-foreground">平台服务费</span>
              <span className="text-muted-foreground">
                {formatPrice(idea.price * 0.1, idea.currency)}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-t">
              <span className="font-semibold">总计</span>
              <span className="text-xl font-bold text-primary">
                {formatPrice(idea.price * 1.1, idea.currency)}
              </span>
            </div>

            {purchaseError && (
              <div className="p-3 bg-destructive/10 text-destructive rounded-lg text-sm">
                {purchaseError}
              </div>
            )}
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setIsPurchaseDialogOpen(false)}
              disabled={isPurchasing}
              className="sm:w-auto w-full"
            >
              取消
            </Button>
            <Button
              onClick={handlePurchase}
              disabled={isPurchasing}
              className="sm:w-auto w-full"
            >
              {isPurchasing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  处理中...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" />
                  确认支付
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
