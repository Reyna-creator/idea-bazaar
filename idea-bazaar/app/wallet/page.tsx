"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  CreditCard,
  History,
  Loader2,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingCart,
  Zap,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import type { Wallet as WalletType, TransactionWithDetails, TransactionType, TransactionStatus } from "@/lib/types";

interface WalletStats {
  totalEarned: number;
  totalSpent: number;
  thisMonthEarned: number;
  thisMonthSpent: number;
}

export default function WalletPage() {
  const supabase = createClientComponentClient();

  const [wallet, setWallet] = useState<WalletType | null>(null);
  const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
  const [stats, setStats] = useState<WalletStats>({
    totalEarned: 0,
    totalSpent: 0,
    thisMonthEarned: 0,
    thisMonthSpent: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  useEffect(() => {
    const fetchWalletData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // 获取当前用户
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setError("请先登录");
          setIsLoading(false);
          return;
        }
        setCurrentUser(user.id);

        // 获取钱包信息
        const { data: walletData, error: walletError } = await supabase
          .from("wallets")
          .select("*")
          .eq("user_id", user.id)
          .single();

        if (walletError && walletError.code !== "PGRST116") {
          throw walletError;
        }

        if (walletData) {
          setWallet(walletData);
        } else {
          // 如果没有钱包，创建一个新钱包
          const { data: newWallet, error: createError } = await supabase
            .from("wallets")
            .insert({
              user_id: user.id,
              balance: 0,
              currency: "CNY",
              total_earned: 0,
              total_spent: 0,
            })
            .select()
            .single();

          if (createError) throw createError;
          setWallet(newWallet);
        }

        // 获取交易记录
        const { data: transactionsData, error: transactionsError } = await supabase
          .from("transactions")
          .select(
            `*,
            idea:ideas(id, title),
            buyer:profiles!transactions_buyer_id_fkey(id, name, avatar_url),
            seller:profiles!transactions_seller_id_fkey(id, name, avatar_url)`
          )
          .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
          .order("created_at", { ascending: false })
          .limit(50);

        if (transactionsError) throw transactionsError;
        setTransactions(transactionsData || []);

        // 计算统计数据
        const now = new Date();
        const thisMonth = now.getMonth();
        const thisYear = now.getFullYear();

        let totalEarned = 0;
        let totalSpent = 0;
        let thisMonthEarned = 0;
        let thisMonthSpent = 0;

        transactionsData?.forEach((tx) => {
          const txDate = new Date(tx.created_at);
          const isThisMonth = txDate.getMonth() === thisMonth && txDate.getFullYear() === thisYear;

          if (tx.seller_id === user.id && tx.status === "completed") {
            totalEarned += tx.seller_amount;
            if (isThisMonth) thisMonthEarned += tx.seller_amount;
          }
          if (tx.buyer_id === user.id && tx.status === "completed") {
            totalSpent += tx.amount;
            if (isThisMonth) thisMonthSpent += tx.amount;
          }
        });

        setStats({
          totalEarned,
          totalSpent,
          thisMonthEarned,
          thisMonthSpent,
        });
      } catch (err) {
        console.error("Error fetching wallet:", err);
        setError("加载钱包信息失败");
      } finally {
        setIsLoading(false);
      }
    };

    fetchWalletData();
  }, [supabase]);

  const formatCurrency = (amount: number, currency: string = "CNY") => {
    return new Intl.NumberFormat("zh-CN", {
      style: "currency",
      currency: currency || "CNY",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) {
      return date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
    }
    if (diffInDays === 1) return "昨天";
    if (diffInDays < 7) return `${diffInDays}天前`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)}周前`;
    return date.toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
  };

  const getTransactionIcon = (type: TransactionType) => {
    switch (type) {
      case "purchase":
        return <ShoppingCart className="w-4 h-4" />;
      case "sale":
        return <TrendingUp className="w-4 h-4" />;
      case "refund":
        return <RefreshCw className="w-4 h-4" />;
      case "withdrawal":
        return <ArrowUpRight className="w-4 h-4" />;
      default:
        return <DollarSign className="w-4 h-4" />;
    }
  };

  const getTransactionColor = (type: TransactionType) => {
    switch (type) {
      case "purchase":
        return "text-red-500";
      case "sale":
        return "text-green-500";
      case "refund":
        return "text-blue-500";
      case "withdrawal":
        return "text-orange-500";
      default:
        return "text-gray-500";
    }
  };

  const getTransactionLabel = (type: TransactionType) => {
    switch (type) {
      case "purchase":
        return "购买";
      case "sale":
        return "销售";
      case "refund":
        return "退款";
      case "withdrawal":
        return "提现";
      default:
        return type;
    }
  };

  const getStatusBadge = (status: TransactionStatus) => {
    const variants: Record<TransactionStatus, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      pending: { variant: "secondary", label: "处理中" },
      completed: { variant: "default", label: "已完成" },
      refunded: { variant: "outline", label: "已退款" },
      disputed: { variant: "destructive", label: "争议中" },
    };

    const { variant, label } = variants[status];
    return <Badge variant={variant}>{label}</Badge>;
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

  if (error) {
    return (
      <div className="container mx-auto px-4 py-16">
        <Card className="max-w-md mx-auto text-center py-12">
          <CardContent>
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-[var(--brand-error)]" />
            <h2 className="text-xl font-semibold mb-2">出错了</h2>
            <p className="text-muted-foreground mb-6">{error}</p>
            <Link href="/login">
              <Button>去登录</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">我的钱包</h1>
        <p className="text-muted-foreground">管理你的余额和交易记录</p>
      </div>

      {/* Balance Card */}
      <Card className="mb-8 bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-secondary)] text-white">
        <CardContent className="p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <p className="text-white/80 mb-1">当前余额</p>
              <div className="text-4xl md:text-5xl font-bold">
                {formatCurrency(wallet?.balance || 0, wallet?.currency)}
              </div>
              <div className="flex items-center gap-4 mt-2 text-sm text-white/70">
                <span className="flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" />
                  累计收入 {formatCurrency(stats.totalEarned)}
                </span>
                <span className="flex items-center gap-1">
                  <TrendingDown className="w-4 h-4" />
                  累计支出 {formatCurrency(stats.totalSpent)}
                </span>
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                className="bg-white text-[var(--brand-primary)] hover:bg-white/90"
              >
                <ArrowDownLeft className="w-4 h-4 mr-2" />
                充值
              </Button>
              <Button
                variant="outline"
                className="border-white text-white hover:bg-white/10"
              >
                <ArrowUpRight className="w-4 h-4 mr-2" />
                提现
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">本月收入</p>
                <p className="text-xl font-bold">{formatCurrency(stats.thisMonthEarned)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                <TrendingDown className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">本月支出</p>
                <p className="text-xl font-bold">{formatCurrency(stats.thisMonthSpent)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <ShoppingCart className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">购买次数</p>
                <p className="text-xl font-bold">
                  {transactions.filter((t) => t.buyer_id === currentUser && t.type === "purchase").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <Zap className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">销售次数</p>
                <p className="text-xl font-bold">
                  {transactions.filter((t) => t.seller_id === currentUser && t.type === "sale").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transactions */}
      <Tabs defaultValue="all" className="space-y-6">
        <TabsList>
          <TabsTrigger value="all">全部</TabsTrigger>
          <TabsTrigger value="income">收入</TabsTrigger>
          <TabsTrigger value="expense">支出</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5" />
                交易记录
              </CardTitle>
              <CardDescription>最近的交易活动</CardDescription>
            </CardHeader>
            <CardContent>
              {transactions.length > 0 ? (
                <div className="space-y-4">
                  {transactions.map((transaction) => {
                    const isIncome = transaction.seller_id === currentUser;
                    const otherParty = isIncome ? transaction.buyer : transaction.seller;

                    return (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            isIncome ? "bg-green-100" : "bg-red-100"
                          }`}>
                            {getTransactionIcon(transaction.type)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">
                                {getTransactionLabel(transaction.type)}
                              </span>
                              {getStatusBadge(transaction.status)}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {transaction.idea?.title || "未知灵感"}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Avatar className="w-5 h-5">
                                <AvatarImage src={otherParty?.avatar_url || undefined} />
                                <AvatarFallback className="text-xs">
                                  {otherParty?.name?.charAt(0) || "U"}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-xs text-muted-foreground">
                                {isIncome ? "来自" : "支付给"} {otherParty?.name || "未知用户"}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`font-semibold ${isIncome ? "text-green-600" : "text-red-600"}`}>
                            {isIncome ? "+" : "-"}
                            {formatCurrency(
                              isIncome ? transaction.seller_amount : transaction.amount,
                              transaction.currency
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDate(transaction.created_at)}
                          </div>
                          {transaction.platform_fee > 0 && isIncome && (
                            <div className="text-xs text-muted-foreground">
                              手续费 {formatCurrency(transaction.platform_fee)}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <History className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">暂无交易记录</h3>
                  <p className="text-muted-foreground mb-4">
                    你还没有任何交易记录
                  </p>
                  <Link href="/explore">
                    <Button>
                      去探索创意
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="income" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>收入记录</CardTitle>
              <CardDescription>你通过销售创意获得的收入</CardDescription>
            </CardHeader>
            <CardContent>
              {transactions.filter((t) => t.seller_id === currentUser).length > 0 ? (
                <div className="space-y-4">
                  {transactions
                    .filter((t) => t.seller_id === currentUser)
                    .map((transaction) => (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                            <TrendingUp className="w-5 h-5 text-green-600" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">销售</span>
                              {getStatusBadge(transaction.status)}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {transaction.idea?.title || "未知灵感"}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Avatar className="w-5 h-5">
                                <AvatarImage src={transaction.buyer?.avatar_url || undefined} />
                                <AvatarFallback className="text-xs">
                                  {transaction.buyer?.name?.charAt(0) || "U"}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-xs text-muted-foreground">
                                来自 {transaction.buyer?.name || "未知用户"}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-green-600">
                            +{formatCurrency(transaction.seller_amount, transaction.currency)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDate(transaction.created_at)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            手续费 {formatCurrency(transaction.platform_fee)}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <TrendingUp className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">暂无收入</h3>
                  <p className="text-muted-foreground mb-4">
                    发布创意开始赚取收入吧
                  </p>
                  <Link href="/ideas/new">
                    <Button>
                      发布创意
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expense" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>支出记录</CardTitle>
              <CardDescription>你购买创意的支出</CardDescription>
            </CardHeader>
            <CardContent>
              {transactions.filter((t) => t.buyer_id === currentUser).length > 0 ? (
                <div className="space-y-4">
                  {transactions
                    .filter((t) => t.buyer_id === currentUser)
                    .map((transaction) => (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                            <ShoppingCart className="w-5 h-5 text-red-600" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">购买</span>
                              {getStatusBadge(transaction.status)}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {transaction.idea?.title || "未知灵感"}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Avatar className="w-5 h-5">
                                <AvatarImage src={transaction.seller?.avatar_url || undefined} />
                                <AvatarFallback className="text-xs">
                                  {transaction.seller?.name?.charAt(0) || "U"}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-xs text-muted-foreground">
                                来自 {transaction.seller?.name || "未知用户"}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-red-600">
                            -{formatCurrency(transaction.amount, transaction.currency)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDate(transaction.created_at)}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">暂无支出</h3>
                  <p className="text-muted-foreground mb-4">
                    去发现有趣的创意吧
                  </p>
                  <Link href="/explore">
                    <Button>
                      去探索
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
