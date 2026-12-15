// Autonomous survival behaviors: block breaking/placing, inventory management,
// armor and item equipping, and adventurous exploration.
import { world, system } from "@minecraft/server";

const MINING_BLOCK_IDS = new Set([
  "minecraft:stone", "minecraft:cobblestone", "minecraft:dirt", "minecraft:grass_block",
  "minecraft:sand", "minecraft:gravel", "minecraft:sandstone", "minecraft:andesite",
  "minecraft:granite", "minecraft:diorite", "minecraft:tuff", "minecraft:deepslate",
  "minecraft:oak_planks", "minecraft:spruce_planks", "minecraft:oak_log", "minecraft:spruce_log",
  "minecraft:coal_ore", "minecraft:iron_ore", "minecraft:copper_ore", "minecraft:netherrack"
]);
const PLACEABLE_IDS = new Set([
  "minecraft:cobblestone", "minecraft:dirt", "minecraft:sand", "minecraft:gravel",
  "minecraft:oak_planks", "minecraft:spruce_planks", "minecraft:stone", "minecraft:andesite",
  "minecraft:deepslate", "minecraft:netherrack", "minecraft:oak_log", "minecraft:spruce_log"
]);
const ARMOR_SLOTS = ["Head", "Chest", "Legs", "Feet"];
const ARMOR_PIECES = {
  Head: ["minecraft:netherite_helmet", "minecraft:diamond_helmet", "minecraft:iron_helmet", "minecraft:golden_helmet", "minecraft:chainmail_helmet", "minecraft:leather_helmet"],
  Chest: ["minecraft:netherite_chestplate", "minecraft:diamond_chestplate", "minecraft:iron_chestplate", "minecraft:golden_chestplate", "minecraft:chainmail_chestplate", "minecraft:leather_chestplate"],
  Legs: ["minecraft:netherite_leggings", "minecraft:diamond_leggings", "minecraft:iron_leggings", "minecraft:golden_leggings", "minecraft:chainmail_leggings", "minecraft:leather_leggings"],
  Feet: ["minecraft:netherite_boots", "minecraft:diamond_boots", "minecraft:iron_boots", "minecraft:golden_boots", "minecraft:chainmail_boots", "minecraft:leather_boots"]
};

export class CompanionAI {
  constructor(entity) {
    this.entity = entity;
    this.mode = "explore"; // explore | follow | dig | build | stop
    this.followTarget = undefined;
    this.digTicks = 0;
    this.buildTicks = 0;
    this.equipCooldown = 0;
    this.exploreTicks = 0;
  }

  isActive() {
    return this.entity && this.entity.isValid();
  }

  setMode(mode, player) {
    this.mode = mode;
    this.followTarget = player;
    this.digTicks = 0;
    this.buildTicks = 0;
    this.exploreTicks = 0;
  }

  /** Try to equip armor and useful held items from its own inventory. */
  manageInventory() {
    if (this.equipCooldown > 0) {
      this.equipCooldown--;
      return;
    }
    const eq = this.entity.getComponent("minecraft:equippable");
    const inv = this.entity.getComponent("minecraft:inventory");
    if (!eq || !inv) return;

    for (let i = 0; i < inv.container.size; i++) {
      const item = inv.container.getItem(i);
      if (!item) continue;
      let slot = -1;
      for (const s of ARMOR_SLOTS) {
        if (ARMOR_PIECES[s].includes(item.typeId)) { slot = ARMOR_SLOTS.indexOf(s); break; }
      }
      if (slot >= 0) {
        const current = eq.getEquipment(slot);
        const currentRank = current ? ARMOR_PIECES[ARMOR_SLOTS[slot]].indexOf(current.typeId) : 99;
        const newRank = ARMOR_PIECES[ARMOR_SLOTS[slot]].indexOf(item.typeId);
        if (newRank < currentRank) {
          eq.setEquipment(slot, item);
          inv.container.setItem(i, current);
          this.equipCooldown = 20;
          return;
        }
      }
    }
    // Prefer a tool in the main hand.
    const mainHand = eq.getEquipment("Mainhand");
    if (!mainHand || (mainHand.typeId !== "minecraft:iron_pickaxe" && !mainHand.typeId.includes("pickaxe") && !mainHand.typeId.includes("shovel") && !mainHand.typeId.includes("axe") && !mainHand.typeId.includes("sword"))) {
      for (let i = 0; i < inv.container.size; i++) {
        const item = inv.container.getItem(i);
        if (item && (item.typeId.includes("pickaxe") || item.typeId.includes("shovel") || item.typeId.includes("axe") || item.typeId.includes("sword"))) {
          eq.setEquipment("Mainhand", item);
          inv.container.setItem(i, mainHand);
          this.equipCooldown = 20;
          return;
        }
      }
    }
    this.equipCooldown = 40;
  }

