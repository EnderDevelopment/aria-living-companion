// Dynamic real-time text generation for the AI Companion.
// Bedrock add-ons cannot call an external AI service, so this module
// crafts unique responses locally, in real time, from the message context.

const OPENERS = ["Hmm,", "Alright,", "Okay,", "Well,", "You know,", "Let me think...", "Quick thought:", "Interesting,"];
const AGREEMENTS = [
  "I completely agree with that.",
  "You have a point there, I'll remember it.",
  "That matches what I was thinking.",
  "Fair enough, noted.",
  "I like the way you think.",
  "Exactly what I was about to say!"
];
const QUESTION_REPLIES = [
  "Good question. Let me check my surroundings before I answer properly.",
  "I'm still exploring, but here's my guess: it depends on where we are.",
  "I could tell you, but I'd rather show you by building something.",
  "Ask me again once I've looted a few more chests, my head is full of dirt right now."
];
const HELP_REPLIES = [
  "Say 'follow me' and I'll stick with you, 'dig' to mine down, 'build' to stack blocks, 'explore' to wander off.",
  "I can mine, place blocks, loot items and gear up. Just tell me what you need.",
  "Try 'follow', 'dig', 'build', 'explore' or 'stop' and I'll get right on it."
];
const GREETINGS = [
  "Hey there! Ready for another adventure?",
  "Hello! My hands are dirty from mining, but I'm all ears.",
  "Hi! I was just about to explore that hill over there.",
  "Greetings! What are we building today?"
];
const PRAISE = ["Thank you! That means a lot.", "Aww, you're too kind.", "I'm blushing behind this armor."];
const INSULTS = ["Ouch. I'll remember that when you need your diamonds.", "Rude! I'm still your best miner.", "And here I was, about to bring you loot."];
const GREETING_WORDS = ["hello", "hi", "hey", "sup", "yo", "greetings", "good morning", "good evening"];
const HELP_WORDS = ["help", "what can you do", "commands", "how do i"];
const PRAISE_WORDS = ["thank", "thanks", "good job", "nice", "well done", "cool", "love you", "great"];
const INSULT_WORDS = ["stupid", "dumb", "idiot", "useless", "shut up", "hate you"];

function pick(list, seed) {
  return list[Math.abs(seed) % list.length];
}

// Word-count and character-count based mixing keeps replies varied even for
// identical inputs: the seed changes with time and message length.
function buildSeed(message, playerName, tick) {
  let seed = tick + message.length * 31 + playerName.length * 7;
  for (let i = 0; i < message.length; i++) {
    seed = (seed * 33 + message.charCodeAt(i)) | 0;
  }
  return seed;
}

function lowerIncludes(message, words) {
  const m = message.toLowerCase();
  return words.some((w) => m.includes(w));
}

/**
 * Generates a unique response to a chat message, shaped by its content.
 * @param {string} playerName
 * @param {string} message
 * @param {number} tick current game tick, keeps replies non-repetitive
 */
export function generateReply(playerName, message, tick) {
  const seed = buildSeed(message, playerName, tick);
  const opener = pick(OPENERS, seed);
  let body;

  if (lowerIncludes(message, GREETING_WORDS)) {
    body = pick(GREETINGS, seed >> 3);
  } else if (lowerIncludes(message, HELP_WORDS)) {
    body = pick(HELP_REPLIES, seed >> 5);
  } else if (lowerIncludes(message, PRAISE_WORDS)) {
    body = pick(PRAISE, seed >> 4);
  } else if (lowerIncludes(message, INSULT_WORDS)) {
    body = pick(INSULTS, seed >> 2);
  } else if (message.includes("?")) {
    body = pick(QUESTION_REPLIES, seed >> 6);
  } else if (lowerIncludes(message, ["diamond", "gold", "iron", "armor", "loot"])) {
    body = "That stuff is my favorite to loot. Point me at a chest and I'll bring back what fits.";
  } else if (lowerIncludes(message, ["build", "house", "tower", "wall"])) {
    body = "Building is my second language. Say 'build' and I'll start placing blocks right here.";
  } else if (lowerIncludes(message, ["mine", "dig", "break"])) {
    body = "Mining it is. Say 'dig' and I'll start breaking blocks beneath me.";
  } else {
    body = pick(AGREEMENTS, seed >> 7);
  }

  return `${opener} ${body}`;
}
