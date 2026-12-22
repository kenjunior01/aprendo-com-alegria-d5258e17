import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { submitChallengeScore } from "@/lib/challenges.functions";
import { explainMistake } from "@/lib/ai.functions";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Mascot } from "@/components/Mascot";
import { MascotExpression } from "@/components/MascotExpression";
import { useMascotReaction } from "@/hooks/useMascotReaction";
import { LessonScene } from "@/components/LessonScene";
import { ChunkyButton } from "@/components/ChunkyButton";
import { SoundToggle } from "@/components/SoundToggle";
import { LessonCompleteScreen } from "@/components/LessonCompleteScreen";
import { HeartRevive } from "@/components/HeartRevive";
import { ComboTracker, ComboPopup } from "@/components/ComboTracker";
import { getLesson, getSubject, type Lesson, type Subject, type Question } from "@/lib/curriculum";
import { getStudentTeacherLesson } from "@/lib/teacherContent.functions";
import { completeLesson, loadProfile, updateProfile, type Profile } from "@/lib/storage";
import { detectRegion, localizeQuestion, regionalFunFact } from "@/lib/region";
import { addMistake, markReviewed, reviewId } from "@/lib/reviewQueue";
import { hintForQuestion, scrambleOrder, shuffleMcqOptions } from "@/lib/questionDisplay";
import { OrderQuestion } from "@/components/OrderQuestion";
import { getMascot, prewarmMascotEmotions } from "@/lib/mascots";
import { playCorrect, playWrong, playLevelUp, speak, stopSpeech, ttsAvailable } from "@/lib/audio";
import { checkAndUnlockAchievements, type Achievement } from "@/lib/achievements";
import { useVoiceMatch, isVoiceAvailable } from "@/lib/voice";
import { Check, GraduationCap, Heart, Lightbulb, Mic, Sparkles, Volume2, X } from "lucide-react";
import { cn, shuffled } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { RouteError } from "@/components/RouteError";
import { KidLoader } from "@/components/KidLoader";

