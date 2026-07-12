import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Sparkles, BookOpen, Brain, ClipboardCheck, CalendarDays, BarChart3,
  Upload, Zap, ShieldCheck, ArrowRight, GraduationCap, Star,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "StudyAI — Smart AI Study Companion & Quiz Generator" },
      { name: "description", content: "Upload notes, generate AI summaries, flashcards, quizzes and a 7-day study plan tailored to your weak topics." },
    ],
  }),
});

function Landing() {
  return (
    <div className="min-h-screen">
      <Nav />
      <Hero />
      <Features />
      <HowItWorks />
      <Testimonials />
      <FAQ />
      <Footer />
    </div>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-40 backdrop-blur-lg bg-background/70 border-b border-border/50">
      <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-display font-bold text-xl">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl gradient-brand text-white">
            <GraduationCap className="h-5 w-5" />
          </span>
          StudyAI
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
          <a href="#features" className="hover:text-primary">Features</a>
          <a href="#how" className="hover:text-primary">How it works</a>
          <a href="#faq" className="hover:text-primary">FAQ</a>
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/auth" className="text-sm font-medium hover:text-primary">Login</Link>
          <Link to="/auth" search={{ mode: "signup" }} className="rounded-full gradient-brand px-4 py-2 text-sm font-semibold text-white shadow">
            Get Started
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-6 py-20 md:py-28 grid md:grid-cols-2 gap-12 items-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <span className="inline-flex items-center gap-2 rounded-full border bg-card/60 px-4 py-1.5 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> Powered by AI
          </span>
          <h1 className="mt-6 text-5xl md:text-6xl font-bold leading-[1.05]">
            Study smarter with your <span className="text-gradient-brand">personal AI tutor</span>.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-xl">
            Upload any PDF, DOCX or notes. StudyAI generates crystal-clear summaries, adaptive flashcards, personalized quizzes, and a 7-day study plan targeting your weak topics.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/auth" search={{ mode: "signup" }} className="rounded-full gradient-brand px-6 py-3 text-sm font-semibold text-white shadow-lg inline-flex items-center gap-2">
              Get Started Free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/auth" className="rounded-full border px-6 py-3 text-sm font-semibold hover:bg-accent">
              Login
            </Link>
          </div>
          <div className="mt-8 flex items-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-primary" /> Private & secure</div>
            <div className="flex items-center gap-1.5"><Zap className="h-4 w-4 text-primary" /> Instant results</div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1 }} className="relative">
          <div className="glass rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
              <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <div className="h-2.5 w-2.5 rounded-full bg-amber" />
              <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-2">studyai.app / dashboard</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <StatCard icon={<BookOpen className="h-5 w-5" />} label="Materials" value="12" />
              <StatCard icon={<Brain className="h-5 w-5" />} label="Flashcards" value="184" />
              <StatCard icon={<ClipboardCheck className="h-5 w-5" />} label="Avg score" value="87%" />
              <StatCard icon={<CalendarDays className="h-5 w-5" />} label="Day streak" value="9" />
            </div>
            <div className="mt-4 rounded-2xl bg-gradient-to-br from-primary/10 to-amber/20 p-4">
              <div className="text-xs text-muted-foreground">Today's plan</div>
              <div className="mt-1 font-semibold">Review: Photosynthesis · 25 min</div>
              <div className="mt-3 h-2 rounded-full bg-background/60 overflow-hidden">
                <div className="h-full w-2/3 gradient-brand rounded-full" />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border bg-card/70 p-4">
      <div className="flex items-center gap-2 text-muted-foreground text-xs">{icon}{label}</div>
      <div className="mt-2 text-2xl font-bold font-display">{value}</div>
    </div>
  );
}

const featureList = [
  { icon: Upload, title: "Upload anything", body: "PDF, DOCX, TXT or paste notes. We extract and index it instantly." },
  { icon: BookOpen, title: "AI Summaries", body: "Topic overview, key concepts, definitions and revision notes." },
  { icon: Brain, title: "Smart Flashcards", body: "Auto-generated Q&A with flip animation, shuffle and mastery tracking." },
  { icon: ClipboardCheck, title: "Adaptive Quizzes", body: "MCQ, T/F or short-answer with explanations and weak-topic detection." },
  { icon: CalendarDays, title: "7-Day Study Plan", body: "Personalized morning, afternoon, night schedule from your weak spots." },
  { icon: BarChart3, title: "Deep Analytics", body: "Track progress, best/weak subjects and study time in beautiful charts." },
];

