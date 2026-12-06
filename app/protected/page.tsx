import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import NestifyDashboard from "@/components/nestify-dashboard";

async function ProtectedNestifyContent() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  const userId = String(data.claims.sub);
  return <NestifyDashboard userId={userId} />;
}

export default function ProtectedPage() {
  return (
    <main className="min-h-screen w-full bg-black text-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <Suspense fallback={<div className="text-xl p-6">Loading Nestify...</div>}>
          <ProtectedNestifyContent />
        </Suspense>
      </div>
    </main>
  );
}