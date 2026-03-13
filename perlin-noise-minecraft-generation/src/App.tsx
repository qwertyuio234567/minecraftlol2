import { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine, GameState, InventorySlot, HOTBAR_SIZE, INVENTORY_ROWS, INVENTORY_COLS } from './game/engine';
import { BlockType, ItemType, InventoryItemType, BLOCK_NAMES, ITEM_NAMES } from './game/blocks';

// Get name for any inventory item (block or item)
function getItemDisplayName(itemType: InventoryItemType | null): string {
  if (itemType === null) return '';
  // ItemType values are 100+, BlockType values are 0-99
  if (typeof itemType === 'number') {
    if (itemType >= 100) {
      // It's an item (bone, meat, etc.)
      return ITEM_NAMES[itemType as ItemType] || 'Unknown Item';
    } else {
      // It's a block
      return BLOCK_NAMES[itemType as BlockType] || 'Unknown Block';
    }
  }
  return 'Unknown';
}

// Minecraft-style Main Menu Component
function MainMenu({ onStartGame }: { onStartGame: (seed: string) => void }) {
  const [screen, setScreen] = useState<'main' | 'singleplayer' | 'settings'>('main');
  const [seed, setSeed] = useState('');
  const [worldName, setWorldName] = useState('New World');
  const [splashText] = useState(() => {
    const splashes = [
      'Now with mobs!', 'Procedurally generated!', 'Perlin noise!', 
      'Also try Terraria!', '100% JavaScript!', 'Made with Three.js!',
      'Infinite worlds!', 'Now in 3D!', 'Watch out for creepers!',
      'Punch trees!', 'Build anything!', 'Mine diamonds!', 'Pet the wolves!'
    ];
    return splashes[Math.floor(Math.random() * splashes.length)];
  });

  const handlePlay = () => {
    onStartGame(seed || String(Math.floor(Math.random() * 999999999)));
  };

  // Minecraft-style button component
  const MenuButton = ({ 
    children, 
    onClick, 
    disabled = false,
    width = 'w-80',
  }: { 
    children: React.ReactNode; 
    onClick?: () => void; 
    disabled?: boolean;
    width?: string;
  }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${width} py-2.5 text-base font-medium transition-all border-2 relative overflow-hidden ${
        disabled 
          ? 'cursor-not-allowed' 
          : 'hover:border-white active:translate-y-0.5'
      }`}
      style={{
        fontFamily: 'monospace',
        background: disabled 
          ? 'linear-gradient(to bottom, #3a3a3a 0%, #2a2a2a 50%, #1a1a1a 100%)'
          : 'linear-gradient(to bottom, #7a7a7a 0%, #5a5a5a 40%, #4a4a4a 60%, #3a3a3a 100%)',
        borderColor: disabled ? '#1a1a1a' : '#222',
        borderBottomColor: disabled ? '#1a1a1a' : '#111',
        borderBottomWidth: '4px',
        color: disabled ? '#5a5a5a' : 'white',
        textShadow: disabled ? 'none' : '2px 2px 0 #1a1a1a',
        imageRendering: 'pixelated'
      }}
    >
      {!disabled && (
        <div 
          className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity"
          style={{
            background: 'linear-gradient(to bottom, #6a9a4a 0%, #4a7a3a 40%, #3a6a2a 60%, #2a5a1a 100%)',
          }}
        />
      )}
      <span className="relative z-10">{children}</span>
    </button>
  );

  // Dirt background pattern
  const DirtBackground = () => (
    <div 
      className="absolute inset-0"
      style={{
        backgroundColor: '#5d4037',
        backgroundImage: `
          repeating-conic-gradient(#4a3428 0% 25%, #5d4037 0% 50%) 
          50% / 16px 16px
        `,
      }}
    >
      {/* Noise overlay */}
      <div className="absolute inset-0" style={{
        background: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'4\' /%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.15\'/%3E%3C/svg%3E")',
        opacity: 0.5
      }} />
      {/* Vignette */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.6) 100%)'
        }}
      />
    </div>
  );

  // Minecraft logo component
  const MinecraftLogo = () => (
    <div className="relative mb-4 select-none">
      {/* Logo container */}
      <div className="relative">
        {/* 3D shadow layers */}
        <h1 
          className="absolute text-5xl md:text-6xl lg:text-7xl font-bold tracking-wider"
          style={{
            fontFamily: 'monospace',
            color: '#1a3a1a',
            top: '6px',
            left: '6px',
            letterSpacing: '3px'
          }}
        >
          MINECRAFT
        </h1>
        <h1 
          className="absolute text-5xl md:text-6xl lg:text-7xl font-bold tracking-wider"
          style={{
            fontFamily: 'monospace',
            color: '#2a4a2a',
            top: '4px',
            left: '4px',
            letterSpacing: '3px'
          }}
        >
          MINECRAFT
        </h1>
        {/* Main text with gradient */}
        <h1 
          className="relative text-5xl md:text-6xl lg:text-7xl font-bold tracking-wider"
          style={{
            fontFamily: 'monospace',
            background: 'linear-gradient(to bottom, #7dff7d 0%, #3da83d 40%, #2d8a2d 60%, #1d6a1d 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '3px',
            filter: 'drop-shadow(0 0 10px rgba(100, 255, 100, 0.3))'
          }}
        >
          MINECRAFT
        </h1>
      </div>
      {/* Subtitle */}
      <div 
        className="text-center text-yellow-300 text-base mt-2"
        style={{ 
          fontFamily: 'monospace',
          textShadow: '2px 2px 0 #1a1a1a'
        }}
      >
        Web Edition
      </div>
    </div>
  );

  // Main menu screen
  if (screen === 'main') {
    return (
      <div className="w-full h-screen flex flex-col items-center justify-center relative overflow-hidden">
        <DirtBackground />
        
        <div className="relative z-10 flex flex-col items-center">
          <MinecraftLogo />

          {/* Splash text */}
          <div 
            className="absolute top-24 -right-8 text-yellow-300 text-sm font-bold transform rotate-[-15deg] animate-bounce origin-left"
            style={{ 
              fontFamily: 'monospace',
              textShadow: '1px 1px 0 #1a1a1a',
              animation: 'pulse 1.5s ease-in-out infinite'
            }}
          >
            {splashText}
          </div>

          {/* Menu buttons */}
          <div className="flex flex-col gap-2 mt-12">
            <MenuButton onClick={() => setScreen('singleplayer')}>
              Singleplayer
            </MenuButton>
            <MenuButton disabled>
              Multiplayer (Coming Soon)
            </MenuButton>
          </div>
          
          <div className="flex flex-col gap-2 mt-4">
            <MenuButton onClick={() => setScreen('settings')}>
              Options...
            </MenuButton>
          </div>
          
          <div className="flex gap-2 mt-4">
            <MenuButton width="w-[156px]" disabled>
              Mods
            </MenuButton>
            <MenuButton width="w-[156px]" disabled>
              Realms
            </MenuButton>
          </div>

          {/* Version info */}
          <div className="flex justify-between w-80 mt-8">
            <div 
              className="text-white text-xs opacity-60"
              style={{ fontFamily: 'monospace' }}
            >
              Minecraft Web 1.0.0
            </div>
            <div 
              className="text-white text-xs opacity-60"
              style={{ fontFamily: 'monospace' }}
            >
              Three.js + React
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Singleplayer / Create World screen
  if (screen === 'singleplayer') {
    return (
      <div className="w-full h-screen flex flex-col items-center justify-center relative overflow-hidden">
        <DirtBackground />

        <div className="relative z-10 flex flex-col items-center">
          {/* Title */}
          <h2 
            className="text-3xl font-bold text-white mb-8"
            style={{ 
              fontFamily: 'monospace',
              textShadow: '2px 2px 0 #1a1a1a'
            }}
          >
            Create New World
          </h2>

          {/* World settings panel */}
          <div 
            className="p-6 mb-6 rounded"
            style={{
              background: 'rgba(0, 0, 0, 0.5)',
              border: '2px solid #333'
            }}
          >
            {/* World Name */}
            <div className="mb-6">
              <label 
                className="block text-gray-300 text-sm mb-2"
                style={{ fontFamily: 'monospace' }}
              >
                World Name
              </label>
              <input
                type="text"
                value={worldName}
                onChange={(e) => setWorldName(e.target.value)}
                className="w-72 px-4 py-2 text-base outline-none focus:border-green-500 transition-colors"
                style={{
                  fontFamily: 'monospace',
                  background: '#1a1a1a',
                  border: '2px solid #4a4a4a',
                  color: 'white'
                }}
              />
            </div>

            {/* Seed */}
            <div className="mb-4">
              <label 
                className="block text-gray-300 text-sm mb-2"
                style={{ fontFamily: 'monospace' }}
              >
                Seed for the World Generator
              </label>
              <input
                type="text"
                value={seed}
                onChange={(e) => setSeed(e.target.value)}
                placeholder="Leave blank for random"
                className="w-72 px-4 py-2 text-base outline-none focus:border-green-500 transition-colors"
                style={{
                  fontFamily: 'monospace',
                  background: '#1a1a1a',
                  border: '2px solid #4a4a4a',
                  color: 'white'
                }}
              />
              <div 
                className="text-gray-500 text-xs mt-2"
                style={{ fontFamily: 'monospace' }}
              >
                💡 Same seed = Same world (reproducible terrain)
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-4">
            <MenuButton width="w-40" onClick={handlePlay}>
              Create World
            </MenuButton>
            <MenuButton width="w-40" onClick={() => setScreen('main')}>
              Cancel
            </MenuButton>
          </div>
        </div>
      </div>
    );
  }

  // Settings screen
  if (screen === 'settings') {
    return (
      <div className="w-full h-screen flex flex-col items-center justify-center relative overflow-hidden">
        <DirtBackground />

        <div className="relative z-10 flex flex-col items-center">
          {/* Title */}
          <h2 
            className="text-3xl font-bold text-white mb-8"
            style={{ 
              fontFamily: 'monospace',
              textShadow: '2px 2px 0 #1a1a1a'
            }}
          >
            Options
          </h2>

          {/* Settings panel */}
          <div 
            className="p-6 mb-6 rounded"
            style={{
              background: 'rgba(0, 0, 0, 0.5)',
              border: '2px solid #333'
            }}
          >
            {/* Controls info */}
            <div className="text-white" style={{ fontFamily: 'monospace' }}>
              <div className="text-green-400 font-bold text-lg mb-3">🎮 Controls</div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                <div className="text-gray-300">W A S D</div>
                <div className="text-gray-500">Move</div>
                <div className="text-gray-300">Mouse</div>
                <div className="text-gray-500">Look around</div>
                <div className="text-gray-300">Space</div>
                <div className="text-gray-500">Jump / Swim</div>
                <div className="text-gray-300">E</div>
                <div className="text-gray-500">Inventory</div>
                <div className="text-gray-300">Left Click</div>
                <div className="text-gray-500">Break / Attack</div>
                <div className="text-gray-300">Right Click</div>
                <div className="text-gray-500">Place / Use item</div>
                <div className="text-gray-300">1-9 / Scroll</div>
                <div className="text-gray-500">Select slot</div>
                <div className="text-gray-300">ESC</div>
                <div className="text-gray-500">Pause / Release mouse</div>
              </div>
              
              <div className="text-yellow-400 font-bold text-lg mt-6 mb-3">⚡ Features</div>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>• Procedural terrain with Perlin noise</li>
                <li>• Day/night cycle with time</li>
                <li>• Mobs: Pig, Cow, Sheep, Chicken, Wolf</li>
                <li>• Hostile: Zombie, Skeleton, Creeper, Spider</li>
                <li>• Nether dimension via obsidian portal</li>
                <li>• Full inventory system (36 slots)</li>
                <li>• Wolf taming with bones!</li>
              </ul>
            </div>
          </div>

          {/* Done button */}
          <MenuButton onClick={() => setScreen('main')}>
            Done
          </MenuButton>
        </div>
      </div>
    );
  }

  return null;
}

// Block texture colors for inventory display
const BLOCK_TEXTURE_COLORS: Record<BlockType, { top: string; side: string }> = {
  [BlockType.AIR]: { top: '#000', side: '#000' },
  [BlockType.GRASS]: { top: '#59a83c', side: '#866043' },
  [BlockType.DIRT]: { top: '#866043', side: '#866043' },
  [BlockType.STONE]: { top: '#808080', side: '#707070' },
  [BlockType.SAND]: { top: '#dbc67b', side: '#d4bf74' },
  [BlockType.WATER]: { top: '#3b8bdb', side: '#3580cf' },
  [BlockType.WOOD]: { top: '#b49058', side: '#6b4d0a' },
  [BlockType.LEAVES]: { top: '#2d7a2d', side: '#3c963c' },
  [BlockType.SNOW]: { top: '#fafaff', side: '#f0f0f5' },
  [BlockType.BEDROCK]: { top: '#2a2a2a', side: '#1a1a1a' },
  [BlockType.COAL_ORE]: { top: '#4a4a4a', side: '#3a3a3a' },
  [BlockType.IRON_ORE]: { top: '#d8af93', side: '#c9a085' },
  [BlockType.GOLD_ORE]: { top: '#fcee4b', side: '#e8d940' },
  [BlockType.DIAMOND_ORE]: { top: '#4aedd9', side: '#3addc9' },
  // New Nether blocks
  [BlockType.LAVA]: { top: '#ff6600', side: '#ff3300' },
  [BlockType.NETHERRACK]: { top: '#6b2020', side: '#5a1a1a' },
  [BlockType.NETHER_BRICK]: { top: '#2d1515', side: '#251010' },
  [BlockType.SOUL_SAND]: { top: '#4a3c31', side: '#3d3025' },
  [BlockType.GLOWSTONE]: { top: '#ffcc00', side: '#e8b800' },
  [BlockType.OBSIDIAN]: { top: '#0f0a18', side: '#0a0510' },
  [BlockType.NETHER_PORTAL]: { top: '#8b00ff', side: '#7700dd' },
  [BlockType.NETHER_QUARTZ_ORE]: { top: '#e8ddd0', side: '#d8cdc0' },
};

// Item colors/icons for non-block items
const ITEM_DISPLAY_COLORS: Record<ItemType, string> = {
  [ItemType.BONE]: '#f0f0e0',
  [ItemType.RAW_PORKCHOP]: '#ff9999',
  [ItemType.RAW_BEEF]: '#cc4444',
  [ItemType.LEATHER]: '#8b4513',
  [ItemType.FEATHER]: '#ffffff',
  [ItemType.WOOL]: '#f8f8f8',
  [ItemType.STRING]: '#cccccc',
  [ItemType.GUNPOWDER]: '#333333',
  [ItemType.ROTTEN_FLESH]: '#669933',
  [ItemType.ARROW]: '#8b7355',
  [ItemType.SPIDER_EYE]: '#880000',
  [ItemType.RAW_CHICKEN]: '#ffccaa',
};

// Item emoji icons
const ITEM_EMOJI: Record<ItemType, string> = {
  [ItemType.BONE]: '🦴',
  [ItemType.RAW_PORKCHOP]: '🥩',
  [ItemType.RAW_BEEF]: '🥩',
  [ItemType.LEATHER]: '🟤',
  [ItemType.FEATHER]: '🪶',
  [ItemType.WOOL]: '🧶',
  [ItemType.STRING]: '🧵',
  [ItemType.GUNPOWDER]: '💥',
  [ItemType.ROTTEN_FLESH]: '🧟',
  [ItemType.ARROW]: '🏹',
  [ItemType.SPIDER_EYE]: '👁️',
  [ItemType.RAW_CHICKEN]: '🍗',
};

function InventoryIcon({ itemType, size = 32 }: { itemType: InventoryItemType | null; size?: number }) {
  if (itemType === null) return null;
  
  // Check if it's an item (number >= 100) vs block (number < 100)
  if (typeof itemType === 'number') {
    // Items like bones, meat, etc. are >= 100
    if (itemType >= 100) {
      const emoji = ITEM_EMOJI[itemType as ItemType];
      const bgColor = ITEM_DISPLAY_COLORS[itemType as ItemType] || '#888';
      
      return (
        <div 
          className="flex items-center justify-center rounded"
          style={{ 
            width: size, 
            height: size,
            background: `radial-gradient(circle, ${bgColor}40, transparent)`,
            fontSize: size * 0.7
          }}
        >
          {emoji || '?'}
        </div>
      );
    }
    
    // It's a block type
    const colors = BLOCK_TEXTURE_COLORS[itemType as BlockType];
    if (!colors) return null;
    
    const s = size;
    const h = s * 0.3;

    return (
      <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        {/* Left face */}
        <polygon
          points={`0,${h + (s - h) / 2} ${s / 2},${h} ${s / 2},${s - h / 2} 0,${s}`}
          fill={colors.side}
          stroke="#000"
          strokeWidth="0.5"
        />
        {/* Right face */}
        <polygon
          points={`${s / 2},${h} ${s},${h + (s - h) / 2} ${s},${s} ${s / 2},${s - h / 2}`}
          fill={colors.side}
          stroke="#000"
          strokeWidth="0.5"
          style={{ filter: 'brightness(0.8)' }}
        />
        {/* Top face */}
        <polygon
          points={`${s / 2},0 ${s},${h} ${s / 2},${h * 2} 0,${h}`}
          fill={colors.top}
          stroke="#000"
          strokeWidth="0.5"
        />
      </svg>
    );
  }
  
  return null;
}

function InventorySlotComponent({ 
  slot, 
  index, 
  isSelected,
  showNumber = true,
  onClick
}: { 
  slot: InventorySlot; 
  index: number; 
  isSelected: boolean;
  showNumber?: boolean;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`relative w-12 h-12 rounded flex items-center justify-center transition-all cursor-pointer ${
        isSelected
          ? 'ring-2 ring-white bg-gray-600 scale-110'
          : 'bg-gray-800 hover:bg-gray-700 hover:ring-1 hover:ring-yellow-400 border border-gray-600'
      }`}
    >
      {slot.blockType !== null && slot.count > 0 && (
        <>
          <InventoryIcon itemType={slot.blockType} size={32} />
          <span className="absolute bottom-0 right-0.5 text-xs font-bold text-white drop-shadow-lg">
            {slot.count}
          </span>
        </>
      )}
      {showNumber && (
        <span className="absolute -top-0.5 left-0.5 text-[10px] text-gray-400">
          {index + 1}
        </span>
      )}
    </div>
  );
}

function InventoryHotbar({ inventory, selectedSlot }: { inventory: InventorySlot[]; selectedSlot: number }) {
  return (
    <div className="flex gap-1 bg-black/70 p-2 rounded-lg border-2 border-gray-600">
      {Array.from({ length: HOTBAR_SIZE }).map((_, index) => (
        <InventorySlotComponent
          key={index}
          slot={inventory[index] || { blockType: null, count: 0 }}
          index={index}
          isSelected={index === selectedSlot}
        />
      ))}
    </div>
  );
}

function SelectedBlockDisplay({ inventory, selectedSlot }: { inventory: InventorySlot[]; selectedSlot: number }) {
  const slot = inventory[selectedSlot];
  if (!slot || slot.blockType === null) return null;

  const itemName = getItemDisplayName(slot.blockType);
  
  return (
    <div className="text-white text-center mt-2 text-sm font-medium opacity-80">
      {itemName}
    </div>
  );
}

function PlayerModel() {
  // Simple isometric player model
  return (
    <div className="relative w-32 h-48">
      {/* Head */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 w-12 h-12 bg-amber-200 border-2 border-amber-800">
        {/* Face */}
        <div className="absolute top-2 left-2 w-2 h-2 bg-black"></div>
        <div className="absolute top-2 right-2 w-2 h-2 bg-black"></div>
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-4 h-1 bg-amber-900"></div>
      </div>
      
      {/* Body */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 w-12 h-16 bg-cyan-600 border-2 border-cyan-800"></div>
      
      {/* Arms */}
      <div className="absolute top-16 left-4 w-4 h-14 bg-cyan-600 border-2 border-cyan-800"></div>
      <div className="absolute top-16 right-4 w-4 h-14 bg-cyan-600 border-2 border-cyan-800"></div>
      
      {/* Legs */}
      <div className="absolute top-32 left-1/2 -translate-x-1/2 -ml-3 w-5 h-12 bg-blue-900 border-2 border-blue-950"></div>
      <div className="absolute top-32 left-1/2 -translate-x-1/2 ml-3 w-5 h-12 bg-blue-900 border-2 border-blue-950"></div>
    </div>
  );
}

// Cheat Console - Press T or / to open
function CheatConsole({ 
  isOpen, 
  onClose, 
  engine,
  gameState 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  engine: GameEngine | null;
  gameState: GameState;
}) {
  const [command, setCommand] = useState('');
  const [history, setHistory] = useState<{cmd: string; result: string; success: boolean}[]>([]);
  const [showQuickPanel, setShowQuickPanel] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const addResult = (cmd: string, result: string, success = true) => {
    setHistory(prev => [...prev.slice(-15), { cmd, result, success }]);
  };

  const executeCommand = (cmd: string) => {
    if (!cmd.trim()) return;
    
    const parts = cmd.trim().toLowerCase().split(' ');
    const cmdName = parts[0].replace('/', '');
    const args = parts.slice(1);

    try {
      switch (cmdName) {
        case 'help':
          addResult(cmd, `📖 Available Commands:
/heal - Restore full health
/god - Toggle god mode (invincibility)
/fly - Toggle fly mode
/noclip - Walk through blocks
/speed <1-10> - Set speed multiplier
/tp <x> <y> <z> - Teleport to coordinates
/spawn - Teleport to spawn
/time <day|night|noon> - Set time
/fill - Fill inventory with all blocks
/clear - Clear inventory
/give <item> [count] - Give items
/killall - Kill all entities
/summon <mob> [count] - Spawn entities
/nether - Go to Nether
/overworld - Go to Overworld
/seed - Show world seed`);
          break;
        case 'heal':
          engine?.setHealth(20);
          addResult(cmd, '❤️ Health restored to 20!');
          break;
        case 'god':
          if (engine) {
            engine.godMode = !engine.godMode;
            addResult(cmd, `🛡️ God mode ${engine.godMode ? 'ON - You are invincible!' : 'OFF'}`);
          }
          break;
        case 'fly':
          engine?.toggleFlyMode();
          addResult(cmd, `🪽 Fly mode ${engine?.flyMode ? 'ON' : 'OFF'}`);
          break;
        case 'noclip':
          if (engine) {
            engine.noClip = !engine.noClip;
            addResult(cmd, `👻 No-clip ${engine.noClip ? 'ON - Walk through blocks!' : 'OFF'}`);
          }
          break;
        case 'speed':
          const speed = Math.max(1, Math.min(10, parseFloat(args[0]) || 1));
          if (engine) engine.speedMultiplier = speed;
          addResult(cmd, `🏃 Speed set to ${speed}x`);
          break;
        case 'tp':
          const x = parseFloat(args[0]) || 0;
          const y = parseFloat(args[1]) || 50;
          const z = parseFloat(args[2]) || 0;
          engine?.teleportTo(x, y, z);
          addResult(cmd, `📍 Teleported to ${x}, ${y}, ${z}`);
          break;
        case 'spawn':
          engine?.teleportToSpawn();
          addResult(cmd, '🏠 Teleported to spawn!');
          break;
        case 'time':
          const times: Record<string, number> = { day: 0.25, noon: 0.5, sunset: 0.75, night: 0, midnight: 0, sunrise: 0.25 };
          const timeVal = times[args[0]] ?? parseFloat(args[0]) ?? 0.25;
          engine?.setTime(timeVal);
          addResult(cmd, `🕐 Time set to ${args[0] || timeVal}`);
          break;
        case 'fill':
          engine?.fillInventory();
          addResult(cmd, '🎒 Inventory filled with all blocks!');
          break;
        case 'clear':
          engine?.clearInventory();
          addResult(cmd, '🗑️ Inventory cleared!');
          break;
        case 'give':
          const itemMap: Record<string, number> = {
            dirt: 2, stone: 3, sand: 4, wood: 6, leaves: 7, snow: 8, bedrock: 9,
            coal: 10, iron: 11, gold: 12, diamond: 13, obsidian: 14, netherrack: 15,
            netherbrick: 16, soulsand: 17, glowstone: 18
          };
          const item = itemMap[args[0]];
          const count = parseInt(args[1]) || 64;
          if (item) {
            engine?.giveItem(item, count);
            addResult(cmd, `📦 Gave ${count}x ${args[0]}`);
          } else {
            addResult(cmd, `❌ Unknown item: ${args[0]}. Try: ${Object.keys(itemMap).join(', ')}`, false);
          }
          break;
        case 'killall':
          engine?.killAllEntities();
          addResult(cmd, '☠️ All entities killed!');
          break;
        case 'summon':
          const mobCount = parseInt(args[1]) || 5;
          if (args[0] === 'wolf' || args[0] === 'wolves') {
            engine?.spawnWolves(mobCount);
            addResult(cmd, `🐺 Spawned ${mobCount} wolves!`);
          } else if (['zombie', 'skeleton', 'creeper', 'spider'].includes(args[0])) {
            engine?.spawnMonsters(mobCount);
            addResult(cmd, `👹 Spawned ${mobCount} monsters!`);
          } else if (['pig', 'cow', 'sheep', 'chicken'].includes(args[0])) {
            engine?.spawnAnimals(mobCount);
            addResult(cmd, `🐷 Spawned ${mobCount} animals!`);
          } else {
            addResult(cmd, `❌ Unknown mob: ${args[0]}`, false);
          }
          break;
        case 'nether':
          engine?.goToNether();
          addResult(cmd, '🔥 Welcome to the Nether!');
          break;
        case 'overworld':
          engine?.goToOverworld();
          addResult(cmd, '🌍 Welcome back to the Overworld!');
          break;
        case 'seed':
          addResult(cmd, `🌱 World seed: ${engine?.seed || 'unknown'}`);
          break;
        case 'pos':
          const pos = engine?.camera?.position;
          addResult(cmd, pos ? `📍 Position: ${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}` : 'Unknown');
          break;
        default:
          addResult(cmd, `❌ Unknown command: ${cmdName}. Type /help for commands.`, false);
      }
    } catch (e) {
      addResult(cmd, `❌ Error: ${e}`, false);
    }
    
    setCommand('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-gray-900 border-4 border-gray-700 rounded-lg w-[950px] max-h-[650px] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-900 to-purple-700 px-4 py-3 flex justify-between items-center">
          <h2 className="text-white font-bold text-xl flex items-center gap-2">
            ⚡ Cheat Console
            <span className="text-sm font-normal text-purple-200">(Press T or / to toggle)</span>
          </h2>
          <button onClick={onClose} className="text-white hover:text-red-400 text-2xl leading-none">&times;</button>
        </div>

        {/* Status Bar */}
        <div className="bg-gray-800 px-4 py-2 flex gap-4 text-sm border-b border-gray-700 flex-wrap">
          <span className="text-red-400">❤️ Health: {gameState.health}/{gameState.maxHealth}</span>
          <span className={engine?.flyMode ? 'text-green-400' : 'text-gray-500'}>🪽 Fly: {engine?.flyMode ? 'ON' : 'OFF'}</span>
          <span className={engine?.godMode ? 'text-yellow-400' : 'text-gray-500'}>🛡️ God: {engine?.godMode ? 'ON' : 'OFF'}</span>
          <span className={engine?.noClip ? 'text-cyan-400' : 'text-gray-500'}>👻 NoClip: {engine?.noClip ? 'ON' : 'OFF'}</span>
          <span className={(engine?.speedMultiplier || 1) > 1 ? 'text-orange-400' : 'text-gray-500'}>🏃 Speed: {(engine?.speedMultiplier || 1).toFixed(1)}x</span>
          <span className="text-purple-400">🌍 {gameState.dimension}</span>
        </div>

        {/* Tab Buttons */}
        <div className="bg-gray-800 px-4 py-2 flex gap-2 border-b border-gray-700">
          <button 
            onClick={() => setShowQuickPanel(true)}
            className={`px-4 py-1.5 rounded text-sm font-medium transition-colors ${showQuickPanel ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
          >
            ⚡ Quick Cheats
          </button>
          <button 
            onClick={() => setShowQuickPanel(false)}
            className={`px-4 py-1.5 rounded text-sm font-medium transition-colors ${!showQuickPanel ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
          >
            💬 Console
          </button>
        </div>

        {showQuickPanel ? (
          /* Quick Cheats Panel */
          <div className="p-4 grid grid-cols-4 gap-3 max-h-[450px] overflow-y-auto">
            {/* Player */}
            <div className="bg-gray-800 rounded-lg p-3">
              <h3 className="text-red-400 font-bold mb-3 flex items-center gap-2">🎮 Player</h3>
              <div className="space-y-2">
                <button onClick={() => executeCommand('/heal')} className="w-full bg-red-600 hover:bg-red-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  ❤️ Full Health
                </button>
                <button onClick={() => executeCommand('/god')} className={`w-full ${engine?.godMode ? 'bg-yellow-600' : 'bg-gray-600'} hover:bg-yellow-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors`}>
                  🛡️ God Mode {engine?.godMode ? '(ON)' : '(OFF)'}
                </button>
                <button onClick={() => executeCommand('/fly')} className={`w-full ${engine?.flyMode ? 'bg-cyan-600' : 'bg-gray-600'} hover:bg-cyan-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors`}>
                  🪽 Fly Mode {engine?.flyMode ? '(ON)' : '(OFF)'}
                </button>
                <button onClick={() => executeCommand('/noclip')} className={`w-full ${engine?.noClip ? 'bg-purple-600' : 'bg-gray-600'} hover:bg-purple-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors`}>
                  👻 No-Clip {engine?.noClip ? '(ON)' : '(OFF)'}
                </button>
                
                {/* Custom Speed Slider */}
                <div className="bg-gray-700 rounded p-2 mt-2">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-orange-400 text-xs font-bold">🏃 Custom Speed</span>
                    <span className="text-white text-xs font-mono bg-orange-600 px-2 py-0.5 rounded">
                      {(engine?.speedMultiplier || 1).toFixed(1)}x
                    </span>
                  </div>
                  <input 
                    type="range" 
                    min="0.5" 
                    max="20" 
                    step="0.5"
                    value={engine?.speedMultiplier || 1}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (engine) engine.speedMultiplier = val;
                      addResult(`/speed ${val}`, `🏃 Speed set to ${val}x`);
                    }}
                    className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-orange-500"
                    style={{
                      background: `linear-gradient(to right, #f97316 0%, #f97316 ${((engine?.speedMultiplier || 1) - 0.5) / 19.5 * 100}%, #4b5563 ${((engine?.speedMultiplier || 1) - 0.5) / 19.5 * 100}%, #4b5563 100%)`
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                    <span>0.5x</span>
                    <span>5x</span>
                    <span>10x</span>
                    <span>20x</span>
                  </div>
                </div>
                
                {/* Speed Preset Buttons */}
                <div className="flex gap-1 flex-wrap">
                  <button onClick={() => { if (engine) engine.speedMultiplier = 0.5; addResult('/speed 0.5', '🐌 Slow speed'); }} 
                    className={`flex-1 ${engine?.speedMultiplier === 0.5 ? 'bg-orange-600' : 'bg-gray-600'} hover:bg-orange-500 text-white py-1 px-2 rounded text-xs font-medium transition-colors`}>
                    0.5x
                  </button>
                  <button onClick={() => { if (engine) engine.speedMultiplier = 1; addResult('/speed 1', '🚶 Normal speed'); }} 
                    className={`flex-1 ${engine?.speedMultiplier === 1 ? 'bg-orange-600' : 'bg-gray-600'} hover:bg-orange-500 text-white py-1 px-2 rounded text-xs font-medium transition-colors`}>
                    1x
                  </button>
                  <button onClick={() => { if (engine) engine.speedMultiplier = 2; addResult('/speed 2', '🏃 Speed 2x'); }} 
                    className={`flex-1 ${engine?.speedMultiplier === 2 ? 'bg-orange-600' : 'bg-gray-600'} hover:bg-orange-500 text-white py-1 px-2 rounded text-xs font-medium transition-colors`}>
                    2x
                  </button>
                  <button onClick={() => { if (engine) engine.speedMultiplier = 5; addResult('/speed 5', '🏃 Speed 5x'); }} 
                    className={`flex-1 ${engine?.speedMultiplier === 5 ? 'bg-orange-600' : 'bg-gray-600'} hover:bg-orange-500 text-white py-1 px-2 rounded text-xs font-medium transition-colors`}>
                    5x
                  </button>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { if (engine) engine.speedMultiplier = 10; addResult('/speed 10', '🚀 Speed 10x'); }} 
                    className={`flex-1 ${engine?.speedMultiplier === 10 ? 'bg-red-600' : 'bg-gray-600'} hover:bg-red-500 text-white py-1 px-2 rounded text-xs font-medium transition-colors`}>
                    10x
                  </button>
                  <button onClick={() => { if (engine) engine.speedMultiplier = 15; addResult('/speed 15', '⚡ Speed 15x'); }} 
                    className={`flex-1 ${engine?.speedMultiplier === 15 ? 'bg-red-600' : 'bg-gray-600'} hover:bg-red-500 text-white py-1 px-2 rounded text-xs font-medium transition-colors`}>
                    15x
                  </button>
                  <button onClick={() => { if (engine) engine.speedMultiplier = 20; addResult('/speed 20', '💨 MAX SPEED!'); }} 
                    className={`flex-1 ${engine?.speedMultiplier === 20 ? 'bg-red-600' : 'bg-gray-600'} hover:bg-red-500 text-white py-1 px-2 rounded text-xs font-medium transition-colors`}>
                    20x
                  </button>
                </div>
              </div>
            </div>

            {/* World */}
            <div className="bg-gray-800 rounded-lg p-3">
              <h3 className="text-yellow-400 font-bold mb-3 flex items-center gap-2">🌍 World</h3>
              <div className="space-y-2">
                <button onClick={() => executeCommand('/time day')} className="w-full bg-yellow-600 hover:bg-yellow-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  ☀️ Set Day
                </button>
                <button onClick={() => executeCommand('/time night')} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🌙 Set Night
                </button>
                <button onClick={() => executeCommand('/nether')} className="w-full bg-red-700 hover:bg-red-600 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🔥 Go to Nether
                </button>
                <button onClick={() => executeCommand('/overworld')} className="w-full bg-green-600 hover:bg-green-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🌍 Go to Overworld
                </button>
                <button onClick={() => executeCommand('/spawn')} className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🏠 Teleport Spawn
                </button>
                <button onClick={() => executeCommand('/tp 0 100 0')} className="w-full bg-gray-600 hover:bg-gray-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  ⬆️ Teleport Up 100
                </button>
                <button onClick={() => {
                  engine?.teleportTo(2500, 100, 2500);
                  addResult('/tp farlands', '🌀 Welcome to the Far Lands! (2500, 100, 2500)');
                }} className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🌀 Go to Far Lands
                </button>
                <button onClick={() => {
                  engine?.teleportTo(5000, 100, 5000);
                  addResult('/tp extreme farlands', '💀 Welcome to EXTREME Far Lands! (5000, 100, 5000)');
                }} className="w-full bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-500 hover:to-pink-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  💀 Extreme Far Lands
                </button>
              </div>
            </div>

            {/* Teleport with Coordinates */}
            <div className="bg-gray-800 rounded-lg p-3">
              <h3 className="text-cyan-400 font-bold mb-3 flex items-center gap-2">📍 Teleport</h3>
              <div className="space-y-2">
                {/* Current Position Display */}
                <div className="bg-gray-700 rounded p-2 text-xs">
                  <div className="text-gray-400 mb-1">Current Position:</div>
                  <div className="flex gap-2 text-white font-mono">
                    <span className="text-red-400">X: {engine?.camera?.position.x.toFixed(1) || 0}</span>
                    <span className="text-green-400">Y: {engine?.camera?.position.y.toFixed(1) || 0}</span>
                    <span className="text-blue-400">Z: {engine?.camera?.position.z.toFixed(1) || 0}</span>
                  </div>
                </div>
                
                {/* Coordinate Inputs */}
                <div className="space-y-1">
                  <div className="flex gap-1">
                    <div className="flex-1">
                      <label className="text-red-400 text-xs">X</label>
                      <input 
                        type="number" 
                        id="tp-x"
                        defaultValue="0"
                        className="w-full bg-gray-900 border border-gray-600 text-white px-2 py-1 rounded text-sm font-mono focus:border-cyan-400 outline-none"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-green-400 text-xs">Y</label>
                      <input 
                        type="number" 
                        id="tp-y"
                        defaultValue="80"
                        className="w-full bg-gray-900 border border-gray-600 text-white px-2 py-1 rounded text-sm font-mono focus:border-cyan-400 outline-none"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-blue-400 text-xs">Z</label>
                      <input 
                        type="number" 
                        id="tp-z"
                        defaultValue="0"
                        className="w-full bg-gray-900 border border-gray-600 text-white px-2 py-1 rounded text-sm font-mono focus:border-cyan-400 outline-none"
                      />
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      const x = parseFloat((document.getElementById('tp-x') as HTMLInputElement)?.value) || 0;
                      const y = parseFloat((document.getElementById('tp-y') as HTMLInputElement)?.value) || 80;
                      const z = parseFloat((document.getElementById('tp-z') as HTMLInputElement)?.value) || 0;
                      engine?.teleportTo(x, y, z);
                      addResult(`/tp ${x} ${y} ${z}`, `📍 Teleported to ${x}, ${y}, ${z}`);
                    }}
                    className="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-2 px-3 rounded text-sm font-bold transition-colors"
                  >
                    📍 Teleport to Coordinates
                  </button>
                </div>

                {/* Quick Teleport Presets */}
                <div className="flex gap-1 flex-wrap mt-2">
                  <button 
                    onClick={() => {
                      engine?.teleportTo(0, 80, 0);
                      addResult('/tp 0 80 0', '📍 Teleported to origin');
                    }}
                    className="flex-1 bg-gray-600 hover:bg-gray-500 text-white py-1 px-2 rounded text-xs transition-colors"
                  >
                    Origin
                  </button>
                  <button 
                    onClick={() => {
                      const pos = engine?.camera?.position;
                      if (pos) engine?.teleportTo(pos.x, pos.y + 50, pos.z);
                      addResult('/tp +50', '📍 Teleported up 50 blocks');
                    }}
                    className="flex-1 bg-gray-600 hover:bg-gray-500 text-white py-1 px-2 rounded text-xs transition-colors"
                  >
                    +50 Up
                  </button>
                  <button 
                    onClick={() => {
                      const pos = engine?.camera?.position;
                      if (pos) engine?.teleportTo(pos.x, pos.y + 100, pos.z);
                      addResult('/tp +100', '📍 Teleported up 100 blocks');
                    }}
                    className="flex-1 bg-gray-600 hover:bg-gray-500 text-white py-1 px-2 rounded text-xs transition-colors"
                  >
                    +100 Up
                  </button>
                </div>
                <div className="flex gap-1 flex-wrap">
                  <button 
                    onClick={() => {
                      engine?.teleportTo(1000, 80, 0);
                      addResult('/tp 1000 80 0', '📍 Teleported to X:1000');
                    }}
                    className="flex-1 bg-gray-600 hover:bg-gray-500 text-white py-1 px-2 rounded text-xs transition-colors"
                  >
                    X:1000
                  </button>
                  <button 
                    onClick={() => {
                      engine?.teleportTo(0, 80, 1000);
                      addResult('/tp 0 80 1000', '📍 Teleported to Z:1000');
                    }}
                    className="flex-1 bg-gray-600 hover:bg-gray-500 text-white py-1 px-2 rounded text-xs transition-colors"
                  >
                    Z:1000
                  </button>
                  <button 
                    onClick={() => {
                      engine?.teleportTo(-1000, 80, -1000);
                      addResult('/tp -1000 80 -1000', '📍 Teleported far away');
                    }}
                    className="flex-1 bg-gray-600 hover:bg-gray-500 text-white py-1 px-2 rounded text-xs transition-colors"
                  >
                    Far Away
                  </button>
                </div>
              </div>
            </div>

            {/* Entities */}
            <div className="bg-gray-800 rounded-lg p-3">
              <h3 className="text-green-400 font-bold mb-3 flex items-center gap-2">👾 Entities</h3>
              <div className="space-y-2">
                <button onClick={() => executeCommand('/killall')} className="w-full bg-red-700 hover:bg-red-600 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  ☠️ Kill All Mobs
                </button>
                <button onClick={() => executeCommand('/summon pig 10')} className="w-full bg-pink-600 hover:bg-pink-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🐷 Spawn 10 Animals
                </button>
                <button onClick={() => executeCommand('/summon zombie 10')} className="w-full bg-green-700 hover:bg-green-600 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  👹 Spawn 10 Monsters
                </button>
                <button onClick={() => executeCommand('/summon wolf 5')} className="w-full bg-gray-500 hover:bg-gray-400 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🐺 Spawn 5 Wolves
                </button>
              </div>
            </div>

            {/* Inventory */}
            <div className="bg-gray-800 rounded-lg p-3">
              <h3 className="text-blue-400 font-bold mb-3 flex items-center gap-2">🎒 Inventory</h3>
              <div className="space-y-2">
                <button onClick={() => executeCommand('/fill')} className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🎒 Fill All Blocks
                </button>
                <button onClick={() => executeCommand('/clear')} className="w-full bg-gray-600 hover:bg-gray-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🗑️ Clear Inventory
                </button>
                <button onClick={() => executeCommand('/give diamond 64')} className="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  💎 Give 64 Diamond
                </button>
                <button onClick={() => executeCommand('/give obsidian 64')} className="w-full bg-purple-800 hover:bg-purple-700 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  ⬛ Give 64 Obsidian
                </button>
              </div>
            </div>

            {/* Presets */}
            <div className="bg-gray-800 rounded-lg p-3 col-span-4">
              <h3 className="text-purple-400 font-bold mb-3 flex items-center gap-2">✨ Presets</h3>
              <div className="grid grid-cols-4 gap-2">
                <button onClick={() => {
                  executeCommand('/god');
                  executeCommand('/fly');
                  executeCommand('/fill');
                }} className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🎨 Creative Mode (God + Fly + Items)
                </button>
                <button onClick={() => {
                  if (engine) {
                    engine.godMode = false;
                    engine.flyMode = false;
                    engine.noClip = false;
                    engine.speedMultiplier = 1;
                  }
                  executeCommand('/clear');
                }} className="w-full bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-500 hover:to-teal-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  ⚔️ Survival Mode (Reset All)
                </button>
                <button onClick={() => {
                  executeCommand('/time night');
                  executeCommand('/summon zombie 20');
                }} className="w-full bg-gradient-to-r from-red-700 to-orange-600 hover:from-red-600 hover:to-orange-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  😱 Nightmare Mode (Night + Monsters)
                </button>
                <button onClick={() => {
                  executeCommand('/time day');
                  executeCommand('/summon pig 30');
                }} className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🌈 Peaceful Mode (Day + Animals)
                </button>
                <button onClick={() => {
                  // Teleport to nearest village - villages are on 100-block grid
                  const pos = engine?.camera?.position;
                  if (!pos) return;
                  const gridSize = 100;
                  const nearX = Math.round(pos.x / gridSize) * gridSize;
                  const nearZ = Math.round(pos.z / gridSize) * gridSize;
                  engine?.teleportTo(nearX, 80, nearZ);
                  addResult('/findvillage', `🏘️ Teleported to nearest village area at (${nearX}, 80, ${nearZ})`);
                }} className="w-full bg-gradient-to-r from-amber-600 to-yellow-600 hover:from-amber-500 hover:to-yellow-500 text-white py-2 px-3 rounded text-sm font-medium transition-colors">
                  🏘️ Find Nearest Village
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Console Panel */
          <div className="flex flex-col h-[400px]">
            {/* History */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2 font-mono text-sm">
              {history.length === 0 && (
                <div className="text-gray-500">Type /help for a list of commands...</div>
              )}
              {history.map((h, i) => (
                <div key={i}>
                  <div className="text-gray-400">&gt; {h.cmd}</div>
                  <div className={`ml-4 whitespace-pre-wrap ${h.success ? 'text-green-400' : 'text-red-400'}`}>
                    {h.result}
                  </div>
                </div>
              ))}
            </div>

            {/* Input */}
            <div className="p-4 bg-gray-800 border-t border-gray-700">
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') executeCommand(command);
                    if (e.key === 'Escape') onClose();
                  }}
                  placeholder="Type a command (e.g., /help, /fly, /god)"
                  className="flex-1 bg-gray-900 border-2 border-gray-600 focus:border-purple-500 text-white px-4 py-2 rounded font-mono outline-none"
                />
                <button 
                  onClick={() => executeCommand(command)}
                  className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-2 rounded font-bold transition-colors"
                >
                  Run
                </button>
              </div>
              <div className="mt-2 flex gap-2 flex-wrap">
                {['/help', '/heal', '/fly', '/god', '/fill', '/time day', '/nether'].map(cmd => (
                  <button
                    key={cmd}
                    onClick={() => setCommand(cmd)}
                    className="bg-gray-700 hover:bg-gray-600 text-gray-300 px-2 py-1 rounded text-xs font-mono transition-colors"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="bg-gray-800 px-4 py-2 text-center text-gray-500 text-xs border-t border-gray-700">
          Press <span className="text-purple-400">T</span> or <span className="text-purple-400">/</span> to open • <span className="text-purple-400">ESC</span> to close • Type <span className="text-purple-400">/help</span> for commands
        </div>
      </div>
    </div>
  );
}

function FullInventory({ 
  inventory, 
  selectedSlot,
  onClose,
  onMoveItem
}: { 
  inventory: InventorySlot[]; 
  selectedSlot: number;
  onClose: () => void;
  onMoveItem: (fromSlot: number, toSlot: number) => void;
}) {
  const [heldSlot, setHeldSlot] = useState<number | null>(null);
  
  const handleSlotClick = (index: number) => {
    if (heldSlot === null) {
      // Pick up item if slot has something
      if (inventory[index] && inventory[index].blockType !== null && inventory[index].count > 0) {
        setHeldSlot(index);
      }
    } else {
      // Put down item
      if (heldSlot !== index) {
        onMoveItem(heldSlot, index);
      }
      setHeldSlot(null);
    }
  };
  
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
      <div className="bg-gray-900 border-4 border-gray-600 rounded-lg p-6 min-w-[600px]">
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-white text-xl font-bold">Inventory</h2>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl"
          >
            ✕
          </button>
        </div>
        
        {/* Held item indicator */}
        {heldSlot !== null && (
          <div className="mb-2 text-center text-yellow-400 text-sm">
            📦 Holding: {getItemDisplayName(inventory[heldSlot]?.blockType ?? null)} x{inventory[heldSlot]?.count} - Click another slot to place
          </div>
        )}
        
        <div className="flex gap-8">
          {/* Player Preview */}
          <div className="flex flex-col items-center">
            <div className="bg-gray-800 border-2 border-gray-600 rounded-lg p-4 w-40 h-56 flex items-center justify-center">
              <PlayerModel />
            </div>
            <div className="text-gray-400 text-sm mt-2">Player</div>
          </div>
          
          {/* Inventory Grid */}
          <div className="flex flex-col gap-4">
            {/* Main Inventory (27 slots - 3 rows of 9) */}
            <div className="flex flex-col gap-1">
              <div className="text-gray-400 text-sm mb-1">Main Inventory (click to move items)</div>
              {Array.from({ length: INVENTORY_ROWS }).map((_, row) => (
                <div key={row} className="flex gap-1">
                  {Array.from({ length: INVENTORY_COLS }).map((_, col) => {
                    const index = HOTBAR_SIZE + row * INVENTORY_COLS + col;
                    return (
                      <InventorySlotComponent
                        key={index}
                        slot={inventory[index] || { blockType: null, count: 0 }}
                        index={index}
                        isSelected={heldSlot === index}
                        showNumber={false}
                        onClick={() => handleSlotClick(index)}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            
            {/* Separator */}
            <div className="border-t border-gray-600"></div>
            
            {/* Hotbar (9 slots) */}
            <div className="flex flex-col gap-1">
              <div className="text-gray-400 text-sm mb-1">Hotbar</div>
              <div className="flex gap-1">
                {Array.from({ length: HOTBAR_SIZE }).map((_, index) => (
                  <InventorySlotComponent
                    key={index}
                    slot={inventory[index] || { blockType: null, count: 0 }}
                    index={index}
                    isSelected={heldSlot === index || (heldSlot === null && index === selectedSlot)}
                    onClick={() => handleSlotClick(index)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
        
        <div className="text-gray-500 text-sm mt-4 text-center">
          <span className="text-green-400">Click</span> an item to pick up, <span className="text-green-400">Click</span> another slot to place/swap<br/>
          Press <span className="text-yellow-400">E</span> or <span className="text-yellow-400">ESC</span> to close
        </div>
      </div>
    </div>
  );
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [worldSeed, setWorldSeed] = useState<string>('');
  const [gameState, setGameState] = useState<GameState>({
    inventory: [],
    selectedSlot: 0,
    inventoryOpen: false,
    debugInfo: { x: 0, y: 0, z: 0, chunks: 0, entities: 0, visibleChunks: 0, culledChunks: 0 },
    timeOfDay: { hours: 6, isDay: true, isNight: false },
    health: 20,
    maxHealth: 20,
    dimension: 'overworld',
    portalProgress: 0,
    inLava: false,
    inWater: false,
    inFarLands: false,
    farLandsIntensity: 0,
  });
  const [showInstructions, setShowInstructions] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [showCheatConsole, setShowCheatConsole] = useState(false);

  const handleStartGame = useCallback((seed: string) => {
    setWorldSeed(seed);
    setIsLoading(true);
    setGameStarted(true);
  }, []);

  const handleStateChange = useCallback((state: GameState) => {
    setGameState(state);
  }, []);
  
  const handleCloseInventory = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.toggleInventory();
    }
  }, []);
  
  const handleMoveItem = useCallback((fromSlot: number, toSlot: number) => {
    if (engineRef.current) {
      engineRef.current.moveItem(fromSlot, toSlot);
    }
  }, []);

  useEffect(() => {
    if (!canvasRef.current || !gameStarted) return;

    // Initialize game engine with seed
    const seedNumber = parseInt(worldSeed) || Math.floor(Math.random() * 999999999);
    engineRef.current = new GameEngine(canvasRef.current, seedNumber);
    engineRef.current.setStateChangeCallback(handleStateChange);
    
    // Small delay to show loading
    setTimeout(() => setIsLoading(false), 500);

    // Game loop
    let lastTime = performance.now();
    let animationId: number;

    const gameLoop = (currentTime: number) => {
      const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.1);
      lastTime = currentTime;

      if (engineRef.current) {
        engineRef.current.update(deltaTime);
        engineRef.current.render();
      }

      animationId = requestAnimationFrame(gameLoop);
    };

    animationId = requestAnimationFrame(gameLoop);

    // Hide instructions after click
    const handleClick = () => setShowInstructions(false);
    document.addEventListener('click', handleClick);
    
    // Handle ESC to close inventory, T to open cheat console
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (engineRef.current?.isInventoryOpen()) {
          engineRef.current.toggleInventory();
        }
        setShowCheatConsole(false);
      }
      // T or / opens cheat console
      if ((e.code === 'KeyT' || e.code === 'Slash') && !engineRef.current?.isInventoryOpen()) {
        e.preventDefault();
        setShowCheatConsole(prev => !prev);
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(animationId);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameStarted, worldSeed, handleStateChange]);

  // Show main menu if game hasn't started
  if (!gameStarted) {
    return <MainMenu onStartGame={handleStartGame} />;
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black">
      <canvas ref={canvasRef} className="block w-full h-full" />
      
      {/* Full Inventory UI */}
      {gameState.inventoryOpen && (
        <FullInventory 
          inventory={gameState.inventory} 
          selectedSlot={gameState.selectedSlot}
          onClose={handleCloseInventory}
          onMoveItem={handleMoveItem}
        />
      )}
      
      {/* Cheat Console - Press T to open */}
      <CheatConsole
        isOpen={showCheatConsole}
        onClose={() => setShowCheatConsole(false)}
        engine={engineRef.current}
        gameState={gameState}
      />
      
      {/* Loading Screen */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          <div className="text-center text-white">
            <div className="mb-4 text-4xl font-bold text-green-400">MINECRAFT</div>
            <div className="flex items-center justify-center gap-2">
              <div className="w-3 h-3 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-3 h-3 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-3 h-3 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
            <div className="mt-4 text-gray-400">Generating world with Perlin noise...</div>
          </div>
        </div>
      )}

      {/* Crosshair */}
      {!gameState.inventoryOpen && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="w-6 h-0.5 bg-white opacity-70"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-0.5 h-6 bg-white opacity-70"></div>
        </div>
      )}

      {/* Health Bar */}
      {!gameState.inventoryOpen && (
        <div className="absolute top-16 left-1/2 transform -translate-x-1/2 pointer-events-none">
          <div className="flex gap-0.5">
            {Array.from({ length: Math.ceil(gameState.maxHealth / 2) }).map((_, i) => {
              const heartValue = gameState.health - i * 2;
              let heartDisplay = '🖤'; // Empty heart
              if (heartValue >= 2) {
                heartDisplay = '❤️'; // Full heart
              } else if (heartValue === 1) {
                heartDisplay = '💔'; // Half heart
              }
              return (
                <span key={i} className="text-lg drop-shadow-lg">
                  {heartDisplay}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Death Screen */}
      {gameState.health <= 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/70 z-50">
          <h1 className="text-6xl font-bold text-red-500 mb-8">YOU DIED</h1>
          <p className="text-white text-xl mb-4">Press any key to respawn...</p>
        </div>
      )}

      {/* Dimension Indicator */}
      {!gameState.inventoryOpen && gameState.dimension === 'nether' && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-red-900/80 px-4 py-2 rounded-lg pointer-events-none">
          <span className="text-orange-400 font-bold">🔥 THE NETHER 🔥</span>
        </div>
      )}
      
      {/* Far Lands Indicator */}
      {!gameState.inventoryOpen && gameState.inFarLands && gameState.dimension === 'overworld' && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 pointer-events-none">
          <div 
            className="px-6 py-3 rounded-lg text-center animate-pulse"
            style={{
              background: gameState.farLandsIntensity > 1 
                ? 'linear-gradient(135deg, #ff00ff80, #00ffff80, #ff000080)' 
                : 'linear-gradient(135deg, #9900ff80, #ff00ff80)',
              border: '2px solid rgba(255, 0, 255, 0.5)'
            }}
          >
            <div className="text-white font-bold text-lg">
              {gameState.farLandsIntensity > 1 ? '💀 EXTREME FAR LANDS 💀' : '🌀 THE FAR LANDS 🌀'}
            </div>
            <div className="text-pink-200 text-sm">
              Intensity: {(gameState.farLandsIntensity * 100).toFixed(0)}%
              {gameState.farLandsIntensity > 1 && ' - REALITY IS BREAKING!'}
            </div>
          </div>
        </div>
      )}
      
      {/* Portal Progress Indicator */}
      {!gameState.inventoryOpen && gameState.portalProgress > 0 && (
        <div className="absolute top-32 left-1/2 transform -translate-x-1/2 pointer-events-none">
          <div className="bg-black/80 px-6 py-3 rounded-lg text-center">
            <div className="text-purple-400 font-bold mb-2">🌀 Entering Portal...</div>
            <div className="w-48 h-3 bg-gray-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-purple-500 transition-all duration-100"
                style={{ width: `${gameState.portalProgress * 100}%` }}
              />
            </div>
            <div className="text-gray-400 text-sm mt-1">
              {Math.floor(gameState.portalProgress * 100)}%
            </div>
          </div>
        </div>
      )}
      
      {/* Lava/Water Overlay */}
      {!gameState.inventoryOpen && gameState.inLava && (
        <div className="absolute inset-0 pointer-events-none bg-orange-600/30 animate-pulse" />
      )}
      {!gameState.inventoryOpen && gameState.inWater && (
        <div className="absolute inset-0 pointer-events-none bg-blue-600/20" />
      )}

      {/* Instructions */}
      {showInstructions && !isLoading && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-black/80 p-8 rounded-xl text-white text-center pointer-events-none">
          <h2 className="text-3xl font-bold mb-4 text-green-400">MINECRAFT</h2>
          <p className="text-lg mb-2">Procedural World with Perlin Noise</p>
          <div className="text-left mt-6 space-y-2 text-gray-300">
            <p><span className="text-yellow-400 font-mono">Click</span> - Lock mouse & start playing</p>
            <p><span className="text-yellow-400 font-mono">W A S D</span> - Move around</p>
            <p><span className="text-yellow-400 font-mono">Mouse</span> - Look around</p>
            <p><span className="text-yellow-400 font-mono">Space</span> - Jump</p>
            <p><span className="text-yellow-400 font-mono">Left Click</span> - Break block / Attack</p>
            <p><span className="text-yellow-400 font-mono">Right Click</span> - Place block</p>
            <p><span className="text-yellow-400 font-mono">1-9 / Scroll</span> - Select hotbar slot</p>
            <p><span className="text-yellow-400 font-mono">E</span> - Open inventory</p>
            <p><span className="text-yellow-400 font-mono">ESC</span> - Unlock mouse / Close inventory</p>
          </div>
          <div className="mt-4 text-red-400 text-sm">
            ⚠️ Watch out for Creepers! They explode when close!
          </div>
          <div className="mt-4 text-gray-500 text-sm">
            Click anywhere to start
          </div>
        </div>
      )}

      {/* Debug Info */}
      {!gameState.inventoryOpen && (
        <div className="absolute top-4 left-4 bg-black/60 p-3 rounded-lg text-white font-mono text-sm pointer-events-none">
          <div className="text-green-400 font-bold mb-1">Minecraft Clone</div>
          <div className="text-gray-300">
            <div>X: {gameState.debugInfo.x.toFixed(2)}</div>
            <div>Y: {gameState.debugInfo.y.toFixed(2)}</div>
            <div>Z: {gameState.debugInfo.z.toFixed(2)}</div>
            <div className="text-yellow-400 mt-1">Chunks: {gameState.debugInfo.chunks}</div>
            <div className="text-cyan-400">Visible: {gameState.debugInfo.visibleChunks} | Culled: {gameState.debugInfo.culledChunks}</div>
            <div className="text-pink-400">Entities: {gameState.debugInfo.entities}</div>
            <div className={`mt-1 ${gameState.dimension === 'nether' ? 'text-orange-400' : gameState.timeOfDay.isNight ? 'text-indigo-400' : 'text-amber-400'}`}>
              {gameState.dimension === 'nether' ? '🔥 Nether' : (gameState.timeOfDay.isNight ? '🌙' : '☀️')} {Math.floor(gameState.timeOfDay.hours).toString().padStart(2, '0')}:{Math.floor((gameState.timeOfDay.hours % 1) * 60).toString().padStart(2, '0')} {gameState.dimension === 'nether' ? '' : (gameState.timeOfDay.isNight ? 'Night' : 'Day')}
            </div>
            <div className={`${gameState.health > 10 ? 'text-green-400' : gameState.health > 5 ? 'text-yellow-400' : 'text-red-400'}`}>
              ❤️ {gameState.health}/{gameState.maxHealth}
            </div>
            {gameState.inLava && <div className="text-orange-500">🌋 IN LAVA!</div>}
            {gameState.inWater && <div className="text-blue-400">💧 Swimming</div>}
            {gameState.inFarLands && (
              <div className="text-pink-400 animate-pulse">
                🌀 FAR LANDS! ({(gameState.farLandsIntensity * 100).toFixed(0)}%)
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hotbar / Inventory */}
      {!gameState.inventoryOpen && (
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 pointer-events-none">
          <InventoryHotbar inventory={gameState.inventory} selectedSlot={gameState.selectedSlot} />
          <SelectedBlockDisplay inventory={gameState.inventory} selectedSlot={gameState.selectedSlot} />
        </div>
      )}

      {/* Controls hint */}
      {!gameState.inventoryOpen && (
        <div className="absolute top-4 right-4 bg-black/60 p-3 rounded-lg text-white text-xs pointer-events-none">
          <div className="text-purple-400 font-bold mb-2">Controls</div>
          <div className="space-y-1 text-gray-400">
            <div>LMB: Break / Attack</div>
            <div>RMB: Place block</div>
            <div>Scroll: Switch item</div>
            <div>E: Inventory</div>
          </div>
          <div className="text-pink-400 font-bold mt-2">Entities</div>
          <div className="space-y-1 text-gray-400">
            <div>🐷🐄🐑🐔 Passive</div>
            <div>🧟💀 Night only</div>
            <div>💚🕷️ Any time</div>
          </div>
          <div className="text-cyan-400 font-bold mt-2">🐺 Wolf Taming</div>
          <div className="text-gray-400">
            RMB with 🦴 bones!<br/>
            33% chance to tame.<br/>
            Tamed wolves follow!
          </div>
          <div className="text-red-400 font-bold mt-2">⚠️ Creeper</div>
          <div className="text-gray-400">
            Explodes when close!
          </div>
          <div className="text-orange-400 font-bold mt-2">🌋 Lava & Obsidian</div>
          <div className="text-gray-400">
            Find lava underground!<br/>
            Mine obsidian nearby.
          </div>
          <div className="text-purple-400 font-bold mt-2">🌀 Nether Portal</div>
          <div className="text-gray-400">
            Build 4x5 obsidian frame<br/>
            Stand inside for 3 sec<br/>
            to teleport!
          </div>
        </div>
      )}

      {/* Perlin Noise Info */}
      {!gameState.inventoryOpen && (
        <div className="absolute bottom-4 left-4 bg-black/60 p-3 rounded-lg text-white font-mono text-xs pointer-events-none max-w-xs">
          <div className="text-blue-400 font-bold mb-1">Perlin Noise Algorithm</div>
          <div className="text-gray-400 text-xs space-y-1">
            <div>• Fade: 6t⁵ - 15t⁴ + 10t³</div>
            <div>• FBM: 6 octaves, persistence 0.5</div>
            <div>• Ridged noise for mountains</div>
            <div>• 3D caves generation</div>
          </div>
        </div>
      )}
    </div>
  );
}
