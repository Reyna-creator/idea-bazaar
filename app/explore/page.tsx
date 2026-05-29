"use client";

import { useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  Grid3X3,
  List,
  TrendingUp,
  Clock,
  DollarSign,
  Heart,
  X,
  Lightbulb,
  Zap,
  TrendingUp as TrendingUpIcon,
  Users,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IdeaList } from "@/components/ideas/IdeaList";
import { IdeaFilters, IdeaCategory } from "@/lib/types";

const categories: { value: IdeaCategory | "all"; label: string; icon: React.ReactNode; description: string }[] = [
  { value: "all", label: "全部", icon: <Sparkles className="w-4 h-4" />, description: "所有创意灵感" },
  { value: "technology", label: "科技", icon: <Zap className="w-4 h-4" />, description: "技术创新、软件开发、AI应用" },
  { value: "business", label: "商业", icon: <TrendingUpIcon className="w-4 h-4" />, description: "商业模式、营销策略、创业点子" },
  { value: "creative", label: "创意", icon: <Lightbulb className="w-4 h-4" />, description: "设计、艺术、内容创作" },
  { value: "social", label: "社会", icon: <Users className="w-4 h-4" />, description: "社会创新、公益项目、社区建设" },
  { value: "other", label: "其他", icon: <Grid3X3 className="w-4 h-4" />, description: "其他独特创意" },
];

const sortOptions = [
  { value: "newest", label: "最新发布", icon: <Clock className="w-4 h-4" /> },
  { value: "popular", label: "最受欢迎", icon: <Heart className="w-4 h-4" /> },
  { value: "price_asc", label: "价格从低到高", icon: <DollarSign className="w-4 h-4" /> },
  { value: "price_desc", label: "价格从高到低", icon: <DollarSign className="w-4 h-4" /> },
] as const;

const priceRanges = [
  { label: "全部价格", min: undefined, max: undefined },
  { label: "免费", min: 0, max: 0 },
  { label: "¥1-100", min: 1, max: 100 },
  { label: "¥100-500", min: 100, max: 500 },
  { label: "¥500-1000", min: 500, max: 1000 },
  { label: "¥1000+", min: 1000, max: undefined },
];

