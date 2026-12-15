import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Gamepad2,
  HelpCircle,
  Lock,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  BADGE_DEFINITIONS,
  computeLevel,
  IMPULSE_ITEMS,
  SPIN_CHALLENGES,
  TRIVIA_QUESTIONS,
} from '../constants/defaults';
import { BadgeId, GamificationState } from '../types/expense';
import { getTodayISO } from '../utils/formatters';

interface GamesPageProps {
  gamification: GamificationState;
  onSpinWheel: (challengeTitle: string, rewardXp: number) => void;
  onCompleteDailyChallenge: () => void;
  onTriviaComplete: (score: number, earnedXp: number) => void;
  onArcadeComplete: (score: number, earnedXp: number) => void;
}

const BADGE_ICON_MAP: Record<BadgeId, React.ComponentType<{ className?: string }>> = {
  first_step: Sparkles,
  streak_3: Flame,
  streak_7: Crown,
  budget_guardian: ShieldCheck,
  goal_getter: Target,
  bill_splitter: Users,
  quiz_whiz: HelpCircle,
  spin_champion: RotateCw,
};

/**
 * Games, Daily Streaks & Collectible Badges Arena.
 * Includes:
 * 1. Streak & Level Hero banner
 * 2. 8 Collectible Badges
 * 3. Daily Spin & Save Wheel
 * 4. Need vs Want 30-second Reflex Arcade
 * 5. Campus Money Trivia Quiz
 */
