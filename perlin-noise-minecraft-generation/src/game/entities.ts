import * as THREE from 'three';
import { BlockType, ItemType, InventoryItemType } from './blocks';
import { getMobTextures } from './mobTextures';

export enum EntityType {
  PIG = 'pig',
  COW = 'cow',
  SHEEP = 'sheep',
  CHICKEN = 'chicken',
  WOLF = 'wolf',
  ZOMBIE = 'zombie',
  SKELETON = 'skeleton',
  CREEPER = 'creeper',
  SPIDER = 'spider',
  VILLAGER = 'villager',
}

// Mob drop interface
export interface MobDrop {
  itemType: InventoryItemType;
  minCount: number;
  maxCount: number;
  chance: number; // 0-1
}

// Define what each mob drops - GUARANTEED drops with minCount >= 1
export const MOB_DROPS: Record<EntityType, MobDrop[]> = {
  [EntityType.PIG]: [
    { itemType: ItemType.RAW_PORKCHOP, minCount: 1, maxCount: 3, chance: 1 },
  ],
  [EntityType.COW]: [
    { itemType: ItemType.RAW_BEEF, minCount: 1, maxCount: 3, chance: 1 },
    { itemType: ItemType.LEATHER, minCount: 1, maxCount: 2, chance: 1 },
  ],
  [EntityType.SHEEP]: [
    { itemType: ItemType.WOOL, minCount: 1, maxCount: 3, chance: 1 },
  ],
  [EntityType.CHICKEN]: [
    { itemType: ItemType.FEATHER, minCount: 1, maxCount: 2, chance: 1 },
    { itemType: ItemType.RAW_CHICKEN, minCount: 1, maxCount: 1, chance: 1 },
  ],
  [EntityType.WOLF]: [
    // Wolves don't drop items
  ],
  [EntityType.ZOMBIE]: [
    { itemType: ItemType.ROTTEN_FLESH, minCount: 1, maxCount: 3, chance: 1 },
  ],
  [EntityType.SKELETON]: [
    { itemType: ItemType.BONE, minCount: 1, maxCount: 3, chance: 1 },
    { itemType: ItemType.ARROW, minCount: 1, maxCount: 2, chance: 0.8 },
  ],
  [EntityType.CREEPER]: [
    { itemType: ItemType.GUNPOWDER, minCount: 1, maxCount: 3, chance: 1 },
  ],
  [EntityType.SPIDER]: [
    { itemType: ItemType.STRING, minCount: 1, maxCount: 3, chance: 1 },
    { itemType: ItemType.SPIDER_EYE, minCount: 1, maxCount: 1, chance: 0.5 },
  ],
  [EntityType.VILLAGER]: [
    // Villagers don't drop items when killed
  ],
};

// Calculate drops for a mob
export function calculateDrops(entityType: EntityType): { itemType: InventoryItemType; count: number }[] {
  const drops: { itemType: InventoryItemType; count: number }[] = [];
  const mobDrops = MOB_DROPS[entityType];
  
  for (const drop of mobDrops) {
    if (Math.random() < drop.chance) {
      const count = Math.floor(Math.random() * (drop.maxCount - drop.minCount + 1)) + drop.minCount;
      if (count > 0) {
        drops.push({ itemType: drop.itemType, count });
      }
    }
  }
  
  return drops;
}

interface EntityConfig {
  color: number;
  bodyColor: number;
  width: number;
  height: number;
  depth: number;
  speed: number;
  health: number;
  hostile: boolean;
}

const ENTITY_CONFIGS: Record<EntityType, EntityConfig> = {
  [EntityType.PIG]: {
    color: 0xf4a4b0,
    bodyColor: 0xf4a4b0,
    width: 0.9,
    height: 0.9,
    depth: 1.2,
    speed: 2,
    health: 10,
    hostile: false,
  },
  [EntityType.COW]: {
    color: 0x4a3728,
    bodyColor: 0x4a3728,
    width: 0.9,
    height: 1.2,
    depth: 1.4,
    speed: 1.5,
    health: 10,
    hostile: false,
  },
  [EntityType.SHEEP]: {
    color: 0xf5f5dc,
    bodyColor: 0xf5f5dc,
    width: 0.8,
    height: 1.0,
    depth: 1.2,
    speed: 1.8,
    health: 8,
    hostile: false,
  },
  [EntityType.CHICKEN]: {
    color: 0xffffff,
    bodyColor: 0xffffff,
    width: 0.4,
    height: 0.6,
    depth: 0.5,
    speed: 2.5,
    health: 4,
    hostile: false,
  },
  [EntityType.WOLF]: {
    color: 0xcccccc,
    bodyColor: 0xaaaaaa,
    width: 0.6,
    height: 0.85,
    depth: 1.0,
    speed: 4,
    health: 8,
    hostile: false, // Passive by default, becomes hostile when attacked
  },
  [EntityType.ZOMBIE]: {
    color: 0x00aa00,
    bodyColor: 0x2d5a27,
    width: 0.6,
    height: 1.8,
    depth: 0.4,
    speed: 2.5,
    health: 20,
    hostile: true,
  },
  [EntityType.SKELETON]: {
    color: 0xcccccc,
    bodyColor: 0xdddddd,
    width: 0.6,
    height: 1.8,
    depth: 0.3,
    speed: 3,
    health: 20,
    hostile: true,
  },
  [EntityType.CREEPER]: {
    color: 0x00ff00,
    bodyColor: 0x00dd00,
    width: 0.6,
    height: 1.7,
    depth: 0.6,
    speed: 2,
    health: 20,
    hostile: true,
  },
  [EntityType.SPIDER]: {
    color: 0x2a2020,
    bodyColor: 0x1a1010,
    width: 1.4,
    height: 0.8,
    depth: 1.0,
    speed: 3.5,
    health: 16,
    hostile: true,
  },
  [EntityType.VILLAGER]: {
    color: 0xc9a57c, // Skin tone
    bodyColor: 0x8b6914, // Brown robe
    width: 0.6,
    height: 1.9,
    depth: 0.4,
    speed: 1.5,
    health: 20,
    hostile: false,
  },
};

export class Entity {
  public type: EntityType;
  public position: THREE.Vector3;
  public velocity: THREE.Vector3 = new THREE.Vector3();
  public mesh: THREE.Group;
  public health: number;
  public config: EntityConfig;
  
  // Wolf anger state - wolves become hostile when attacked
  public isAngry: boolean = false;
  
  // Wolf taming state
  public isTamed: boolean = false;
  public isSitting: boolean = false; // Tamed wolves can sit
  public ownerPosition: THREE.Vector3 | null = null; // Reference to player position
  private attackTarget: Entity | null = null;
  public entityId: number = Math.random(); // Unique ID for collision
  private targetPosition: THREE.Vector3 | null = null;
  private wanderTimer: number = 0;
  private idleTimer: number = 0;
  private isIdle: boolean = false;
  private rotation: number = 0;
  private legAngle: number = 0;
  private legDirection: number = 1;
  
  // Animation
  private headBob: number = 0;
  private bodyParts: { leftLeg?: THREE.Mesh; rightLeg?: THREE.Mesh; leftArm?: THREE.Mesh; rightArm?: THREE.Mesh; head?: THREE.Mesh; tail?: THREE.Mesh; collar?: THREE.Mesh } = {};
  
