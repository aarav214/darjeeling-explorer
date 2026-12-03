import { GoogleGenAI } from "@google/genai";
import { landmarks } from "../data/landmarks.js";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing from .env");
}

const ai = new GoogleGenAI({ apiKey });

function parseJSON(text) {
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  return JSON.parse(cleaned);
}

export async function generateTreasureQuest({
  difficulty = "easy",
  category = "any",
} = {}) {
  const eligible = landmarks.filter((place) => {
    const categoryMatches = category === "any" || place.category === category;

    const difficultyMatches =
      difficulty === "any" || place.difficulty === difficulty;

    return categoryMatches && difficultyMatches;
  });

  if (eligible.length === 0) {
    throw new Error("No landmarks available for this selection.");
  }

  const landmark = eligible[Math.floor(Math.random() * eligible.length)];

  const prompt = `
You are an engaging treasure hunt designer for Darjeeling Explorer.

Create a treasure hunt challenge using ONLY the supplied landmark facts.

LANDMARK:
${landmark.name}

FACTS:
${landmark.facts.map((fact) => `- ${fact}`).join("\n")}

DIFFICULTY: ${difficulty}

RULES:
1. Write an interesting, creative riddle.
2. Never mention the landmark's name in the clue or hints.
3. Create exactly three progressive hints.
4. The first hint should be subtle.
5. The second hint should narrow down the location.
6. The third hint should make the answer reasonably discoverable.
7. Write a short discovery story based only on the supplied facts.
8. Do not invent dates, historical events, coordinates or claims.
9. Do not claim the location is currently open or safe.
10. Make the challenge enjoyable for a tourist exploring Darjeeling.

Return ONLY valid JSON:

{
  "clue": "The riddle",
  "hints": [
    "Hint one",
    "Hint two",
    "Hint three"
  ],
  "story": "A short discovery story"
}
`;

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.6-flash",
    contents: prompt,
    config: {
      temperature: 0.9,
      responseMimeType: "application/json",
    },
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  const generated = parseJSON(response.text);

  if (
    typeof generated.clue !== "string" ||
    !Array.isArray(generated.hints) ||
    generated.hints.length !== 3 ||
    typeof generated.story !== "string"
  ) {
    throw new Error("Gemini returned an invalid quest.");
  }

  return {
    destinationName: landmark.name,
    category: landmark.category,
    difficulty,
    answerAliases: landmark.aliases,
    clue: generated.clue,
    hints: generated.hints,
    story: generated.story,
    verifiedFacts: landmark.facts,
    safetyNotes: [
      "Check current visiting hours before travelling.",
      "Respect local rules and restricted areas.",
      "Do not enter railway tracks or restricted property.",
      "Follow local signage and instructions.",
    ],
    sources: landmark.sources,
    researchStatus: "curated",
  };
}
