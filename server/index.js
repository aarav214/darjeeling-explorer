import "dotenv/config";
import express from "express";
import cors from "cors";
import { randomUUID } from "node:crypto";

import {
  startGame,
  getGame,
  requestHint,
  submitAnswer,
  revealAnswer,
  nextQuest,
} from "./game/engine.js";

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  }),
);

app.use(express.json({ limit: "10kb" }));

// AI-generated adventure sessions (stored in memory)
const adventureSessions = new Map();

function normalize(value) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "darjeeling-treasure-engine",
  });
});

// Existing game routes
app.post("/api/game/start", (_req, res) => {
  res.status(201).json(startGame());
});

app.get("/api/game/:sessionId", (req, res) => {
  const result = getGame(req.params.sessionId);

  if (!result) {
    return res.status(404).json({ error: "Game session not found." });
  }

  res.json(result);
});

app.post("/api/game/:sessionId/hint", (req, res) => {
  const result = requestHint(req.params.sessionId);

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  res.json(result);
});

app.post("/api/game/:sessionId/answer", (req, res) => {
  const result = submitAnswer(req.params.sessionId, req.body?.answer);

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  res.json(result);
});

app.post("/api/game/:sessionId/reveal", (req, res) => {
  const result = revealAnswer(req.params.sessionId);

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  res.json(result);
});

app.post("/api/game/:sessionId/next", (req, res) => {
  const result = nextQuest(req.params.sessionId);

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  res.json(result);
});

// Generate an AI-powered treasure quest
app.post("/api/adventure/quest", async (req, res) => {
  try {
    const { generateTreasureQuest } = await import("./agents/treasureAgent.js");

    const questPromise = generateTreasureQuest({
      location: "Darjeeling, West Bengal, India",
      difficulty: req.body?.difficulty || "easy",
      category: req.body?.category || "any",
    });

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error("Quest generation timed out.")), 45000);
    });

    const quest = await Promise.race([questPromise, timeoutPromise]);

    const challengeId = randomUUID();

    adventureSessions.set(challengeId, {
      quest,
      attempts: 0,
      createdAt: Date.now(),
    });

    // Do not send the answer or destination name before solving.
    res.status(201).json({
      challengeId,
      clue: quest.clue,
      category: quest.category,
      difficulty: quest.difficulty,
      hints: quest.hints,
      researchStatus: quest.researchStatus,
      sources: quest.sources || [],
    });
  } catch (error) {
    console.error("Adventure quest generation failed:", error);

    res.status(503).json({
      error: "Could not generate a treasure quest right now.",
      details: error.message,
    });
  }
});

// Validate the player's answer
app.post("/api/adventure/answer", (req, res) => {
  const { challengeId, answer } = req.body || {};

  if (!challengeId || typeof answer !== "string" || !answer.trim()) {
    return res.status(400).json({
      error: "Challenge ID and answer are required.",
    });
  }

  const session = adventureSessions.get(challengeId);

  if (!session) {
    return res.status(404).json({
      error: "Challenge not found. Generate a new quest.",
    });
  }

  const aliases = session.quest.answerAliases || [];

  const correct = aliases.some(
    (alias) => normalize(alias) === normalize(answer),
  );

  session.attempts += 1;

  if (!correct) {
    return res.json({
      correct: false,
      attempts: session.attempts,
      message: "Not quite! Study the clue and try again.",
    });
  }

  // Reveal the destination only after a correct answer.
  const quest = session.quest;

  adventureSessions.delete(challengeId);

  res.json({
    correct: true,
    earned: 100,
    destinationName: quest.destinationName,
    story: quest.story,
    verifiedFacts: quest.verifiedFacts || [],
    safetyNotes: quest.safetyNotes || [],
    sources: quest.sources || [],
  });
});

app.listen(PORT, () => {
  console.log(`Treasure engine running at http://localhost:${PORT}`);
});