export const GamesPage: React.FC<GamesPageProps> = ({
  gamification,
  onSpinWheel,
  onCompleteDailyChallenge,
  onTriviaComplete,
  onArcadeComplete,
}) => {
  const [activeGame, setActiveGame] = useState<'wheel' | 'arcade' | 'trivia'>('wheel');
  const levelInfo = computeLevel(gamification.xp);
  const todayISO = getTodayISO();

  // --- Wheel state ---
  const [wheelRotation, setWheelRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);

  const hasSpunToday = gamification.dailyChallenge?.date === todayISO;

  const handleSpin = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    const sliceAngle = 360 / SPIN_CHALLENGES.length;
    const chosenIndex = Math.floor(Math.random() * SPIN_CHALLENGES.length);
    const extraSpins = 4 * 360;
    // Align chosen slice with top pointer (0 deg)
    const targetAngle =
      wheelRotation + extraSpins + (360 - (chosenIndex * sliceAngle + sliceAngle / 2)) - (wheelRotation % 360);
    setWheelRotation(targetAngle);

    setTimeout(() => {
      setIsSpinning(false);
      const picked = SPIN_CHALLENGES[chosenIndex];
      onSpinWheel(picked.title, picked.rewardXp);
    }, 2400);
  };

  // --- Need vs Want Arcade state ---
  const [arcadeRunning, setArcadeRunning] = useState(false);
  const [arcadeTimeLeft, setArcadeTimeLeft] = useState(25);
  const [arcadeIndex, setArcadeIndex] = useState(0);
  const [arcadeScore, setArcadeScore] = useState(0);
  const [arcadeCombo, setArcadeCombo] = useState(0);
  const [arcadeFeedback, setArcadeFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [arcadeResult, setArcadeResult] = useState<{ score: number; xp: number } | null>(null);
  const [shuffledItems, setShuffledItems] = useState(() => [...IMPULSE_ITEMS]);

  useEffect(() => {
    if (!arcadeRunning) return;
    if (arcadeTimeLeft <= 0) {
      setArcadeRunning(false);
      const earnedXp = Math.max(15, arcadeScore * 5);
      setArcadeResult({ score: arcadeScore, xp: earnedXp });
      onArcadeComplete(arcadeScore, earnedXp);
      return;
    }
    const timer = setTimeout(() => setArcadeTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [arcadeRunning, arcadeTimeLeft, arcadeScore, onArcadeComplete]);

  const startArcade = () => {
    const shuffled = [...IMPULSE_ITEMS].sort(() => Math.random() - 0.5);
    setShuffledItems(shuffled);
    setArcadeIndex(0);
    setArcadeScore(0);
    setArcadeCombo(0);
    setArcadeTimeLeft(25);
    setArcadeResult(null);
    setArcadeFeedback(null);
    setArcadeRunning(true);
  };

  const handleArcadeChoice = (choice: 'need' | 'want') => {
    if (!arcadeRunning) return;
    const current = shuffledItems[arcadeIndex % shuffledItems.length];
    const isCorrect = current.kind === choice;
    if (isCorrect) {
      const nextCombo = arcadeCombo + 1;
      setArcadeCombo(nextCombo);
      setArcadeScore((s) => s + 1 + (nextCombo >= 3 ? 1 : 0));
      setArcadeFeedback('correct');
    } else {
      setArcadeCombo(0);
      setArcadeFeedback('wrong');
    }
    setTimeout(() => setArcadeFeedback(null), 220);
    setArcadeIndex((i) => i + 1);
  };

  // --- Budget Trivia state ---
  const [triviaIndex, setTriviaIndex] = useState(0);
  const [triviaSelected, setTriviaSelected] = useState<number | null>(null);
  const [triviaScore, setTriviaScore] = useState(0);
  const [triviaFinished, setTriviaFinished] = useState(false);

  const currentQuestion = TRIVIA_QUESTIONS[triviaIndex];

  const handleSelectOption = (idx: number) => {
    if (triviaSelected !== null) return;
    setTriviaSelected(idx);
    if (idx === currentQuestion.correctIndex) {
      setTriviaScore((s) => s + 1);
    }
  };

  const handleNextQuestion = () => {
    if (triviaIndex + 1 < TRIVIA_QUESTIONS.length) {
      setTriviaIndex((i) => i + 1);
      setTriviaSelected(null);
    } else {
      setTriviaFinished(true);
      const earnedXp = Math.max(15, triviaScore * 15);
      onTriviaComplete(triviaScore, earnedXp);
    }
  };

  const restartTrivia = () => {
    setTriviaIndex(0);
    setTriviaSelected(null);
    setTriviaScore(0);
    setTriviaFinished(false);
  };

  return (
    <div className="space-y-6">
      {/* Streak & Level Hero Banner */}
      <div className="rounded-[28px] bg-gradient-to-br from-[#6D28D9] via-[#8B5CF6] to-[#EC4899] p-5 sm:p-6 text-white shadow-lg shadow-violet-500/15">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
              <Flame className="w-8 h-8 text-amber-300" />
            </div>
            <div>
              <p className="text-xs font-semibold text-purple-100">
                Daily Expense Streak
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums">
                  {gamification.currentStreak}
                </span>
                <span className="text-sm font-semibold text-purple-100">
                  {gamification.currentStreak === 1 ? 'day' : 'days'} in a row
                </span>
              </div>
              <p className="text-xs text-purple-100/90 mt-0.5 tabular-nums">
                Best streak: {gamification.longestStreak} days · {gamification.unlockedBadges.length}/{BADGE_DEFINITIONS.length} badges
              </p>
            </div>
          </div>

          <div className="bg-slate-950/35 backdrop-blur-md rounded-2xl px-4 py-3 min-w-[200px] flex-1 sm:flex-initial">
            <div className="flex items-center justify-between gap-3 text-xs font-semibold mb-1.5">
              <span>
                Lv.{levelInfo.level} · {levelInfo.title}
              </span>
              <span className="tabular-nums text-amber-300">{gamification.xp} XP</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all duration-300"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-purple-100 mt-1 tabular-nums">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to next level
            </p>
          </div>
        </div>
      </div>

      {/* Mini-Games Section */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Money Arcade &amp; Daily Quests
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Play quick games to earn XP and unlock student badges
              </p>
            </div>
          </div>

          {/* Segmented Game Selector */}
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 w-full sm:w-auto">
            {[
              { id: 'wheel', label: 'Spin Wheel' },
              { id: 'arcade', label: 'Need vs Want' },
              { id: 'trivia', label: 'Money Quiz' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveGame(tab.id as 'wheel' | 'arcade' | 'trivia')}
                className={`flex-1 sm:flex-initial min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  activeGame === tab.id
                    ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Game 1: Daily Spin & Save Wheel */}
        {activeGame === 'wheel' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center pt-2">
            <div className="flex flex-col items-center">
              <div className="relative w-64 h-64 sm:w-72 sm:h-72">
                {/* Top Pointer */}
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-slate-900 dark:border-t-white drop-shadow" />

                {/* SVG Wheel */}
                <svg
                  viewBox="0 0 200 200"
                  className="w-full h-full drop-shadow-md"
                  style={{
                    transform: `rotate(${wheelRotation}deg)`,
                    transition: 'transform 2.4s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  {SPIN_CHALLENGES.map((slice, idx) => {
                    const count = SPIN_CHALLENGES.length;
                    const angle = (2 * Math.PI) / count;
                    const startAngle = idx * angle - Math.PI / 2;
                    const endAngle = startAngle + angle;
                    const x1 = 100 + 95 * Math.cos(startAngle);
                    const y1 = 100 + 95 * Math.sin(startAngle);
                    const x2 = 100 + 95 * Math.cos(endAngle);
                    const y2 = 100 + 95 * Math.sin(endAngle);
                    const midAngle = startAngle + angle / 2;
                    const tx = 100 + 60 * Math.cos(midAngle);
                    const ty = 100 + 60 * Math.sin(midAngle);

                    return (
                      <g key={slice.title}>
                        <path
                          d={`M100,100 L${x1},${y1} A95,95 0 0,1 ${x2},${y2} Z`}
                          fill={slice.color}
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                        />
                        <text
                          x={tx}
                          y={ty}
                          fill="#FFFFFF"
                          fontSize="11"
                          fontWeight="700"
                          textAnchor="middle"
                          dominantBaseline="middle"
                        >
                          +{slice.rewardXp}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx="100" cy="100" r="20" fill="#0F172A" stroke="#FFFFFF" strokeWidth="3" />
                  <text
                    x="100"
                    y="101"
                    fill="#FFFFFF"
                    fontSize="9"
                    fontWeight="700"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    SPIN
                  </text>
                </svg>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl bg-[#F8F7FC] dark:bg-slate-800/60 border border-purple-100 dark:border-slate-700 p-5 space-y-3">
                <p className="text-xs font-semibold text-violet-600 dark:text-violet-400">
                  Today&apos;s Spin Challenge
                </p>

                {hasSpunToday && gamification.dailyChallenge ? (
                  <>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {gamification.dailyChallenge.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Reward: +{gamification.dailyChallenge.rewardXp} XP
                    </p>
                    {gamification.dailyChallenge.completed ? (
                      <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400 pt-1">
                        <CheckCircle2 className="w-5 h-5" />
                        <span>Completed today! Come back tomorrow.</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={onCompleteDailyChallenge}
                        className="w-full min-h-[46px] rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Mark Challenge Done (+{gamification.dailyChallenge.rewardXp} XP)
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      Spin to get today&apos;s saving mission
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Complete a quick student finance challenge to boost your XP and unlock the Spin Champion badge.
                    </p>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={isSpinning}
                onClick={handleSpin}
                className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] hover:opacity-95 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-violet-500/20 transition-all"
              >
                <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
                {isSpinning
                  ? 'Spinning...'
                  : hasSpunToday
                  ? 'Spin Again for Fun'
                  : 'Spin the Daily Wheel'}
              </button>
            </div>
          </div>
        )}

        {/* Game 2: Need vs Want 25-Second Reflex Arcade */}
        {activeGame === 'arcade' && (
          <div className="rounded-2xl bg-[#F8F7FC] dark:bg-slate-800/50 border border-purple-100 dark:border-slate-700 p-5 sm:p-6">
            {!arcadeRunning ? (
              <div className="text-center max-w-md mx-auto py-4 space-y-4">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 text-white flex items-center justify-center shadow-md">
                  <Zap className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Need vs Want Speed Sort
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    You have 25 seconds to classify student expenses as essential <strong>Needs</strong> or impulse <strong>Wants</strong>. Build a 3+ streak for bonus points!
                  </p>
                </div>

                {arcadeResult && (
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      Score: {arcadeResult.score} · Earned +{arcadeResult.xp} XP!
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      Personal best: {gamification.arcadeHighScore}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={startArcade}
                  className="w-full sm:w-auto min-h-[48px] px-8 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-95 text-white text-sm font-bold shadow-md transition-all"
                >
                  {arcadeResult ? 'Play Again' : 'Start 25s Challenge'}
                </button>
              </div>
            ) : (
              <div className="max-w-md mx-auto space-y-5">
                <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                  <span className="text-violet-700 dark:text-violet-300">
                    Score: {arcadeScore} {arcadeCombo >= 2 ? `(${arcadeCombo}x combo!)` : ''}
                  </span>
                  <span
                    className={
                      arcadeTimeLeft <= 5
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-600 dark:text-slate-300'
                    }
                  >
                    {arcadeTimeLeft}s left
                  </span>
                </div>

                <div
                  className={`rounded-2xl bg-white dark:bg-slate-900 border-2 p-6 text-center transition-colors ${
                    arcadeFeedback === 'correct'
                      ? 'border-emerald-500'
                      : arcadeFeedback === 'wrong'
                      ? 'border-rose-500'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-medium text-slate-400 mb-1">
                    Is this a Need or a Want?
                  </p>
                  <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {shuffledItems[arcadeIndex % shuffledItems.length].name}
                  </p>
                  <p className="text-base font-bold tabular-nums text-violet-600 dark:text-violet-400 mt-1">
                    {shuffledItems[arcadeIndex % shuffledItems.length].priceLabel}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleArcadeChoice('need')}
                    className="min-h-[52px] rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] text-white text-sm font-bold shadow-sm transition-all"
                  >
                    Essential Need
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArcadeChoice('want')}
                    className="min-h-[52px] rounded-2xl bg-orange-500 hover:bg-orange-600 active:scale-[0.98] text-white text-sm font-bold shadow-sm transition-all"
                  >
                    Impulse Want
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Game 3: Campus Money Trivia Quiz */}
        {activeGame === 'trivia' && (
          <div className="rounded-2xl bg-[#F8F7FC] dark:bg-slate-800/50 border border-purple-100 dark:border-slate-700 p-5 sm:p-6">
            {triviaFinished ? (
              <div className="text-center max-w-md mx-auto py-4 space-y-4">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md">
                  <Trophy className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    You scored {triviaScore} / {TRIVIA_QUESTIONS.length}!
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    Earned +{Math.max(15, triviaScore * 15)} XP · High score: {gamification.quizHighScore}/{TRIVIA_QUESTIONS.length}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={restartTrivia}
                  className="min-h-[46px] px-6 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold"
                >
                  Play Quiz Again
                </button>
              </div>
            ) : (
              <div className="max-w-xl mx-auto space-y-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    Question {triviaIndex + 1} of {TRIVIA_QUESTIONS.length}
                  </span>
                  <span>Score: {triviaScore}</span>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {currentQuestion.question}
                </h3>

                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isPicked = triviaSelected === idx;
                    const isCorrect = idx === currentQuestion.correctIndex;
                    let style =
                      'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-violet-400';

                    if (triviaSelected !== null) {
                      if (isCorrect) {
                        style =
                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                      } else if (isPicked) {
                        style =
                          'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200';
                      } else {
                        style =
                          'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={triviaSelected !== null}
                        onClick={() => handleSelectOption(idx)}
                        className={`w-full min-h-[46px] text-left px-4 py-3 rounded-xl border text-sm font-medium transition-all ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {triviaSelected !== null && (
                  <div className="pt-2 space-y-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                      {currentQuestion.explanation}
                    </p>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="w-full min-h-[46px] rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold"
                    >
                      {triviaIndex + 1 < TRIVIA_QUESTIONS.length
                        ? 'Next Question'
                        : 'Finish Quiz & Claim XP'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Collectible Badges Grid */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Streak &amp; Achievement Badges
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Unlocked {gamification.unlockedBadges.length} of {BADGE_DEFINITIONS.length} badges
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = gamification.unlockedBadges.includes(badge.id);
            const Icon = BADGE_ICON_MAP[badge.id];
            return (
              <div
                key={badge.id}
                className={`rounded-2xl p-4 border transition-all ${
                  unlocked
                    ? 'bg-[#F8F7FC] dark:bg-slate-800/80 border-purple-200 dark:border-violet-900/60'
                    : 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm"
                    style={{
                      backgroundColor: unlocked ? badge.color : '#94A3B8',
                    }}
                  >
                    {unlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <span className="text-[11px] font-bold tabular-nums text-violet-600 dark:text-violet-400">
                    +{badge.xpReward} XP
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {badge.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {badge.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
