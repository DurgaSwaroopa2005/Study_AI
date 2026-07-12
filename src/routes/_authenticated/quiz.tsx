import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Loader2, Sparkles, Timer, ChevronRight, ChevronLeft, Check, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { generateQuiz, evaluateAnswer } from "@/lib/ai.functions";
import { DocPicker } from "@/components/DocPicker";
    import { generateQuizFromText } from "@/lib/quizGenerator";


export const Route = createFileRoute("/_authenticated/quiz")({
  component: QuizPage,
  head: () => ({ meta: [{ title: "Quiz — StudyAI" }] }),
});

type Q = { question: string; type: "mcq" | "tf" | "short"; options: string[]; answer: string; explanation: string; topic: string };

function QuizPage() {

  const qc = useQueryClient();
  // const gen = useServerFn(generateQuiz);
  const evalFn = useServerFn(evaluateAnswer);

  const [docId, setDocId] = useState("");
  const [type, setType] = useState<"mcq" | "tf" | "short">("mcq");
  const [count, setCount] = useState(10);
  const [busy, setBusy] = useState(false);
  const [questions, setQuestions] = useState<Q[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [phase, setPhase] = useState<"setup" | "quiz" | "result">("setup");
  const [result, setResult] = useState<{ correct: number; total: number; per: boolean[]; weak: string[] } | null>(null);
  const [title, setTitle] = useState("");
  const [quizId, setQuizId] = useState<string>("");

  useEffect(() => {
    if (phase !== "quiz") return;
    const start = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [phase]);

  async function start() {
    if (!docId) return toast.error("Select a material");
    setBusy(true);
    try {
      const { data: doc } = await supabase.from("documents").select("*").eq("id", docId).single();
      if (!doc) throw new Error("Not found");
      setTitle(doc.title);
      // const { questions } = await gen({ data: { content: doc.content, title: doc.title, quizType: type, count } });
      const questions = await generateQuizFromText(
  doc.content,
  type,
  count
);
setQuestions(questions);
setAnswers(Array(questions.length).fill(""));
      // setQuestions(questions as Q[]);
      // setAnswers(Array(questions.length).fill(""));
      setIdx(0); setElapsed(0); setPhase("quiz");
      const { data: userData } = await supabase.auth.getUser();
      const { data: qz } = await supabase.from("quizzes").insert({
        user_id: userData.user!.id, document_id: docId, title: doc.title, quiz_type: type, questions,
      }).select("id").single();
      if (qz) setQuizId(qz.id);
    } catch (e: any) { toast.error(e?.message ?? "Failed"); } finally { setBusy(false); }
  }

  async function submit() {
    setBusy(true);
    try {
      const per: boolean[] = [];
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const a = (answers[i] ?? "").trim();
        if (q.type === "short") {
          if (!a) { per.push(false); continue; }
          const { correct } = await evalFn({ data: { question: q.question, expected: q.answer, given: a } });
          per.push(correct);
        } else {
          per.push(a.toLowerCase() === q.answer.toLowerCase());
        }
      }
      const correct = per.filter(Boolean).length;
      const weak = Array.from(new Set(questions.filter((_, i) => !per[i]).map((q) => q.topic)));
      const score = Math.round((correct / questions.length) * 100);
      setResult({ correct, total: questions.length, per, weak });
      setPhase("result");
      const { data: userData } = await supabase.auth.getUser();
      await supabase.from("quiz_results").insert({
        user_id: userData.user!.id, quiz_id: quizId || null, score, correct_count: correct,
        total_count: questions.length, weak_topics: weak, answers, duration_seconds: elapsed,
      });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
      qc.invalidateQueries({ queryKey: ["results"] });
      toast.success(`Score: ${score}%`);
    } catch (e: any) { toast.error(e?.message ?? "Failed"); } finally { setBusy(false); }
  }

  const current = questions[idx];
  const answered = useMemo(() => answers.filter((a) => a).length, [answers]);
  const min = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const sec = String(elapsed % 60).padStart(2, "0");

  if (phase === "setup") {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold">Take a Quiz</h1>
          <p className="mt-2 text-muted-foreground">Pick a type, length, and material.</p>
        </div>
        <div className="rounded-3xl border bg-card p-6 space-y-4">
          <DocPicker value={docId} onChange={setDocId} />
          <div>
            <div className="text-xs font-medium text-muted-foreground mb-1.5">Type</div>
            <div className="grid grid-cols-3 gap-2">
              {([["mcq","Multiple choice"],["tf","True / False"],["short","Short answer"]] as const).map(([v,l]) => (
                <button key={v} onClick={() => setType(v)}
                  className={`rounded-xl border py-2.5 text-sm font-medium ${type===v?"gradient-brand text-white":"bg-background hover:bg-accent"}`}>{l}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-muted-foreground mb-1.5">Questions</div>
            <div className="flex gap-2">
              {[5, 10, 15, 20].map(n => (
                <button key={n} onClick={() => setCount(n)}
                  className={`flex-1 rounded-xl border py-2.5 text-sm font-medium ${count===n?"gradient-brand text-white":"bg-background hover:bg-accent"}`}>{n}</button>
              ))}
            </div>
          </div>
          <button onClick={start} disabled={busy || !docId}
            className="w-full rounded-full gradient-brand text-white py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Start Quiz
          </button>
        </div>
      </div>
    );
  }

  if (phase === "quiz" && current) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">{title} · Q {idx + 1}/{questions.length}</div>
          <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-mono">
            <Timer className="h-4 w-4 text-primary" />{min}:{sec}
          </div>
        </div>
        <div className="flex gap-1 flex-wrap">
          {questions.map((_, i) => (
            <button key={i} onClick={() => setIdx(i)}
              className={`h-8 w-8 rounded-lg text-xs font-semibold ${i===idx?"gradient-brand text-white":answers[i]?"bg-primary/20 text-primary":"bg-muted"}`}>
              {i + 1}
            </button>
          ))}
        </div>
        <motion.div key={idx} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border bg-card p-8">
          <div className="text-xs uppercase tracking-wide text-primary font-semibold">{current.topic}</div>
          <h2 className="mt-2 font-display text-2xl font-bold">{current.question}</h2>
          <div className="mt-6 space-y-2">
            {current.type === "short" ? (
              <input value={answers[idx] || ""} onChange={(e) => setAnswers((a) => a.map((v, i) => i === idx ? e.target.value : v))}
                placeholder="Type your answer…"
                className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
            ) : (
              (current.type === "tf" ? ["True", "False"] : current.options).map((opt) => (
                <button key={opt} onClick={() => setAnswers((a) => a.map((v, i) => i === idx ? opt : v))}
                  className={`w-full text-left rounded-xl border px-4 py-3 text-sm font-medium transition ${answers[idx]===opt?"border-primary bg-primary/10":"hover:bg-accent"}`}>
                  {opt}
                </button>
              ))
            )}
          </div>
        </motion.div>
        <div className="flex items-center justify-between">
          <button onClick={() => setIdx(i => Math.max(0, i - 1))} disabled={idx===0}
            className="inline-flex items-center gap-1 rounded-full border px-4 py-2 text-sm disabled:opacity-50">
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <div className="text-xs text-muted-foreground">{answered} / {questions.length} answered</div>
          {idx < questions.length - 1 ? (
            <button onClick={() => setIdx(i => i + 1)} className="inline-flex items-center gap-1 rounded-full border px-4 py-2 text-sm">
              Next <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button onClick={submit} disabled={busy}
              className="rounded-full gradient-brand text-white px-6 py-2 text-sm font-semibold disabled:opacity-60">
              {busy ? "Grading…" : "Submit"}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (phase === "result" && result) {
    const score = Math.round((result.correct / result.total) * 100);
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="glass rounded-3xl p-8 text-center">
          <div className="text-sm text-muted-foreground">Your score</div>
          <div className="mt-2 font-display text-7xl font-bold text-gradient-brand">{score}%</div>
          <div className="mt-2 text-sm">{result.correct} / {result.total} correct · {min}:{sec}</div>
          {result.weak.length > 0 && (
            <div className="mt-6">
              <div className="text-xs uppercase text-muted-foreground">Weak topics</div>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {result.weak.map((t) => (
                  <span key={t} className="rounded-full bg-amber/20 text-amber-foreground border border-amber/30 px-3 py-1 text-xs font-medium">{t}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {questions.map((q, i) => {
            const ok = result.per[i];
            return (
              <div key={i} className="rounded-2xl border bg-card p-5">
                <div className="flex items-start gap-3">
                  <div className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 ${ok?"bg-emerald-500 text-white":"bg-destructive text-white"}`}>
                    {ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold">{i + 1}. {q.question}</div>
                    <div className="mt-1 text-sm"><span className="text-muted-foreground">Your answer:</span> {answers[i] || "—"}</div>
                    <div className="text-sm"><span className="text-muted-foreground">Correct:</span> {q.answer}</div>
                    <div className="mt-2 text-xs text-muted-foreground">{q.explanation}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button onClick={() => { setPhase("setup"); setResult(null); setQuestions([]); }}
          className="w-full rounded-full gradient-brand text-white py-3 text-sm font-semibold">
          Take another quiz
        </button>
      </div>
    );
  }

  return null;
}