export const Route = createFileRoute("/licao/$subjectId/$lessonId")({
  validateSearch: (search: Record<string, unknown>): { challenge?: string } => {
    const out: { challenge?: string } = {};
    if (typeof search.challenge === "string") out.challenge = search.challenge;
    return out;
  },
  head: ({ params }) => {
    const subject = getSubject(params.subjectId);
    const lesson = getLesson(params.subjectId, params.lessonId);
    const subjectName = subject?.name ?? "Matérias";
    const lessonTitle = lesson?.title ?? "Lição";
    const title = `${lessonTitle} (${subjectName}) — Lição interativa | Kidoz`;
    const description = `Lição interativa de ${subjectName} para o 1.º ciclo: ${lessonTitle}. Perguntas adaptativas, voz e mascotes para aprender a brincar no Kidoz.`;
    const url = `https://kidoz.online/licao/${params.subjectId}/${params.lessonId}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "article" },
        { name: "robots", content: "noindex" },
        {
          property: "og:image",
          content: "https://kidoz.online/og-image.jpg",
        },
        {
          name: "twitter:image",
          content: "https://kidoz.online/og-image.jpg",
        },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: LessonPage,
  errorComponent: RouteError,
});

function LessonPage() {
  const { subjectId, lessonId } = useParams({ from: "/licao/$subjectId/$lessonId" });
  const navigate = useNavigate();
  const fnSubmitChallenge = useServerFn(submitChallengeScore);
  const fnExplainMistake = useServerFn(explainMistake);
  const fnTurmaLesson = useServerFn(getStudentTeacherLesson);
  const search = Route.useSearch();
  const challengeId = search.challenge ?? null;

  // Lições autorais do professor: subjectId "turma" carrega da cloud (com
  // verificação de turma no servidor). Mesmo motor, mesma diversão.
  const isTurma = subjectId === "turma";
  const [turmaLesson, setTurmaLesson] = useState<Lesson | null>(null);
  const [turmaLoading, setTurmaLoading] = useState(isTurma);
  useEffect(() => {
    if (!isTurma) return;
    let alive = true;
    setTurmaLoading(true);
    fnTurmaLesson({ data: { lessonId } })
      .then((r) => {
        if (!alive) return;
        const row = r.lesson;
        setTurmaLesson(
          row
            ? {
                id: row.id,
                title: row.title,
                emoji: row.emoji,
                grade: (row.grade as 1 | 2 | 3 | 4) ?? 1,
                questions: (row.questions ?? []) as Question[],
              }
            : null,
        );
        setTurmaLoading(false);
      })
      .catch(() => {
        if (alive) {
          setTurmaLesson(null);
          setTurmaLoading(false);
        }
      });
    return () => {
      alive = false;
    };
  }, [isTurma, lessonId, fnTurmaLesson]);

  const TURMA_SUBJECT: Subject = {
    id: "turma",
    name: "Turma",
    tagline: "Lições do teu professor",
    emoji: "🎓",
    colorVar: "--primary",
    lessons: [],
  };

  const subject = isTurma ? TURMA_SUBJECT : getSubject(subjectId);
  const baseLesson = isTurma ? turmaLesson : getLesson(subjectId, lessonId);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [hearts, setHearts] = useState(5);
  const [done, setDone] = useState(false);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [newAchievements, setNewAchievements] = useState<Achievement[]>([]);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [bonusXp, setBonusXp] = useState(0);
  const [firstTryRight, setFirstTryRight] = useState(0);
  const [showComboPopup, setShowComboPopup] = useState(false);
  const [aiHint, setAiHint] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  // Dica instantânea local (offline): método/estratégia após o 1.º erro.
  const [localHint, setLocalHint] = useState<string | null>(null);
  // Ronda "Treinar os erros" — prática de recuperação no fim da lição.
  const [missedIdx, setMissedIdx] = useState<number[]>([]);
  const [treino, setTreino] = useState<{
    order: number[]; // índices de lesson.questions, baralhados
    pos: number;
    correct: number;
    wrong: number[]; // posições em `order` que voltaram a falhar
  } | null>(null);
  const [treinoResult, setTreinoResult] = useState<{
    correct: number;
    total: number;
    stillWrongIdx: number[];
  } | null>(null);
  // Exercícios de ordenar: peças baralhadas + escolhas (índices para scrambled).
  const [scrambled, setScrambled] = useState<string[]>([]);
  const [seqPicks, setSeqPicks] = useState<number[]>([]);
  const lastSpokenRef = useRef<string>("");
  const startTimeRef = useRef<number>(Date.now());
  const questionStartRef = useRef<number>(Date.now());
  // Corações que ensinam: em vez de muro a 0 corações, resgate por prática
  // de recuperação (re-respondendo os próprios erros desta lição).
  const [revivePhase, setRevivePhase] = useState(false);
  const [restPhase, setRestPhase] = useState(false);
  // Trava anti-duplo-toque do "Continuar" (ver onNext).
  const nextLockRef = useRef(false);
  const reaction = useMascotReaction({ childName: undefined, speak: false });

  // O teu país no jogo: vocabulário PT-PT reescrito para a região da criança
  // (BR/AO/MZ) em TODAS as perguntas — display, voz, treino e revisão ficam
  // coerentes porque tudo deriva deste único objeto localizado.
  const profileRegion = profile?.region;
  const lesson = useMemo(() => {
    if (!baseLesson) return baseLesson;
    const region = profileRegion ?? detectRegion().code;
    return {
      ...baseLesson,
      // Localiza o vocabulário e BARALHA as opções MCQ (P3 da auditoria) —
      // display, voz, treino e revisão derivam deste único objeto, por isso
      // tudo fica coerente com as opções embaralhadas.
      questions: baseLesson.questions.map((qq) => shuffleMcqOptions(localizeQuestion(qq, region))),
    };
  }, [baseLesson, profileRegion]);

  // "Sabias?" — curiosidade do país, calculada uma vez quando a lição acaba.
  // (useMemo antes dos primeiros returns condicionais — regras dos hooks.)
  const funFact = useMemo(
    () => (done ? regionalFunFact(profileRegion ?? detectRegion().code) : null),
    [done, profileRegion],
  );

  useEffect(() => {
    const p = loadProfile();
    if (!p || !p.name) {
      navigate({ to: "/comecar" });
      return;
    }
    setProfile(p);
    setHearts(p.hearts);
    startTimeRef.current = Date.now();
    // Reacções da mascote (celebrar/triste) prontas antes da 1.ª resposta.
    prewarmMascotEmotions(p.mascot);
  }, [navigate]);

  const inTreino = treino !== null;
  const treinoQ =
    inTreino && treino && lesson ? lesson.questions[treino.order[treino.pos]] : undefined;
  const q = inTreino ? treinoQ : lesson?.questions[qIndex];
  const total = lesson?.questions.length ?? 0;
  const totalActive = inTreino ? (treino?.order.length ?? 0) : total;
  const posActive = inTreino ? (treino?.pos ?? 0) : qIndex;
  const progress = useMemo(
    () => (totalActive === 0 ? 0 : ((posActive + (revealed ? 1 : 0)) / totalActive) * 100),
    [posActive, revealed, totalActive],
  );

  useEffect(() => {
    if (!q || done || hearts === 0) return;
    const text = q.prompt;
    if (lastSpokenRef.current === text) return;
    lastSpokenRef.current = text;
    const t = setTimeout(() => speak(text), 350);
    return () => {
      clearTimeout(t);
      stopSpeech();
    };
  }, [q, done, hearts]);

  // Baralha as peças ao entrar numa pergunta de ordenar (nunca já ordenada).
  useEffect(() => {
    if (q?.kind === "order" && q.sequence) {
      setScrambled(scrambleOrder(q.sequence));
    } else {
      setScrambled([]);
    }
    setSeqPicks([]);
  }, [q]);

  useEffect(() => () => stopSpeech(), []);

  const voiceEnabled = subject?.id === "portugues" && isVoiceAvailable();
  const voice = useVoiceMatch(q?.options ?? []);
  // Auto-select option when voice matches
  useEffect(() => {
    if (voice.matchedIndex !== null && !revealed) {
      setSelected(voice.matchedIndex);
    }
  }, [voice.matchedIndex, revealed]);

  if (!profile) return <KidLoader />;
  if (isTurma && turmaLoading) return <KidLoader compact label="A abrir a lição da turma…" />;
  if (!subject || !lesson || !q) {
    const fallbackMascot = getMascot(profile?.mascot);
    return (
      <main
        id="main-content"
        className="bg-sky-island flex min-h-[100dvh] flex-col items-center justify-center gap-3 p-6 text-center"
      >
        <img
          src={fallbackMascot.image}
          alt=""
          aria-hidden
          className="animate-bounce-soft h-24 w-24 rounded-3xl"
        />
        <h1 className="font-display text-2xl sm:text-3xl">Esta lição fugiu! ✨</h1>
        <p className="max-w-sm text-muted-foreground">
          Não encontrámos esta lição — mas há muitas outras à tua espera na aventura.
        </p>
        <ChunkyButton
          onClick={() => navigate({ to: "/app" })}
          className="mt-2"
          aria-label="Voltar à aventura"
        >
          Voltar à aventura
        </ChunkyButton>
      </main>
    );
  }

  const isOrder = q?.kind === "order" && q.sequence !== undefined;
  const canCheck = !q
    ? false
    : isOrder
      ? seqPicks.length === (q.sequence?.length ?? 0)
      : selected !== null;
  const isCorrect =
    revealed &&
    (isOrder && q?.sequence
      ? seqPicks.map((i) => scrambled[i]).join("\u0000") === q.sequence.join("\u0000")
      : selected === q?.answerIndex);
  const respostaCertaTexto = q
    ? isOrder && q.sequence
      ? q.sequence.join(" → ")
      : (q.options?.[q.answerIndex ?? 0] ?? "")
    : "";

  const startTreino = (idxs: number[]) => {
    if (idxs.length === 0) return;
    const baralhado = shuffled(idxs); // Fisher–Yates justo
    setTreinoResult(null);
    setTreino({ order: baralhado, pos: 0, correct: 0, wrong: [] });
    setDone(false);
    setSelected(null);
    setRevealed(false);
    setWrongAttempts(0);
    setAiHint(null);
    setLocalHint(null);
    setSeqPicks([]);
    setCombo(0);
    lastSpokenRef.current = "";
    questionStartRef.current = Date.now();
    reaction.react("outro");
    haptic("tap");
  };

  const onCheck = () => {
    if (!q || revealed || !canCheck) return;
    // Pergunta verificada → liberta a trava do "Continuar" desta rodada.
    nextLockRef.current = false;
    setRevealed(true);
    const elapsed = (Date.now() - questionStartRef.current) / 1000;
    const right =
      isOrder && q.sequence
        ? seqPicks.map((i) => scrambled[i]).join("\u0000") === q.sequence.join("\u0000")
        : selected === q.answerIndex;
    if (right) {
      setCorrect((c) => c + 1);
      playCorrect();
      const wasFirstTry = wrongAttempts === 0;
      if (wasFirstTry) setFirstTryRight((n) => n + 1);
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      if (nextCombo > maxCombo) setMaxCombo(nextCombo);
      // Bónus: combo (x5 XP por nível ≥3) + velocidade (≤8s = +5)
      let extra = 0;
      if (nextCombo >= 3) extra += (nextCombo - 2) * 5;
      if (wasFirstTry && elapsed <= 8) extra += 5;
      if (extra > 0) setBonusXp((b) => b + extra);
      reaction.react(nextCombo >= 3 ? "comboUp" : "correct");
      speak("Boa! Resposta certa!");
      confetti({
        particleCount: 60 + Math.min(60, nextCombo * 10),
        spread: 70,
        origin: { y: 0.7 },
        colors: ["#ff8c42", "#5db1ff", "#7cd16e", "#ffd166"],
      });
      // Show combo popup for big combos
      if (nextCombo >= 3) {
        setShowComboPopup(true);
      }
      if (inTreino && treino) {
        setTreino({ ...treino, correct: treino.correct + 1 });
        // Acertou na revisão → a pergunta sai da fila de Revisão Mágica.
        markReviewed(reviewId(subject.id, q.prompt), true);
      }
    } else {
      if (inTreino && treino) {
        setTreino({ ...treino, wrong: [...treino.wrong, treino.pos] });
        // Voltou a errar → fica na fila, revê amanhã.
        markReviewed(reviewId(subject.id, q.prompt), false);
      } else {
        // Corações persistidos (G4 da auditoria): gastar coração grava já no
        // perfil — sair da lição a meio já não "devolve" os corações gastos.
        const nh = Math.max(0, hearts - 1);
        setHearts(nh);
        updateProfile({ hearts: nh });
        setMissedIdx((prev) => (prev.includes(qIndex) ? prev : [...prev, qIndex]));
        // Entra na fila da Revisão Mágica (reaparece nos dias seguintes).
        addMistake({
          subjectId: subject.id,
          subjectName: subject.name,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          question: q,
        });
      }
      setCombo(0);
      const attempts = wrongAttempts + 1;
      setWrongAttempts(attempts);
      playWrong();
      reaction.react("wrong");
      // Dica do método, instantânea e offline (1.º erro ou treino).
      setLocalHint(hintForQuestion(q) ?? null);
      speak(
        isOrder && q.sequence
          ? `A ordem certa é: ${q.sequence.join(", ")}.`
          : `Quase! A resposta certa é ${respostaCertaTexto}.`,
      );
      // Após 2 tentativas erradas, busca explicação personalizada da IA.
      if (!inTreino && attempts >= 2 && !aiHint && !aiLoading) {
        setAiLoading(true);
        fnExplainMistake({
          data: {
            question: q.prompt,
            childAnswer: q.options?.[selected ?? -1] ?? "—",
            correctAnswer: respostaCertaTexto,
            subject: subject.id,
            grade: lesson.grade,
          },
        })
          .then((res) => setAiHint(`${res.explanation} ${res.hint}`.trim()))
          .catch(() =>
            setAiHint(`A resposta certa é "${respostaCertaTexto}". Tu consegues à próxima!`),
          )
          .finally(() => setAiLoading(false));
      }
    }
  };

  const onNext = () => {
    // Anti-duplo-toque: a barra de feedback sai com animação e o botão velho
    // pode receber outro toque durante a saída — isso avançava 2 perguntas
    // (ou transbordava o qIndex → "Esta lição fugiu!"). A trava fica ATIVA
    // até à verificação da pergunta seguinte: cliques fantasma nunca passam.
    if (nextLockRef.current) return;
    nextLockRef.current = true;
    if (inTreino && treino) {
      if (treino.pos + 1 >= treino.order.length) {
        // Fim do treino: +1 moeda por acerto e volta à celebração, honesto.
        if (treino.correct > 0) {
          const updated = updateProfile({ coins: profile.coins + treino.correct });
          setProfile(updated);
        }
        setTreinoResult({
          correct: treino.correct,
          total: treino.order.length,
          stillWrongIdx: treino.wrong.map((p) => treino.order[p]),
        });
        setTreino(null);
        setDone(true);
        playLevelUp();
        reaction.react("outro");
        confetti({ particleCount: 140, spread: 95, origin: { y: 0.6 } });
      } else {
        setTreino({ ...treino, pos: treino.pos + 1 });
        setSelected(null);
        setRevealed(false);
        setWrongAttempts(0);
        setAiHint(null);
        setLocalHint(null);
        questionStartRef.current = Date.now();
      }
      return;
    }
    if (qIndex + 1 >= total) {
      const finalCorrect = correct + (isCorrect ? 1 : 0);
      const durationSeconds = Math.round((Date.now() - startTimeRef.current) / 1000);
      const updated = completeLesson({
        lessonId: lesson.id,
        subjectId: subject.id,
        grade: lesson.grade,
        correct: finalCorrect,
        total,
        durationSeconds,
      });
      // Aplica bónus de combos/velocidade por cima do XP base.
      const withBonus = bonusXp > 0 ? updateProfile({ xp: updated.xp + bonusXp }) : updated;
      const xpDelta = withBonus.xp - profile.xp;
      const coinsDelta = withBonus.coins - profile.coins;
      setXpEarned(xpDelta);
      setCoinsEarned(coinsDelta);
      setProfile(withBonus);
      setDone(true);
      playLevelUp();
      reaction.react("outro");
      confetti({ particleCount: 200, spread: 110, origin: { y: 0.6 } });
      if (challengeId) {
        const score = total > 0 ? Math.round((finalCorrect / total) * 100) : 0;
        void fnSubmitChallenge({ data: { challengeId, score } }).catch((e) =>
          console.error("submitChallengeScore", e),
        );
      }
      void checkAndUnlockAchievements({ wasPerfect: finalCorrect === total }).then((unlocked) => {
        if (unlocked.length > 0) {
          setNewAchievements(unlocked);
          setProfile(loadProfile());
          confetti({
            particleCount: 120,
            spread: 90,
            origin: { y: 0.4 },
            colors: ["#ffd166", "#ff8c42", "#5db1ff"],
          });
        }
      });
    } else {
      setQIndex((i) => i + 1);
      setSelected(null);
      setRevealed(false);
      setWrongAttempts(0);
      setAiHint(null);
      setLocalHint(null);
      questionStartRef.current = Date.now();
    }
  };

  if (done) {
    const finalCorrect = correct;
    const isPerfect = finalCorrect === total;
    const durationSeconds = Math.round((Date.now() - startTimeRef.current) / 1000);
    return (
      <LessonCompleteScreen
        mascotId={profile.mascot}
        lessonTitle={lesson.title}
        correct={finalCorrect}
        total={total}
        xpEarned={xpEarned}
        coinsEarned={coinsEarned}
        newAchievements={newAchievements}
        isPerfect={isPerfect}
        durationSeconds={durationSeconds}
        bonusXp={bonusXp}
        maxCombo={maxCombo}
        shareInfo={{ subjectId: subjectId, lessonId: lessonId }}
        missedCount={treinoResult ? treinoResult.stillWrongIdx.length : missedIdx.length}
        onTrainErrors={
          (treinoResult ? treinoResult.stillWrongIdx.length : missedIdx.length) > 0
            ? () => startTreino(treinoResult ? treinoResult.stillWrongIdx : missedIdx)
            : undefined
        }
        reviewResult={treinoResult}
        funFact={funFact}
        onContinue={() => navigate({ to: "/app" })}
        onRetry={() => window.location.reload()}
        nextLesson={null}
      />
    );
  }

  const missedQuestions = revivePhase
    ? missedIdx
        .map((i) => lesson?.questions[i])
        .filter(
          (x): x is Question =>
            !!x && Array.isArray(x.options) && typeof x.answerIndex === "number",
        )
    : [];

  if (revivePhase && !restPhase && missedQuestions.length > 0) {
    // Corações que ensinam: a criança recupera corações praticando os
    // próprios erros (retrieval practice — a técnica com melhor evidência).
    return (
      <HeartRevive
        questions={missedQuestions}
        mascotId={profile.mascot}
        equippedItemId={profile.equippedItem}
        onDone={(gained) => {
          if (gained > 0) {
            setHearts(gained);
            updateProfile({ hearts: gained });
            setRevivePhase(false);
            // A pergunta onde parou volta a ser apresentada, fresca.
            setSelected(null);
            setRevealed(false);
            setWrongAttempts(0);
            setLocalHint(null);
            questionStartRef.current = Date.now();
          } else {
            // 2 voltas sem acerto → hora de descansar (sem beco sem saída
            // silencioso: botões claros de Voltar / Tentar outra vez).
            setRestPhase(true);
          }
        }}
      />
    );
  }

  if (restPhase || revivePhase) {
    return (
      <main className="bg-paper flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
        <Mascot id={profile.mascot} size="lg" equippedItemId={profile.equippedItem} />
        <h1 className="mt-4 font-display text-4xl">Descansa um pouco 💛</h1>
        <p className="mt-2 text-muted-foreground">
          Os corações repostam-se. Quando voltares, tu consegues!
        </p>
        <div className="mt-6 flex w-full max-w-[24rem] flex-col gap-3 sm:flex-row">
          <Link to="/app" className="flex-1">
            <ChunkyButton tone="ghost" className="w-full">
              Voltar
            </ChunkyButton>
          </Link>
          <ChunkyButton onClick={() => window.location.reload()} className="flex-1">
            Tentar outra vez
          </ChunkyButton>
        </div>
      </main>
    );
  }

  return (
    <LessonScene subject={subject.id}>
      <main
        className="flex min-h-[100dvh] flex-col pb-32"
        style={{ paddingBottom: "calc(8rem + env(safe-area-inset-bottom))" }}
      >
        <header
          className="sticky top-0 z-20 bg-background/80 backdrop-blur"
          style={{ paddingTop: "env(safe-area-inset-top)" }}
        >
          <div className="mx-auto flex max-w-[48rem] items-center gap-3 px-4 py-3">
            <Link to="/app" aria-label="Sair" className="rounded-full p-2 hover:bg-muted">
              <X className="h-6 w-6 text-muted-foreground" />
            </Link>
            <div className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full rounded-full bg-success"
                animate={{ width: `${progress}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 18 }}
              />
            </div>
            <ComboTracker combo={combo} variant="inline" />
            {inTreino ? (
              <div className="flex items-center gap-1 font-display text-primary">
                <GraduationCap className="h-5 w-5" />
                <span className="text-xs font-bold">Treino</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 font-display text-destructive">
                <motion.span
                  key={hearts}
                  initial={{ scale: 1.6, rotate: -18, opacity: 0.4 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 520, damping: 17 }}
                  className="inline-flex"
                >
                  <Heart className="h-5 w-5 fill-current" />
                </motion.span>
                <motion.span
                  key={`h-${hearts}`}
                  initial={{ scale: 1.45 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 520, damping: 17 }}
                  className="inline-block font-semibold tabular-nums"
                >
                  {hearts}
                </motion.span>
              </div>
            )}
            <SoundToggle />
          </div>
        </header>

        {/* Combo popup overlay */}
        <ComboPopup combo={combo} show={showComboPopup} onDone={() => setShowComboPopup(false)} />

        <div className="mx-auto flex w-full max-w-[48rem] flex-1 flex-col justify-center px-4 pt-4 sm:pt-6 md:pt-0">
          <motion.div
            key={qIndex}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="mb-5 flex items-end gap-3">
              <MascotExpression
                mascotId={profile.mascot}
                size="md"
                mood={reaction.mood}
                equippedItemId={profile.equippedItem}
              />
              <div className="card-chunky relative flex-1 rounded-3xl rounded-bl-none border border-border bg-card px-4 py-3 sm:px-5 sm:py-4">
                <p className="pr-8 font-display text-base leading-snug sm:text-lg">{q.prompt}</p>
                {ttsAvailable() && (
                  <button
                    type="button"
                    onClick={() => speak(q.prompt)}
                    aria-label="Ouvir pergunta"
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground active:scale-90"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {(localHint || aiLoading || aiHint) && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 flex flex-col gap-2"
              >
                {localHint && (
                  <div className="flex items-start gap-2 rounded-2xl border-2 border-primary/40 bg-primary/10 px-3 py-2 text-sm">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <p className="leading-snug">
                      <span className="font-display font-bold">Dica: </span>
                      {localHint}
                    </p>
                  </div>
                )}
                {(aiLoading || aiHint) && (
                  <div className="flex items-start gap-2 rounded-2xl border-2 border-primary/40 bg-primary/10 px-3 py-2 text-sm">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <p className="leading-snug">
                      {aiLoading ? "A pensar numa explicação fácil…" : aiHint}
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {q.kind === "order" && q.sequence ? (
              <OrderQuestion
                sequence={q.sequence}
                scrambled={scrambled}
                picks={seqPicks}
                revealed={revealed}
                isCorrect={isCorrect}
                onPick={(idx) => setSeqPicks((p) => [...p, idx])}
                onUnpick={(pos) => setSeqPicks((p) => p.filter((_, i) => i !== pos))}
              />
            ) : (
              <>
                {q.kind === "count" && q.visual && <CountGrid visual={q.visual} />}
                <div
                  className={cn(
                    "grid gap-2.5 sm:gap-3",
                    q.kind === "truefalse" ? "grid-cols-2" : "sm:grid-cols-2",
                  )}
                >
                  {(q.options ?? []).map((opt, i) => {
                    const isTF = q.kind === "truefalse";
                    const isSel = selected === i;
                    const showCorrect = revealed && i === q.answerIndex;
                    const showWrong = revealed && isSel && i !== q.answerIndex;
                    return (
                      <motion.button
                        key={`${posActive}-${i}`}
                        whileTap={{ scale: revealed ? 1 : 0.96 }}
                        disabled={revealed}
                        role="radio"
                        aria-checked={isSel}
                        aria-pressed={isSel}
                        onClick={() => {
                          setSelected(i);
                          speak(opt, { rate: 1 });
                          haptic("tap");
                        }}
                        initial={{ opacity: 0, y: 18, scale: 0.95 }}
                        animate={
                          showWrong
                            ? { opacity: 1, y: 0, scale: 1, x: [0, -9, 9, -6, 6, 0] }
                            : showCorrect
                              ? { opacity: 1, y: 0, scale: [1, 1.07, 1], x: 0 }
                              : { opacity: 1, y: 0, scale: 1, x: 0 }
                        }
                        transition={
                          showWrong
                            ? { duration: 0.5, ease: "easeOut", x: { duration: 0.45 } }
                            : showCorrect
                              ? {
                                  duration: 0.4,
                                  scale: { type: "spring", stiffness: 340, damping: 13 },
                                }
                              : {
                                  delay: 0.06 + i * 0.055,
                                  type: "spring",
                                  stiffness: 300,
                                  damping: 24,
                                }
                        }
                        className={cn(
                          "card-chunky flex min-h-[60px] items-center rounded-2xl border-2 border-border bg-card px-4 py-4 text-left font-display text-base transition-all sm:text-lg",
                          isTF && "min-h-[88px] justify-center text-center sm:text-xl",
                          isSel && !revealed && "border-primary ring-4 ring-primary/25",
                          showCorrect &&
                            "border-success bg-success/15 text-success shadow-[0_0_18px_2px_rgba(124,209,110,0.4)]",
                          showWrong && "border-destructive bg-destructive/10 text-destructive",
                        )}
                      >
                        <motion.span
                          initial={false}
                          animate={
                            isSel && !revealed
                              ? { scale: 1.12, rotate: [0, -7, 0] }
                              : { scale: 1, rotate: 0 }
                          }
                          transition={{ type: "spring", stiffness: 420, damping: 14 }}
                          className={cn(
                            "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-sm",
                            isTF ? "mr-0 text-xl" : "mr-3",
                          )}
                        >
                          {isTF ? (i === 0 ? "✅" : "❌") : String.fromCharCode(65 + i)}
                        </motion.span>
                        <span className="flex-1">{opt}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </>
            )}

            {revealed && q.explanation && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 flex items-start gap-2 rounded-2xl border-2 border-accent/40 bg-accent/15 px-3 py-2.5 text-sm"
              >
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent-foreground" />
                <p className="leading-snug">
                  <span className="font-display font-bold">Sabias? </span>
                  {q.explanation}
                </p>
              </motion.div>
            )}
          </motion.div>
        </div>

        <AnimatePresence>
          {revealed && (
            <motion.div
              key={`fb-${qIndex}-${inTreino ? treino.pos : "main"}`}
              initial={{ y: 120 }}
              animate={{ y: 0 }}
              // Saída determinística e inclicável: o spring podia demorar a
              // assentar (rAF lento/tab de fundo) e o botão velho ficava ativo
              // por cima da pergunta seguinte.
              exit={{
                y: 120,
                pointerEvents: "none",
                transition: { duration: 0.18, ease: "easeIn" },
              }}
              transition={{ type: "spring", stiffness: 200, damping: 22 }}
              className={cn(
                "fixed inset-x-0 bottom-0 z-30 border-t-4",
                isCorrect ? "border-success bg-success/15" : "border-destructive bg-destructive/10",
              )}
              style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
              role="status"
              aria-live="assertive"
            >
              <div className="mx-auto flex max-w-[48rem] flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:py-5">
                <div className="flex items-center gap-3">
                  <motion.span
                    key={isCorrect ? "ok" : "no"}
                    initial={{ scale: 0.3, rotate: -35, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 460, damping: 15 }}
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                      isCorrect
                        ? "bg-success text-success-foreground"
                        : "bg-destructive text-destructive-foreground",
                    )}
                  >
                    {isCorrect ? (
                      <Check className="h-6 w-6" strokeWidth={3} />
                    ) : (
                      <X className="h-6 w-6" strokeWidth={3} />
                    )}
                  </motion.span>
                  <div>
                    <p
                      className={cn(
                        "font-display text-lg sm:text-xl",
                        isCorrect ? "text-success" : "text-destructive",
                      )}
                    >
                      {isCorrect ? "Excelente!" : "Quase!"}
                    </p>
                    {!isCorrect && (
                      <p className="text-sm text-muted-foreground">
                        Resposta certa: <strong>{respostaCertaTexto}</strong>
                      </p>
                    )}
                  </div>
                </div>
                <ChunkyButton
                  tone={isCorrect ? "success" : "danger"}
                  onClick={() => (hearts === 0 ? setRevivePhase(true) : onNext())}
                  className="w-full sm:w-auto"
                >
                  {hearts === 0 ? "Ganhar corações 💪" : "Continuar →"}
                </ChunkyButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!revealed && (
          <div
            className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 backdrop-blur"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="mx-auto flex max-w-[48rem] items-center gap-2 px-4 py-3 sm:py-4">
              {voiceEnabled && (
                <button
                  type="button"
                  onClick={voice.listening ? voice.stop : voice.start}
                  aria-label={voice.listening ? "A ouvir" : "Responder por voz"}
                  className={cn(
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 transition-all active:scale-95",
                    voice.listening
                      ? "animate-pulse border-destructive bg-destructive/15 text-destructive"
                      : "border-border bg-card text-primary hover:border-primary",
                  )}
                >
                  <Mic className="h-6 w-6" strokeWidth={2.5} />
                </button>
              )}
              {voiceEnabled && voice.error && (
                <p className="hidden text-xs text-muted-foreground sm:inline">{voice.error}</p>
              )}
              <ChunkyButton
                onClick={onCheck}
                disabled={!canCheck}
                className={cn("ml-auto w-full sm:w-auto", canCheck && "cta-glow")}
              >
                Verificar
              </ChunkyButton>
            </div>
          </div>
        )}
      </main>
    </LessonScene>
  );
}

// ─── Grelha visual de contagem (groups grupos de perGroup) ───
function CountGrid({ visual }: { visual: { emoji: string; groups: number; perGroup: number } }) {
  return (
    <div className="mb-4 flex flex-col items-center gap-2 rounded-3xl border-2 border-border bg-card/70 p-4">
      {Array.from({ length: Math.max(1, visual.groups) }, (_, g) => (
        <div key={g} className="flex flex-wrap justify-center gap-1.5" aria-hidden>
          {Array.from({ length: Math.max(1, visual.perGroup) }, (_, k) => (
            <span key={k} className="text-3xl sm:text-4xl">
              {visual.emoji}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
