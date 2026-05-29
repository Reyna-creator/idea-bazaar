"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import {
  User,
  Lightbulb,
  Heart,
  Eye,
  Calendar,
  MapPin,
  Link as LinkIcon,
  Github,
  Twitter,
  Linkedin,
  Globe,
  Loader2,
  MessageSquare,
  Award,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { User as UserType, IdeaWithAuthor } from "@/lib/types";

interface UserStats {
  totalIdeas: number;
  totalLikes: number;
  totalViews: number;
  totalComments: number;
  reputationScore: number;
}

export default function ProfilePage() {
  const params = useParams();
  const userId = params.id as string;
  const supabase = createClientComponentClient();

  const [profile, setProfile] = useState<UserType | null>(null);
  const [ideas, setIdeas] = useState<IdeaWithAuthor[]>([]);
  const [stats, setStats] = useState<UserStats>({
    totalIdeas: 0,
    totalLikes: 0,
    totalViews: 0,
    totalComments: 0,
    reputationScore: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfileData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // 获取用户信息
        const { data: userData, error: userError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .single();

        if (userError) throw userError;
        setProfile(userData);

        // 获取用户的灵感列表
        const { data: ideasData, error: ideasError } = await supabase
          .from("ideas")
          .select(
            `*,
            author:profiles(id, name, avatar_url)`
          )
          .eq("author_id", userId)
          .eq("status", "published")
          .order("created_at", { ascending: false });

        if (ideasError) throw ideasError;
        setIdeas(ideasData || []);

        // 计算统计数据
        const totalLikes = ideasData?.reduce((sum, idea) => sum + (idea.like_count || 0), 0) || 0;
        const totalViews = ideasData?.reduce((sum, idea) => sum + (idea.view_count || 0), 0) || 0;

        // 获取评论数
        const { count: commentsCount, error: commentsError } = await supabase
          .from("comments")
          .select("*", { count: "exact" })
          .eq("user_id", userId);

        if (commentsError) throw commentsError;

        setStats({
          totalIdeas: ideasData?.length || 0,
          totalLikes,
          totalViews,
          totalComments: commentsCount || 0,
          reputationScore: userData?.reputation_score || 0,
        });
      } catch (err) {
        console.error("Error fetching profile:", err);
        setError("加载用户信息失败");
      } finally {
        setIsLoading(false);
      }
    };

    if (userId) {
      fetchProfileData();
    }
  }, [userId, supabase]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatNumber = (num: number) => {
    if (num >= 10000) {
      return (num / 10000).toFixed(1) + "w";
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + "k";
    }
    return num.toString();
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-16 flex items-center justify-center">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>加载中...</span>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="container mx-auto px-4 py-16">
        <Card className="max-w-md mx-auto text-center py-12">
          <CardContent>
            <User className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">用户不存在</h2>
            <p className="text-muted-foreground mb-6">
              {error || "无法找到该用户的信息"}
            </p>
            <Link href="/">
              <Button>返回首页</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Profile Header */}
      <div className="mb-8">
        <div className="bg-gradient-to-r from-[var(--brand-primary)]/10 via-[var(--brand-accent)]/10 to-[var(--brand-secondary)]/10 rounded-2xl p-6 md:p-8">
          <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
            {/* Avatar */}
            <Avatar className="w-24 h-24 md:w-32 md:h-32 border-4 border-white shadow-lg">
              <AvatarImage
                src={profile.avatar_url || undefined}
                alt={profile.name}
              />
              <AvatarFallback className="text-2xl md:text-3xl bg-[var(--brand-primary)] text-white">
                {profile.name?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>

            {/* User Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 mb-2">
                <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                  {profile.name}
                </h1>
                <Badge
                  variant="secondary"
                  className="w-fit bg-[var(--brand-warning)]/10 text-[var(--brand-warning)]"
                >
                  <Award className="w-3 h-3 mr-1" />
                  信誉分 {stats.reputationScore}
                </Badge>
              </div>

              <p className="text-muted-foreground mb-4 max-w-2xl">
                {profile.bio || "这个人很懒，还没有写简介..."}
              </p>

              {/* Meta Info */}
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>加入于 {formatDate(profile.created_at)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>中国</span>
                </div>
              </div>

              {/* Social Links */}
              <div className="flex gap-2 mt-4">
                <Button variant="outline" size="icon" className="rounded-full">
                  <Github className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="icon" className="rounded-full">
                  <Twitter className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="icon" className="rounded-full">
                  <Linkedin className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="icon" className="rounded-full">
                  <Globe className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 w-full md:w-auto">
              <Button className="flex-1 md:flex-none bg-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/90">
                关注
              </Button>
              <Button variant="outline" className="flex-1 md:flex-none">
                私信
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-6 text-center">
            <Lightbulb className="w-8 h-8 mx-auto mb-2 text-[var(--brand-primary)]" />
            <div className="text-2xl font-bold">{stats.totalIdeas}</div>
            <div className="text-sm text-muted-foreground">发布灵感</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <Heart className="w-8 h-8 mx-auto mb-2 text-red-500" />
            <div className="text-2xl font-bold">{formatNumber(stats.totalLikes)}</div>
            <div className="text-sm text-muted-foreground">获得点赞</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <Eye className="w-8 h-8 mx-auto mb-2 text-blue-500" />
            <div className="text-2xl font-bold">{formatNumber(stats.totalViews)}</div>
            <div className="text-sm text-muted-foreground">总浏览量</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 text-green-500" />
            <div className="text-2xl font-bold">{stats.totalComments}</div>
            <div className="text-sm text-muted-foreground">评论数</div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Content */}
      <Tabs defaultValue="ideas" className="space-y-6">
        <TabsList className="w-full md:w-auto">
          <TabsTrigger value="ideas" className="flex-1 md:flex-none">
            发布的灵感
          </TabsTrigger>
          <TabsTrigger value="about" className="flex-1 md:flex-none">
            关于
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ideas" className="space-y-4">
          {ideas.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ideas.map((idea) => (
                <Link key={idea.id} href={`/ideas/${idea.id}`}>
                  <Card className="h-full cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base line-clamp-2">
                          {idea.title}
                        </CardTitle>
                        <Badge variant="secondary" className="shrink-0">
                          {idea.category}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pb-2">
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {idea.description}
                      </p>
                      {idea.tags && idea.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-3">
                          {idea.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-muted text-muted-foreground"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </CardContent>
                    <div className="px-6 py-3 border-t flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1">
                          <Heart className="w-4 h-4" />
                          {idea.like_count}
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="w-4 h-4" />
                          {idea.view_count}
                        </span>
                      </div>
                      <span className="font-semibold text-primary">
                        {idea.price === 0
                          ? "免费"
                          : `¥${idea.price}`}
                      </span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <Card className="text-center py-12">
              <CardContent>
                <Lightbulb className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">还没有发布灵感</h3>
                <p className="text-muted-foreground">
                  该用户还没有发布任何灵感
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="about">
          <Card>
            <CardHeader>
              <CardTitle>关于 {profile.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">简介</h4>
                <p className="text-muted-foreground">
                  {profile.bio || "这个人很懒，还没有写简介..."}
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">技能</h4>
                <div className="flex flex-wrap gap-2">
                  {["创意", "产品设计", "技术开发", "商业分析"].map((skill) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-2">联系方式</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <LinkIcon className="w-4 h-4" />
                    <span>{profile.email}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
