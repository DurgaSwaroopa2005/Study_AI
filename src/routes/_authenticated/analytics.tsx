import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, PieChart, Pie, Cell,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/analytics")({
  component: AnalyticsPage,
  head: () => ({ meta: [{ title: "Analytics — StudyAI" }] }),
});

const COLORS = ["oklch(0.55 0.22 295)", "oklch(0.75 0.16 75)", "oklch(0.6 0.15 260)", "oklch(0.7 0.15 340)", "oklch(0.5 0.15 200)"];

function AnalyticsPage() {
  const { data } = useQuery({
    queryKey: ["analytics"],
    queryFn: async () => {
      const [results, quizzes] = await Promise.all([
        supabase.from("quiz_results").select("*").order("created_at", { ascending: true }),
        supabase.from("quizzes").select("id,title,document_id"),
      ]);
      const r = results.data ?? [];
      const total = r.length;
      const avg = total ? Math.round(r.reduce((a, x: any) => a + Number(x.score), 0) / total) : 0;
      const perQuiz: Record<string, { title: string; scores: number[] }> = {};
      r.forEach((x: any) => {
        const q = (quizzes.data ?? []).find((q: any) => q.id === x.quiz_id);
        const t = q?.title ?? "Untitled";
        perQuiz[t] = perQuiz[t] ?? { title: t, scores: [] };
        perQuiz[t].scores.push(Number(x.score));
      });
      const subjects = Object.values(perQuiz).map((p) => ({
        subject: p.title.length > 18 ? p.title.slice(0, 18) + "…" : p.title,
        avg: Math.round(p.scores.reduce((a, b) => a + b, 0) / p.scores.length),
      }));
      const best = [...subjects].sort((a, b) => b.avg - a.avg)[0]?.subject ?? "—";
      const weak = [...subjects].sort((a, b) => a.avg - b.avg).slice(0, 3);
      const progress = r.map((x: any) => ({ date: format(new Date(x.created_at), "MMM d"), score: Number(x.score) }));
      const weakMap: Record<string, number> = {};
      r.forEach((x: any) => (x.weak_topics ?? []).forEach((t: string) => (weakMap[t] = (weakMap[t] ?? 0) + 1)));
      const weakData = Object.entries(weakMap).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, value]) => ({ name, value }));
      const studyMinutes = Math.round(r.reduce((a, x: any) => a + (x.duration_seconds ?? 0), 0) / 60);
      return { total, avg, subjects, best, weak, progress, weakData, studyMinutes, completion: Math.min(100, total * 10) };
    },
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl md:text-4xl font-bold">Analytics</h1>
        <p className="mt-2 text-muted-foreground">Your learning at a glance.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Kpi label="Total quizzes" value={data?.total ?? 0} />
        <Kpi label="Average score" value={`${data?.avg ?? 0}%`} />
        <Kpi label="Best subject" value={data?.best ?? "—"} />
        <Kpi label="Study time" value={`${data?.studyMinutes ?? 0}m`} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Panel title="Recent performance">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data?.progress ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.9 0.02 300)" />
              <XAxis dataKey="date" fontSize={12} />
              <YAxis domain={[0, 100]} fontSize={12} />
              <Tooltip />
              <Line type="monotone" dataKey="score" stroke="oklch(0.55 0.22 295)" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Scores by subject">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data?.subjects ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.9 0.02 300)" />
              <XAxis dataKey="subject" fontSize={11} />
              <YAxis domain={[0, 100]} fontSize={12} />
              <Tooltip />
              <Bar dataKey="avg" fill="oklch(0.75 0.16 75)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Weak topics distribution">
          {(data?.weakData ?? []).length === 0 ? <Empty /> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={data!.weakData} dataKey="value" nameKey="name" outerRadius={90} label>
                  {data!.weakData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title="Completion">
          <div className="flex items-center justify-center h-[260px]">
            <div className="relative h-40 w-40">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle cx="50" cy="50" r="45" fill="none" stroke="oklch(0.92 0.02 300)" strokeWidth="10" />
                <circle cx="50" cy="50" r="45" fill="none" stroke="oklch(0.55 0.22 295)" strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={`${(data?.completion ?? 0) * 2.827} 999`} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-3xl font-bold font-display">{data?.completion ?? 0}%</div>
                <div className="text-xs text-muted-foreground">progress</div>
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border bg-card p-5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-display font-bold truncate">{value}</div>
    </div>
  );
}
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border bg-card p-6">
      <h3 className="font-display text-lg font-bold mb-4">{title}</h3>
      {children}
    </div>
  );
}
function Empty() { return <div className="h-[260px] flex items-center justify-center text-sm text-muted-foreground">Take some quizzes to unlock this chart.</div>; }
