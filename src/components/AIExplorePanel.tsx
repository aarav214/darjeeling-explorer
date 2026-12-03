import { useState } from "react";
import {
  Sparkles,
  MapPin,
  Utensils,
  BookOpen,
  ShieldAlert,
  Compass,
  Footprints,
  Loader2,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

type AgentResult = {
  status: "ok" | "partial" | "unavailable" | "unknown";
  data?: Record<string, any>;
  message?: string;
};

type ExploreResponse = {
  workflow_id: string;
  area: string;
  discovery: AgentResult;
  culture: AgentResult;
  food: AgentResult;
  navigation: AgentResult;
  safety: AgentResult;
  quest?: AgentResult | null;
  ai_enhanced: boolean;
  execution: Record<string, any>;
};


function renderExploreValue(value: any): any {
  if (value === null || value === undefined) return null;

  if (Array.isArray(value)) {
    return (
      <ul className="ml-4 list-disc space-y-2">
        {value.map((item, index) => (
          <li key={index}>{renderExploreValue(item)}</li>
        ))}
      </ul>
    );
  }

  if (typeof value === "object") {
    return (
      <div className="space-y-3">
        {Object.entries(value).map(([key, item]) => (
          <div key={key}>
            <p className="mb-1 text-sm font-semibold capitalize text-[#d5e5d9]">
              {key.replace(/_/g, " ")}
            </p>
            <div className="text-sm leading-relaxed text-[#aab8ae]">
              {renderExploreValue(item)}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return <span>{String(value)}</span>;
}

function DataSection({
  title,
  icon,
  result,
}: {
  title: string;
  icon: React.ReactNode;
  result?: AgentResult | null;
}) {
  if (!result) return null;

  const data = result.data;

  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center gap-2">
        {icon}
        <h3 className="font-semibold">{title}</h3>
        <span className="ml-auto rounded-full bg-white/5 px-2 py-1 text-[10px] text-[#aab8ae]">
          {result.status}
        </span>
      </div>

      {result.message && (
        <p className="mb-3 text-xs text-amber-200">{result.message}</p>
      )}

      {data && Object.keys(data).length > 0 ? (
        <div className="space-y-3">
          {data.items?.map((item: any, index: number) => (
            <article
              key={`${item.name}-${index}`}
              className="rounded-xl border border-white/5 bg-[#1b2520] p-4"
            >
              <div className="flex items-start gap-2">
                <MapPin size={16} className="mt-1 shrink-0 text-[#c6e5a9]" />
                <div>
                  <h4 className="font-medium">{item.name}</h4>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-[#c6e5a9]">
                    {item.category?.replaceAll("_", " ")}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#aab8ae]">
                {item.description}
              </p>
              {item.activities?.length > 0 && (
                <p className="mt-2 text-xs text-[#91a096]">
                  Activities: {item.activities.join(", ")}
                </p>
              )}
              {item.verification_status && (
                <p className="mt-2 text-[10px] text-amber-200">
                  Information: {item.verification_status}
                </p>
              )}
              {item.safety_notes?.map((note: string, i: number) => (
                <p key={i} className="mt-1 text-xs text-[#d3ddd4]">
                  • {note}
                </p>
              ))}
            </article>
          ))}

          {data.regional_foods?.map((food: any, index: number) => (
            <article
              key={`${food.name}-${index}`}
              className="rounded-xl border border-white/5 bg-[#1b2520] p-4"
            >
              <h4 className="font-medium">{food.name}</h4>
              <p className="mt-2 text-sm text-[#aab8ae]">{food.description}</p>
              {food.ingredients?.length > 0 && (
                <p className="mt-2 text-xs text-[#91a096]">
                  Ingredients: {food.ingredients.join(", ")}
                </p>
              )}
              {food.cultural_context && (
                <p className="mt-2 text-xs text-[#c6e5a9]">
                  {food.cultural_context}
                </p>
              )}
            </article>
          ))}

          {!data.items && !data.regional_foods && (
            <div className="grid gap-4">
              {Object.entries(data).map(([section, content]) => (
                <section
                  key={section}
                  className="rounded-xl border border-white/10 bg-[#1b2520] p-4"
                >
                  <h3 className="mb-3 text-base font-semibold capitalize text-[#e4eee7]">
                    {section.replace(/_/g, " ")}
                  </h3>
                  {renderExploreValue(content)}
                </section>
              ))}
            </div>
          )}

          {data.notice && (
            <p className="text-xs leading-relaxed text-amber-200">
              {data.notice}
            </p>
          )}

          {data.scope && <p className="text-xs text-[#91a096]">{data.scope}</p>}
        </div>
      ) : (
        <p className="rounded-xl bg-[#1b2520] p-4 text-xs text-[#91a096]">
          This information is currently unavailable.
        </p>
      )}
    </section>
  );
}

export default function AIExplorePanel({ mood = "general" }: { mood?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ExploreResponse | null>(null);

  async function handleExplore() {
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/explore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          area: "Darjeeling",
          interests: ({
            hidden_gems: ["hidden gems", "nature", "lesser-known experiences"],
            food_cafes: ["local food", "regional dishes", "cafes", "tea experiences"],
            mountain_views: ["mountain viewpoints", "scenic views", "sunrise experiences"],
            culture_streets: ["heritage", "local culture", "traditional streets"],
            general: ["nature", "wildlife", "food", "culture"],
          } as Record<string, string[]>)[mood] || ["nature", "culture"],
          include_quest: true,
          radius_km: 8,
        }),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Server error: ${response.status}`);
      }

      const data: ExploreResponse = await response.json();
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to the AI service.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-8 border-t border-white/10 pt-7">
      <div className="flex items-center gap-2">
        <Sparkles className="text-[#c6e5a9]" size={20} />
        <p className="text-[10px] font-semibold tracking-[.2em] text-[#c6e5a9]">
          AI EXPLORATION ASSISTANT
        </p>
      </div>

      <h2 className="mt-2 text-2xl font-semibold">Discover beyond the map.</h2>

      <p className="mt-2 text-sm leading-relaxed text-[#91a096]">
        Discover recommendations based on your selected mood through
        your AI exploration companion.
      </p>

      <button
        onClick={handleExplore}
        disabled={loading}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#c6e5a9] py-3.5 text-sm font-semibold text-[#142017] transition hover:bg-[#d5edbd] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 size={17} className="animate-spin" />
            Exploring Darjeeling...
          </>
        ) : (
          <>
            <Sparkles size={17} />
            {result ? "Explore again" : "Start AI exploration"}
          </>
        )}
      </button>

      {error && (
        <div className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 p-4">
          <p className="text-sm text-red-200">Exploration failed</p>
          <p className="mt-1 break-words text-xs text-red-100/70">{error}</p>
        </div>
      )}

      {result && (
        <div className="mt-7">
          <div className="rounded-xl border border-[#c6e5a9]/20 bg-[#c6e5a9]/[.07] p-4">
            <p className="font-semibold">Your exploration is ready!</p>
            <p className="mt-1 text-xs text-[#aab8ae]">
              {result.area} ·{" "}
              {result.ai_enhanced ? "AI enhanced" : "Demo / fallback data"}
            </p>
            <p className="mt-2 text-[10px] text-[#91a096]">
              Workflow: {result.workflow_id}
            </p>
          </div>

          <DataSection
            title="Places & nature"
            icon={<MapPin size={18} className="text-[#c6e5a9]" />}
            result={result.discovery}
          />

          <DataSection
            title="Regional food"
            icon={<Utensils size={18} className="text-[#c6e5a9]" />}
            result={result.food}
          />

          <DataSection
            title="Culture & heritage"
            icon={<BookOpen size={18} className="text-[#c6e5a9]" />}
            result={result.culture}
          />

          <DataSection
            title="Navigation"
            icon={<Compass size={18} className="text-[#c6e5a9]" />}
            result={result.navigation}
          />

          <DataSection
            title="Safety information"
            icon={<ShieldAlert size={18} className="text-amber-300" />}
            result={result.safety}
          />

          <DataSection
            title="Treasure hunt"
            icon={<Footprints size={18} className="text-[#c6e5a9]" />}
            result={result.quest}
          />

          <p className="mt-5 text-[10px] leading-relaxed text-[#748178]">
            Discovery examples may be unverified. Navigation and safety
            information are not live-verified. Confirm local access and
            conditions before travelling.
          </p>
        </div>
      )}
    </div>
  );
}
