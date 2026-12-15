// Entry point: spawns monitoring, chat handling with live generated replies,
// and the periodic AI tick.
import { world, system } from "@minecraft/server";
import { generateReply } from "./ai_brain.js";
import { getOrCreateCompanion, allCompanions, tickCompanions } from "./companion.js";

const ENTITY_ID = "enderai:ai_companion";

// Track companions that exist in the world (spawned by egg, summon or save).
function trackCompanions() {
  for (const dim of ["overworld", "nether", "the_end"]) {
    try {
      const dimObj = world.getDimension(dim);
      for (const e of dimObj.getEntities({ type: ENTITY_ID })) {
        getOrCreateCompanion(e);
      }
    } catch (e) {
      // dimension not available yet
    }
  }
}

function speak(entity, text) {
  // Vocalize: /say with the entity's selector makes Minecraft's chat
  // text-to-speech read it aloud (player must have TTS enabled in settings;
  // the female voice is chosen in the accessibility settings on the device).
  try {
    entity.dimension.runCommand(
      `say <${entity.nameTag || "AI Companion"}> ${text}`
    );
  } catch (e) {
    world.sendMessage(`<${entity.nameTag || "AI Companion"}> ${text}`);
  }
}

world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (!initialSpawn) return;
  player.sendMessage(
    "AI Companion add-on loaded. Summon one with the spawn egg or /summon enderai:ai_companion. " +
    "Chat commands understood near a companion: follow, dig, build, explore, stop."
  );
});

// Chat monitoring: every message generates a unique live reply and may set modes.
world.afterEvents.chatSend.subscribe((event) => {
  const player = event.sender;
  const message = event.message.trim().toLowerCase();
  const tick = system.currentTick;

  const reply = generateReply(player.name, event.message, tick);

  const companions = allCompanions();
  if (companions.length === 0) {
    world.sendMessage(`<AI Companion> ${reply}`);
    return;
  }
  // Reply with the nearest companion, and let that one take chat commands.
  let nearest = companions[0];
  let bestDist = Infinity;
  for (const c of companions) {
    const d = c.entity.location && player.location
      ? Math.pow(c.entity.location.x - player.location.x, 2) + Math.pow(c.entity.location.z - player.location.z, 2)
      : Infinity;
    if (d < bestDist) { bestDist = d; nearest = c; }
  }

  speak(nearest.entity, reply);

  if (message.startsWith("follow")) nearest.setMode("follow", player);
  else if (message.startsWith("dig") || message.startsWith("mine")) nearest.setMode("dig");
  else if (message.startsWith("build")) nearest.setMode("build");
  else if (message.startsWith("explore") || message.startsWith("adventure")) nearest.setMode("explore");
  else if (message.startsWith("stop") || message.startsWith("stay")) nearest.setMode("stop");
});

system.runInterval(() => {
  trackCompanions();
  tickCompanions();
}, 10);
