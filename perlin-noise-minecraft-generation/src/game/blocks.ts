export enum BlockType {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  STONE = 3,
  SAND = 4,
  WATER = 5,
  WOOD = 6,
  LEAVES = 7,
  SNOW = 8,
  BEDROCK = 9,
  COAL_ORE = 10,
  IRON_ORE = 11,
  GOLD_ORE = 12,
  DIAMOND_ORE = 13,
  // New blocks
  LAVA = 14,
  NETHERRACK = 15,
  NETHER_BRICK = 16,
  SOUL_SAND = 17,
  GLOWSTONE = 18,
  OBSIDIAN = 19,
  NETHER_PORTAL = 20,
  NETHER_QUARTZ_ORE = 21,
}

// Items that can be in inventory but not placed as blocks
export enum ItemType {
  // Mob drops
  BONE = 100,
  RAW_PORKCHOP = 101,
  RAW_BEEF = 102,
  LEATHER = 103,
  FEATHER = 104,
  WOOL = 105,
  STRING = 106,
  GUNPOWDER = 107,
  ROTTEN_FLESH = 108,
  ARROW = 109,
  SPIDER_EYE = 110,
  RAW_CHICKEN = 111,
}

// Combined type for inventory
export type InventoryItemType = BlockType | ItemType;

export const ITEM_NAMES: Record<ItemType, string> = {
  [ItemType.BONE]: 'Bone',
  [ItemType.RAW_PORKCHOP]: 'Raw Porkchop',
  [ItemType.RAW_BEEF]: 'Raw Beef',
  [ItemType.LEATHER]: 'Leather',
  [ItemType.FEATHER]: 'Feather',
  [ItemType.WOOL]: 'Wool',
  [ItemType.STRING]: 'String',
  [ItemType.GUNPOWDER]: 'Gunpowder',
  [ItemType.ROTTEN_FLESH]: 'Rotten Flesh',
  [ItemType.ARROW]: 'Arrow',
  [ItemType.SPIDER_EYE]: 'Spider Eye',
  [ItemType.RAW_CHICKEN]: 'Raw Chicken',
};

export const ITEM_COLORS: Record<ItemType, number> = {
  [ItemType.BONE]: 0xf5f5dc,
  [ItemType.RAW_PORKCHOP]: 0xffaaaa,
  [ItemType.RAW_BEEF]: 0xcc4444,
  [ItemType.LEATHER]: 0x8b4513,
  [ItemType.FEATHER]: 0xffffff,
  [ItemType.WOOL]: 0xf5f5f5,
  [ItemType.STRING]: 0xcccccc,
  [ItemType.GUNPOWDER]: 0x333333,
  [ItemType.ROTTEN_FLESH]: 0x6b4423,
  [ItemType.ARROW]: 0x8b7355,
  [ItemType.SPIDER_EYE]: 0x880000,
  [ItemType.RAW_CHICKEN]: 0xffccaa,
};

// Check if an inventory item type is a placeable block
export function isPlaceableBlock(type: InventoryItemType | null): type is BlockType {
  if (type === null) return false;
  return type < 100 && PLACEABLE_BLOCKS.includes(type as BlockType);
}

// Get name for any inventory item (block or item)
export function getItemName(type: InventoryItemType | null): string {
  if (type === null) return '';
  if (type >= 100) {
    return ITEM_NAMES[type as ItemType] || 'Unknown Item';
  }
  return BLOCK_NAMES[type as BlockType] || 'Unknown Block';
}

export interface BlockColor {
  top: number;
  side: number;
  bottom: number;
}

