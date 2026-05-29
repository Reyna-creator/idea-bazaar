"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb, ArrowLeft } from "lucide-react";
import { IdeaEditor, type IdeaFormData } from "@/components/ideas/IdeaEditor";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

export default function PublishPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 检查用户是否已登录
  if (!isAuthLoading && !user) {
    router.push("/login?redirect=/publish");
    return null;
  }

  const handleSubmit = async (formData: IdeaFormData) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/ideas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "发布失败");
      }

      // 发布成功，跳转到灵感详情页或探索页
      if (result.data?.id) {
        router.push(`/idea/${result.data.id}`);
      } else {
        router.push("/explore");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "发布失败，请稍后重试");
      setIsSubmitting(false);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            size="sm"
            className="mb-4 -ml-2"
            onClick={() => router.back()}
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            返回
          </Button>
          
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Lightbulb className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">发布灵感</h1>
              <p className="text-sm text-muted-foreground">
                分享你的创意，让它找到实现的机会
              </p>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            {error}
          </div>
        )}

        {/* Tips */}
        <div className="mb-6 p-4 rounded-lg bg-muted/50 border border-border">
          <h3 className="text-sm font-medium mb-2">发布小贴士</h3>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
            <li>标题要简洁有力，能吸引潜在买家</li>
            <li>预览摘要是买家决定是否购买的关键，要突出价值点</li>
            <li>完整内容应包含背景、实现思路、市场分析等详细信息</li>
            <li>合理定价，可以参考同类灵感的价格</li>
            <li>添加相关标签有助于提高搜索曝光率</li>
          </ul>
        </div>

        {/* Editor */}
        <div className="bg-card rounded-lg border border-border p-6">
          <IdeaEditor
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
          />
        </div>
      </div>
    </div>
  );
}
