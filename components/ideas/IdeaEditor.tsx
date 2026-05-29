"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { X, Plus, Loader2 } from "lucide-react";
import type { IdeaCategory, IdeaStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface IdeaEditorProps {
  onSubmit: (idea: IdeaFormData) => Promise<void>;
  initialData?: Partial<IdeaFormData>;
  isSubmitting?: boolean;
}

export interface IdeaFormData {
  title: string;
  description: string;
  content: string;
  category: IdeaCategory;
  tags: string[];
  price: number;
  currency: string;
  status: IdeaStatus;
}

const CATEGORIES: { value: IdeaCategory; label: string; color: string }[] = [
  { value: "technology", label: "科技", color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" },
  { value: "business", label: "商业", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
  { value: "creative", label: "创意", color: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200" },
  { value: "social", label: "社会", color: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" },
  { value: "other", label: "其他", color: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200" },
];

const CURRENCIES = [
  { value: "CNY", label: "人民币 (CNY)", symbol: "¥" },
  { value: "USD", label: "美元 (USD)", symbol: "$" },
];

export function IdeaEditor({ onSubmit, initialData, isSubmitting = false }: IdeaEditorProps) {
  const router = useRouter();
  const [formData, setFormData] = useState<IdeaFormData>({
    title: initialData?.title || "",
    description: initialData?.description || "",
    content: initialData?.content || "",
    category: initialData?.category || "technology",
    tags: initialData?.tags || [],
    price: initialData?.price || 0,
    currency: initialData?.currency || "CNY",
    status: initialData?.status || "published",
  });

  const [tagInput, setTagInput] = useState("");
  const [errors, setErrors] = useState<Partial<Record<keyof IdeaFormData, string>>>({});

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof IdeaFormData, string>> = {};

    if (!formData.title.trim()) {
      newErrors.title = "请输入标题";
    } else if (formData.title.length < 3) {
      newErrors.title = "标题至少需要3个字符";
    } else if (formData.title.length > 100) {
      newErrors.title = "标题不能超过100个字符";
    }

    if (!formData.description.trim()) {
      newErrors.description = "请输入预览摘要";
    } else if (formData.description.length < 10) {
      newErrors.description = "预览摘要至少需要10个字符";
    } else if (formData.description.length > 500) {
      newErrors.description = "预览摘要不能超过500个字符";
    }

    if (!formData.content.trim()) {
      newErrors.content = "请输入完整内容";
    } else if (formData.content.length < 50) {
      newErrors.content = "完整内容至少需要50个字符";
    }

    if (formData.price < 0) {
      newErrors.price = "价格不能为负数";
    }

    if (formData.tags.length > 10) {
      newErrors.tags = "标签数量不能超过10个";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    await onSubmit(formData);
  };

  const handleChange = useCallback((field: keyof IdeaFormData, value: string | number | string[]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }, [errors]);

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim().toLowerCase();
    if (!trimmedTag) return;

    if (formData.tags.includes(trimmedTag)) {
      setTagInput("");
      return;
    }

    if (formData.tags.length >= 10) {
      setErrors((prev) => ({ ...prev, tags: "标签数量不能超过10个" }));
      return;
    }

    if (trimmedTag.length > 20) {
      setErrors((prev) => ({ ...prev, tags: "单个标签不能超过20个字符" }));
      return;
    }

    setFormData((prev) => ({ ...prev, tags: [...prev.tags, trimmedTag] }));
    setTagInput("");
    setErrors((prev) => ({ ...prev, tags: undefined }));
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSaveAsDraft = async () => {
    const draftData = { ...formData, status: "draft" as IdeaStatus };
    await onSubmit(draftData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Title */}
      <div className="space-y-2">
        <label htmlFor="title" className="text-sm font-medium">
          标题 <span className="text-destructive">*</span>
        </label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => handleChange("title", e.target.value)}
          placeholder="给你的灵感起一个吸引人的标题"
          className={cn(errors.title && "border-destructive")}
          disabled={isSubmitting}
        />
        {errors.title && (
          <p className="text-sm text-destructive">{errors.title}</p>
        )}
        <p className="text-xs text-muted-foreground">
          {formData.title.length}/100 字符
        </p>
      </div>

      {/* Category */}
      <div className="space-y-2">
        <label className="text-sm font-medium">
          分类 <span className="text-destructive">*</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => handleChange("category", cat.value)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                formData.category === cat.value
                  ? cat.color + " ring-2 ring-offset-2 ring-primary"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
              disabled={isSubmitting}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <label htmlFor="description" className="text-sm font-medium">
          预览摘要 <span className="text-destructive">*</span>
        </label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => handleChange("description", e.target.value)}
          placeholder="简要描述你的灵感，这将显示在列表页面（购买前可见）"
          rows={3}
          className={cn(errors.description && "border-destructive")}
          disabled={isSubmitting}
        />
        {errors.description && (
          <p className="text-sm text-destructive">{errors.description}</p>
        )}
        <p className="text-xs text-muted-foreground">
          {formData.description.length}/500 字符
        </p>
      </div>

      {/* Content */}
      <div className="space-y-2">
        <label htmlFor="content" className="text-sm font-medium">
          完整内容 <span className="text-destructive">*</span>
        </label>
        <Textarea
          id="content"
          value={formData.content}
          onChange={(e) => handleChange("content", e.target.value)}
          placeholder="详细描述你的灵感，包括背景、实现思路、市场分析等（购买后可见）"
          rows={10}
          className={cn(errors.content && "border-destructive")}
          disabled={isSubmitting}
        />
        {errors.content && (
          <p className="text-sm text-destructive">{errors.content}</p>
        )}
        <p className="text-xs text-muted-foreground">
          {formData.content.length} 字符（建议至少 200 字符）
        </p>
      </div>

      {/* Tags */}
      <div className="space-y-2">
        <label htmlFor="tags" className="text-sm font-medium">
          标签
        </label>
        <div className="flex gap-2">
          <Input
            id="tags"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKeyDown}
            placeholder="输入标签后按回车添加"
            className={cn(errors.tags && "border-destructive")}
            disabled={isSubmitting}
          />
          <Button
            type="button"
            variant="outline"
            onClick={handleAddTag}
            disabled={!tagInput.trim() || isSubmitting}
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>
        {errors.tags && (
          <p className="text-sm text-destructive">{errors.tags}</p>
        )}
        {formData.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {formData.tags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="gap-1 pr-1"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="ml-1 hover:text-destructive"
                  disabled={isSubmitting}
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          最多 10 个标签，每个标签不超过 20 个字符
        </p>
      </div>

      {/* Price */}
      <div className="space-y-2">
        <label className="text-sm font-medium">
          价格设置 <span className="text-destructive">*</span>
        </label>
        <div className="flex gap-4 items-start">
          <div className="flex-1">
            <div className="flex gap-2">
              <select
                value={formData.currency}
                onChange={(e) => handleChange("currency", e.target.value)}
                className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isSubmitting}
              >
                {CURRENCIES.map((curr) => (
                  <option key={curr.value} value={curr.value}>
                    {curr.symbol}
                  </option>
                ))}
              </select>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={formData.price}
                onChange={(e) => handleChange("price", parseFloat(e.target.value) || 0)}
                placeholder="0"
                className={cn(errors.price && "border-destructive")}
                disabled={isSubmitting}
              />
            </div>
            {errors.price && (
              <p className="text-sm text-destructive mt-1">{errors.price}</p>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          设置为 0 表示免费分享
        </p>
      </div>

      {/* Actions */}
      <div className="flex gap-4 pt-4 border-t">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="flex-1"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              发布中...
            </>
          ) : (
            "发布灵感"
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={handleSaveAsDraft}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            "保存草稿"
          )}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.back()}
          disabled={isSubmitting}
        >
          取消
        </Button>
      </div>
    </form>
  );
}