export const BLOCK_COLORS: Record<BlockType, BlockColor> = {
  [BlockType.AIR]: { top: 0x000000, side: 0x000000, bottom: 0x000000 },
  [BlockType.GRASS]: { top: 0x5d9e3a, side: 0x7b5d3b, bottom: 0x6b4d2b },
  [BlockType.DIRT]: { top: 0x6b4d2b, side: 0x6b4d2b, bottom: 0x6b4d2b },
  [BlockType.STONE]: { top: 0x7d7d7d, side: 0x7d7d7d, bottom: 0x7d7d7d },
  [BlockType.SAND]: { top: 0xdbc67b, side: 0xdbc67b, bottom: 0xdbc67b },
  [BlockType.WATER]: { top: 0x3b8bdb, side: 0x3b8bdb, bottom: 0x3b8bdb },
  [BlockType.WOOD]: { top: 0x8b6914, side: 0x6b4d0a, bottom: 0x8b6914 },
  [BlockType.LEAVES]: { top: 0x2d7a2d, side: 0x2d7a2d, bottom: 0x2d7a2d },
  [BlockType.SNOW]: { top: 0xffffff, side: 0xf0f0f0, bottom: 0xe0e0e0 },
  [BlockType.BEDROCK]: { top: 0x1a1a1a, side: 0x1a1a1a, bottom: 0x1a1a1a },
  [BlockType.COAL_ORE]: { top: 0x4a4a4a, side: 0x4a4a4a, bottom: 0x4a4a4a },
  [BlockType.IRON_ORE]: { top: 0xd8af93, side: 0xd8af93, bottom: 0xd8af93 },
  [BlockType.GOLD_ORE]: { top: 0xfcee4b, side: 0xfcee4b, bottom: 0xfcee4b },
  [BlockType.DIAMOND_ORE]: { top: 0x4aedd9, side: 0x4aedd9, bottom: 0x4aedd9 },
  // New blocks
  [BlockType.LAVA]: { top: 0xff4500, side: 0xff4500, bottom: 0xff4500 },
  [BlockType.NETHERRACK]: { top: 0x6b2020, side: 0x6b2020, bottom: 0x6b2020 },
  [BlockType.NETHER_BRICK]: { top: 0x2d1515, side: 0x2d1515, bottom: 0x2d1515 },
  [BlockType.SOUL_SAND]: { top: 0x4a3c31, side: 0x4a3c31, bottom: 0x4a3c31 },
  [BlockType.GLOWSTONE]: { top: 0xffcc00, side: 0xffcc00, bottom: 0xffcc00 },
  [BlockType.OBSIDIAN]: { top: 0x0f0a18, side: 0x0f0a18, bottom: 0x0f0a18 },
  [BlockType.NETHER_PORTAL]: { top: 0x8b00ff, side: 0x8b00ff, bottom: 0x8b00ff },
  [BlockType.NETHER_QUARTZ_ORE]: { top: 0xe8ddd0, side: 0xe8ddd0, bottom: 0xe8ddd0 },
};

export const BLOCK_TRANSPARENT: Record<BlockType, boolean> = {
  [BlockType.AIR]: true,
  [BlockType.GRASS]: false,
  [BlockType.DIRT]: false,
  [BlockType.STONE]: false,
  [BlockType.SAND]: false,
  [BlockType.WATER]: true,
  [BlockType.WOOD]: false,
  [BlockType.LEAVES]: true,
  [BlockType.SNOW]: false,
  [BlockType.BEDROCK]: false,
  [BlockType.COAL_ORE]: false,
  [BlockType.IRON_ORE]: false,
  [BlockType.GOLD_ORE]: false,
  [BlockType.DIAMOND_ORE]: false,
  // New blocks
  [BlockType.LAVA]: true,
  [BlockType.NETHERRACK]: false,
  [BlockType.NETHER_BRICK]: false,
  [BlockType.SOUL_SAND]: false,
  [BlockType.GLOWSTONE]: false,
  [BlockType.OBSIDIAN]: false,
  [BlockType.NETHER_PORTAL]: true,
  [BlockType.NETHER_QUARTZ_ORE]: false,
};

