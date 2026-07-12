import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Sparkles, Sun, Sunset, Moon, Download, Save } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import { supabase } from "@/integrations/supabase/client";
import { generateSchedule } from "@/lib/ai.functions";

export const Route = createFileRoute("/_authenticated/schedule")({
  component: SchedulePage,
  head: () => ({ meta: [{ title: "Study Plan — StudyAI" }] }),
});

type Session = { slot: "Morning" | "Afternoon" | "Night"; topics: string[]; tasks: string[]; estimated_minutes: number; tip: string };
type Day = { day: number; title: string; motivation: string; sessions: Session[] };

const icons = { Morning: Sun, Afternoon: Sunset, Night: Moon };

function SchedulePage() {
  const qc = useQueryClient();
  const gen = useServerFn(generateSchedule);
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<Day[] | null>(null);

  async function run() {
    setBusy(true);
    try {
      const [docs, results] = await Promise.all([
        supabase.from("documents").select("title"),
        supabase.from("quiz_results").select("score,weak_topics"),
      ]);
      const materials = (docs.data ?? []).map((d: any) => d.title);
      if (!materials.length) throw new Error("Upload some materials first");
      const weakSet = new Set<string>();
      (results.data ?? []).forEach((r: any) => (r.weak_topics ?? []).forEach((t: string) => weakSet.add(t)));
      const scores = (results.data ?? []).map((r: any) => Number(r.score));
      const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
      // const { plan } = await gen({ data: { materials, weakTopics: [...weakSet], avgScore: avg } });
      const tempPlan = Array.from({ length: 7 }, (_, i) => ({
  day: i + 1,
  title: `Study Day ${i + 1}`,
  motivation: "Keep learning every day",
  sessions: [
    {
      slot: "Morning",
      topics: materials,
      tasks: ["Read notes"],
      estimated_minutes: 60,
      tip: "Study fresh topics."
    },
    {
      slot: "Afternoon",
      topics: [...weakSet],
      tasks: ["Practice questions"],
      estimated_minutes: 45,
      tip: "Focus on weak topics."
    },
    {
      slot: "Night",
      topics: materials,
      tasks: ["Revision"],
      estimated_minutes: 30,
      tip: "Revise before sleeping."
    }
  ]
}));

setPlan(tempPlan);
toast.success("Plan generated!");
      // setPlan(plan.days);
      // toast.success("Plan generated!");
    } catch (e: any) { toast.error(e?.message ?? "Failed"); } finally { setBusy(false); }
  }

  async function save() {
    if (!plan) return;
    const { data: userData } = await supabase.auth.getUser();
    await supabase.from("study_plans").insert({
      user_id: userData.user!.id, title: `Plan ${new Date().toLocaleDateString()}`, plan: { days: plan },
    });
    toast.success("Plan saved");
    qc.invalidateQueries({ queryKey: ["plans"] });
  }

  function exportPDF() {
    if (!plan) return;
    const pdf = new jsPDF();
    pdf.setFontSize(20); pdf.text("StudyAI — 7-Day Study Plan", 14, 20);
    let y = 32;
    plan.forEach((d) => {
      if (y > 260) { pdf.addPage(); y = 20; }
      pdf.setFontSize(14); pdf.setFont("helvetica", "bold");
      pdf.text(`Day ${d.day}: ${d.title}`, 14, y); y += 6;
      pdf.setFontSize(9); pdf.setFont("helvetica", "italic");
      pdf.text(`"${d.motivation}"`, 14, y, { maxWidth: 180 }); y += 8;
      pdf.setFont("helvetica", "normal");
      d.sessions.forEach((s) => {
        if (y > 270) { pdf.addPage(); y = 20; }
        pdf.setFontSize(11); pdf.setFont("helvetica", "bold");
        pdf.text(`${s.slot} (${s.estimated_minutes} min)`, 14, y); y += 5;
        pdf.setFont("helvetica", "normal"); pdf.setFontSize(9);
        pdf.text(`Topics: ${s.topics.join(", ")}`, 14, y, { maxWidth: 180 }); y += 5;
        s.tasks.forEach((t) => { pdf.text(`• ${t}`, 18, y, { maxWidth: 175 }); y += 5; });
        pdf.setFont("helvetica", "italic"); pdf.text(`Tip: ${s.tip}`, 14, y, { maxWidth: 180 }); y += 8;
        pdf.setFont("helvetica", "normal");
      });
      y += 4;
    });
    pdf.save("study-plan.pdf");
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold">7-Day Study Plan</h1>
          <p className="mt-2 text-muted-foreground">AI-crafted around your materials, weak topics and quiz performance.</p>
        </div>
        <div className="flex gap-2">
          {plan && (
            <>
              <button onClick={save} className="rounded-full border px-4 py-2 text-sm font-medium inline-flex items-center gap-2"><Save className="h-4 w-4" /> Save</button>
              <button onClick={exportPDF} className="rounded-full border px-4 py-2 text-sm font-medium inline-flex items-center gap-2"><Download className="h-4 w-4" /> PDF</button>
            </>
          )}
          <button onClick={run} disabled={busy}
            className="rounded-full gradient-brand text-white px-5 py-2 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} {plan ? "Regenerate" : "Generate plan"}
          </button>
        </div>
      </div>

      {!plan && !busy && (
        <div className="rounded-3xl border-2 border-dashed p-16 text-center text-muted-foreground">
          Click <strong>Generate plan</strong> to build your personalized 7-day schedule.
        </div>
      )}

      {plan && (
        <div className="grid gap-4">
          {plan.map((d, i) => (
            <motion.div key={d.day} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="rounded-3xl border bg-card overflow-hidden">
              <div className="gradient-brand text-white px-6 py-4 flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wide opacity-80">Day {d.day}</div>
                  <div className="font-display text-xl font-bold">{d.title}</div>
                </div>
                <div className="text-xs italic max-w-sm text-right">"{d.motivation}"</div>
              </div>
              <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x">
                {d.sessions.map((s) => {
                  const Icon = icons[s.slot];
                  return (
                    <div key={s.slot} className="p-5">
                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                          <Icon className="h-4 w-4" /> {s.slot}
                        </div>
                        <div className="text-xs rounded-full bg-amber/20 text-amber-foreground px-2 py-0.5 border border-amber/30">
                          {s.estimated_minutes} min
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {s.topics.map((t) => <span key={t} className="text-[10px] rounded-full bg-primary/10 text-primary px-2 py-0.5">{t}</span>)}
                      </div>
                      <ul className="mt-3 space-y-1.5 text-sm">
                        {s.tasks.map((t, i) => <li key={i} className="flex gap-2"><span className="text-primary">•</span>{t}</li>)}
                      </ul>
                      <div className="mt-3 text-xs text-muted-foreground italic">💡 {s.tip}</div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
