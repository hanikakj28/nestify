import { AuthButton } from "@/components/auth-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { hasEnvVars } from "@/lib/utils";
import Link from "next/link";
import { Suspense } from "react";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen flex flex-col items-center bg-black text-white">
      <div className="flex-1 w-full flex flex-col gap-8 items-center">
        <nav className="w-full flex justify-center border-b border-zinc-800 h-16">
          <div className="w-full max-w-6xl flex justify-between items-center p-3 px-5">
            <Link href="/protected" className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded-lg bg-yellow-400 text-black font-black text-lg">
                N
              </span>
              <span className="text-xl font-black tracking-tight text-white">
                Nestify Care
              </span>
            </Link>
            <div className="flex items-center gap-3">
              {hasEnvVars && (
                <Suspense fallback={null}>
                  <AuthButton />
                </Suspense>
              )}
              <ThemeSwitcher />
            </div>
          </div>
        </nav>
        <div className="flex-1 flex flex-col gap-6 max-w-6xl w-full p-4 md:p-6">
          {children}
        </div>
      </div>
    </main>
  );
}