  constructor(type: EntityType, position: THREE.Vector3) {
    this.type = type;
    this.position = position.clone();
    this.config = ENTITY_CONFIGS[type];
    this.health = this.config.health;
    this.mesh = this.createMesh();
    this.mesh.position.copy(position);
    
    // Random initial rotation
    this.rotation = Math.random() * Math.PI * 2;
    this.mesh.rotation.y = this.rotation;
  }
  
  private createMesh(): THREE.Group {
    const group = new THREE.Group();
    
    switch (this.type) {
      case EntityType.PIG:
        this.createPigMesh(group);
        break;
      case EntityType.COW:
        this.createCowMesh(group);
        break;
      case EntityType.SHEEP:
        this.createSheepMesh(group);
        break;
      case EntityType.CHICKEN:
        this.createChickenMesh(group);
        break;
      case EntityType.WOLF:
        this.createWolfMesh(group);
        break;
      case EntityType.ZOMBIE:
        this.createHumanoidMesh(group);
        break;
      case EntityType.SKELETON:
        this.createSkeletonMesh(group);
        break;
      case EntityType.CREEPER:
        this.createCreeperMesh(group);
        break;
      case EntityType.SPIDER:
        this.createSpiderMesh(group);
        break;
      case EntityType.VILLAGER:
        this.createVillagerMesh(group);
        break;
    }
    
    return group;
  }
  
  private createPigMesh(group: THREE.Group): void {
    const textures = getMobTextures();
    const bodyMat = textures.pig.body;
    const faceMat = textures.pig.face;
    const snoutMat = textures.pig.snout;
    
    // Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 1.0), bodyMat);
    body.position.y = 0.5;
    group.add(body);
    
    // Head with face texture on front
    const headMaterials = [
      bodyMat, bodyMat, // left, right
      bodyMat, bodyMat, // top, bottom
      faceMat, bodyMat  // front, back
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), headMaterials);
    head.position.set(0, 0.7, 0.6);
    group.add(head);
    this.bodyParts.head = head;
    