function Features() {
  return (
    <section id="features" className="mx-auto max-w-7xl px-6 py-24">
      <div className="text-center max-w-2xl mx-auto">
        <h2 className="text-4xl md:text-5xl font-bold">Everything you need to <span className="text-gradient-brand">actually learn</span></h2>
        <p className="mt-4 text-muted-foreground text-lg">Six connected tools, one clean workflow.</p>
      </div>
      <div className="mt-14 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {featureList.map((f, i) => (
          <motion.div key={f.title}
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.05 }}
            className="group glass rounded-3xl p-6 hover:shadow-xl transition-all hover:-translate-y-1">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl gradient-brand text-white shadow">
              <f.icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-xl font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { n: "01", title: "Upload material", body: "Drop a PDF or paste your notes." },
    { n: "02", title: "Generate", body: "One click — summaries, flashcards or quizzes." },
    { n: "03", title: "Practice & track", body: "Study, take quizzes and watch analytics improve." },
  ];
  return (
    <section id="how" className="mx-auto max-w-7xl px-6 py-24">
      <div className="text-center">
        <h2 className="text-4xl md:text-5xl font-bold">How it works</h2>
      </div>
      <div className="mt-14 grid md:grid-cols-3 gap-6">
        {steps.map((s) => (
          <div key={s.n} className="rounded-3xl border bg-card p-8">
            <div className="text-5xl font-display font-bold text-gradient-brand">{s.n}</div>
            <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Testimonials() {
  const items = [
    { name: "Aisha M.", role: "Med student", text: "I revise 3× faster now. The flashcards from my anatomy PDFs are unreal." },
    { name: "Diego R.", role: "CS undergrad", text: "The 7-day plan targets exactly what I fail on. Grades jumped a full letter." },
    { name: "Priya S.", role: "GRE prep", text: "Quiz explanations are gold. Feels like a private tutor at 3am." },
  ];
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <div className="text-center">
        <h2 className="text-4xl md:text-5xl font-bold">Loved by students worldwide</h2>
      </div>
      <div className="mt-14 grid md:grid-cols-3 gap-6">
        {items.map((t) => (
          <div key={t.name} className="glass rounded-3xl p-6">
            <div className="flex gap-1 text-amber">
              {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
            </div>
            <p className="mt-4 text-sm leading-relaxed">"{t.text}"</p>
            <div className="mt-4 text-sm">
              <div className="font-semibold">{t.name}</div>
              <div className="text-muted-foreground">{t.role}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function FAQ() {
  const qs = [
    { q: "Is StudyAI free to try?", a: "Yes — create an account and start uploading and generating right away." },
    { q: "What file types can I upload?", a: "PDF, DOCX, TXT, or paste your notes directly." },
    { q: "Is my content private?", a: "Your uploads are stored securely and only accessible to your account." },
    { q: "Which AI powers this?", a: "We use state-of-the-art Gemini models via a secure gateway." },
  ];
  return (
    <section id="faq" className="mx-auto max-w-3xl px-6 py-24">
      <h2 className="text-4xl md:text-5xl font-bold text-center">FAQ</h2>
      <div className="mt-10 space-y-3">
        {qs.map((f) => (
          <details key={f.q} className="group rounded-2xl border bg-card p-5 open:shadow-md">
            <summary className="cursor-pointer flex items-center justify-between font-semibold">
              {f.q}
              <span className="ml-4 text-primary transition-transform group-open:rotate-45 text-xl leading-none">+</span>
            </summary>
            <p className="mt-3 text-sm text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t mt-10">
      <div className="mx-auto max-w-7xl px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2 font-display font-semibold">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md gradient-brand text-white">
            <GraduationCap className="h-4 w-4" />
          </span>
          StudyAI
        </div>
        <div>© {new Date().getFullYear()} StudyAI. Study smarter, not harder.</div>
      </div>
    </footer>
  );
}