export default function ExplorePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // 从 URL 参数初始化状态
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState<IdeaCategory | "all">(
    (searchParams.get("category") as IdeaCategory) || "all"
  );
  const [selectedSort, setSelectedSort] = useState<IdeaFilters["sortBy"]>(
    (searchParams.get("sort") as IdeaFilters["sortBy"]) || "newest"
  );
  const [selectedPriceRange, setSelectedPriceRange] = useState(0);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(false);

  // 构建过滤器
  const filters: IdeaFilters = {
    category: selectedCategory === "all" ? undefined : selectedCategory,
    sortBy: selectedSort,
    ...priceRanges[selectedPriceRange],
  };

  // 更新 URL 参数
  const updateSearchParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      });
      router.push(`/explore?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  // 处理搜索
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateSearchParams({ q: searchQuery || undefined });
  };

  // 处理分类切换
  const handleCategoryChange = (category: IdeaCategory | "all") => {
    setSelectedCategory(category);
    updateSearchParams({ category: category === "all" ? undefined : category });
  };

  // 处理排序切换
  const handleSortChange = (sort: IdeaFilters["sortBy"]) => {
    setSelectedSort(sort);
    updateSearchParams({ sort });
  };

  // 清除所有筛选
  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedSort("newest");
    setSelectedPriceRange(0);
    router.push("/explore", { scroll: false });
  };

  // 检查是否有活跃筛选
  const hasActiveFilters =
    searchQuery || selectedCategory !== "all" || selectedSort !== "newest" || selectedPriceRange !== 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header Section */}
      <section className="bg-gradient-to-br from-[var(--brand-primary)]/10 via-background to-[var(--brand-secondary)]/10 py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              发现创意灵感
            </h1>
            <p className="text-muted-foreground">
              探索社区中独特的创意点子，找到你的下一个项目灵感
            </p>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="搜索创意灵感..."
                className="w-full pl-12 pr-4 py-6 text-lg rounded-xl border-2 focus:border-[var(--brand-primary)]"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-4 top-1/2 -translate-y-1/2"
                >
                  <X className="h-5 w-5 text-muted-foreground hover:text-foreground" />
                </button>
              )}
            </div>
          </form>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          {/* Category Pills */}
          <div className="flex flex-wrap gap-2 mb-6">
            {categories.map((category) => (
              <Button
                key={category.value}
                variant={selectedCategory === category.value ? "default" : "outline"}
                size="sm"
                onClick={() => handleCategoryChange(category.value)}
                className={
                  selectedCategory === category.value
                    ? "bg-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/90"
                    : "hover:bg-muted"
                }
                title={category.description}
              >
                {category.icon}
                <span className="ml-1">{category.label}</span>
              </Button>
            ))}
          </div>

          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 p-4 bg-muted/50 rounded-xl">
            {/* Left: Results count & Clear filters */}
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                发现创意灵感
              </span>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-[var(--brand-error)] hover:text-[var(--brand-error)]/90"
                >
                  <X className="w-4 h-4 mr-1" />
                  清除筛选
                </Button>
              )}
            </div>

            {/* Right: Filters & Sort */}
            <div className="flex items-center gap-2">
              {/* Price Filter */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <DollarSign className="w-4 h-4 mr-1" />
                    {priceRanges[selectedPriceRange].label}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {priceRanges.map((range, index) => (
                    <DropdownMenuItem
                      key={index}
                      onClick={() => setSelectedPriceRange(index)}
                      className={selectedPriceRange === index ? "bg-muted" : ""}
                    >
                      {range.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Sort Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <SlidersHorizontal className="w-4 h-4 mr-1" />
                    {sortOptions.find((opt) => opt.value === selectedSort)?.label}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {sortOptions.map((option) => (
                    <DropdownMenuItem
                      key={option.value}
                      onClick={() => handleSortChange(option.value)}
                      className={selectedSort === option.value ? "bg-muted" : ""}
                    >
                      {option.icon}
                      <span className="ml-2">{option.label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* View Mode Toggle */}
              <div className="flex items-center border rounded-md">
                <Button
                  variant={viewMode === "grid" ? "secondary" : "ghost"}
                  size="sm"
                  className="rounded-none rounded-l-md"
                  onClick={() => setViewMode("grid")}
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "secondary" : "ghost"}
                  size="sm"
                  className="rounded-none rounded-r-md"
                  onClick={() => setViewMode("list")}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Active Filters Display */}
          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2 mb-6">
              {searchQuery && (
                <Badge variant="secondary" className="gap-1">
                  搜索: {searchQuery}
                  <button onClick={() => setSearchQuery("")}>
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {selectedCategory !== "all" && (
                <Badge variant="secondary" className="gap-1">
                  分类: {categories.find((c) => c.value === selectedCategory)?.label}
                  <button onClick={() => handleCategoryChange("all")}>
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {selectedPriceRange !== 0 && (
                <Badge variant="secondary" className="gap-1">
                  价格: {priceRanges[selectedPriceRange].label}
                  <button onClick={() => setSelectedPriceRange(0)}>
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
            </div>
          )}

          {/* Ideas List */}
          <IdeaList
            filters={filters}
            pageSize={12}
            emptyState={
              <div className="text-center py-16">
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-muted flex items-center justify-center">
                  <Search className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">未找到相关灵感</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  没有找到符合条件的创意灵感，试试调整筛选条件或搜索其他关键词
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Button onClick={clearFilters} variant="outline">
                    清除筛选条件
                  </Button>
                  <Link href="/ideas/new">
                    <Button className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/90">
                      <Lightbulb className="mr-2 h-4 w-4" />
                      发布第一个灵感
                    </Button>
                  </Link>
                </div>
              </div>
            }
          />
        </div>
      </section>

      {/* Popular Tags Section */}
      <section className="py-12 border-t">
        <div className="container mx-auto px-4">
          <h2 className="text-lg font-semibold mb-4">热门标签</h2>
          <div className="flex flex-wrap gap-2">
            {[
              "人工智能",
              "移动应用",
              "电商",
              "SaaS",
              "社交媒体",
              "环保",
              "教育",
              "健康",
              "金融科技",
              "游戏",
              "区块链",
              "物联网",
            ].map((tag) => (
              <Link key={tag} href={`/explore?q=${encodeURIComponent(tag)}`}>
                <Badge
                  variant="outline"
                  className="cursor-pointer hover:bg-[var(--brand-primary)]/10 hover:border-[var(--brand-primary)] transition-colors"
                >
                  #{tag}
                </Badge>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