    // Snout
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.2, 0.15), snoutMat);
    snout.position.set(0, 0.6, 0.85);
    group.add(snout);
    
    // Legs
    const legGeo = new THREE.BoxGeometry(0.2, 0.3, 0.2);
    
    const leftFrontLeg = new THREE.Mesh(legGeo, bodyMat);
    leftFrontLeg.position.set(-0.25, 0.15, 0.35);
    group.add(leftFrontLeg);
    this.bodyParts.leftLeg = leftFrontLeg;
    
    const rightFrontLeg = new THREE.Mesh(legGeo, bodyMat);
    rightFrontLeg.position.set(0.25, 0.15, 0.35);
    group.add(rightFrontLeg);
    this.bodyParts.rightLeg = rightFrontLeg;
    
    const leftBackLeg = new THREE.Mesh(legGeo, bodyMat);
    leftBackLeg.position.set(-0.25, 0.15, -0.35);
    group.add(leftBackLeg);
    
    const rightBackLeg = new THREE.Mesh(legGeo, bodyMat);
    rightBackLeg.position.set(0.25, 0.15, -0.35);
    group.add(rightBackLeg);
  }
  
  private createCowMesh(group: THREE.Group): void {
    const textures = getMobTextures();
    const bodyMat = textures.cow.body;
    const faceMat = textures.cow.face;
    const hornMat = textures.cow.horn;
    
    // Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 1.4), bodyMat);
    body.position.y = 0.7;
    group.add(body);
    
    // Head with face texture on front
    const headMaterials = [
      bodyMat, bodyMat,
      bodyMat, bodyMat,
      faceMat, bodyMat
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.6), headMaterials);
    head.position.set(0, 0.9, 0.9);
    group.add(head);
    this.bodyParts.head = head;
    
    // Horns
    const hornGeo = new THREE.BoxGeometry(0.08, 0.2, 0.08);
    const leftHorn = new THREE.Mesh(hornGeo, hornMat);
    leftHorn.position.set(-0.2, 1.2, 0.85);
    group.add(leftHorn);
    
    const rightHorn = new THREE.Mesh(hornGeo, hornMat);
    rightHorn.position.set(0.2, 1.2, 0.85);
    group.add(rightHorn);
    
    // Legs
    const legGeo = new THREE.BoxGeometry(0.2, 0.5, 0.2);
    
    const leftFrontLeg = new THREE.Mesh(legGeo, bodyMat);
    leftFrontLeg.position.set(-0.3, 0.25, 0.5);
    group.add(leftFrontLeg);
    this.bodyParts.leftLeg = leftFrontLeg;
    
    const rightFrontLeg = new THREE.Mesh(legGeo, bodyMat);
    rightFrontLeg.position.set(0.3, 0.25, 0.5);
    group.add(rightFrontLeg);
    this.bodyParts.rightLeg = rightFrontLeg;
    
    const leftBackLeg = new THREE.Mesh(legGeo, bodyMat);
    leftBackLeg.position.set(-0.3, 0.25, -0.5);
    group.add(leftBackLeg);
    
    const rightBackLeg = new THREE.Mesh(legGeo, bodyMat);
    rightBackLeg.position.set(0.3, 0.25, -0.5);
    group.add(rightBackLeg);
  }
  
  private createSheepMesh(group: THREE.Group): void {
    const textures = getMobTextures();
    const woolMat = textures.sheep.wool;
    const faceMat = textures.sheep.face;
    const skinMat = textures.sheep.skin;
    
    // Wool body
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 1.2), woolMat);
    body.position.y = 0.7;
    group.add(body);
    
    // Head with face texture on front
    const headMaterials = [
      skinMat, skinMat,
      skinMat, skinMat,
      faceMat, skinMat
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.5), headMaterials);
    head.position.set(0, 0.8, 0.75);
    group.add(head);
    this.bodyParts.head = head;
    
    // Legs
    const legGeo = new THREE.BoxGeometry(0.15, 0.4, 0.15);
    
    const leftFrontLeg = new THREE.Mesh(legGeo, skinMat);
    leftFrontLeg.position.set(-0.3, 0.2, 0.4);
    group.add(leftFrontLeg);
    this.bodyParts.leftLeg = leftFrontLeg;
    
    const rightFrontLeg = new THREE.Mesh(legGeo, skinMat);
    rightFrontLeg.position.set(0.3, 0.2, 0.4);
    group.add(rightFrontLeg);
    this.bodyParts.rightLeg = rightFrontLeg;
    
    const leftBackLeg = new THREE.Mesh(legGeo, skinMat);
    leftBackLeg.position.set(-0.3, 0.2, -0.4);
    group.add(leftBackLeg);
    
    const rightBackLeg = new THREE.Mesh(legGeo, skinMat);
    rightBackLeg.position.set(0.3, 0.2, -0.4);
    group.add(rightBackLeg);
  }
  
  private createChickenMesh(group: THREE.Group): void {
    const textures = getMobTextures();
    const bodyMat = textures.chicken.body;
    const faceMat = textures.chicken.face;
    const beakMat = textures.chicken.beak;
    const combMat = textures.chicken.comb;
    
    // Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.4), bodyMat);
    body.position.y = 0.35;
    group.add(body);
    
    // Head with face texture on front
    const headMaterials = [
      bodyMat, bodyMat,
      bodyMat, bodyMat,
      faceMat, bodyMat
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), headMaterials);
    head.position.set(0, 0.55, 0.25);
    group.add(head);
    this.bodyParts.head = head;
    
    // Beak
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.1), beakMat);
    beak.position.set(0, 0.5, 0.4);
    group.add(beak);
    
    // Comb
    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.15), combMat);
    comb.position.set(0, 0.7, 0.25);
    group.add(comb);
    
    // Legs
    const legGeo = new THREE.BoxGeometry(0.05, 0.2, 0.05);
    
    const leftLeg = new THREE.Mesh(legGeo, beakMat);
    leftLeg.position.set(-0.1, 0.1, 0);
    group.add(leftLeg);
    this.bodyParts.leftLeg = leftLeg;
    
    const rightLeg = new THREE.Mesh(legGeo, beakMat);
    rightLeg.position.set(0.1, 0.1, 0);
    group.add(rightLeg);
    this.bodyParts.rightLeg = rightLeg;
  }
  
  private createWolfMesh(group: THREE.Group): void {
    const textures = getMobTextures();
    const bodyMat = textures.wolf.body;
    const faceMat = textures.wolf.face;
    const earMat = textures.wolf.ear;
    const tailMat = textures.wolf.tail;
    
    // Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.9), bodyMat);
    body.position.set(0, 0.45, 0);
    group.add(body);
    
    // Head with face texture on front
    const headMaterials = [
      bodyMat, bodyMat,
      bodyMat, bodyMat,
      faceMat, bodyMat
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 0.4), headMaterials);
    head.position.set(0, 0.55, 0.55);
    group.add(head);
    this.bodyParts.head = head;
    
    // Snout
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.2), bodyMat);
    snout.position.set(0, 0.48, 0.8);
    group.add(snout);
    
    // Nose
    const noseMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), noseMat);
    nose.position.set(0, 0.5, 0.92);
    group.add(nose);
    
    // Ears
    const leftEar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.08), earMat);
    leftEar.position.set(-0.12, 0.75, 0.5);
    group.add(leftEar);
    
    const rightEar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.08), earMat);
    rightEar.position.set(0.12, 0.75, 0.5);
    group.add(rightEar);
    
    // Collar (hidden by default, shown when tamed)
    const collarMat = new THREE.MeshLambertMaterial({ color: 0xff0000 });
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.35), collarMat);
    collar.position.set(0, 0.52, 0.45);
    collar.visible = false; // Hidden until tamed
    group.add(collar);
    this.bodyParts.collar = collar;
    
    // Tail
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.35), tailMat);
    tail.position.set(0, 0.5, -0.6);
    tail.rotation.x = -0.3;
    group.add(tail);
    this.bodyParts.tail = tail;
    
    // Legs
    const legGeo = new THREE.BoxGeometry(0.12, 0.35, 0.12);
    
    const leftFrontLeg = new THREE.Mesh(legGeo, bodyMat);
    leftFrontLeg.position.set(-0.15, 0.17, 0.3);
    group.add(leftFrontLeg);
    this.bodyParts.leftLeg = leftFrontLeg;
    
    const rightFrontLeg = new THREE.Mesh(legGeo, bodyMat);
    rightFrontLeg.position.set(0.15, 0.17, 0.3);
    group.add(rightFrontLeg);
    this.bodyParts.rightLeg = rightFrontLeg;
    
    const leftBackLeg = new THREE.Mesh(legGeo, bodyMat);
    leftBackLeg.position.set(-0.15, 0.17, -0.3);
    group.add(leftBackLeg);
    
    const rightBackLeg = new THREE.Mesh(legGeo, bodyMat);
    rightBackLeg.position.set(0.15, 0.17, -0.3);
    group.add(rightBackLeg);
  }
  
  // Attempt to tame this wolf with a bone (returns true if tamed)
  tryTame(): boolean {
    if (this.type !== EntityType.WOLF) return false;
    if (this.isTamed) return false;
    if (this.isAngry) return false;
    
    // 33% chance to tame on each bone
    if (Math.random() < 0.33) {
      this.isTamed = true;
      this.isAngry = false;
      
      // Show collar
      if (this.bodyParts.collar) {
        this.bodyParts.collar.visible = true;
      }
      
      // Update face to happy/friendly
      const textures = getMobTextures();
      if (this.bodyParts.head) {
        const headMaterials = [
          textures.wolf.body, textures.wolf.body,
          textures.wolf.body, textures.wolf.body,
          textures.wolf.tamedFace || textures.wolf.face, textures.wolf.body
        ];
        (this.bodyParts.head as THREE.Mesh).material = headMaterials;
      }
      
      return true;
    }
    return false;
  }
  
  // Set the owner (player) for a tamed wolf
  setOwner(playerPosition: THREE.Vector3): void {
    this.ownerPosition = playerPosition;
  }
  
  // Set attack target for tamed wolf
  setAttackTarget(target: Entity | null): void {
    if (this.isTamed) {
      this.attackTarget = target;
      // Stand up if sitting and there's a target to attack
      if (target && this.isSitting) {
        this.isSitting = false;
      }
    }
  }
  
  // Toggle sitting state for tamed wolf
  toggleSit(): void {
    if (this.type === EntityType.WOLF && this.isTamed) {
      this.isSitting = !this.isSitting;
      this.attackTarget = null; // Clear target when sitting/standing
    }
  }
  
  // Get attack target
  getAttackTarget(): Entity | null {
    return this.attackTarget;
  }
  
  // Clear attack target (called when target is killed)
  clearAttackTarget(): void {
    this.attackTarget = null;
  }
  
  private createHumanoidMesh(group: THREE.Group): void {
    const textures = getMobTextures();
    const headMat = textures.zombie.head;
    const bodyMat = textures.zombie.body;
    const pantsMat = textures.zombie.pants;
    const armMat = textures.zombie.arm;
    
    // Head with face texture
    const headMaterials = [
      headMat, headMat,
      headMat, headMat,
      headMat, headMat
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), headMaterials);
    head.position.set(0, 1.75, 0);
    group.add(head);
    this.bodyParts.head = head;
    
    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.3), bodyMat);
    torso.position.set(0, 1.15, 0);
    group.add(torso);
    
    // Arms
    const armGeo = new THREE.BoxGeometry(0.25, 0.7, 0.25);
    
    const leftArm = new THREE.Mesh(armGeo, armMat);
    leftArm.position.set(-0.375, 1.15, 0);
    group.add(leftArm);
    this.bodyParts.leftArm = leftArm;
    
    const rightArm = new THREE.Mesh(armGeo, armMat);
    rightArm.position.set(0.375, 1.15, 0);
    group.add(rightArm);
    this.bodyParts.rightArm = rightArm;
    
    // Legs
    const legGeo = new THREE.BoxGeometry(0.25, 0.7, 0.25);
    
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.125, 0.35, 0);
    group.add(leftLeg);
    this.bodyParts.leftLeg = leftLeg;
    
    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.125, 0.35, 0);
    group.add(rightLeg);
    this.bodyParts.rightLeg = rightLeg;
  }
  
  private createSkeletonMesh(group: THREE.Group): void {
    const textures = getMobTextures();
    const headMat = textures.skeleton.head;
    const boneMat = textures.skeleton.bone;
    const ribMat = textures.skeleton.rib;
    const bowMat = textures.skeleton.bow;
    
    // Skull with textured face
    const skullMaterials = [
      boneMat, boneMat,
      boneMat, boneMat,
      headMat, boneMat
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), skullMaterials);
    head.position.set(0, 1.75, 0);
    group.add(head);
    this.bodyParts.head = head;
    
    // Ribcage
    const ribGeo = new THREE.BoxGeometry(0.4, 0.5, 0.2);
    const torso = new THREE.Mesh(ribGeo, ribMat);
    torso.position.set(0, 1.2, 0);
    group.add(torso);
    
    // Spine
    const spineGeo = new THREE.BoxGeometry(0.1, 0.3, 0.1);
    const spine = new THREE.Mesh(spineGeo, boneMat);
    spine.position.set(0, 0.85, 0);
    group.add(spine);
    
    // Arms
    const armGeo = new THREE.BoxGeometry(0.12, 0.6, 0.12);
    
    const leftArm = new THREE.Mesh(armGeo, boneMat);
    leftArm.position.set(-0.32, 1.15, 0);
    group.add(leftArm);
    this.bodyParts.leftArm = leftArm;
    
    const rightArm = new THREE.Mesh(armGeo, boneMat);
    rightArm.position.set(0.32, 1.15, 0);
    group.add(rightArm);
    this.bodyParts.rightArm = rightArm;
    
    // Bow (skeleton holds a bow)
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.08), bowMat);
    bow.position.set(0.45, 1.2, 0.2);
    bow.rotation.z = 0.3;
    group.add(bow);
    
    // Bowstring
    const stringMat = new THREE.MeshLambertMaterial({ color: 0xCCCCCC });
    const string = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.55, 0.02), stringMat);
    string.position.set(0.48, 1.2, 0.25);
    string.rotation.z = 0.3;
    group.add(string);
    
    // Legs
    const legGeo = new THREE.BoxGeometry(0.12, 0.6, 0.12);
    
    const leftLeg = new THREE.Mesh(legGeo, boneMat);
    leftLeg.position.set(-0.12, 0.35, 0);
    group.add(leftLeg);
    this.bodyParts.leftLeg = leftLeg;
    
    const rightLeg = new THREE.Mesh(legGeo, boneMat);
    rightLeg.position.set(0.12, 0.35, 0);
    group.add(rightLeg);
    this.bodyParts.rightLeg = rightLeg;
  }
  
  private createCreeperMesh(group: THREE.Group): void {
    const textures = getMobTextures();
    const bodyMat = textures.creeper.body;
    const faceMat = textures.creeper.face;
    
    // Head with iconic creeper face
    const headMaterials = [
      bodyMat, bodyMat,
      bodyMat, bodyMat,
      faceMat, bodyMat
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), headMaterials);
    head.position.set(0, 1.5, 0);
    group.add(head);
    this.bodyParts.head = head;
    
    // Body
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.3), bodyMat);
    torso.position.set(0, 0.9, 0);
    group.add(torso);
    
    // 4 legs
    const legGeo = new THREE.BoxGeometry(0.2, 0.5, 0.2);
    
    const frontLeftLeg = new THREE.Mesh(legGeo, bodyMat);
    frontLeftLeg.position.set(-0.15, 0.25, 0.15);
    group.add(frontLeftLeg);
    this.bodyParts.leftLeg = frontLeftLeg;
    
    const frontRightLeg = new THREE.Mesh(legGeo, bodyMat);
    frontRightLeg.position.set(0.15, 0.25, 0.15);
    group.add(frontRightLeg);
    this.bodyParts.rightLeg = frontRightLeg;
    
    const backLeftLeg = new THREE.Mesh(legGeo, bodyMat);
    backLeftLeg.position.set(-0.15, 0.25, -0.15);
    group.add(backLeftLeg);
    
    const backRightLeg = new THREE.Mesh(legGeo, bodyMat);
    backRightLeg.position.set(0.15, 0.25, -0.15);
    group.add(backRightLeg);
  }
  
  private createSpiderMesh(group: THREE.Group): void {
    const textures = getMobTextures();
    const bodyMat = textures.spider.body;
    const faceMat = textures.spider.face;
    const legMat = textures.spider.leg;
    
    // Main body (abdomen - back part)
    const abdomen = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 1.0), bodyMat);
    abdomen.position.set(0, 0.4, -0.4);
    group.add(abdomen);
    
    // Head/thorax (front part) with face
    const headMaterials = [
      bodyMat, bodyMat,
      bodyMat, bodyMat,
      faceMat, bodyMat
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.6), headMaterials);
    head.position.set(0, 0.35, 0.4);
    group.add(head);
    this.bodyParts.head = head;
    
    // 8 legs (4 on each side)
    const legGeo = new THREE.BoxGeometry(0.1, 0.6, 0.1);
    const legUpperGeo = new THREE.BoxGeometry(0.1, 0.5, 0.1);
    
    // Store all legs for animation
    const legs: THREE.Mesh[] = [];
    
    const legPositions = [
      // Left side legs
      { x: -0.4, z: 0.3, angle: -0.6 },
      { x: -0.4, z: 0.0, angle: -0.8 },
      { x: -0.4, z: -0.3, angle: -1.0 },
      { x: -0.4, z: -0.6, angle: -1.2 },
      // Right side legs
      { x: 0.4, z: 0.3, angle: 0.6 },
      { x: 0.4, z: 0.0, angle: 0.8 },
      { x: 0.4, z: -0.3, angle: 1.0 },
      { x: 0.4, z: -0.6, angle: 1.2 },
    ];
    
    for (let i = 0; i < legPositions.length; i++) {
      const pos = legPositions[i];
      
      // Upper leg segment
      const upperLeg = new THREE.Mesh(legUpperGeo, legMat);
      upperLeg.position.set(pos.x * 1.5, 0.5, pos.z);
      upperLeg.rotation.z = pos.angle;
      group.add(upperLeg);
      
      // Lower leg segment
      const lowerLeg = new THREE.Mesh(legGeo, legMat);
      const lowerX = pos.x * 2.2;
      const lowerY = 0.2;
      lowerLeg.position.set(lowerX, lowerY, pos.z);
      lowerLeg.rotation.z = pos.angle * 0.5;
      group.add(lowerLeg);
      
      legs.push(upperLeg);
    }
    
    // Use first left leg and first right leg for animation reference
    this.bodyParts.leftLeg = legs[0];
    this.bodyParts.rightLeg = legs[4];
  }
  
  private createVillagerMesh(group: THREE.Group): void {
    // Villager with brown robe and bald head with big nose
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xc9a57c }); // Skin
    const robeMat = new THREE.MeshLambertMaterial({ color: 0x8b6914 }); // Brown robe
    const robeGreenMat = new THREE.MeshLambertMaterial({ color: 0x556b2f }); // Green for farmer
    const eyeMat = new THREE.MeshLambertMaterial({ color: 0x111111 }); // Black eyes
    const noseMat = new THREE.MeshLambertMaterial({ color: 0xb8956d }); // Darker skin for nose
    
    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), skinMat);
    head.position.set(0, 1.7, 0);
    group.add(head);
    this.bodyParts.head = head;
    
    // Big nose (iconic villager feature)
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.25, 0.2), noseMat);
    nose.position.set(0, 1.6, 0.35);
    group.add(nose);
    
    // Eyes
    const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), eyeMat);
    leftEye.position.set(-0.12, 1.75, 0.26);
    group.add(leftEye);
    
    const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), eyeMat);
    rightEye.position.set(0.12, 1.75, 0.26);
    group.add(rightEye);
    
    // Eyebrows (unibrow style)
    const eyebrowMat = new THREE.MeshLambertMaterial({ color: 0x3d2817 });
    const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.05), eyebrowMat);
    leftBrow.position.set(-0.12, 1.82, 0.26);
    group.add(leftBrow);
    
    const rightBrow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.05), eyebrowMat);
    rightBrow.position.set(0.12, 1.82, 0.26);
    group.add(rightBrow);
    
    // Use random robe color
    const useGreenRobe = Math.random() > 0.5;
    const robeColor = useGreenRobe ? robeGreenMat : robeMat;
    
    // Body/Robe (longer for villager robe look)
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.35), robeColor);
    body.position.set(0, 0.95, 0);
    group.add(body);
    
    // Robe skirt (lower part, wider)
    const robeSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.4), robeColor);
    robeSkirt.position.set(0, 0.35, 0);
    group.add(robeSkirt);
    
    // Arms (inside robe sleeves)
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.2), robeColor);
    leftArm.position.set(-0.38, 1.0, 0);
    group.add(leftArm);
    this.bodyParts.leftArm = leftArm;
    
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.2), robeColor);
    rightArm.position.set(0.38, 1.0, 0);
    group.add(rightArm);
    this.bodyParts.rightArm = rightArm;
    
    // Hands
    const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), skinMat);
    leftHand.position.set(-0.38, 0.65, 0);
    group.add(leftHand);
    
    const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), skinMat);
    rightHand.position.set(0.38, 0.65, 0);
    group.add(rightHand);
    
    // Legs (hidden under robe, just for collision/animation)
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 0.18), robeColor);
    leftLeg.position.set(-0.12, 0.1, 0);
    group.add(leftLeg);
    this.bodyParts.leftLeg = leftLeg;
    
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 0.18), robeColor);
    rightLeg.position.set(0.12, 0.1, 0);
    group.add(rightLeg);
    this.bodyParts.rightLeg = rightLeg;
  }
  
  update(
    deltaTime: number,
    getBlockAt: (x: number, y: number, z: number) => BlockType,
    playerPosition: THREE.Vector3,
    allEntities?: Entity[]
  ): void {
    const dt = Math.min(deltaTime, 0.1);
    
    // AI behavior
    // Wolves are special - they are passive until attacked, but tamed wolves follow owner
    const isHostile = this.config.hostile || (this.type === EntityType.WOLF && this.isAngry && !this.isTamed);
    
    // Tamed wolf behavior - follow owner
    if (this.type === EntityType.WOLF && this.isTamed && this.ownerPosition) {
      // If wolf is sitting, don't move at all
      if (this.isSitting) {
        this.isIdle = true;
        this.targetPosition = null;
        this.velocity.x = 0;
        this.velocity.z = 0;
        return; // Don't move when sitting
      }
      
      const distToOwner = this.position.distanceTo(this.ownerPosition);
      
      // If there's an attack target (hostile mob or mob owner attacked), attack it
      if (this.attackTarget && this.attackTarget.health > 0) {
        this.targetPosition = this.attackTarget.position.clone();
        this.isIdle = false;
      }
      // If too far from owner, teleport closer
      else if (distToOwner > 12) {
        // Teleport close to owner
        const angle = Math.random() * Math.PI * 2;
        this.position.x = this.ownerPosition.x + Math.cos(angle) * 2;
        this.position.z = this.ownerPosition.z + Math.sin(angle) * 2;
        this.position.y = this.ownerPosition.y;
        this.velocity.y = 0;
      }
      // Follow owner if they move too far
      else if (distToOwner > 3) {
        this.targetPosition = this.ownerPosition.clone();
        this.isIdle = false;
      }
      // Stay near owner
      else {
        this.isIdle = true;
        this.targetPosition = null;
      }
    }
    else if (isHostile) {
      // Hostile mobs chase player
      const distToPlayer = this.position.distanceTo(playerPosition);
      
      if (distToPlayer < 16) {
        // Chase player
        this.targetPosition = playerPosition.clone();
        this.isIdle = false;
      } else {
        // Wander
        this.updateWander(dt);
      }
    } else {
      // Passive mobs wander
      this.updateWander(dt);
    }
    
    // Animate wolf tail
    if (this.type === EntityType.WOLF && this.bodyParts.tail) {
      if (this.isTamed) {
        // Happy wagging when tamed
        this.bodyParts.tail.rotation.x = 0.5; // Tail up when happy
        this.bodyParts.tail.rotation.z = Math.sin(this.headBob * 6) * 0.4; // Happy wag
      } else if (this.isAngry) {
        this.bodyParts.tail.rotation.x = -0.1; // Tail down when angry
        this.bodyParts.tail.rotation.z = Math.sin(this.headBob * 4) * 0.3; // Aggressive wag
      } else {
        this.bodyParts.tail.rotation.x = -0.3 + Math.sin(this.headBob) * 0.1; // Friendly tail position
        this.bodyParts.tail.rotation.z = 0;
      }
    }
    
    // Move towards target
    if (this.targetPosition && !this.isIdle) {
      const direction = new THREE.Vector3();
      direction.subVectors(this.targetPosition, this.position);
      direction.y = 0;
      
      const distanceToTarget = direction.length();
      
      if (distanceToTarget > 0.5) {
        direction.normalize();
        
        // Update rotation to face movement direction
        this.rotation = Math.atan2(direction.x, direction.z);
        
        // Move
        const moveSpeed = this.config.speed * dt;
        const newPosition = this.position.clone();
        newPosition.x += direction.x * moveSpeed;
        newPosition.z += direction.z * moveSpeed;
        
        // Check collision (including with other entities)
        const moveResult = this.checkMovement(newPosition, getBlockAt, allEntities);
        if (moveResult.canMove) {
          // Use the adjusted position (accounts for entity-entity pushing)
          this.position.x = moveResult.adjustedPosition.x;
          this.position.z = moveResult.adjustedPosition.z;
          
          // Animate legs
          this.legAngle += dt * 8 * this.legDirection;
          if (Math.abs(this.legAngle) > 0.5) {
            this.legDirection *= -1;
          }
        } else {
          // Blocked by a BLOCK (not an entity) - try to jump over it
          // Only jump if we're on the ground (velocity.y is 0 or very small)
          if (Math.abs(this.velocity.y) < 0.1) {
            const jumpCheck = this.position.clone();
            jumpCheck.y += 1.2; // Check slightly higher
            const jumpResult = this.checkMovement(jumpCheck, getBlockAt); // Don't pass entities - only check blocks
            if (jumpResult.canMove) {
              this.velocity.y = 6;
            } else {
              // Can't jump over, pick new target
              this.targetPosition = null;
            }
          }
        }
      } else {
        // Reached target
        this.targetPosition = null;
        this.isIdle = true;
        this.idleTimer = 1 + Math.random() * 3;
      }
    } else {
      // Reset leg animation when idle
      this.legAngle *= 0.9;
    }
    
    // Apply gravity
    this.velocity.y -= 25 * dt;
    this.velocity.y = Math.max(this.velocity.y, -30);
    
    const newY = this.position.y + this.velocity.y * dt;
    
    // Ground check
    const groundY = Math.floor(newY);
    const blockBelow = getBlockAt(
      Math.floor(this.position.x),
      groundY,
      Math.floor(this.position.z)
    );
    
    if (blockBelow !== BlockType.AIR && blockBelow !== BlockType.WATER && this.velocity.y <= 0) {
      this.position.y = groundY + 1;
      this.velocity.y = 0;
    } else {
      this.position.y = newY;
    }
    
    // Update mesh
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotation;
    
    // Animate body parts
    if (this.bodyParts.leftLeg) {
      this.bodyParts.leftLeg.rotation.x = this.legAngle;
    }
    if (this.bodyParts.rightLeg) {
      this.bodyParts.rightLeg.rotation.x = -this.legAngle;
    }
    if (this.bodyParts.leftArm) {
      this.bodyParts.leftArm.rotation.x = -this.legAngle * 0.8;
    }
    if (this.bodyParts.rightArm) {
      this.bodyParts.rightArm.rotation.x = this.legAngle * 0.8;
    }
    
    // Head bob and look
    this.headBob += dt * 3;
    if (this.bodyParts.head) {
      this.bodyParts.head.rotation.x = Math.sin(this.headBob) * 0.05;
    }
  }
  
  private updateWander(dt: number): void {
    if (this.isIdle) {
      this.idleTimer -= dt;
      if (this.idleTimer <= 0) {
        this.isIdle = false;
        this.pickNewWanderTarget();
      }
    } else {
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0 || !this.targetPosition) {
        this.pickNewWanderTarget();
      }
    }
  }
  
  private pickNewWanderTarget(): void {
    const angle = Math.random() * Math.PI * 2;
    const distance = 3 + Math.random() * 8;
    
    this.targetPosition = new THREE.Vector3(
      this.position.x + Math.cos(angle) * distance,
      this.position.y,
      this.position.z + Math.sin(angle) * distance
    );
    
    this.wanderTimer = 3 + Math.random() * 5;
  }
  
  private checkMovement(
    newPosition: THREE.Vector3,
    getBlockAt: (x: number, y: number, z: number) => BlockType,
    allEntities?: Entity[]
  ): { canMove: boolean; adjustedPosition: THREE.Vector3; blockedByEntity: boolean } {
    const radius = this.config.width / 2;
    const checkPoints = [
      [0, 0],
      [-radius, -radius],
      [radius, -radius],
      [-radius, radius],
      [radius, radius],
    ];
    
    const adjustedPosition = newPosition.clone();
    let blockedByEntity = false;
    
    // Check block collisions ONLY - this determines if we can move
    for (let h = 0; h < this.config.height; h += 0.5) {
      for (const [ox, oz] of checkPoints) {
        const block = getBlockAt(
          Math.floor(newPosition.x + ox),
          Math.floor(newPosition.y + h),
          Math.floor(newPosition.z + oz)
        );
        if (block !== BlockType.AIR && block !== BlockType.WATER && block !== BlockType.LEAVES) {
          return { canMove: false, adjustedPosition, blockedByEntity: false };
        }
      }
    }
    
    // Entity-to-entity collisions - ONLY gentle pushing, NEVER blocking
    // This prevents mobs from stacking and jumping on each other
    if (allEntities) {
      for (const other of allEntities) {
        if (other.entityId === this.entityId) continue; // Skip self
        if (other.health <= 0) continue; // Skip dead entities
        
        // Calculate horizontal distance only
        const dx = adjustedPosition.x - other.position.x;
        const dz = adjustedPosition.z - other.position.z;
        const horizDistSq = dx * dx + dz * dz;
        
        // Collision radius - use smaller value to allow mobs to pass by each other
        const otherRadius = Math.max(other.config.width, other.config.depth) / 2;
        const myRadius = Math.max(this.config.width, this.config.depth) / 2;
        const minDist = (otherRadius + myRadius) * 0.6; // Reduced from 0.8 to 0.6
        
        // Only check Y overlap if horizontally close
        if (horizDistSq < minDist * minDist * 4 && horizDistSq > 0.0001) {
          // Check if we're at similar heights (vertical overlap)
          const myBottom = adjustedPosition.y;
          const myTop = adjustedPosition.y + this.config.height;
          const otherBottom = other.position.y;
          const otherTop = other.position.y + other.config.height;
          
          // Only collide if there's significant vertical overlap (more than 0.3 blocks)
          const overlapBottom = Math.max(myBottom, otherBottom);
          const overlapTop = Math.min(myTop, otherTop);
          const verticalOverlap = overlapTop - overlapBottom;
          
          if (verticalOverlap > 0.3 && horizDistSq < minDist * minDist) {
            // Very gentle horizontal push - just spread out, don't block
            const horizDist = Math.sqrt(horizDistSq);
            const pushStrength = Math.min((minDist - horizDist) * 0.3, 0.1); // Capped at 0.1
            
            if (horizDist > 0.01) {
              adjustedPosition.x += (dx / horizDist) * pushStrength;
              adjustedPosition.z += (dz / horizDist) * pushStrength;
            } else {
              // If exactly on top, push in random direction
              const randAngle = Math.random() * Math.PI * 2;
              adjustedPosition.x += Math.cos(randAngle) * 0.1;
              adjustedPosition.z += Math.sin(randAngle) * 0.1;
            }
            
            blockedByEntity = true;
          }
        }
      }
    }
    
    return { canMove: true, adjustedPosition, blockedByEntity };
  }
  
  private isFlashing: boolean = false;
  private originalMaterials: Map<THREE.Mesh, THREE.Material | THREE.Material[]> = new Map();
  
  takeDamage(amount: number, fromOwner: boolean = false): boolean {
    this.health -= amount;
    
    // Wolf behavior when attacked
    if (this.type === EntityType.WOLF) {
      // Tamed wolves: toggle sit when hit by owner, don't become angry
      if (this.isTamed && fromOwner) {
        this.toggleSit();
        // Don't become angry at owner
        return this.health <= 0;
      }
      
      // Wild wolves become angry when attacked
      if (!this.isTamed && !this.isAngry) {
        this.isAngry = true;
        // Update face texture to angry version
        const textures = getMobTextures();
        if (this.bodyParts.head) {
          const headMaterials = [
            textures.wolf.body, textures.wolf.body,
            textures.wolf.body, textures.wolf.body,
            textures.wolf.angryFace, textures.wolf.body
          ];
          (this.bodyParts.head as THREE.Mesh).material = headMaterials;
        }
      }
    }
    
    // Flash red only if not already flashing
    if (!this.isFlashing) {
      this.isFlashing = true;
      
      // Store original materials and apply red
      this.mesh.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          // Store original material
          this.originalMaterials.set(child, child.material);
          // Create new red material
          child.material = new THREE.MeshLambertMaterial({ color: 0xff0000 });
        }
      });
      
      // Restore after 100ms
      setTimeout(() => {
        this.mesh.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            const original = this.originalMaterials.get(child);
            if (original) {
              child.material = original;
            }
          }
        });
        this.originalMaterials.clear();
        this.isFlashing = false;
      }, 100);
    }
    
    return this.health <= 0;
  }
  
  // Check if creeper should explode (player within 1 block)
  checkCreeperExplosion(playerPosition: THREE.Vector3): boolean {
    if (this.type !== EntityType.CREEPER) return false;
    
    const distance = this.position.distanceTo(playerPosition);
    return distance <= 1.5;
  }
  
  getPosition(): THREE.Vector3 {
    return this.position.clone();
  }
  
  dispose(): void {
    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (child.material instanceof THREE.Material) {
          child.material.dispose();
        }
      }
    });
  }
}