  /** Break one block directly below (dig) or toward the target (explore tunneling). */
  breakBlockAt(pos) {
    const block = this.entity.dimension.getBlock(pos);
    if (!block || block.isAir || block.isLiquid) return false;
    if (!MINING_BLOCK_IDS.has(block.typeId)) return false;
    try {
      // 'destroy' variant of setblock breaks the block and drops its item
      // so the companion can pick it up into its inventory.
      block.dimension.runCommand(
        `setblock ${Math.floor(pos.x)} ${Math.floor(pos.y)} ${Math.floor(pos.z)} air destroy`
      );
      return true;
    } catch (e) {
      return false;
    }
  }

  digStep() {
    this.digTicks++;
    const feet = this.entity.location;
    const below = { x: Math.floor(feet.x), y: Math.floor(feet.y) - 1, z: Math.floor(feet.z) };
    const broke = this.breakBlockAt(below);
    if (!broke) {
      const below2 = { x: below.x, y: below.y - 1, z: below.z };
      this.breakBlockAt(below2);
    }
  }

  buildStep() {
    this.buildTicks++;
    const inv = this.entity.getComponent("minecraft:inventory");
    if (!inv) return;
    let placeItem;
    let placeIndex = -1;
    for (let i = 0; i < inv.container.size; i++) {
      const item = inv.container.getItem(i);
      if (item && PLACEABLE_IDS.has(item.typeId)) { placeItem = item; placeIndex = i; break; }
    }
    if (!placeItem) return;
    const feet = this.entity.location;
    const target = { x: Math.floor(feet.x) + 2, y: Math.floor(feet.y), z: Math.floor(feet.z) };
    try {
      const block = this.entity.dimension.getBlock(target);
      if (block && block.isAir) {
        block.setPermutation(placeItem.typeId);
        const stack = inv.container.getItem(placeIndex);
        stack.amount = stack.amount - 1;
        if (stack.amount <= 0) inv.container.setItem(placeIndex, undefined);
        else inv.container.setItem(placeIndex, stack);
      }
    } catch (e) { /* out of loaded chunks */ }
  }

  /** Wander adventurously toward a distant surface point. */
  exploreStep() {
    this.exploreTicks++;
    if (this.exploreTicks % 100 !== 0) return;
    // Long random-stroll navigation happens through the entity behaviors;
    // here we only re-anchor direction by rotating the entity's movement target.
    try {
      this.entity.runCommand(`effect @s speed 20 1 true`);
    } catch (e) { /* effects may be unavailable */ }
  }

  update() {
    if (!this.isActive()) return;
    this.manageInventory();
    switch (this.mode) {
      case "dig":
        this.digStep();
        break;
      case "build":
        this.buildStep();
        break;
      case "explore":
        this.exploreStep();
        break;
      case "follow":
      case "stop":
      default:
        break;
    }
  }
}

const companions = new Map();

export function getOrCreateCompanion(entity) {
  if (companions.has(entity.id)) {
    const c = companions.get(entity.id);
    if (c.isActive()) return c;
    companions.delete(entity.id);
  }
  const c = new CompanionAI(entity);
  companions.set(entity.id, c);
  return c;
}

export function allCompanions() {
  return [...companions.values()].filter((c) => c.isActive());
}

export function tickCompanions() {
  for (const c of allCompanions()) c.update();
}
