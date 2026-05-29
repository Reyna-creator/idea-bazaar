"use client";

import Link from "next/link";
import { useState } from "react";
import { Lightbulb, TrendingUp, Users, Zap, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { IdeaList } from "@/components/ideas/IdeaList";
import { IdeaFilters, IdeaCategory } from "@/lib/types";

const categories: { value: IdeaCategory | "all"; label: string; icon: React.ReactNode }[] = [
  { value: "all", label: "全部", icon: <Sparkles className="w-4 h-4" /> },
  { value: "technology", label: "科技", icon: <Zap className="w-4 h-4" /> },
  { value: "business", label: "商业", icon: <TrendingUp className="w-4 h-4" /> },
  { value: "creative", label: "创意", icon: <Lightbulb className="w-4 h-4" /> },
  { value: "social", label: "社会", icon: <Users className="w-4 h-4" /> },
];

const stats = [
  { value: "10,000+", label: "创意灵感" },
  { value: "5,000+", label: "创作者" },
  { value: "¥1M+", label: "交易额" },
  { value: "98%", label: "满意度" },
];

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<IdeaCategory | "all">("all");
  const [filters, setFilters] = useState<IdeaFilters>({
    sortBy: "newest",
  });

  const handleCategoryChange = (category: IdeaCategory | "all") => {
    setSelectedCategory(category);
    setFilters((prev) => ({
      ...prev,
      category: category === "all" ? undefined : category,
    }));
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[var(--brand-primary)] via-[var(--brand-accent)] to-[var(--brand-secondary)] py-20 md:py-32">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }} />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            {/* Badge */}
            <Badge className="mb-6 bg-white/20 text-white border-white/30 hover:bg-white/30">
              <Sparkles className="w-3 h-3 mr-1" />
              创意集市 v1.0 正式上线
            </Badge>

            {/* Main Title */}
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
              让每一个好想法
              <br />
              <span className="text-[var(--brand-warning)]">都能找到它的舞台</span>
            </h1>

            {/* Subtitle */}
            <p className="text-lg md:text-xl text-white/90 mb-8 max-w-2xl mx-auto">
              IdeaBazaar 是连接创意与实现的桥梁。在这里，你可以发现独特的创意灵感，
              也可以将你的奇思妙想转化为价值。
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Link href="/explore">
                <Button
                  size="lg"
                  className="bg-white text-[var(--brand-primary)] hover:bg-white/90 font-semibold px-8"
                >
                  <Lightbulb className="mr-2 h-5 w-5" />
                  探索创意
                </Button>
              </Link>
              <Link href="/ideas/new">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white text-white hover:bg-white/10 font-semibold px-8"
                >
                  <Zap className="mr-2 h-5 w-5" />
                  发布灵感
                </Button>
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
              {stats.map((stat, index) => (
                <div key={index} className="text-center">
                  <div className="text-2xl md:text-3xl font-bold text-white mb-1">
                    {stat.value}
                  </div>
                  <div className="text-sm text-white/70">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg
            viewBox="0 0 1440 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-auto"
            preserveAspectRatio="none"
          >
            <path
              d="M0 120L60 110C120 100 240 80 360 70C480 60 600 60 720 65C840 70 960 80 1080 85C1200 90 1320 90 1380 90L1440 90V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z"
              fill="var(--background)"
            />
          </svg>
        </div>
      </section>

      {/* Featured Ideas Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                发现灵感
              </h2>
              <p className="text-muted-foreground">
                探索社区中最新的创意灵感，找到你的下一个项目
              </p>
            </div>
            <Link href="/explore">
              <Button variant="outline" className="group">
                查看全部
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2 mb-8">
            {categories.map((category) => (
              <Button
                key={category.value}
                variant={selectedCategory === category.value ? "default" : "outline"}
                size="sm"
                onClick={() => handleCategoryChange(category.value)}
                className={
                  selectedCategory === category.value
                    ? "bg-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/90"
                    : ""
                }
              >
                {category.icon}
                <span className="ml-1">{category.label}</span>
              </Button>
            ))}
          </div>

          {/* Ideas Grid */}
          <IdeaList
            filters={filters}
            pageSize={8}
            emptyState={
              <div className="text-center py-16">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                  <Lightbulb className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold mb-2">暂无灵感</h3>
                <p className="text-muted-foreground mb-4">
                  该分类下还没有灵感，成为第一个发布者吧！
                </p>
                <Link href="/ideas/new">
                  <Button className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/90">
                    <Zap className="mr-2 h-4 w-4" />
                    发布灵感
                  </Button>
                </Link>
              </div>
            }
          />
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 md:py-24 bg-muted/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
              如何使用 IdeaBazaar
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              无论你是想寻找灵感的创业者，还是想变现创意的创作者，这里都有适合你的方式
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[var(--brand-primary)]/10 flex items-center justify-center">
                <Lightbulb className="w-8 h-8 text-[var(--brand-primary)]" />
              </div>
              <h3 className="text-lg font-semibold mb-2">1. 发现灵感</h3>
              <p className="text-muted-foreground text-sm">
                浏览各种分类的创意灵感，找到激发你想象力的那个点子
              </p>
            </div>

            {/* Step 2 */}
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[var(--brand-secondary)]/10 flex items-center justify-center">
                <Zap className="w-8 h-8 text-[var(--brand-secondary)]" />
              </div>
              <h3 className="text-lg font-semibold mb-2">2. 购买或发布</h3>
              <p className="text-muted-foreground text-sm">
                购买感兴趣的创意获得完整方案，或发布你的创意赚取收益
              </p>
            </div>

            {/* Step 3 */}
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[var(--brand-success)]/10 flex items-center justify-center">
                <TrendingUp className="w-8 h-8 text-[var(--brand-success)]" />
              </div>
              <h3 className="text-lg font-semibold mb-2">3. 实现价值</h3>
              <p className="text-muted-foreground text-sm">
                将创意转化为实际项目，与社区分享你的成功故事
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="bg-gradient-to-r from-[var(--brand-dark)] to-[var(--brand-secondary)] rounded-3xl p-8 md:p-16 text-center">
            <h2 className="text-2xl md:text-4xl font-bold text-white mb-4">
              准备好分享你的创意了吗？
            </h2>
            <p className="text-white/80 mb-8 max-w-2xl mx-auto">
              加入成千上万的创作者社区，让你的奇思妙想找到欣赏它的人
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register">
                <Button
                  size="lg"
                  className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/90 font-semibold px-8"
                >
                  免费注册
                </Button>
              </Link>
              <Link href="/explore">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white text-white hover:bg-white/10 font-semibold px-8"
                >
                  先逛逛看
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
