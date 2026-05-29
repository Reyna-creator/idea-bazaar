import { NextRequest, NextResponse } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import type { IdeaWithAuthor } from "@/lib/types";

// 获取单个灵感详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createRouteHandlerClient({ cookies });

    const { data: idea, error } = await supabase
      .from("ideas")
      .select(
        `*,
        author:profiles(id, name, avatar_url)`
      )
      .eq("id", id)
      .single();

    if (error) {
      return NextResponse.json(
        { error: "灵感未找到" },
        { status: 404 }
      );
    }

    // 检查用户是否已登录
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // 如果用户未登录或者是草稿状态且不是作者，则不返回完整内容
    if (idea.status === "draft") {
      if (!user || idea.author_id !== user.id) {
        return NextResponse.json(
          { error: "灵感未找到" },
          { status: 404 }
        );
      }
    }

    // 检查用户是否已购买或是作者
    let canViewFullContent = false;
    if (user) {
      const isAuthor = idea.author_id === user.id;
      const { data: transaction } = await supabase
        .from("transactions")
        .select("id")
        .eq("idea_id", id)
        .eq("buyer_id", user.id)
        .eq("status", "completed")
        .single();

      canViewFullContent = isAuthor || !!transaction || idea.price === 0;
    }

    // 如果用户不能查看完整内容，则只返回预览
    if (!canViewFullContent) {
      const previewIdea = {
        ...idea,
        content: idea.content.substring(0, 200) + "...",
        isPreview: true,
      };
      return NextResponse.json({ data: previewIdea });
    }

    return NextResponse.json({ data: idea });
  } catch (error) {
    console.error("Error fetching idea:", error);
    return NextResponse.json(
      { error: "获取灵感详情失败" },
      { status: 500 }
    );
  }
}

// 更新灵感
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createRouteHandlerClient({ cookies });

    // 验证用户身份
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "请先登录" },
        { status: 401 }
      );
    }

    // 检查是否是作者
    const { data: idea, error: ideaError } = await supabase
      .from("ideas")
      .select("author_id")
      .eq("id", id)
      .single();

    if (ideaError || !idea) {
      return NextResponse.json(
        { error: "灵感未找到" },
        { status: 404 }
      );
    }

    if (idea.author_id !== user.id) {
      return NextResponse.json(
        { error: "无权修改此灵感" },
        { status: 403 }
      );
    }

    // 获取更新数据
    const updates = await request.json();

    // 更新灵感
    const { data: updatedIdea, error: updateError } = await supabase
      .from("ideas")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: "更新失败" },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: updatedIdea });
  } catch (error) {
    console.error("Error updating idea:", error);
    return NextResponse.json(
      { error: "更新灵感失败" },
      { status: 500 }
    );
  }
}

// 删除灵感
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createRouteHandlerClient({ cookies });

    // 验证用户身份
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "请先登录" },
        { status: 401 }
      );
    }

    // 检查是否是作者
    const { data: idea, error: ideaError } = await supabase
      .from("ideas")
      .select("author_id")
      .eq("id", id)
      .single();

    if (ideaError || !idea) {
      return NextResponse.json(
        { error: "灵感未找到" },
        { status: 404 }
      );
    }

    if (idea.author_id !== user.id) {
      return NextResponse.json(
        { error: "无权删除此灵感" },
        { status: 403 }
      );
    }

    // 删除灵感
    const { error: deleteError } = await supabase
      .from("ideas")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json(
        { error: "删除失败" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting idea:", error);
    return NextResponse.json(
      { error: "删除灵感失败" },
      { status: 500 }
    );
  }
}
