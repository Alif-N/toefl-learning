import type { Question, QuestionBank, SectionType } from "./types";

export interface SimulationConfig {
  listening: number;
  structure: number;
  reading: number;
  preset?: "real" | "custom";
}

export const REAL_TOEFL_COUNTS: Record<SectionType, number> = {
  listening: 50,
  structure: 40,
  reading: 50,
};

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Groups questions by a key while preserving the original sequential order
 * of questions within each group.
 */
function groupPreservingOrder(
  questions: Question[],
  getKey: (q: Question) => string
): Question[][] {
  const map = new Map<string, Question[]>();
  for (const q of questions) {
    const key = getKey(q);
    const list = map.get(key);
    if (list) {
      list.push(q);
    } else {
      map.set(key, [q]);
    }
  }
  return Array.from(map.values());
}

/**
 * Takes up to `target` questions from shuffled groups, keeping each group's
 * questions consecutive and in their original order.
 */
function takeFromShuffledGroups(groups: Question[][], target: number): Question[] {
  if (target <= 0) return [];
  const shuffled = shuffleArray(groups);
  const result: Question[] = [];
  for (const group of shuffled) {
    if (result.length >= target) break;
    const remaining = target - result.length;
    if (group.length <= remaining) {
      result.push(...group);
    } else {
      result.push(...group.slice(0, remaining));
    }
  }
  return result;
}

function selectListeningQuestions(allListening: Question[], count: number): Question[] {
  if (count <= 0 || allListening.length === 0) return [];
  const target = Math.min(count, allListening.length);

  const partA = allListening.filter((q) => !q.audioGroupId && q.part.startsWith("Part A"));
  const partB = allListening.filter((q) => q.part.startsWith("Part B"));
  const partC = allListening.filter((q) => q.part.startsWith("Part C"));
  const others = allListening.filter(
    (q) => !partA.includes(q) && !partB.includes(q) && !partC.includes(q)
  );

  // Official TOEFL ITP Listening proportion: ~60% Part A (30), ~16% Part B (8), ~24% Part C (12)
  const partBGroups = groupPreservingOrder(partB, (q) => q.audioGroupId ?? q.id);
  const partCGroups = groupPreservingOrder(partC, (q) => q.audioGroupId ?? q.id);

  let targetB = Math.round(target * 0.16);
  let targetC = Math.round(target * 0.24);
  if (target < 5) {
    targetB = 0;
    targetC = 0;
  }
  const targetA = Math.max(0, target - targetB - targetC);

  const pickedA = shuffleArray(partA).slice(0, targetA);
  const pickedB = takeFromShuffledGroups(partBGroups, targetB);
  const pickedC = takeFromShuffledGroups(partCGroups, targetC);

  // If any part had fewer available questions than requested, top up from remaining pools
  // while keeping Part A -> Part B -> Part C order.
  let remaining = target - (pickedA.length + pickedB.length + pickedC.length);
  const usedIds = new Set([...pickedA, ...pickedB, ...pickedC].map((q) => q.id));

  if (remaining > 0) {
    const extraA = shuffleArray(partA.filter((q) => !usedIds.has(q.id))).slice(0, remaining);
    pickedA.push(...extraA);
    extraA.forEach((q) => usedIds.add(q.id));
    remaining -= extraA.length;
  }
  if (remaining > 0) {
    const unusedBGroups = partBGroups.filter((g) => g.every((q) => !usedIds.has(q.id)));
    const extraB = takeFromShuffledGroups(unusedBGroups, remaining);
    pickedB.push(...extraB);
    extraB.forEach((q) => usedIds.add(q.id));
    remaining -= extraB.length;
  }
  if (remaining > 0) {
    const unusedCGroups = partCGroups.filter((g) => g.every((q) => !usedIds.has(q.id)));
    const extraC = takeFromShuffledGroups(unusedCGroups, remaining);
    pickedC.push(...extraC);
    extraC.forEach((q) => usedIds.add(q.id));
    remaining -= extraC.length;
  }
  if (remaining > 0 && others.length > 0) {
    const extraOthers = shuffleArray(others.filter((q) => !usedIds.has(q.id))).slice(0, remaining);
    return [...pickedA, ...pickedB, ...pickedC, ...extraOthers];
  }

  return [...pickedA, ...pickedB, ...pickedC];
}

function selectStructureQuestions(allStructure: Question[], count: number): Question[] {
  if (count <= 0 || allStructure.length === 0) return [];
  const target = Math.min(count, allStructure.length);

  const partA = allStructure.filter((q) => q.part.startsWith("Part A"));
  const partB = allStructure.filter((q) => q.part.startsWith("Part B"));
  const others = allStructure.filter((q) => !partA.includes(q) && !partB.includes(q));

  // Official TOEFL ITP Structure proportion: 37.5% Part A (15/40), 62.5% Part B (25/40)
  const targetA = Math.round(target * (15 / 40));
  const targetB = Math.max(0, target - targetA);

  const pickedA = shuffleArray(partA).slice(0, targetA);
  const pickedB = shuffleArray(partB).slice(0, targetB);

  let remaining = target - (pickedA.length + pickedB.length);
  const usedIds = new Set([...pickedA, ...pickedB].map((q) => q.id));

  if (remaining > 0) {
    const extraA = shuffleArray(partA.filter((q) => !usedIds.has(q.id))).slice(0, remaining);
    pickedA.push(...extraA);
    extraA.forEach((q) => usedIds.add(q.id));
    remaining -= extraA.length;
  }
  if (remaining > 0) {
    const extraB = shuffleArray(partB.filter((q) => !usedIds.has(q.id))).slice(0, remaining);
    pickedB.push(...extraB);
    extraB.forEach((q) => usedIds.add(q.id));
    remaining -= extraB.length;
  }
  if (remaining > 0 && others.length > 0) {
    const extraOthers = shuffleArray(others.filter((q) => !usedIds.has(q.id))).slice(0, remaining);
    return [...pickedA, ...pickedB, ...extraOthers];
  }

  return [...pickedA, ...pickedB];
}

function selectReadingQuestions(allReading: Question[], count: number): Question[] {
  if (count <= 0 || allReading.length === 0) return [];
  const target = Math.min(count, allReading.length);

  // Group by passageId so every passage's questions stay together and in original order
  const passageGroups = groupPreservingOrder(allReading, (q) => q.passageId ?? q.id);
  return takeFromShuffledGroups(passageGroups, target);
}

/**
 * Selects a fresh random set of questions from the full question bank according to config,
 * while strictly preserving question order within grouped items (Reading passages,
 * Listening Part B/C audio groups) and official Part A -> B -> C order.
 */
export function selectRandomQuestions(
  bank: QuestionBank,
  config: SimulationConfig
): QuestionBank {
  const listening = selectListeningQuestions(
    bank.questions.filter((q) => q.section === "listening"),
    config.listening
  );
  const structure = selectStructureQuestions(
    bank.questions.filter((q) => q.section === "structure"),
    config.structure
  );
  const reading = selectReadingQuestions(
    bank.questions.filter((q) => q.section === "reading"),
    config.reading
  );

  const selectedQuestions = [...listening, ...structure, ...reading];
  const usedPassageIds = new Set(
    selectedQuestions.map((q) => q.passageId).filter((id): id is string => Boolean(id))
  );

  return {
    passages: bank.passages.filter((p) => usedPassageIds.has(p.id)),
    questions: selectedQuestions,
  };
}
