import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  FileText, Brain, ClipboardCheck, Flame, TrendingUp,
  Upload, BookOpen, CalendarDays, Target, Sparkles,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";


export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard — StudyAI" }] }),
});

function Dashboard() {
  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => (await supabase.auth.getUser()).data.user,
  });

  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const [docs, sums, decks, results, prof] = await Promise.all([
        supabase.from("documents").select("id,title,created_at").order("created_at", { ascending: false }),
        supabase.from("summaries").select("id"),
        supabase.from("flashcard_decks").select("cards"),
        supabase.from("quiz_results").select("score,weak_topics,created_at").order("created_at", { ascending: false }),
        supabase.from("profiles").select("name,study_streak").maybeSingle(),
      ]);
      const totalCards = (decks.data ?? []).reduce((n, d: any) => n + (Array.isArray(d.cards) ? d.cards.length : 0), 0);
      const scores = (results.data ?? []).map((r: any) => Number(r.score));
      const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
      const weakMap: Record<string, number> = {};
      (results.data ?? []).forEach((r: any) => (r.weak_topics ?? []).forEach((t: string) => (weakMap[t] = (weakMap[t] ?? 0) + 1)));
      const weak = Object.entries(weakMap).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t]) => t);
      return {
        materials: docs.data?.length ?? 0,
        summaries: sums.data?.length ?? 0,
        flashcards: totalCards,
        quizzes: results.data?.length ?? 0,
        avg,
        weak,
        streak: prof.data?.study_streak ?? 0,
        name: prof.data?.name ?? "",
        recent: (docs.data ?? []).slice(0, 5),
      };
    },
  });

  const name = stats?.name || user?.user_metadata?.name || user?.email?.split("@")[0] || "there";

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="glass rounded-3xl p-8 relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary text-xs px-3 py-1 font-medium">
            <Sparkles className="h-3.5 w-3.5" /> Welcome back
          </div>
          <h1 className="mt-3 font-display text-3xl md:text-4xl font-bold">Hey {name}, ready to level up?</h1>
          <p className="mt-2 text-muted-foreground">Pick up where you left off, or start a fresh session.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <QuickBtn to="/summary" icon={<BookOpen className="h-4 w-4" />}>Generate Summary</QuickBtn>
            <QuickBtn to="/flashcards" icon={<Brain className="h-4 w-4" />}>Flashcards</QuickBtn>
            <QuickBtn to="/quiz" icon={<ClipboardCheck className="h-4 w-4" />}>Take Quiz</QuickBtn>
            <QuickBtn to="/schedule" icon={<CalendarDays className="h-4 w-4" />}>Study Plan</QuickBtn>
          </div>
        </div>
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-amber/30 blur-3xl" />
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat icon={FileText} label="Materials" value={stats?.materials ?? 0} />
        <Stat icon={BookOpen} label="Summaries" value={stats?.summaries ?? 0} />
        <Stat icon={Brain} label="Flashcards" value={stats?.flashcards ?? 0} />
        <Stat icon={ClipboardCheck} label="Quizzes taken" value={stats?.quizzes ?? 0} />
        <Stat icon={TrendingUp} label="Average score" value={`${stats?.avg ?? 0}%`} />
        <Stat icon={Flame} label="Study streak" value={`${stats?.streak ?? 0}d`} />
        <Stat icon={Target} label="Weak topics" value={stats?.weak.length ?? 0} />
        <Stat icon={Upload} label="Recent uploads" value={stats?.recent.length ?? 0} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-3xl border bg-card p-6">
          <h3 className="font-display text-xl font-bold">Recent uploads</h3>
          <div className="mt-4 space-y-2">
            {(stats?.recent ?? []).length === 0 ? (
              <EmptyLink to="/upload" label="Upload your first material" />
            ) : (
              stats!.recent.map((d: any) => (
                <Link key={d.id} to="/summary" className="flex items-center justify-between rounded-xl border px-4 py-3 hover:bg-accent">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-4 w-4 text-primary shrink-0" />
                    <span className="truncate font-medium">{d.title}</span>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0 ml-2">
                    {formatDistanceToNow(new Date(d.created_at), { addSuffix: true })}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="rounded-3xl border bg-card p-6">
          <h3 className="font-display text-xl font-bold">Weak topics</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {(stats?.weak ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Take a quiz to identify your weak topics.</p>
            ) : (
              stats!.weak.map((t) => (
                <span key={t} className="rounded-full bg-amber/20 text-amber-foreground px-3 py-1.5 text-xs font-medium border border-amber/30">
                  {t}
                </span>
              ))
            )}
          </div>
          {stats?.weak.length ? (
            <Link to="/schedule" className="mt-6 inline-flex items-center gap-2 text-sm text-primary font-medium hover:underline">
              Build a plan to fix them →
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function QuickBtn({ to, icon, children }: { to: any; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 rounded-full bg-card border px-4 py-2 text-sm font-medium hover:bg-accent shadow-sm">
      {icon} {children}
    </Link>
  );
}

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: number | string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border bg-card p-5">
      <div className="flex items-center justify-between text-muted-foreground text-xs">
        {label}
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="mt-2 text-3xl font-display font-bold">{value}</div>
    </motion.div>
  );
}

function EmptyLink({ to, label }: { to: any; label: string }) {
  return (
    <Link to={to} className="block rounded-xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground hover:bg-accent">
      {label}
    </Link>
  );
}
