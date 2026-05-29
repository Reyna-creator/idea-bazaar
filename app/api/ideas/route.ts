import { NextRequest, NextResponse } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import type { IdeaCategory, IdeaStatus } from "@/lib/types";

// 创建新灵感
export async function POST(request: NextRequest) {
  try {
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

    // 解析请求体
    const body = await request.json();
    const {
      title,
      description,
      content,
      category,
      tags,
      price,
      currency,
      status,
    } = body;

    // 验证必填字段
    if (!title || typeof title !== "string" || title.trim().length < 3) {
      return NextResponse.json(
        { error: "标题不能为空，且至少需要3个字符" },
        { status: 400 }
      );
    }

    if (!description || typeof description !== "string" || description.trim().length < 10) {
      return NextResponse.json(
        { error: "预览摘要不能为空，且至少需要10个字符" },
        { status: 400 }
      );
    }

    if (!content || typeof content !== "string" || content.trim().length < 50) {
      return NextResponse.json(
        { error: "完整内容不能为空，且至少需要50个字符" },
        { status: 400 }
      );
    }

    // 验证分类
    const validCategories: IdeaCategory[] = ["technology", "business", "creative", "social", "other"];
    if (!category || !validCategories.includes(category)) {
      return NextResponse.json(
        { error: "请选择有效的分类" },
        { status: 400 }
      );
    }

    // 验证价格
    const parsedPrice = typeof price === "number" ? price : parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      return NextResponse.json(
        { error: "价格不能为负数" },
        { status: 400 }
      );
    }

    // 验证货币
    const validCurrencies = ["CNY", "USD"];
    const finalCurrency = currency && validCurrencies.includes(currency) ? currency : "CNY";

    // 验证状态
    const validStatuses: IdeaStatus[] = ["draft", "published"];
    const finalStatus = status && validStatuses.includes(status) ? status : "published";

    // 验证标签
    const finalTags = Array.isArray(tags) 
      ? tags.filter((tag): tag is string => typeof tag === "string" && tag.length > 0 && tag.length <= 20).slice(0, 10)
      : [];

    // 创建灵感
    const { data: idea, error: insertError } = await supabase
      .from("ideas")
      .insert({
        title: title.trim(),
        description: description.trim(),
        content: content.trim(),
        category,
        tags: finalTags,
        price: parsedPrice,
        currency: finalCurrency,
        status: finalStatus,
        author_id: user.id,
        view_count: 0,
        like_count: 0,
        published_at: finalStatus === "published" ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Error creating idea:", insertError);
      return NextResponse.json(
        { error: "创建灵感失败，请稍后重试" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { data: idea, message: finalStatus === "published" ? "灵感发布成功" : "草稿保存成功" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error in POST /api/ideas:", error);
    return NextResponse.json(
      { error: "服务器错误，请稍后重试" },
      { status: 500 }
    );
  }
}

// 获取灵感列表（支持筛选和分页）
export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const { searchParams } = new URL(request.url);

    // 解析查询参数
    const page = parseInt(searchParams.get("page") || "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") || "12", 10);
    const category = searchParams.get("category") as IdeaCategory | null;
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const tags = searchParams.get("tags")?.split(",").filter(Boolean);
    const sortBy = searchParams.get("sortBy") || "newest";
    const search = searchParams.get("search")?.trim();

    // 构建查询
    let query = supabase
      .from("ideas")
      .select(
        `*,
        author:profiles(id, name, avatar_url)`,
        { count: "exact" }
      )
      .eq("status", "published");

    // 应用筛选条件
    if (category) {
      const validCategories: IdeaCategory[] = ["technology", "business", "creative", "social", "other"];
      if (validCategories.includes(category)) {
        query = query.eq("category", category);
      }
    }

    if (minPrice !== null && minPrice !== undefined && !isNaN(parseFloat(minPrice))) {
      query = query.gte("price", parseFloat(minPrice));
    }

    if (maxPrice !== null && maxPrice !== undefined && !isNaN(parseFloat(maxPrice))) {
      query = query.lte("price", parseFloat(maxPrice));
    }

    if (tags && tags.length > 0) {
      query = query.contains("tags", tags);
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
    }

    // 应用排序
    switch (sortBy) {
      case "newest":
        query = query.order("created_at", { ascending: false });
        break;
      case "oldest":
        query = query.order("created_at", { ascending: true });
        break;
      case "price_asc":
        query = query.order("price", { ascending: true });
        break;
      case "price_desc":
        query = query.order("price", { ascending: false });
        break;
      case "popular":
        query = query.order("view_count", { ascending: false });
        break;
      default:
        query = query.order("created_at", { ascending: false });
    }

    // 应用分页
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.error("Error fetching ideas:", error);
      return NextResponse.json(
        { error: "获取灵感列表失败" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      data: data || [],
      pagination: {
        page,
        pageSize,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / pageSize),
      },
    });
  } catch (error) {
    console.error("Error in GET /api/ideas:", error);
    return NextResponse.json(
      { error: "服务器错误，请稍后重试" },
      { status: 500 }
    );
  }
}