export const BLOCK_NAMES: Record<BlockType, string> = {
  [BlockType.AIR]: 'Air',
  [BlockType.GRASS]: 'Grass',
  [BlockType.DIRT]: 'Dirt',
  [BlockType.STONE]: 'Stone',
  [BlockType.SAND]: 'Sand',
  [BlockType.WATER]: 'Water',
  [BlockType.WOOD]: 'Wood',
  [BlockType.LEAVES]: 'Leaves',
  [BlockType.SNOW]: 'Snow',
  [BlockType.BEDROCK]: 'Bedrock',
  [BlockType.COAL_ORE]: 'Coal Ore',
  [BlockType.IRON_ORE]: 'Iron Ore',
  [BlockType.GOLD_ORE]: 'Gold Ore',
  [BlockType.DIAMOND_ORE]: 'Diamond Ore',
  // New blocks
  [BlockType.LAVA]: 'Lava',
  [BlockType.NETHERRACK]: 'Netherrack',
  [BlockType.NETHER_BRICK]: 'Nether Brick',
  [BlockType.SOUL_SAND]: 'Soul Sand',
  [BlockType.GLOWSTONE]: 'Glowstone',
  [BlockType.OBSIDIAN]: 'Obsidian',
  [BlockType.NETHER_PORTAL]: 'Nether Portal',
  [BlockType.NETHER_QUARTZ_ORE]: 'Nether Quartz Ore',
};

// Blocks that can be placed by the player
export const PLACEABLE_BLOCKS: BlockType[] = [
  BlockType.DIRT,
  BlockType.GRASS,
  BlockType.STONE,
  BlockType.SAND,
  BlockType.WOOD,
  BlockType.LEAVES,
  BlockType.SNOW,
  BlockType.COAL_ORE,
  BlockType.IRON_ORE,
  BlockType.GOLD_ORE,
  BlockType.DIAMOND_ORE,
  BlockType.NETHERRACK,
  BlockType.NETHER_BRICK,
  BlockType.SOUL_SAND,
  BlockType.GLOWSTONE,
  BlockType.OBSIDIAN,
  BlockType.NETHER_QUARTZ_ORE,
];

// Blocks that emit light
export const BLOCK_LIGHT: Record<BlockType, number> = {
  [BlockType.AIR]: 0,
  [BlockType.GRASS]: 0,
  [BlockType.DIRT]: 0,
  [BlockType.STONE]: 0,
  [BlockType.SAND]: 0,
  [BlockType.WATER]: 0,
  [BlockType.WOOD]: 0,
  [BlockType.LEAVES]: 0,
  [BlockType.SNOW]: 0,
  [BlockType.BEDROCK]: 0,
  [BlockType.COAL_ORE]: 0,
  [BlockType.IRON_ORE]: 0,
  [BlockType.GOLD_ORE]: 0,
  [BlockType.DIAMOND_ORE]: 0,
  [BlockType.LAVA]: 15,
  [BlockType.NETHERRACK]: 0,
  [BlockType.NETHER_BRICK]: 0,
  [BlockType.SOUL_SAND]: 0,
  [BlockType.GLOWSTONE]: 15,
  [BlockType.OBSIDIAN]: 0,
  [BlockType.NETHER_PORTAL]: 11,
  [BlockType.NETHER_QUARTZ_ORE]: 0,
};

// Blocks that damage the player
export const BLOCK_DAMAGE: Record<BlockType, number> = {
  [BlockType.AIR]: 0,
  [BlockType.GRASS]: 0,
  [BlockType.DIRT]: 0,
  [BlockType.STONE]: 0,
  [BlockType.SAND]: 0,
  [BlockType.WATER]: 0,
  [BlockType.WOOD]: 0,
  [BlockType.LEAVES]: 0,
  [BlockType.SNOW]: 0,
  [BlockType.BEDROCK]: 0,
  [BlockType.COAL_ORE]: 0,
  [BlockType.IRON_ORE]: 0,
  [BlockType.GOLD_ORE]: 0,
  [BlockType.DIAMOND_ORE]: 0,
  [BlockType.LAVA]: 4, // Lava damages player
  [BlockType.NETHERRACK]: 0,
  [BlockType.NETHER_BRICK]: 0,
  [BlockType.SOUL_SAND]: 0,
  [BlockType.GLOWSTONE]: 0,
  [BlockType.OBSIDIAN]: 0,
  [BlockType.NETHER_PORTAL]: 0,
  [BlockType.NETHER_QUARTZ_ORE]: 0,
};
