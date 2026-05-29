import { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "注册 - Idea Bazaar",
  description: "创建您的 Idea Bazaar 账户",
};

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-gradient-to-br from-background via-background to-muted/20">
      <div className="mb-8 text-center">
        <Link href="/" className="inline-block">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
            Idea Bazaar
          </h1>
        </Link>
        <p className="mt-2 text-muted-foreground">
          发现、分享、交易创意
        </p>
      </div>
      
      <RegisterForm />
      
      <p className="mt-8 text-center text-sm text-muted-foreground">
        <Link href="/" className="underline-offset-4 hover:underline">
          返回首页
        </Link>
      </p>
    </div>
  );
}