export class EntityManager {
  private entities: Entity[] = [];
  private scene: THREE.Scene;
  private spawnTimer: number = 0;
  private maxEntities: number = 200;
  private spawnedChunks: Set<string> = new Set(); // Track which chunks have spawned entities
  private tamedWolves: Entity[] = []; // Track tamed wolves
  
  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }
  
  // Spawn entities in a specific chunk (5-7 entities per chunk)
  spawnEntitiesInChunk(
    chunkX: number,
    chunkZ: number,
    getTerrainHeight: (x: number, z: number) => number,
    isNight: boolean = false
  ): void {
    const chunkKey = `${chunkX},${chunkZ}`;
    
    // Don't spawn if already spawned in this chunk
    if (this.spawnedChunks.has(chunkKey)) return;
    if (this.entities.length >= this.maxEntities) return;
    
    this.spawnedChunks.add(chunkKey);
    
    // Spawn 5-7 entities in this chunk
    const numToSpawn = 5 + Math.floor(Math.random() * 3);
    
    const passiveMobs = [EntityType.PIG, EntityType.COW, EntityType.SHEEP, EntityType.CHICKEN];
    const alwaysHostileMobs = [EntityType.CREEPER, EntityType.SPIDER];
    const nightOnlyHostileMobs = [EntityType.ZOMBIE, EntityType.SKELETON];
    const allHostileMobs = [...alwaysHostileMobs, ...nightOnlyHostileMobs];
    
    // Note: Villagers are spawned separately in villages using spawnVillagersInChunk()
    
    for (let i = 0; i < numToSpawn; i++) {
      // Random position within chunk
      const x = chunkX * 16 + Math.random() * 16;
      const z = chunkZ * 16 + Math.random() * 16;
      const y = getTerrainHeight(x, z) + 1;
      
      if (y > 32) { // Above water level
        let type: EntityType;
        const roll = Math.random();
        
        // 10% chance wolf
        if (roll < 0.10) {
          type = EntityType.WOLF;
        } else if (isNight) {
          // NIGHT: 80% hostile (zombies, skeletons, creepers, spiders), 20% passive
          if (roll < 0.90) { // 0.10 to 0.90 = 80% hostile
            type = allHostileMobs[Math.floor(Math.random() * allHostileMobs.length)];
          } else {
            type = passiveMobs[Math.floor(Math.random() * passiveMobs.length)];
          }
        } else {
          // DAY: 30% hostile (only creeper/spider can spawn), 70% passive
          if (roll < 0.40) { // 0.10 to 0.40 = 30% hostile
            type = alwaysHostileMobs[Math.floor(Math.random() * alwaysHostileMobs.length)];
          } else {
            type = passiveMobs[Math.floor(Math.random() * passiveMobs.length)];
          }
        }
        
        this.spawnEntity(type, new THREE.Vector3(x, y, z));
      }
    }
  }
  
  spawnEntity(type: EntityType, position: THREE.Vector3): Entity {
    const entity = new Entity(type, position);
    this.entities.push(entity);
    this.scene.add(entity.mesh);
    return entity;
  }
  
  spawnInitialEntities(
    playerPosition: THREE.Vector3,
    getTerrainHeight: (x: number, z: number) => number
  ): void {
    // Spawn 5-7 entities in each chunk around the player (within 4 chunk radius)
    const playerChunkX = Math.floor(playerPosition.x / 16);
    const playerChunkZ = Math.floor(playerPosition.z / 16);
    
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        this.spawnEntitiesInChunk(
          playerChunkX + dx,
          playerChunkZ + dz,
          getTerrainHeight,
          false // Initial spawn is during day
        );
      }
    }
  }
  
  private nightSpawnTimer: number = 0;
  
  update(
    deltaTime: number,
    playerPosition: THREE.Vector3,
    getBlockAt: (x: number, y: number, z: number) => BlockType,
    getTerrainHeight: (x: number, z: number) => number,
    isNight: boolean = false,
    isNether: boolean = false
  ): void {
    // Update existing entities (pass all entities for collision detection)
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const entity = this.entities[i];
      entity.update(deltaTime, getBlockAt, playerPosition, this.entities);
      
      // Remove entities that are too far or fell through the world
      const distance = entity.position.distanceTo(playerPosition);
      if (distance > 100 || entity.position.y < -10) {
        this.removeEntity(i);
      }
    }
    
    // NO SPAWNING IN THE NETHER - it's empty except for what you bring
    if (isNether) {
      return; // Skip all spawning in the Nether
    }
    
    // Check for new chunks around the player and spawn entities (Overworld only)
    this.spawnTimer += deltaTime;
    if (this.spawnTimer > 0.5) {
      this.spawnTimer = 0;
      
      const playerChunkX = Math.floor(playerPosition.x / 16);
      const playerChunkZ = Math.floor(playerPosition.z / 16);
      
      // Check chunks in render distance
      for (let dx = -4; dx <= 4; dx++) {
        for (let dz = -4; dz <= 4; dz++) {
          this.spawnEntitiesInChunk(
            playerChunkX + dx,
            playerChunkZ + dz,
            getTerrainHeight,
            isNight
          );
        }
      }
    }
    
    // At night, continuously spawn hostile mobs near the player (Overworld only)
    if (isNight && this.entities.length < this.maxEntities) {
      this.nightSpawnTimer += deltaTime;
      if (this.nightSpawnTimer > 3) { // Every 3 seconds at night
        this.nightSpawnTimer = 0;
        this.spawnHostileMobsNearPlayer(playerPosition, getTerrainHeight, 2);
      }
    }
  }
  
  // Spawn hostile mobs near the player
  spawnHostileMobsNearPlayer(
    playerPosition: THREE.Vector3,
    getTerrainHeight: (x: number, z: number) => number,
    count: number = 1
  ): void {
    const hostileMobs = [EntityType.ZOMBIE, EntityType.SKELETON, EntityType.CREEPER, EntityType.SPIDER];
    
    for (let i = 0; i < count; i++) {
      if (this.entities.length >= this.maxEntities) return;
      
      // Spawn 15-30 blocks away from player
      const angle = Math.random() * Math.PI * 2;
      const distance = 15 + Math.random() * 15;
      const x = playerPosition.x + Math.cos(angle) * distance;
      const z = playerPosition.z + Math.sin(angle) * distance;
      const y = getTerrainHeight(x, z) + 1;
      
      if (y > 32) {
        const type = hostileMobs[Math.floor(Math.random() * hostileMobs.length)];
        this.spawnEntity(type, new THREE.Vector3(x, y, z));
      }
    }
  }
  
  private removeEntity(index: number): void {
    const entity = this.entities[index];
    this.scene.remove(entity.mesh);
    entity.dispose();
    this.entities.splice(index, 1);
  }
  
  attackEntityAt(
    position: THREE.Vector3,
    direction: THREE.Vector3,
    maxDistance: number,
    damage: number,
    isFromPlayer: boolean = false
  ): { entity: Entity; killed: boolean; drops: { itemType: InventoryItemType; count: number }[] } | null {
    let closestEntity: Entity | null = null;
    let closestDistance = maxDistance;
    
    for (const entity of this.entities) {
      // Simple distance-based hit detection
      const toEntity = entity.position.clone().sub(position);
      const distance = toEntity.length();
      
      if (distance < closestDistance) {
        // Check if roughly facing the entity
        toEntity.normalize();
        const dot = toEntity.dot(direction);
        
        if (dot > 0.5) {
          const hitRadius = Math.max(entity.config.width, entity.config.depth) + 0.5;
          if (distance < hitRadius + 1) {
            closestEntity = entity;
            closestDistance = distance;
          }
        }
      }
    }
    
    if (closestEntity) {
      // Check if this is a tamed wolf being hit by player
      const isTamedWolfFromOwner = closestEntity.type === EntityType.WOLF && 
                                    closestEntity.isTamed && 
                                    isFromPlayer;
      
      const isDead = closestEntity.takeDamage(damage, isTamedWolfFromOwner);
      
      // If player attacked something (not their own tamed wolf), send tamed wolves to attack
      if (isFromPlayer && !isTamedWolfFromOwner && !isDead) {
        this.sendTamedWolvesToAttack(closestEntity);
      }
      
      if (isDead) {
        // Calculate drops when mob dies
        const drops = calculateDrops(closestEntity.type);
        
        // Clear this target from all tamed wolves
        this.clearTargetFromWolves(closestEntity);
        
        const index = this.entities.indexOf(closestEntity);
        if (index >= 0) {
          this.removeEntity(index);
        }
        return { entity: closestEntity, killed: true, drops };
      }
      return { entity: closestEntity, killed: false, drops: [] };
    }
    
    return null;
  }
  
  // Send all tamed wolves to attack a target
  sendTamedWolvesToAttack(target: Entity): void {
    for (const wolf of this.tamedWolves) {
      if (wolf.health > 0 && !wolf.isSitting) {
        wolf.setAttackTarget(target);
      }
    }
  }
  
  // Clear a target from all wolves (when target dies)
  clearTargetFromWolves(target: Entity): void {
    for (const wolf of this.tamedWolves) {
      if (wolf.getAttackTarget() === target) {
        wolf.clearAttackTarget();
      }
    }
  }
  
  // Try to tame a wolf near the player
  tryTameWolf(
    position: THREE.Vector3,
    direction: THREE.Vector3,
    maxDistance: number,
    ownerPosition: THREE.Vector3
  ): Entity | null {
    let closestWolf: Entity | null = null;
    let closestDistance = maxDistance;
    
    for (const entity of this.entities) {
      // Only look for wolves
      if (entity.type !== EntityType.WOLF) continue;
      // Skip already tamed wolves
      if (entity.isTamed) continue;
      // Skip angry wolves
      if (entity.isAngry) continue;
      
      const toEntity = entity.position.clone().sub(position);
      const distance = toEntity.length();
      
      if (distance < closestDistance) {
        toEntity.normalize();
        const dot = toEntity.dot(direction);
        
        if (dot > 0.5) {
          const hitRadius = Math.max(entity.config.width, entity.config.depth) + 0.5;
          if (distance < hitRadius + 1) {
            closestWolf = entity;
            closestDistance = distance;
          }
        }
      }
    }
    
    if (closestWolf) {
      if (closestWolf.tryTame()) {
        closestWolf.setOwner(ownerPosition);
        this.tamedWolves.push(closestWolf);
        return closestWolf;
      }
    }
    
    return null;
  }
  
  // Get all tamed wolves
  getTamedWolves(): Entity[] {
    return this.tamedWolves;
  }
  
  // Update tamed wolves to attack hostile mobs nearby or their current target
  updateTamedWolves(playerPosition: THREE.Vector3): void {
    for (const wolf of this.tamedWolves) {
      // Keep wolf's owner position updated
      wolf.setOwner(playerPosition);
      
      // Skip if sitting
      if (wolf.isSitting) continue;
      
      // Get current attack target (could be set by player attacking something)
      let currentTarget = wolf.getAttackTarget();
      
      // If no current target, look for nearby hostile mobs automatically
      if (!currentTarget || currentTarget.health <= 0) {
        let nearestHostile: Entity | null = null;
        let nearestDistance = 10; // Attack range
        
        for (const entity of this.entities) {
          if (entity === wolf) continue;
          if (!entity.config.hostile) continue;
          if (entity.health <= 0) continue;
          
          const dist = wolf.position.distanceTo(entity.position);
          if (dist < nearestDistance) {
            nearestHostile = entity;
            nearestDistance = dist;
          }
        }
        
        if (nearestHostile) {
          wolf.setAttackTarget(nearestHostile);
          currentTarget = nearestHostile;
        } else {
          wolf.clearAttackTarget();
          currentTarget = null;
        }
      }
      
      // If wolf has a target, check if close enough to attack
      if (currentTarget && currentTarget.health > 0) {
        const distToTarget = wolf.position.distanceTo(currentTarget.position);
        
        // If wolf is close to attack target, deal damage
        if (distToTarget < 1.5) {
          const killed = currentTarget.takeDamage(3);
          if (killed) {
            // Clear this target from all wolves
            this.clearTargetFromWolves(currentTarget);
            
            const index = this.entities.indexOf(currentTarget);
            if (index >= 0) {
              this.removeEntity(index);
            }
            wolf.clearAttackTarget();
            // Wolf will automatically return to owner (no target, will follow owner)
          }
        }
      }
    }
    
    // Remove dead tamed wolves from the tamed list
    this.tamedWolves = this.tamedWolves.filter(w => w.health > 0 && this.entities.includes(w));
  }
  
  getEntities(): Entity[] {
    return this.entities;
  }
  
  getEntityCount(): number {
    return this.entities.length;
  }
  
  clearAllEntities(): void {
    for (const entity of this.entities) {
      this.scene.remove(entity.mesh);
    }
    this.entities = [];
    this.spawnedChunks.clear();
  }
  
  // Check for creeper explosions
  checkCreeperExplosions(
    playerPosition: THREE.Vector3,
    onExplosion: (position: THREE.Vector3, radius: number) => void
  ): void {
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const entity = this.entities[i];
      if (entity.checkCreeperExplosion(playerPosition)) {
        // Trigger explosion
        onExplosion(entity.getPosition(), 4);
        // Remove creeper
        this.removeEntity(i);
      }
    }
  }
}
