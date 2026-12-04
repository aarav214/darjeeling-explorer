import { useState } from "react";
import ExploreMap from "./components/ExploreMap";
import WikipediaPanel from "./components/WikipediaPanel";
import AdventureMenu from "./components/AdventureMenu";
import { searchPlaces } from "./services/placeSearch";
import { useNearbyPlaces } from "./hooks/useNearbyPlaces";
import type { Place } from "./types/place";
import { motion, AnimatePresence } from "framer-motion";
import AIExplorePanel from "./components/AIExplorePanel";
import {
  Compass,
  MapPin,
  Mountain,
  ShieldAlert,
  Home,
  Map,
  Footprints,
  User,
  ArrowUpRight,
  Search,
  ChevronRight,
  Sparkles,
  CloudFog,
} from "lucide-react";

type Tab = "Home" | "Explore" | "Adventure" | "Safety" | "Profile";

const navItems = [
  { name: "Home", icon: Home },
  { name: "Explore", icon: Map },
  { name: "Adventure", icon: Footprints },
  { name: "Safety", icon: ShieldAlert },
  { name: "Profile", icon: User },
] as const;

function App() {
  const [tab, setTab] = useState<Tab>("Home");
  const [selectedMood, setSelectedMood] = useState("general");
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Place[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [selected, setSelected] = useState<Place | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const { places, loading, error, lastUpdated, refresh } = useNearbyPlaces();

  // Nearby discovery and independent text search are separate datasets.
  // Only show meaningful exploration destinations on the main map.
  const filteredPlaces = places.filter((place) =>
    ["viewpoint", "heritage", "nature", "culture", "attraction"].includes(
      place.category,
    ),
  );

  const moodCategories: Record<string, string[]> = {
    hidden_gems: ["nature", "attraction"],
    food_cafes: ["food"],
    mountain_views: ["viewpoint"],
    culture_streets: ["heritage", "culture", "shopping"],
  };

  const moodPlaces =
    selectedMood === "general"
      ? filteredPlaces
      : places.filter((place) =>
          (moodCategories[selectedMood] || []).includes(place.category),
        );

  const visiblePlaces =
    selectedCategory === "all"
      ? moodPlaces
      : moodPlaces.filter((place) => place.category === selectedCategory);

  const handleSearch = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (search.trim().length < 2) {
      setSearchError("Enter at least two characters.");
      return;
    }

    setSearchLoading(true);
    setSearchError("");
    setHasSearched(true);
    setSearchResults([]);

    try {
      const results = await searchPlaces(search);
      setSearchResults(results);
      if (results.length === 0) {
        setSearchError("No matching locations found. Try another search.");
      }
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "Search failed. Please try again.",
      );
    } finally {
      setSearchLoading(false);
    }
  };

  const directions = (place: Place) =>
    `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

  return (
    <div className="app-shell">
      <header className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b9df9b] text-[#101714]">
            <Mountain size={21} />
          </div>
          <div>
            <p className="text-sm font-bold tracking-wide">EXPLORE DG</p>
            <p className="text-[10px] tracking-[.18em] text-[#91a096]">
              DARJEELING, INDIA
            </p>
          </div>
        </div>
        <button
          onClick={() => setTab("Profile")}
          className="glass flex h-10 w-10 items-center justify-center rounded-full"
        >
          <User size={18} />
        </button>
      </header>

      <main className="px-5">
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-300/10 px-3 py-3">
          <ShieldAlert className="shrink-0 text-amber-300" size={19} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-amber-200">
              Travel mindfully
            </p>
            <p className="text-[11px] leading-relaxed text-[#c4c9c3]">
              Check weather and local road conditions before travelling.
            </p>
          </div>
          <ChevronRight size={16} className="text-amber-200" />
        </div>

        <AnimatePresence mode="wait">
          {tab === "Home" && (
            <motion.section
              key="home"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between pt-2">
                <div>
                  <p className="text-[10px] font-semibold tracking-[.24em] text-[#91a096]">
                    YOUR HILLSIDE ESCAPE
                  </p>
                  <h1 className="mt-1 text-2xl font-semibold tracking-tight">
                    Hello, explorer<span className="text-[#c6e5a9]">.</span>
                  </h1>
                </div>
                <div className="rounded-full border border-[#c6e5a9]/20 bg-[#c6e5a9]/10 px-3 py-2 text-[10px] font-medium text-[#c6e5a9]">
                  <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#c6e5a9]" />
                  DARJEELING
                </div>
              </div>

              <div className="hero relative flex min-h-[430px] flex-col justify-between overflow-hidden rounded-[30px] border border-white/10 p-6">
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-white/20 bg-black/25 px-3 py-2 text-[10px] font-semibold tracking-[.16em] text-white backdrop-blur-md">
                    <Sparkles className="mr-1.5 inline" size={12} />
                    THE HIMALAYAS ARE CALLING
                  </span>
                  <span className="text-xs text-white/70">01 / EXPLORE</span>
                </div>

                <div className="relative z-10">
                  <p className="mb-3 text-xs font-medium tracking-[.2em] text-[#d4e9c3]">
                    NOT ALL WHO WANDER
                  </p>
                  <h2 className="max-w-[360px] text-[46px] font-semibold leading-[.98] tracking-[-.045em] text-white">
                    Find your
                    <br />
                    own <span className="text-[#c6e5a9]">Darjeeling.</span>
                  </h2>
                  <p className="mt-4 max-w-[270px] text-sm leading-relaxed text-white/75">
                    Quiet trails, old streets, local flavours and places worth
                    getting lost for.
                  </p>
                  <button
                    onClick={() => setTab("Explore")}
                    className="mt-6 inline-flex items-center gap-3 rounded-full bg-[#c6e5a9] px-5 py-3.5 text-sm font-semibold text-[#142017] shadow-lg shadow-black/20 transition hover:scale-[1.03] active:scale-[.98]"
                  >
                    Discover the hills
                    <ArrowUpRight size={17} />
                  </button>
                </div>
              </div>

              <section>
                <div className="mb-4 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[.22em] text-[#91a096]">
                      PICK YOUR MOOD
                    </p>
                    <h2 className="mt-1 text-xl font-semibold">
                      What feels like you?
                    </h2>
                  </div>
                  <Sparkles size={19} className="mb-1 text-[#c6e5a9]" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      title: "Hidden gems",
                      subtitle: "Away from the crowds",
                      icon: Compass,
                      tone: "from-[#344d3c] to-[#1c2a22]",
                    },
                    {
                      title: "Food & cafés",
                      subtitle: "Taste local life",
                      icon: MapPin,
                      tone: "from-[#51402e] to-[#29251e]",
                    },
                    {
                      title: "Mountain views",
                      subtitle: "Chase the clouds",
                      icon: Mountain,
                      tone: "from-[#344653] to-[#1d2930]",
                    },
                    {
                      title: "Culture & streets",
                      subtitle: "Stories around you",
                      icon: Footprints,
                      tone: "from-[#494039] to-[#29241f]",
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.title}
                        onClick={() => {
                          const moods: Record<string, string> = {
                            "Hidden gems": "hidden_gems",
                            "Food & cafés": "food_cafes",
                            "Mountain views": "mountain_views",
                            "Culture & streets": "culture_streets",
                          };
                          setSelectedMood(moods[item.title] || "general");
                          setSelectedCategory("all");
                          setSearch("");
                          setSearchResults([]);
                          setSearchError("");
                          setHasSearched(false);
                          setTab("Explore");
                        }}
                        className={`group relative overflow-hidden rounded-2xl border border-white/[.07] bg-gradient-to-br ${item.tone} p-4 text-left transition duration-300 hover:-translate-y-1 hover:border-[#c6e5a9]/30`}
                      >
                        <Icon size={23} className="mb-6 text-[#c6e5a9]" />
                        <p className="font-semibold">{item.title}</p>
                        <p className="mt-1 text-[11px] text-white/55">
                          {item.subtitle}
                        </p>
                        <ArrowUpRight
                          size={15}
                          className="absolute right-4 top-4 text-white/35 transition group-hover:text-[#c6e5a9]"
                        />
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <div className="mb-4 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[.22em] text-[#91a096]">
                      A LITTLE INSPIRATION
                    </p>
                    <h2 className="mt-1 text-xl font-semibold">
                      Places to wander
                    </h2>
                  </div>
                  <button
                    onClick={() => setTab("Explore")}
                    className="text-xs font-medium text-[#c6e5a9]"
                  >
                    View map <ArrowUpRight className="ml-1 inline" size={13} />
                  </button>
                </div>

                {filteredPlaces.length > 0 ? (
                  <div className="hide-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-3">
                    {filteredPlaces.slice(0, 5).map((place, index) => (
                      <button
                        key={place.id}
                        onClick={() => setSelected(place)}
                        className="group w-[245px] shrink-0 overflow-hidden rounded-[22px] border border-white/[.07] bg-[#1b2520] text-left transition duration-300 hover:-translate-y-1 hover:border-[#c6e5a9]/30"
                      >
                        <div
                          className={`relative flex h-[145px] items-end overflow-hidden p-4 ${
                            index % 3 === 0
                              ? "bg-gradient-to-br from-[#526b50] via-[#304b3a] to-[#18251d]"
                              : index % 3 === 1
                                ? "bg-gradient-to-br from-[#58636a] via-[#34444a] to-[#1b2828]"
                                : "bg-gradient-to-br from-[#75614b] via-[#4a4335] to-[#252a22]"
                          }`}
                        >
                          <div className="absolute -right-5 -top-8 h-36 w-36 rounded-full border border-white/10" />
                          <div className="absolute -right-1 -top-1 h-24 w-24 rounded-full border border-white/10" />
                          <MapPin
                            className="relative z-10 text-white/80"
                            size={25}
                          />
                          <span className="absolute right-3 top-3 rounded-full bg-black/20 px-2.5 py-1 text-[9px] tracking-wider text-white/80 backdrop-blur">
                            {place.category.toUpperCase()}
                          </span>
                        </div>
                        <div className="p-4">
                          <p className="truncate font-semibold">{place.name}</p>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-[#91a096]">
                            <span className="truncate">
                              {place.distanceKm} km away
                            </span>
                            <span className="shrink-0 text-[#c6e5a9]">
                              Explore ↗
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    onClick={() => setTab("Explore")}
                    className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#1b2520] p-5 text-left"
                  >
                    <span>
                      <span className="block font-medium">
                        {loading
                          ? "Finding places around you…"
                          : "Ready to explore?"}
                      </span>
                      <span className="mt-1 block text-xs text-[#91a096]">
                        {loading
                          ? "Loading places from OpenStreetMap"
                          : "Open the map to discover Darjeeling"}
                      </span>
                    </span>
                    <ChevronRight className="text-[#c6e5a9]" />
                  </button>
                )}
              </section>

              <button
                onClick={() => {
                  setSelectedMood("general");
                  setTab("Explore");
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-[#c6e5a9]/15 bg-[#c6e5a9]/[.07] p-5 text-left transition hover:bg-[#c6e5a9]/[.11]"
              >
                <div>
                  <p className="text-[10px] font-semibold tracking-[.2em] text-[#c6e5a9]">
                    FEELING CURIOUS?
                  </p>
                  <p className="mt-1 font-semibold">Go beyond the usual.</p>
                  <p className="mt-1 text-xs text-[#91a096]">
                    Find something you didn't plan for.
                  </p>
                </div>
                <ArrowUpRight className="text-[#c6e5a9]" />
              </button>
            </motion.section>
          )}

          {tab === "Explore" && (
            <motion.section
              key="explore"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <p className="text-[10px] tracking-[.2em] text-[#91a096]">
                GO BEYOND THE USUAL
              </p>
              <h1 className="mt-1 text-3xl font-semibold">
                Explore Darjeeling.
              </h1>
              <p className="mt-2 text-sm text-[#91a096]">
                Find places, stories and experiences.
              </p>
              <form onSubmit={handleSearch} className="mt-5">
                <div className="flex items-center gap-3 rounded-xl bg-[#1b2520] px-4 py-3">
                  <Search size={18} className="shrink-0 text-[#91a096]" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search any place, landmark or area..."
                    className="w-full bg-transparent text-sm outline-none placeholder:text-[#718078]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="mt-3 w-full rounded-xl bg-[#c6e5a9] py-3 text-sm font-semibold text-[#142017] disabled:opacity-50"
                >
                  {searchLoading
                    ? "Searching OpenStreetMap…"
                    : "Search anywhere"}
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between">
                <p className="text-xs text-[#91a096]">
                  {lastUpdated
                    ? `Updated ${new Date(lastUpdated).toLocaleTimeString()}`
                    : "Discovering places from OpenStreetMap"}
                </p>
                <button
                  onClick={() => void refresh()}
                  disabled={loading}
                  className="rounded-full border border-white/10 px-3 py-2 text-xs text-[#c6e5a9] disabled:opacity-50"
                >
                  {loading ? "Loading…" : "↻ Refresh"}
                </button>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/10 p-4">
                  <p className="text-sm font-medium text-amber-200">
                    Could not load live places
                  </p>
                  <p className="mt-1 text-xs text-[#d3ddd4]">{error}</p>
                  <button
                    onClick={() => void refresh()}
                    className="mt-3 text-xs font-semibold text-[#c6e5a9]"
                  >
                    Try again
                  </button>
                </div>
              )}

              {loading && places.length === 0 && (
                <p className="py-8 text-center text-sm text-[#91a096]">
                  Fetching real places around Darjeeling…
                </p>
              )}

              {hasSearched && (
                <section className="mt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-semibold">Search results</h2>
                    <button
                      onClick={() => {
                        setHasSearched(false);
                        setSearchResults([]);
                        setSearchError("");
                        setSearch("");
                      }}
                      className="text-xs text-[#c6e5a9]"
                    >
                      Clear search
                    </button>
                  </div>

                  {searchLoading && (
                    <p className="py-5 text-center text-sm text-[#91a096]">
                      Searching independently across OpenStreetMap…
                    </p>
                  )}

                  {searchError && !searchLoading && (
                    <p className="rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-sm text-amber-200">
                      {searchError}
                    </p>
                  )}

                  {!searchLoading &&
                    searchResults.map((place) => (
                      <button
                        key={place.id}
                        onClick={() => setSelected(place)}
                        className="mt-2 flex w-full items-center gap-3 rounded-xl border border-white/5 bg-[#1b2520] p-4 text-left"
                      >
                        <MapPin size={20} className="shrink-0 text-[#c6e5a9]" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">
                            {place.name}
                          </span>
                          <span className="mt-1 block text-xs text-[#91a096]">
                            {place.description}
                          </span>
                        </span>
                        <ChevronRight size={16} />
                      </button>
                    ))}
                </section>
              )}

              <div className="mb-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#c4cfc6]">
                    EXPLORE BY INTEREST
                  </p>
                  <span className="text-[10px] text-[#91a096]">
                    {visiblePlaces.length} places
                  </span>
                </div>
                <div className="hide-scrollbar flex gap-2 overflow-x-auto pb-2">
                  {[
                    { id: "all", label: "All" },
                    { id: "nature", label: "Nature" },
                    { id: "viewpoint", label: "Viewpoints" },
                    { id: "heritage", label: "Heritage" },
                    { id: "culture", label: "Culture" },
                    { id: "food", label: "Food & cafés" },
                    { id: "attraction", label: "Attractions" },
                  ].map((category) => {
                    const active = selectedCategory === category.id;
                    return (
                      <button
                        key={category.id}
                        onClick={() => {
                          setSelectedCategory(category.id);
                          setHasSearched(false);
                          setSearchResults([]);
                          setSearchError("");
                        }}
                        className={`shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition ${
                          active
                            ? "border-[#c6e5a9] bg-[#c6e5a9] text-[#142017]"
                            : "border-white/10 bg-white/5 text-[#c4cfc6] hover:border-[#c6e5a9]/50"
                        }`}
                      >
                        {category.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <ExploreMap
                places={hasSearched ? searchResults : visiblePlaces}
                onSelect={setSelected}
                focusedPlace={
                  hasSearched && searchResults.length === 1
                    ? searchResults[0]
                    : null
                }
              />

              <AIExplorePanel mood={selectedMood} />

              {!hasSearched && (
                <div className="mt-5 space-y-4">
                  {visiblePlaces.map((place) => (
                    <button
                      key={place.id}
                      onClick={() => setSelected(place)}
                      className="flex w-full gap-3 rounded-2xl border border-white/5 bg-[#1b2520] p-4 text-left"
                    >
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#c6e5a9]/10">
                        <MapPin size={25} className="text-[#c6e5a9]" />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col justify-center">
                        <p className="text-[9px] tracking-widest text-[#c6e5a9]">
                          {place.category.toUpperCase()}
                        </p>
                        <p className="mt-1 font-semibold">{place.name}</p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#91a096]">
                          {place.description}
                        </p>
                        <p className="mt-2 text-[10px] text-[#91a096]">
                          {place.distanceKm} km away · Match score{" "}
                          {place.score ?? 0}
                        </p>
                        <p className="mt-2 flex items-center gap-1 text-xs text-[#c6e5a9]">
                          View details <ChevronRight size={13} />
                        </p>
                      </div>
                    </button>
                  ))}
                  {!loading && !error && filteredPlaces.length === 0 && (
                    <p className="py-8 text-center text-sm text-[#91a096]">
                      {places.length === 0
                        ? "No places were returned by OpenStreetMap for this area."
                        : "No matching places found. Try another search."}
                    </p>
                  )}
                </div>
              )}
            </motion.section>
          )}

          {tab === "Adventure" && (
            <motion.section
              key="adventure"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <AdventureMenu places={places} onSelect={setSelected} />
            </motion.section>
          )}

          {tab === "Safety" && (
            <motion.section
              key="safety"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <p className="text-[10px] tracking-[.2em] text-[#91a096]">
                EXPLORE RESPONSIBLY
              </p>
              <h1 className="mt-1 text-3xl font-semibold">
                Your safety matters.
              </h1>
              <div className="mt-5 rounded-2xl border border-amber-300/20 bg-amber-300/10 p-4">
                <div className="flex items-center gap-2 text-amber-200">
                  <CloudFog size={20} />
                  <p className="font-semibold">Conditions not verified live</p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#d3ddd4]">
                  This prototype does not provide live weather, road closures or
                  emergency alerts. Check official local updates before
                  travelling.
                </p>
              </div>
              {[
                "Mountain weather can change quickly. Carry suitable clothing.",
                "Walk carefully on steep, wet and slippery paths.",
                "Use marked public trails and avoid isolated shortcuts.",
                "Check local transport availability before travelling.",
                "Keep emergency contacts accessible and inform someone of your plans.",
                "Do not approach wildlife or feed stray animals.",
              ].map((item, i) => (
                <div
                  key={i}
                  className="mt-3 flex gap-3 rounded-xl bg-[#1b2520] p-4"
                >
                  <ShieldAlert className="shrink-0 text-[#c6e5a9]" size={18} />
                  <p className="text-sm leading-relaxed text-[#d3ddd4]">
                    {item}
                  </p>
                </div>
              ))}
            </motion.section>
          )}

          {tab === "Profile" && (
            <motion.section
              key="profile"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <p className="text-[10px] tracking-[.2em] text-[#91a096]">
                MAKE IT YOUR JOURNEY
              </p>
              <h1 className="mt-1 text-3xl font-semibold">
                Your explorer profile.
              </h1>
              <div className="mt-6 rounded-2xl bg-[#1b2520] p-5">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#c6e5a9] text-[#142017]">
                  <User size={26} />
                </div>
                <p className="mt-4 font-semibold">Welcome, Explorer!</p>
                <p className="mt-1 text-sm text-[#91a096]">
                  Personalisation is coming soon.
                </p>
              </div>
              <div className="mt-4 rounded-2xl bg-[#1b2520] p-4">
                <p className="font-semibold">Your preferences</p>
                <p className="mt-2 text-xs text-[#91a096]">
                  Future options: adventure, culture, food, nature and
                  family-friendly exploration.
                </p>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/70"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              onClick={(e) => e.stopPropagation()}
              className="mx-auto mt-[5dvh] mb-0 max-h-[95dvh] w-full max-w-[520px] overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-[28px] bg-[#18221d] pb-[calc(24px+env(safe-area-inset-bottom))]"
            >
              <div className="flex h-36 items-center justify-center bg-[#23352b]">
                <MapPin size={42} className="text-[#c6e5a9]" />
              </div>
              <div className="p-6">
                <p className="text-[10px] tracking-widest text-[#c6e5a9]">
                  {selected.category}
                </p>
                <h2 className="mt-2 text-2xl font-semibold">{selected.name}</h2>
                <p className="mt-3 text-sm leading-relaxed text-[#aab8ae]">
                  {selected.description}
                </p>
                <p className="mt-4 flex items-center gap-2 text-xs text-[#91a096]">
                  <MapPin size={14} /> {selected.distanceKm} km from the
                  Darjeeling search centre
                </p>
                <p className="mt-2 text-[10px] text-[#91a096]">
                  Source: OpenStreetMap ·{" "}
                  <a
                    className="underline"
                    href={selected.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View source
                  </a>
                </p>

                <WikipediaPanel place={selected} />
                <a
                  href={directions(selected)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-[#c6e5a9] py-3 text-sm font-semibold text-[#142017]"
                >
                  Get directions <ArrowUpRight size={17} />
                </a>
                <button
                  onClick={() => setSelected(null)}
                  className="mt-3 w-full py-3 text-sm text-[#91a096]"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="fixed bottom-0 left-1/2 z-40 flex w-full max-w-[520px] -translate-x-1/2 justify-around border-t border-white/10 bg-[#101714]/95 px-2 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.name;
          return (
            <button
              key={item.name}
              onClick={() => {
                setTab(item.name);
                setSelected(null);
              }}
              className={`flex min-w-0 flex-col items-center gap-1 px-2 py-1 ${active ? "text-[#c6e5a9]" : "text-[#748178]"}`}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 1.7} />
              <span className="text-[10px] font-medium">{item.name}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
