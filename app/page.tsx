import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (data?.claims) {
    redirect("/protected");
  }

  return (
    <main className="min-h-screen bg-black text-white flex flex-col justify-between p-6 md:p-12">
      {/* Top Navbar */}
      <header className="max-w-6xl w-full mx-auto flex justify-between items-center pb-6 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-xl bg-yellow-400 text-black font-black text-xl">
            N
          </span>
          <span className="text-2xl font-black tracking-tight">Nestify</span>
        </div>
        <div className="flex gap-3">
          <Link
            href="/auth/login"
            className="px-5 py-3 rounded-xl border-2 border-zinc-600 text-lg font-bold hover:border-yellow-400"
          >
            Sign In
          </Link>
          <Link
            href="/auth/sign-up"
            className="px-5 py-3 rounded-xl bg-yellow-400 text-black text-lg font-extrabold hover:bg-yellow-300"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Main Hero */}
      <section className="max-w-4xl mx-auto text-center my-12 space-y-6">
        <span className="inline-block px-4 py-1.5 rounded-full bg-zinc-900 border border-yellow-400 text-yellow-300 text-sm font-bold uppercase tracking-wider">
          Alzheimer&apos;s &amp; Dementia Care Companion
        </span>
        <h1 className="text-4xl md:text-6xl font-black leading-tight">
          Calm, Safe, Voice-Guided Daily Care for Your Loved Ones.
        </h1>
        <p className="text-xl md:text-2xl text-zinc-300 max-w-2xl mx-auto">
          Double-dose medicine protection, spoken Caller ID with family photos,
          4 PM Auto-Calm mode, GPS safe-zones, and caregiver spending shields.
        </p>
        <div className="pt-4 flex flex-col sm:flex-row justify-center gap-4">
          <Link
            href="/auth/sign-up"
            className="px-8 py-4 rounded-2xl bg-yellow-400 text-black text-2xl font-black hover:bg-yellow-300"
          >
            Create Care Account
          </Link>
          <Link
            href="/auth/login"
            className="px-8 py-4 rounded-2xl bg-zinc-900 border-2 border-zinc-700 text-white text-2xl font-bold hover:border-white"
          >
            Open Dashboard
          </Link>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="max-w-6xl w-full mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-zinc-800">
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
          <h2 className="text-2xl font-black text-yellow-300 mb-2">💊 Pillbox Guard</h2>
          <p className="text-lg text-zinc-300">
            Locks out duplicate doses automatically and warns aloud if a tablet was already taken.
          </p>
        </div>
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
          <h2 className="text-2xl font-black text-yellow-300 mb-2">📞 Voice Caller ID</h2>
          <p className="text-lg text-zinc-300">
            Displays full-screen family photos and speaks the caller&apos;s name and relationship aloud.
          </p>
        </div>
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
          <h2 className="text-2xl font-black text-yellow-300 mb-2">🛡️ Spending &amp; GPS Shield</h2>
          <p className="text-lg text-zinc-300">
            Pauses accidental online purchases for caregiver approval and monitors home safe-zones.
          </p>
        </div>
      </section>
    </main>
  );
}