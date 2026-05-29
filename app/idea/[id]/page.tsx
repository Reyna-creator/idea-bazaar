import { Metadata } from "next";
import { notFound } from "next/navigation";
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { IdeaDetail } from "@/components/ideas/IdeaDetail";
import type { IdeaWithAuthor } from "@/lib/types";

interface IdeaPageProps {
  params: Promise<{
    id: string;
  }>;
}

// 生成页面元数据
export async function generateMetadata({ params }: IdeaPageProps): Promise<Metadata> {
  const { id } = await params;
  const supabase = createServerComponentClient({ cookies });

  const { data: idea } = await supabase
    .from("ideas")
    .select("title, description")
    .eq("id", id)
    .single();

  if (!idea) {
    return {
      title: "灵感未找到 - IdeaBazaar",
    };
  }

  return {
    title: `${idea.title} - IdeaBazaar`,
    description: idea.description,
  };
}

// 获取灵感详情
async function getIdea(id: string): Promise<IdeaWithAuthor | null> {
  const supabase = createServerComponentClient({ cookies });

  const { data: idea, error } = await supabase
    .from("ideas")
    .select(
      `*,
      author:profiles(id, name, avatar_url)`
    )
    .eq("id", id)
    .single();

  if (error || !idea) {
    return null;
  }

  return idea as IdeaWithAuthor;
}

// 检查用户是否已购买该灵感
async function checkPurchaseStatus(ideaId: string): Promise<boolean> {
  const supabase = createServerComponentClient({ cookies });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return false;
  }

  const { data: transaction } = await supabase
    .from("transactions")
    .select("id")
    .eq("idea_id", ideaId)
    .eq("buyer_id", user.id)
    .eq("status", "completed")
    .single();

  return !!transaction;
}

// 检查用户是否是作者
async function checkIsAuthor(ideaId: string): Promise<boolean> {
  const supabase = createServerComponentClient({ cookies });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return false;
  }

  const { data: idea } = await supabase
    .from("ideas")
    .select("author_id")
    .eq("id", ideaId)
    .single();

  return idea?.author_id === user.id;
}

// 增加浏览次数
async function incrementViewCount(id: string) {
  const supabase = createServerComponentClient({ cookies });

  await supabase.rpc("increment_idea_view", { idea_id: id });
}

export default async function IdeaPage({ params }: IdeaPageProps) {
  const { id } = await params;
  const idea = await getIdea(id);

  if (!idea) {
    notFound();
  }

  // 增加浏览次数
  await incrementViewCount(id);

  // 检查购买状态和作者身份
  const [hasPurchased, isAuthor] = await Promise.all([
    checkPurchaseStatus(id),
    checkIsAuthor(id),
  ]);

  // 判断是否显示完整内容
  const canViewFullContent = hasPurchased || isAuthor || idea.price === 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <IdeaDetail
          idea={idea}
          hasPurchased={hasPurchased}
          isAuthor={isAuthor}
          canViewFullContent={canViewFullContent}
        />
      </div>
    </div>
  );
}
