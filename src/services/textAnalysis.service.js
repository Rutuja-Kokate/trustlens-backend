import {
  SENSATIONAL_WORDS,
  URGENT_PHRASES,
  EMOTIONAL_WORDS,
  SCORING_RULES
} from "../utils/constants.js";

export function analyzeText(text) {
  // Handle empty or missing text
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return {
      riskLevel: "low",
      riskKeywordsFound: [],
      credibilityScore: 100,
      verdict: "Reliable"
    };
  }

  // Convert text to lowercase for analysis
  const lowerText = text.toLowerCase();

  // Detect sensational words
  const foundSensational = SENSATIONAL_WORDS.filter(word =>
    lowerText.includes(word.toLowerCase())
  );

  // Detect urgent phrases
  const foundUrgent = URGENT_PHRASES.filter(phrase =>
    lowerText.includes(phrase.toLowerCase())
  );

  // Detect emotional words
  const foundEmotional = EMOTIONAL_WORDS.filter(word =>
    lowerText.includes(word.toLowerCase())
  );

  // Collect all found keywords for riskKeywordsFound array
  const riskKeywordsFound = [
    ...foundSensational,
    ...foundUrgent,
    ...foundEmotional
  ];

  // Calculate credibility score starting from baseScore
  let credibilityScore = SCORING_RULES.baseScore;

  // Deduct penalties for each found item
  credibilityScore -= foundSensational.length * SCORING_RULES.sensationalPenalty;
  credibilityScore -= foundUrgent.length * SCORING_RULES.urgentPenalty;
  credibilityScore -= foundEmotional.length * SCORING_RULES.emotionalPenalty;

  // Ensure score never goes below 0
  credibilityScore = Math.max(0, credibilityScore);

  // Generate verdict based on score
  let verdict;
  if (credibilityScore >= 80) {
    verdict = "Reliable";
  } else if (credibilityScore >= 50) {
    verdict = "Questionable";
  } else {
    verdict = "High Risk";
  }

  // Determine risk level based on findings
  let riskLevel;
  const totalFindings = riskKeywordsFound.length;
  if (totalFindings === 0) {
    riskLevel = "low";
  } else if (totalFindings <= 2) {
    riskLevel = "medium";
  } else {
    riskLevel = "high";
  }

  return {
    riskLevel,
    riskKeywordsFound,
    credibilityScore,
    verdict
  };
}

