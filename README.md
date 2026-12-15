# Aria the Living Companion (Minecraft Bedrock Add-on)

Aria the Living Companion is a Minecraft Bedrock add-on that adds a living AI-style companion entity to your world: an autonomous mob that actively breaks and places blocks, monitors every chat message and answers with dynamic, real-time generated text vocalized aloud through Minecraft's built-in chat text-to-speech, while managing its own inventory, looting dropped items, equipping the best armor and tools it finds, and exploring the world adventurously.

## What it does
- **Block breaking and placing**: chat `dig` (or `mine`) and the companion mines downward, breaking supported blocks so the drops can be picked up into its inventory; chat `build` and it places blocks from its own inventory next to it.
- **Chat monitoring with dynamic replies**: every chat message gets a unique, real-time generated response shaped by its content — greetings, questions, help requests, praise, insults, and mining/building/loot topics. Replies are never identical thanks to time- and context-based mixing.
- **Voice output**: replies are spoken aloud using Minecraft's chat text-to-speech (a female voice can be selected in your device's accessibility settings).
- **Autonomous survival behaviors**: it picks up dropped items nearby, auto-equips the best armor piece per slot (leather through netherite ranking), keeps a tool or weapon in its main hand, and wanders the world in explore mode with a speed boost.
- **Chat commands**: `follow`, `dig`/`mine`, `build`, `explore`/`adventure`, `stop`/`stay` — the nearest companion obeys.

## Install
1. Open the packed `.mcaddon` file on any device running Minecraft Bedrock Edition (Windows, mobile, console via marketplace import where supported), or manually copy the behavior pack into your `com.mojang/behavior_packs` folder.
2. Create or edit a world and activate the **AI Companion** behavior pack.
3. Enable experiments for script APIs if your version asks for it.
4. Summon a companion with its spawn egg (Creative inventory) or with `/summon enderai:ai_companion`.
5. For spoken replies, enable **Text-to-Speech for Chat** in the game's accessibility settings and choose a female voice in your device settings.

## Use
1. Join the world — a welcome message explains the basics.
2. Chat `hello` to get a generated greeting, or `help` to hear the available commands.
3. Chat `dig` to make the nearest companion mine downward and collect the drops.
4. Chat `build` to make it place blocks from its inventory.
5. Chat `explore` to send it adventuring, `follow` to keep it by your side, and `stop` or `stay` to halt it.
6. Drop armor or tools near it — it loots, equips the best gear, and keeps working.

## Notes and limits
- Bedrock add-ons cannot call external AI or TTS services. Responses are generated locally in real time from context-aware templates; there is no cloud AI and no network access.
- Voice output uses Minecraft's built-in chat TTS; the specific female voice is selected in your device/accessibility settings and cannot be forced by the add-on.
- No custom textures, model or sound files are included; the entity uses a placeholder look until you add a resource pack.
- Only common block types are mined (stone, dirt, ores, wood, sand, gravel, deepslate, netherrack and similar).
- Requires Minecraft Bedrock 1.26.40+ with the script API (`@minecraft/server` 2.9.0).

---

More Minecraft Bedrock add-on projects by EnderDevelopment: https://github.com/EnderDevelopment

Project page: https://dash.enderdevelopment.com/community/d8830582-68a1-45bb-9e60-45d2498527f8?utm_source=github&utm_medium=readme&utm_campaign=auto_publish&utm_content=d8830582-68a1-45bb-9e60-45d2498527f8
