import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Shuffle, Check, Sparkles, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { generateFlashcards } from "@/lib/ai.functions";
import { DocPicker } from "@/components/DocPicker";

export const Route = createFileRoute("/_authenticated/flashcards")({
  component: FlashcardsPage,
  head: () => ({ meta: [{ title: "Flashcards — StudyAI" }] }),
});

type Card = { question: string; answer: string; topic: string; difficulty: string };

function FlashcardsPage() {
  const qc = useQueryClient();
  const gen = useServerFn(generateFlashcards);
  const [docId, setDocId] = useState("");
  const [count, setCount] = useState(12);
  const [cards, setCards] = useState<Card[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mastered, setMastered] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [deckTitle, setDeckTitle] = useState("");

  const { data: decks } = useQuery({
    queryKey: ["decks"],
    queryFn: async () => (await supabase.from("flashcard_decks").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  async function run() {
    if (!docId) return toast.error("Select a material");
    setBusy(true);
    try {
      const { data: doc } = await supabase.from("documents").select("*").eq("id", docId).single();
      if (!doc) throw new Error("Not found");
      setDeckTitle(doc.title);
      const { cards } = await gen({ data: { content: doc.content, title: doc.title, count } });
      setCards(cards);
      setOrder(cards.map((_, i) => i));
      setIdx(0); setFlipped(false); setMastered(new Set());
      toast.success(`Generated ${cards.length} cards`);
    } catch (e: any) { toast.error(e?.message ?? "Failed"); } finally { setBusy(false); }
  }

  const current = useMemo(() => (cards.length ? cards[order[idx]] : null), [cards, order, idx]);
  const progress = cards.length ? Math.round(((idx + 1) / cards.length) * 100) : 0;

  function next() { setFlipped(false); setIdx((i) => Math.min(i + 1, cards.length - 1)); }
  function prev() { setFlipped(false); setIdx((i) => Math.max(i - 1, 0)); }
  function shuffle() { setOrder((o) => [...o].sort(() => Math.random() - 0.5)); setIdx(0); setFlipped(false); }
  function markKnown() {
    setMastered((s) => new Set(s).add(order[idx]));
    next();
  }

  async function saveDeck() {
    if (!cards.length) return;
    const { data: userData } = await supabase.auth.getUser();
    await supabase.from("flashcard_decks").insert({
      user_id: userData.user!.id, document_id: docId || null,
      title: deckTitle, cards, mastered_ids: [...mastered].map(i => order.indexOf(i)),
    });
    toast.success("Deck saved");
    qc.invalidateQueries({ queryKey: ["decks"] });
    qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
  }

  function loadDeck(d: any) {
    setCards(d.cards); setOrder(d.cards.map((_: any, i: number) => i));
    setIdx(0); setFlipped(false); setMastered(new Set()); setDeckTitle(d.title);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl md:text-4xl font-bold">Flashcards</h1>
        <p className="mt-2 text-muted-foreground">Auto-generated Q&A with flip, shuffle and mastery.</p>
      </div>

      <div className="rounded-3xl border bg-card p-6 grid md:grid-cols-[1fr_140px_auto] gap-3 items-end">
        <DocPicker value={docId} onChange={setDocId} />
        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Count</span>
          <input type="number" min={4} max={30} value={count} onChange={(e) => setCount(Math.max(4, Math.min(30, +e.target.value)))}
            className="mt-1.5 w-full rounded-xl border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
        </label>
        <button onClick={run} disabled={busy || !docId}
          className="rounded-full gradient-brand text-white px-6 py-2.5 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Generate
        </button>
      </div>

      {current && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <div className="text-muted-foreground">Card {idx + 1} / {cards.length} · Mastered {mastered.size}</div>
            <div className="flex-1 mx-4 h-2 rounded-full bg-muted overflow-hidden max-w-xs">
              <div className="h-full gradient-brand" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="relative h-72 [perspective:1200px]" onClick={() => setFlipped((f) => !f)}>
            <AnimatePresence mode="wait">
              <motion.div key={`${idx}-${flipped}`}
                initial={{ rotateY: flipped ? -90 : 90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: flipped ? 90 : -90, opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="absolute inset-0 rounded-3xl glass p-8 flex flex-col items-center justify-center text-center cursor-pointer shadow-xl">
                <div className="text-xs uppercase tracking-wider text-primary font-semibold">{flipped ? "Answer" : "Question"}</div>
                <div className="mt-4 font-display text-2xl md:text-3xl font-bold max-w-2xl">
                  {flipped ? current.answer : current.question}
                </div>
                <div className="mt-6 flex gap-2 text-xs">
                  <span className="rounded-full bg-primary/10 text-primary px-3 py-1">{current.topic}</span>
                  <span className="rounded-full bg-amber/20 text-amber-foreground px-3 py-1">{current.difficulty}</span>
                </div>
                <div className="mt-4 text-xs text-muted-foreground">Tap to flip</div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <IconBtn onClick={prev} icon={<ChevronLeft className="h-4 w-4" />}>Prev</IconBtn>
            <IconBtn onClick={shuffle} icon={<Shuffle className="h-4 w-4" />}>Shuffle</IconBtn>
            <IconBtn onClick={markKnown} icon={<Check className="h-4 w-4" />} primary>Mark Known</IconBtn>
            <IconBtn onClick={next} icon={<ChevronRight className="h-4 w-4" />}>Next</IconBtn>
            <IconBtn onClick={saveDeck} icon={<Save className="h-4 w-4" />}>Save deck</IconBtn>
          </div>
        </div>
      )}

      {decks && decks.length > 0 && (
        <div>
          <h2 className="font-display text-2xl font-bold mb-4">Saved decks</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {decks.map((d: any) => (
              <button key={d.id} onClick={() => loadDeck(d)}
                className="text-left rounded-2xl border bg-card p-5 hover:shadow-md transition">
                <div className="font-semibold truncate">{d.title}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {Array.isArray(d.cards) ? d.cards.length : 0} cards
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function IconBtn({ onClick, icon, children, primary }: { onClick: () => void; icon: React.ReactNode; children: React.ReactNode; primary?: boolean }) {
  return (
    <button onClick={onClick} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${primary ? "gradient-brand text-white" : "border bg-background hover:bg-accent"}`}>
      {icon} {children}
    </button>
  );
}
