import { useState } from "react";
import {
  Sparkles,
  Compass,
  Lightbulb,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  Trophy,
  Loader2,
} from "lucide-react";

interface Props {
  places: any[];
  onSelect: (place: any) => void;
}

interface Quest {
  challengeId: string;
  category: string;
  difficulty: string;
  clue: string;
  hints: string[];
  researchStatus?: string;
  sources: { title: string; url: string }[];
}

export default function AdventureMenu({}: Props) {
  const [quest, setQuest] = useState<Quest | null>(null);
  const [answer, setAnswer] = useState("");
  const [hintIndex, setHintIndex] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generateQuest() {
    setLoading(true);
    setError("");
    setQuest(null);
    setResult(null);
    setAnswer("");
    setHintIndex(0);

    try {
      const response = await fetch("/api/adventure/quest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: "Darjeeling, West Bengal, India",
          difficulty: "easy",
          category: "heritage",
        }),
      });

      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Quest generation failed");

      setQuest(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function submitAnswer() {
    if (!quest || !answer.trim()) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/adventure/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId: quest.challengeId,
          answer,
        }),
      });

      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Answer validation failed");

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check answer");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="pb-10">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#c6e5a9]/10">
          <Compass size={25} className="text-[#c6e5a9]" />
        </div>
        <div>
          <p className="text-[10px] tracking-[.2em] text-[#91a096]">
            DARJEELING EXPLORER
          </p>
          <h1 className="text-2xl font-semibold">Treasure Finder</h1>
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-[#91a096]">
        Every landmark has a story. Decode clues, discover hidden places and
        explore the hills one mystery at a time.
      </p>

      {!quest && (
        <div className="mt-8 rounded-3xl border border-[#c6e5a9]/15 bg-gradient-to-br from-[#26382d] to-[#17221c] p-6">
          <Sparkles size={30} className="text-[#c6e5a9]" />
          <h2 className="mt-5 text-2xl font-semibold">
            Your next discovery awaits.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#b5c3b8]">
            Get an AI-generated riddle based on a real Darjeeling landmark. Use
            clues and hints to uncover its identity.
          </p>

          <button
            onClick={generateQuest}
            disabled={loading}
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#c6e5a9] py-4 font-semibold text-[#142017] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Sparkles size={18} />
            )}
            {loading ? "Researching a mystery..." : "Start treasure hunt"}
          </button>
        </div>
      )}

      {loading && quest && (
        <p className="mt-5 flex items-center gap-2 text-sm text-[#c6e5a9]">
          <Loader2 size={16} className="animate-spin" /> Checking your answer...
        </p>
      )}

      {quest && (
        <div className="mt-7 space-y-5">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#c6e5a9]/10 px-3 py-1.5 text-xs text-[#c6e5a9]">
              {quest.category} · {quest.difficulty}
            </span>
            <span className="text-xs text-[#91a096]">Mystery challenge</span>
          </div>

          <div className="rounded-3xl border border-white/5 bg-[#1b2520] p-6">
            <div className="flex items-center gap-2 text-[#c6e5a9]">
              <Sparkles size={18} />
              <span className="text-xs font-semibold tracking-widest">
                THE CLUE
              </span>
            </div>

            <h2 className="mt-5 text-xl font-semibold leading-relaxed">
              {quest.clue}
            </h2>

            <div className="mt-7 border-t border-white/10 pt-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Lightbulb size={17} className="text-[#c6e5a9]" />
                  Progressive hints
                </span>
                <span className="text-xs text-[#91a096]">
                  {hintIndex}/3 revealed
                </span>
              </div>

              {quest.hints.slice(0, hintIndex).map((hint, index) => (
                <div
                  key={index}
                  className="mt-3 rounded-xl bg-[#101714] p-3 text-sm text-[#c3cec5]"
                >
                  <span className="mr-2 text-[#c6e5a9]">{index + 1}.</span>
                  {hint}
                </div>
              ))}

              {hintIndex < quest.hints.length && (
                <button
                  onClick={() => setHintIndex((value) => value + 1)}
                  className="mt-4 flex items-center gap-2 text-sm text-[#c6e5a9]"
                >
                  <Lightbulb size={16} /> Reveal next hint
                </button>
              )}
            </div>
          </div>

          {!result && (
            <div className="rounded-2xl border border-white/5 bg-[#1b2520] p-5">
              <label className="text-sm font-medium">Have you solved it?</label>
              <input
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && submitAnswer()}
                placeholder="Enter the landmark name..."
                className="mt-3 w-full rounded-xl border border-white/10 bg-[#101714] px-4 py-3 text-sm outline-none focus:border-[#c6e5a9]"
              />
              <button
                onClick={submitAnswer}
                disabled={loading || !answer.trim()}
                className="mt-3 w-full rounded-xl bg-[#c6e5a9] py-3 font-semibold text-[#142017] disabled:opacity-50"
              >
                Check my answer
              </button>
            </div>
          )}

          {result && (
            <div className="rounded-2xl border border-[#c6e5a9]/20 bg-[#c6e5a9]/10 p-5">
              <div className="flex items-center gap-2 text-[#c6e5a9]">
                <CheckCircle2 size={22} />
                <h2 className="text-lg font-semibold">
                  {result.correct ? "Mystery solved!" : "Not quite!"}
                </h2>
              </div>

              {result.correct ? (
                <>
                  <h3 className="mt-4 text-xl font-semibold">
                    {result.destinationName}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#c3cec5]">
                    {result.story}
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-sm text-[#c6e5a9]">
                    <Trophy size={17} /> {result.earned} points earned
                  </div>
                  {(result.verifiedFacts ?? []).map((fact: string, index: number) => (
                    <p key={index} className="mt-3 text-xs text-[#b5c3b8]">
                      • {fact}
                    </p>
                  ))}
                  {(result.safetyNotes ?? []).map((note: string, index: number) => (
                    <p key={index} className="mt-3 text-xs text-amber-200">
                      Safety: {note}
                    </p>
                  ))}
                  {(result.sources ?? []).map((source: { title: string; url: string }, index: number) => (
                    <a
                      key={index}
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 flex items-center gap-2 text-xs text-[#c6e5a9]"
                    >
                      {source.title} <ExternalLink size={12} />
                    </a>
                  ))}
                  <button
                    onClick={generateQuest}
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#c6e5a9] py-3 font-semibold text-[#142017]"
                  >
                    <RefreshCw size={16} /> Discover another mystery
                  </button>
                </>
              ) : (
                <p className="mt-3 text-sm text-[#c3cec5]">
                  {result.message ||
                    "That is not the answer. Try another guess or reveal a hint."}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">
          {error}
          <button onClick={generateQuest} className="mt-3 block underline">
            Try again
          </button>
        </div>
      )}
    </section>
  );
}
