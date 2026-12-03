import { randomUUID } from "node:crypto";
import { quests } from "../data/quests.js";

const sessions = new Map();

function normalize(value) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function publicQuest(quest, session) {
  return {
    id: quest.id,
    clue: quest.clue,
    category: quest.category,
    difficulty: quest.difficulty,
    points: quest.points,
    hintsUsed: session.hintsUsed,
    attempts: session.attempts,
    maxAttempts: 3,
    hintsRemaining: quest.hints.length - session.hintsUsed,
    status: session.status,
    score: session.score,
  };
}

function currentQuest(session) {
  return quests[session.questIndex];
}

export function startGame() {
  const session = {
    id: randomUUID(),
    questIndex: 0,
    attempts: 0,
    hintsUsed: 0,
    score: 0,
    status: "active",
    completed: [],
    createdAt: new Date().toISOString(),
  };

  sessions.set(session.id, session);

  return {
    sessionId: session.id,
    quest: publicQuest(currentQuest(session), session),
    progress: {
      completed: 0,
      total: quests.length,
    },
  };
}

export function getGame(sessionId) {
  const session = sessions.get(sessionId);

  if (!session) return null;

  if (session.status === "finished") {
    return {
      sessionId,
      status: "finished",
      score: session.score,
      completed: session.completed.length,
      total: quests.length,
    };
  }

  return {
    sessionId,
    quest: publicQuest(currentQuest(session), session),
    progress: {
      completed: session.completed.length,
      total: quests.length,
    },
  };
}

export function requestHint(sessionId) {
  const session = sessions.get(sessionId);

  if (!session) return { error: "Game session not found.", status: 404 };
  if (session.status !== "active") {
    return { error: "This quest is no longer active.", status: 409 };
  }

  const quest = currentQuest(session);

  if (session.hintsUsed >= quest.hints.length) {
    return { error: "No more hints available.", status: 409 };
  }

  const hint = quest.hints[session.hintsUsed];
  session.hintsUsed += 1;

  return {
    hint,
    quest: publicQuest(quest, session),
  };
}

export function submitAnswer(sessionId, answer) {
  const session = sessions.get(sessionId);

  if (!session) return { error: "Game session not found.", status: 404 };
  if (session.status !== "active") {
    return { error: "This quest is no longer active.", status: 409 };
  }

  if (typeof answer !== "string" || !answer.trim()) {
    return { error: "Please enter an answer.", status: 400 };
  }

  const quest = currentQuest(session);
  session.attempts += 1;

  const submitted = normalize(answer);
  const correct = quest.aliases.some((alias) => normalize(alias) === submitted);

  if (correct) {
    const attemptPenalty = (session.attempts - 1) * 5;
    const hintPenalty = session.hintsUsed * 15;
    const earned = Math.max(10, quest.points - attemptPenalty - hintPenalty);

    session.score += earned;
    session.status = "solved";
    session.completed.push(quest.id);

    return {
      correct: true,
      earned,
      totalScore: session.score,
      destination: quest.destination,
      story: quest.story,
      questStatus: "solved",
      canContinue: session.questIndex < quests.length - 1,
    };
  }

  const exhausted = session.attempts >= 3;

  if (exhausted) {
    session.status = "failed";
  }

  return {
    correct: false,
    attemptsRemaining: Math.max(0, 3 - session.attempts),
    questStatus: session.status,
    message: exhausted
      ? "No attempts remaining. You can reveal the answer."
      : "Not quite. Examine the clue and try again.",
  };
}

export function revealAnswer(sessionId) {
  const session = sessions.get(sessionId);

  if (!session) return { error: "Game session not found.", status: 404 };

  if (!["active", "failed"].includes(session.status)) {
    return { error: "The answer cannot be revealed now.", status: 409 };
  }

  if (session.attempts < 3) {
    return {
      error: "Use all three attempts before revealing the answer.",
      status: 409,
    };
  }

  const quest = currentQuest(session);
  session.status = "revealed";

  return {
    destination: quest.destination,
    story: quest.story,
    earned: 0,
    questStatus: "revealed",
  };
}

export function nextQuest(sessionId) {
  const session = sessions.get(sessionId);

  if (!session) return { error: "Game session not found.", status: 404 };
  if (session.status !== "solved") {
    return { error: "Solve the current quest first.", status: 409 };
  }

  if (session.questIndex >= quests.length - 1) {
    session.status = "finished";

    return {
      status: "finished",
      score: session.score,
      completed: session.completed.length,
      total: quests.length,
    };
  }

  session.questIndex += 1;
  session.attempts = 0;
  session.hintsUsed = 0;
  session.status = "active";

  return getGame(sessionId);
}
