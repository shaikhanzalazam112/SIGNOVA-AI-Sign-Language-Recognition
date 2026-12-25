import {
  AlphabetMission,
  ArcadeDifficulty,
  ArcadeGameMode,
  LiveHudSnapshot,
  PowerUpType,
  RunnerSkin,
  WorldConfig,
} from '../types/gameTypes';
import { ASL_CLASSES } from '../../services/staticAnnModel';
import { arcadeSoundFx } from '../utils/soundFx';

export const LOGICAL_WIDTH = 960;
export const LOGICAL_HEIGHT = 500;
const LANE_Y: [number, number, number] = [332, 386, 440];
const PLAYER_X = 155;

interface ObstacleEntity {
  id: number;
  x: number;
  lane: 0 | 1 | 2;
  kind: 'low' | 'overhead' | 'tall';
  width: number;
  height: number;
  label: string;
}

interface CollectibleEntity {
  id: number;
  x: number;
  lane: 0 | 1 | 2;
  yOffset: number;
  kind: 'coin' | 'letter' | 'powerup';
  letter?: string;
  powerUp?: PowerUpType;
  radius: number;
  collected: boolean;
  bobPhase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  text?: string;
}

export interface RunnerEngineCallbacks {
  onHudUpdate: (hud: LiveHudSnapshot) => void;
  onTriggerAslChallenge: (targetLetter: string) => void;
  onLevelComplete: (hud: LiveHudSnapshot) => void;
  onGameOver: (hud: LiveHudSnapshot) => void;
}

export function drawCartoonRunner(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    skin: RunnerSkin;
    runPhase: number;
    isJumping: boolean;
    isSliding: boolean;
    hasShield: boolean;
    hasMagnet: boolean;
    hasBoost: boolean;
    invulnBlink: boolean;
    scale?: number;
  }
) {
  const {
    x,
    y,
    skin,
    runPhase,
    isJumping,
    isSliding,
    hasShield,
    hasMagnet,
    hasBoost,
    invulnBlink,
    scale = 1,
  } = opts;

  if (invulnBlink) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, isSliding ? 30 : 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Magnet pulse ring
  if (hasMagnet) {
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -32, 36 + Math.sin(runPhase * 2) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Boost flame trail
  if (hasBoost) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.beginPath();
    ctx.moveTo(-18, -28);
    ctx.lineTo(-56 - Math.sin(runPhase * 3) * 10, -24);
    ctx.lineTo(-20, -14);
    ctx.closePath();
    ctx.fill();
  }

  // Slide tilt transform
  if (isSliding) {
    ctx.translate(0, -14);
    ctx.rotate(-0.68);
  } else if (isJumping) {
    ctx.rotate(-0.12);
  }

  const legSwing = isJumping ? 0.55 : Math.sin(runPhase) * 0.75;
  const armSwing = isJumping ? -0.7 : Math.cos(runPhase) * 0.7;

  // Flowing cape
  const capeWave = Math.sin(runPhase * 1.4) * 6;
  ctx.fillStyle = skin.capeColor;
  ctx.beginPath();
  ctx.moveTo(-6, -46);
  ctx.quadraticCurveTo(-28, -42 + capeWave, -38, -24 + capeWave * 0.5);
  ctx.lineTo(-14, -22);
  ctx.closePath();
  ctx.fill();

  // Back leg
  ctx.save();
  ctx.translate(-3, -20);
  ctx.rotate(-legSwing);
  ctx.fillStyle = skin.secondaryColor;
  ctx.beginPath();
  ctx.roundRect(-5, 0, 10, 18, 5);
  ctx.fill();
  ctx.fillStyle = skin.shoeColor;
  ctx.beginPath();
  ctx.roundRect(-5, 14, 15, 7, 3);
  ctx.fill();
  ctx.restore();

  // Torso jacket
  ctx.fillStyle = skin.primaryColor;
  ctx.beginPath();
  ctx.roundRect(-13, -48, 26, 30, 10);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Chest S emblem
  ctx.fillStyle = skin.visorColor;
  ctx.beginPath();
  ctx.arc(2, -33, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S', 2, -32.5);

  // Front leg
  ctx.save();
  ctx.translate(4, -20);
  ctx.rotate(legSwing);
  ctx.fillStyle = skin.primaryColor;
  ctx.beginPath();
  ctx.roundRect(-5, 0, 10, 18, 5);
  ctx.fill();
  ctx.fillStyle = skin.shoeColor;
  ctx.beginPath();
  ctx.roundRect(-4, 14, 16, 7, 3);
  ctx.fill();
  ctx.restore();

  // Front arm
  ctx.save();
  ctx.translate(4, -42);
  ctx.rotate(armSwing);
  ctx.fillStyle = skin.secondaryColor;
  ctx.beginPath();
  ctx.roundRect(-4, 0, 8, 17, 4);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, 17, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cartoon head + helmet/visor
  ctx.fillStyle = '#fed7aa';
  ctx.beginPath();
  ctx.arc(2, -62, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cap / Helmet top
  ctx.fillStyle = skin.primaryColor;
  ctx.beginPath();
  ctx.arc(2, -65, 15.5, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = skin.visorColor;
  ctx.beginPath();
  ctx.roundRect(1, -67, 17, 7, 3.5);
  ctx.fill();

  // Expressive eyes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(9, -58, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(9.8, -58.8, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Smile
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(8, -55, 4, 0.1, Math.PI * 0.75);
  ctx.stroke();

  ctx.restore();

  // Shield bubble around character
  if (hasShield) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - (isSliding ? 18 : 38), 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export class AlphabetRunnerEngine {
  private world: WorldConfig;
  private mode: ArcadeGameMode;
  private difficulty: ArcadeDifficulty;
  private mission: AlphabetMission;
  private skin: RunnerSkin;
  private callbacks: RunnerEngineCallbacks;

  private entityCounter = 1;
  private distance = 0;
  private score = 0;
  private runCoins = 0;
  private speed = 340;
  private lives = 3;
  private lane: 0 | 1 | 2 = 1;
  private visualLaneY: number = LANE_Y[1];

  private jumpY = 0;
  private jumpVy = 0;
  private slideTimer = 0;
  private invulnTimer = 0;
  private hasShield = false;
  private magnetTimer = 0;
  private boostTimer = 0;

  private collisionsCount = 0;
  private aslChallengesCleared = 0;
  private nextChallengeDist = 260;
  private collectedTokensThisRun: string[] = [];
  private sequenceIdx = 0;
  private missionCount = 0;
  private missionCompleted = false;
  private levelCompleted = false;

  private spawnObsTimer = 0.9;
  private spawnItemTimer = 0.45;
  private scrollOffset = 0;
  private runPhase = 0;
  private hudThrottle = 0;

  private obstacles: ObstacleEntity[] = [];
  private collectibles: CollectibleEntity[] = [];
  private particles: Particle[] = [];

  constructor(params: {
    world: WorldConfig;
    mode: ArcadeGameMode;
    difficulty: ArcadeDifficulty;
    mission: AlphabetMission;
    skin: RunnerSkin;
    callbacks: RunnerEngineCallbacks;
  }) {
    this.world = params.world;
    this.mode = params.mode;
    this.difficulty = params.difficulty;
    this.mission = params.mission;
    this.skin = params.skin;
    this.callbacks = params.callbacks;

    const diffMult =
      params.difficulty === 'easy' ? 0.85 : params.difficulty === 'pro' ? 1.22 : 1.0;
    this.speed = params.world.baseSpeed * diffMult;
    this.lives = params.difficulty === 'easy' ? 4 : params.difficulty === 'pro' ? 2 : 3;
    this.emitHud();
  }

  public setSkin(skin: RunnerSkin) {
    this.skin = skin;
  }

  public jump(): boolean {
    if (this.jumpY <= 1) {
      this.jumpVy = 690;
      this.slideTimer = 0;
      arcadeSoundFx.jump();
      this.spawnBurst(PLAYER_X, this.visualLaneY, '#e2e8f0', 6);
      return true;
    }
    return false;
  }

  public slide(): boolean {
    if (this.jumpY > 5) {
      // Fast-fall slam into slide!
      this.jumpVy = -580;
    }
    this.slideTimer = 0.65;
    arcadeSoundFx.slide();
    this.spawnBurst(PLAYER_X - 10, this.visualLaneY, '#bae6fd', 5);
    return true;
  }

  public shiftLane(delta: -1 | 1): boolean {
    const next = Math.max(0, Math.min(2, this.lane + delta)) as 0 | 1 | 2;
    if (next !== this.lane) {
      this.lane = next;
      arcadeSoundFx.laneSwitch();
      return true;
    }
    return false;
  }

  public awardAslChallengeSuccess(letter: string, bonusScore: number, bonusCoins: number) {
    this.aslChallengesCleared += 1;
    this.score += bonusScore;
    this.runCoins += bonusCoins;
    this.invulnTimer = 1.4;
    arcadeSoundFx.levelComplete();
    this.spawnFloatingText(PLAYER_X, this.visualLaneY - 75, `+${bonusScore} ASL '${letter}'!`, '#34d399');
    this.spawnBurst(PLAYER_X, this.visualLaneY - 40, '#34d399', 18);
    this.evaluateMission();
    this.emitHud();
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 60 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 3 + Math.random() * 3.5,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string) {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: -55,
      size: 15,
      color,
      alpha: 1,
      life: 0,
      maxLife: 0.9,
      text,
    });
  }

  private pickNextLetter(): string {
    if (this.mission.type === 'collect_specific_count' && this.mission.targetLetter) {
      if (Math.random() < 0.48) return this.mission.targetLetter;
    }
    if (this.mission.type === 'collect_sequence' && this.mission.targetSequence) {
      const needed = this.mission.targetSequence[this.sequenceIdx];
      if (needed && Math.random() < 0.55) return needed;
    }
    return ASL_CLASSES[Math.floor(Math.random() * ASL_CLASSES.length)];
  }

  private spawnObstacle() {
    const lane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    const roll = Math.random();
    let kind: ObstacleEntity['kind'] = 'low';
    let width = 40;
    let height = 44;
    let label = 'BLOCK';

    if (roll < 0.42) {
      kind = 'low';
      width = 42;
      height = 42;
      label = this.world.id === 'forest' ? 'LOG' : this.world.id === 'neon' ? 'PYLON' : 'CONE';
    } else if (roll < 0.76) {
      kind = 'overhead';
      width = 56;
      height = 38;
      label = 'SIGN';
    } else {
      kind = 'tall';
      width = 46;
      height = 78;
      label = 'GATE';
    }

    this.obstacles.push({
      id: this.entityCounter++,
      x: LOGICAL_WIDTH + 60,
      lane,
      kind,
      width,
      height,
      label,
    });
  }

  private spawnCollectibleCluster() {
    const lane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    const roll = Math.random();

    if (roll < 0.1) {
      const types: PowerUpType[] = ['shield', 'magnet', 'boost'];
      const powerUp = types[Math.floor(Math.random() * types.length)];
      this.collectibles.push({
        id: this.entityCounter++,
        x: LOGICAL_WIDTH + 40,
        lane,
        yOffset: -36,
        kind: 'powerup',
        powerUp,
        radius: 20,
        collected: false,
        bobPhase: Math.random() * Math.PI * 2,
      });
      return;
    }

    if (roll < 0.52) {
      const letter = this.pickNextLetter();
      const elevated = Math.random() < 0.35;
      this.collectibles.push({
        id: this.entityCounter++,
        x: LOGICAL_WIDTH + 40,
        lane,
        yOffset: elevated ? -82 : -34,
        kind: 'letter',
        letter,
        radius: 21,
        collected: false,
        bobPhase: Math.random() * Math.PI * 2,
      });
      return;
    }

    // Arc of 3 coins
    for (let i = 0; i < 3; i++) {
      this.collectibles.push({
        id: this.entityCounter++,
        x: LOGICAL_WIDTH + 40 + i * 44,
        lane,
        yOffset: i === 1 ? -64 : -32,
        kind: 'coin',
        radius: 13,
        collected: false,
        bobPhase: i * 0.6,
      });
    }
  }

  private evaluateMission() {
    if (this.missionCompleted) return;

    if (this.mission.type === 'collect_specific_count') {
      if (this.missionCount >= this.mission.targetCount) {
        this.completeMission();
      }
    } else if (this.mission.type === 'collect_sequence') {
      if (this.sequenceIdx >= (this.mission.targetSequence?.length || 3)) {
        this.completeMission();
      }
    } else if (this.mission.type === 'asl_challenge_count') {
      if (this.aslChallengesCleared >= this.mission.targetCount) {
        this.completeMission();
      }
    } else if (this.mission.type === 'reach_score') {
      if (this.score >= this.mission.targetCount) {
        this.completeMission();
      }
    } else if (this.mission.type === 'no_collision_distance') {
      if (this.distance >= this.mission.targetCount && this.collisionsCount === 0) {
        this.completeMission();
      }
    }
  }

  private completeMission() {
    if (this.missionCompleted) return;
    this.missionCompleted = true;
    this.score += this.mission.rewardScore;
    this.runCoins += this.mission.rewardCoins;
    arcadeSoundFx.levelComplete();
    this.spawnFloatingText(PLAYER_X + 20, this.visualLaneY - 90, 'MISSION COMPLETE!', '#fde047');
    this.spawnBurst(PLAYER_X + 20, this.visualLaneY - 50, '#fde047', 22);
  }

  public getHudSnapshot(): LiveHudSnapshot {
    let mProg = this.missionCount;
    if (this.mission.type === 'collect_sequence') mProg = this.sequenceIdx;
    if (this.mission.type === 'asl_challenge_count') mProg = this.aslChallengesCleared;
    if (this.mission.type === 'reach_score') mProg = Math.min(this.score, this.mission.targetCount);
    if (this.mission.type === 'no_collision_distance') {
      mProg = this.collisionsCount === 0 ? Math.min(Math.floor(this.distance), this.mission.targetCount) : 0;
    }

    return {
      score: Math.floor(this.score),
      runCoins: this.runCoins,
      distance: Math.floor(this.distance),
      speedMultiplier: Number((this.speed / this.world.baseSpeed).toFixed(2)),
      lane: this.lane,
      lives: this.lives,
      hasShield: this.hasShield,
      magnetRemainingSec: Math.max(0, Number(this.magnetTimer.toFixed(1))),
      boostRemainingSec: Math.max(0, Number(this.boostTimer.toFixed(1))),
      collisionsCount: this.collisionsCount,
      collectedTokensThisRun: [...this.collectedTokensThisRun],
      missionProgress: mProg,
      missionTarget: this.mission.targetCount,
      missionCompleted: this.missionCompleted,
      aslChallengesCleared: this.aslChallengesCleared,
      levelTargetDistance: this.world.targetDistance,
    };
  }

  private emitHud() {
    this.callbacks.onHudUpdate(this.getHudSnapshot());
  }

  public update(dtRaw: number) {
    const dt = Math.min(0.05, Math.max(0.001, dtRaw));

    const diffMult =
      this.difficulty === 'easy' ? 0.85 : this.difficulty === 'pro' ? 1.22 : 1.0;
    const maxSpd = this.world.maxSpeed * diffMult;
    const accel = this.difficulty === 'pro' ? 9 : 6;
    this.speed = Math.min(maxSpd, this.speed + accel * dt);

    const activeSpeed = this.boostTimer > 0 ? this.speed * 1.45 : this.speed;
    const distDelta = (activeSpeed * dt) / 14;
    this.distance += distDelta;
    this.score += distDelta * (this.boostTimer > 0 ? 2.4 : 1.2);
    this.scrollOffset += activeSpeed * dt;
    this.runPhase += dt * (activeSpeed / 36);

    // Smooth lane Y interpolation
    const targetLaneY = LANE_Y[this.lane];
    this.visualLaneY += (targetLaneY - this.visualLaneY) * Math.min(1, dt * 16);

    // Jump gravity
    if (this.jumpY > 0 || this.jumpVy !== 0) {
      this.jumpY += this.jumpVy * dt;
      this.jumpVy -= 1950 * dt;
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        this.jumpVy = 0;
      }
    }

    if (this.slideTimer > 0) this.slideTimer = Math.max(0, this.slideTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);

    // Spawners
    this.spawnObsTimer -= dt;
    if (this.spawnObsTimer <= 0) {
      this.spawnObstacle();
      const minGap = this.difficulty === 'pro' ? 0.72 : this.difficulty === 'easy' ? 1.25 : 0.95;
      this.spawnObsTimer = minGap + Math.random() * 0.65;
    }

    this.spawnItemTimer -= dt;
    if (this.spawnItemTimer <= 0) {
      this.spawnCollectibleCluster();
      this.spawnItemTimer = 0.65 + Math.random() * 0.55;
    }

    // Move & collide obstacles
    const isSliding = this.slideTimer > 0 && this.jumpY <= 4;
    const playerBottom = this.visualLaneY - this.jumpY;
    const playerTop = playerBottom - (isSliding ? 34 : 74);

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= activeSpeed * dt;

      if (obs.x < -90) {
        this.obstacles.splice(i, 1);
        continue;
      }

      if (obs.lane === this.lane && this.invulnTimer <= 0 && this.boostTimer <= 0) {
        const obsLeft = obs.x - obs.width / 2;
        const obsRight = obs.x + obs.width / 2;
        if (obsRight > PLAYER_X - 18 && obsLeft < PLAYER_X + 18) {
          const laneGround = LANE_Y[obs.lane];
          let obsTop = laneGround - obs.height;
          let obsBottom = laneGround;
          if (obs.kind === 'overhead') {
            obsBottom = laneGround - 42;
            obsTop = obsBottom - obs.height;
          }

          const hitsY = playerBottom > obsTop + 4 && playerTop < obsBottom - 4;
          if (hitsY) {
            this.obstacles.splice(i, 1);
            if (this.hasShield) {
              this.hasShield = false;
              this.invulnTimer = 1.2;
              arcadeSoundFx.shieldSave();
              this.spawnBurst(PLAYER_X, playerBottom - 35, '#38bdf8', 16);
              this.spawnFloatingText(PLAYER_X, playerTop - 10, 'SHIELD SAVED!', '#38bdf8');
            } else {
              this.collisionsCount += 1;
              this.lives -= 1;
              this.invulnTimer = 1.4;
              arcadeSoundFx.hit();
              this.spawnBurst(PLAYER_X, playerBottom - 35, '#fb7185', 16);
              this.spawnFloatingText(PLAYER_X, playerTop - 10, '-1 LIFE', '#fb7185');
              if (this.lives <= 0) {
                this.emitHud();
                this.callbacks.onGameOver(this.getHudSnapshot());
                return;
              }
            }
          }
        }
      }
    }

    // Move & collect coins, ASL letters, power-ups
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const item = this.collectibles[i];
      item.x -= activeSpeed * dt;
      item.bobPhase += dt * 4.5;

      if (this.magnetTimer > 0 && item.kind !== 'powerup' && item.x < PLAYER_X + 260 && item.x > PLAYER_X - 50) {
        item.x += (PLAYER_X - item.x) * Math.min(1, dt * 8);
        item.lane = this.lane;
      }

      if (item.x < -60) {
        this.collectibles.splice(i, 1);
        continue;
      }

      const itemY = LANE_Y[item.lane] + item.yOffset + Math.sin(item.bobPhase) * 5;
      const dx = Math.abs(item.x - PLAYER_X);
      const dy = Math.abs(itemY - (playerBottom - 34));
      const sameLaneOrMagnet = item.lane === this.lane || this.magnetTimer > 0;

      if (sameLaneOrMagnet && dx < 38 && dy < 44) {
        if (item.kind === 'coin') {
          this.runCoins += 5;
          this.score += 25;
          arcadeSoundFx.coin();
          this.spawnBurst(item.x, itemY, '#fbbf24', 7);
        } else if (item.kind === 'letter' && item.letter) {
          this.score += 60;
          this.runCoins += 8;
          if (!this.collectedTokensThisRun.includes(item.letter)) {
            this.collectedTokensThisRun.push(item.letter);
          }
          if (this.mission.type === 'collect_specific_count' && item.letter === this.mission.targetLetter) {
            this.missionCount += 1;
          }
          if (this.mission.type === 'collect_sequence' && this.mission.targetSequence) {
            if (item.letter === this.mission.targetSequence[this.sequenceIdx]) {
              this.sequenceIdx += 1;
            }
          }
          arcadeSoundFx.letter();
          this.spawnBurst(item.x, itemY, '#22d3ee', 10);
          this.spawnFloatingText(item.x, itemY - 12, `+60 "${item.letter}"`, '#67e8f9');
        } else if (item.kind === 'powerup' && item.powerUp) {
          arcadeSoundFx.powerUp();
          if (item.powerUp === 'shield') {
            this.hasShield = true;
            this.spawnFloatingText(item.x, itemY - 14, 'SHIELD ON!', '#38bdf8');
          } else if (item.powerUp === 'magnet') {
            this.magnetTimer = 7.0;
            this.spawnFloatingText(item.x, itemY - 14, 'COIN MAGNET!', '#f472b6');
          } else if (item.powerUp === 'boost') {
            this.boostTimer = 4.5;
            this.spawnFloatingText(item.x, itemY - 14, 'TURBO BOOST!', '#fde047');
          }
          this.spawnBurst(item.x, itemY, '#ffffff', 14);
        }

        this.collectibles.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }

    this.evaluateMission();

    // Trigger periodic ASL Gesture Challenge in Mission / ASL Challenge modes
    if (
      (this.mode === 'asl_challenge' ||
        (this.mode === 'mission' && this.mission.type === 'asl_challenge_count')) &&
      this.distance >= this.nextChallengeDist
    ) {
      this.nextChallengeDist += this.mode === 'asl_challenge' ? 240 : 300;
      const challengePool = ['A', 'B', 'C', 'D', 'F', 'I', 'L', 'O', 'U', 'V', 'W', 'Y', 'J', 'Z'];
      const nextLetter = challengePool[Math.floor(Math.random() * challengePool.length)];
      this.emitHud();
      this.callbacks.onTriggerAslChallenge(nextLetter);
      return;
    }

    // Check level target completion in mission mode (endless keeps scaling forever!)
    if (
      this.mode !== 'endless' &&
      !this.levelCompleted &&
      this.distance >= this.world.targetDistance
    ) {
      this.levelCompleted = true;
      this.score += 300;
      this.runCoins += 35;
      arcadeSoundFx.levelComplete();
      this.emitHud();
      this.callbacks.onLevelComplete(this.getHudSnapshot());
      return;
    }

    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  public render(ctx: CanvasRenderingContext2D) {
    // 1. Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 305);
    skyGrad.addColorStop(0, this.world.skyTop);
    skyGrad.addColorStop(1, this.world.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, 305);

    // 2. Parallax world background scenery
    this.renderParallaxBackground(ctx);

    // 3. Three-lane track & ground
    const groundGrad = ctx.createLinearGradient(0, 302, 0, LOGICAL_HEIGHT);
    groundGrad.addColorStop(0, this.world.groundTop);
    groundGrad.addColorStop(1, this.world.groundBottom);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, 302, LOGICAL_WIDTH, LOGICAL_HEIGHT - 302);

    // Track lane dividers
    ctx.strokeStyle = this.world.trackLineColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([28, 22]);
    ctx.lineDashOffset = this.scrollOffset % 50;
    for (const y of [356, 412]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Top horizon curb
    ctx.fillStyle = this.world.accentColor;
    ctx.fillRect(0, 298, LOGICAL_WIDTH, 7);

    // 4. Depth-sorted lanes (0 -> 1 -> 2)
    for (let laneIdx = 0 as 0 | 1 | 2; laneIdx < 3; laneIdx = (laneIdx + 1) as 0 | 1 | 2) {
      // Collectibles in lane
      for (const item of this.collectibles) {
        if (item.lane === laneIdx) {
          this.renderCollectible(ctx, item);
        }
      }

      // Obstacles in lane
      for (const obs of this.obstacles) {
        if (obs.lane === laneIdx) {
          this.renderObstacle(ctx, obs);
        }
      }

      // Player in active lane
      if (this.lane === laneIdx) {
        const isSliding = this.slideTimer > 0 && this.jumpY <= 4;
        const blink = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0;
        drawCartoonRunner(ctx, {
          x: PLAYER_X,
          y: this.visualLaneY - this.jumpY,
          skin: this.skin,
          runPhase: this.runPhase,
          isJumping: this.jumpY > 4,
          isSliding,
          hasShield: this.hasShield,
          hasMagnet: this.magnetTimer > 0,
          hasBoost: this.boostTimer > 0,
          invulnBlink: blink,
        });
      }
    }

    // 5. Particles & floating rewards
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      if (p.text) {
        ctx.font = 'bold 16px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(p.text, p.x + 1, p.y + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderParallaxBackground(ctx: CanvasRenderingContext2D) {
    const slowShift = (this.scrollOffset * 0.22) % 320;
    const midShift = (this.scrollOffset * 0.45) % 240;

    if (this.world.id === 'forest') {
      // Soft clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let i = -1; i < 4; i++) {
        const cx = i * 320 - slowShift + 110;
        ctx.beginPath();
        ctx.arc(cx, 72, 26, 0, Math.PI * 2);
        ctx.arc(cx + 26, 66, 32, 0, Math.PI * 2);
        ctx.arc(cx + 54, 74, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      // Rolling hills & pine trees
      ctx.fillStyle = '#16a34a';
      for (let i = -1; i < 5; i++) {
        const tx = i * 240 - midShift;
        ctx.beginPath();
        ctx.arc(tx + 120, 302, 140, Math.PI, 0);
        ctx.fill();
        // Pine tree
        ctx.fillStyle = '#78350f';
        ctx.fillRect(tx + 54, 245, 12, 55);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.moveTo(tx + 60, 175);
        ctx.lineTo(tx + 24, 255);
        ctx.lineTo(tx + 96, 255);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#16a34a';
      }
    } else if (this.world.id === 'city') {
      // Distant skyline buildings
      const heights = [130, 180, 110, 165, 145];
      for (let i = -1; i < 6; i++) {
        const bx = i * 240 - midShift;
        const h = heights[Math.abs(i) % heights.length];
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(bx + 12, 302 - h, 88, h);
        ctx.fillStyle = '#fde047';
        for (let wy = 302 - h + 16; wy < 285; wy += 26) {
          ctx.fillRect(bx + 26, wy, 14, 14);
          ctx.fillRect(bx + 62, wy, 14, 14);
        }
        ctx.fillStyle = '#334155';
        ctx.fillRect(bx + 118, 302 - h * 0.72, 92, h * 0.72);
      }
    } else if (this.world.id === 'rainbow') {
      // Giant rainbow arc in sky
      const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
      colors.forEach((col, idx) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(480, 315, 290 - idx * 10, Math.PI, 0);
        ctx.stroke();
      });
      // Floating crystal hills
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      for (let i = -1; i < 5; i++) {
        const px = i * 240 - midShift;
        ctx.beginPath();
        ctx.moveTo(px + 20, 302);
        ctx.lineTo(px + 90, 210);
        ctx.lineTo(px + 170, 302);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Neon Alphabet World: glowing synth sun + cyber towers
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(720, 195, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#312e81';
      for (let s = 0; s < 5; s++) {
        ctx.fillRect(640, 175 + s * 16, 160, 5);
      }

      for (let i = -1; i < 6; i++) {
        const nx = i * 240 - midShift;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(nx + 20, 170, 74, 132);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.strokeRect(nx + 20, 170, 74, 132);
      }
    }
  }

  private renderObstacle(ctx: CanvasRenderingContext2D, obs: ObstacleEntity) {
    const laneGround = LANE_Y[obs.lane];
    ctx.save();

    if (obs.kind === 'overhead') {
      // Support posts on back edge
      ctx.fillStyle = '#64748b';
      ctx.fillRect(obs.x - obs.width / 2 + 4, laneGround - 80, 6, 80);
      ctx.fillRect(obs.x + obs.width / 2 - 10, laneGround - 80, 6, 80);

      // Overhead beam (must slide under or switch lane!)
      ctx.fillStyle = this.world.id === 'neon' ? '#ec4899' : '#ef4444';
      ctx.beginPath();
      ctx.roundRect(obs.x - obs.width / 2, laneGround - 82, obs.width, obs.height, 8);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DUCK!', obs.x, laneGround - 60);
    } else {
      ctx.fillStyle =
        obs.kind === 'tall'
          ? '#7c3aed'
          : this.world.id === 'forest'
          ? '#92400e'
          : this.world.id === 'neon'
          ? '#06b6d4'
          : '#f97316';
      ctx.beginPath();
      ctx.roundRect(obs.x - obs.width / 2, laneGround - obs.height, obs.width, obs.height, 8);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Warning stripe
      ctx.fillStyle = '#fde047';
      ctx.fillRect(obs.x - obs.width / 2 + 5, laneGround - obs.height + 10, obs.width - 10, 7);
    }

    ctx.restore();
  }

  private renderCollectible(ctx: CanvasRenderingContext2D, item: CollectibleEntity) {
    const y = LANE_Y[item.lane] + item.yOffset + Math.sin(item.bobPhase) * 5;
    ctx.save();

    if (item.kind === 'coin') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(item.x, y, item.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', item.x, y + 0.5);
    } else if (item.kind === 'letter' && item.letter) {
      const isMissionTarget =
        item.letter === this.mission.targetLetter ||
        (this.mission.targetSequence &&
          item.letter === this.mission.targetSequence[this.sequenceIdx]);

      ctx.fillStyle = isMissionTarget ? '#22c55e' : '#06b6d4';
      ctx.beginPath();
      ctx.roundRect(item.x - 19, y - 19, 38, 38, 10);
      ctx.fill();
      ctx.strokeStyle = isMissionTarget ? '#fef08a' : '#ffffff';
      ctx.lineWidth = isMissionTarget ? 3.5 : 2.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.letter, item.x, y + 1);
    } else if (item.kind === 'powerup' && item.powerUp) {
      const bg =
        item.powerUp === 'shield'
          ? '#0284c7'
          : item.powerUp === 'magnet'
          ? '#db2777'
          : '#eab308';
      const sym = item.powerUp === 'shield' ? 'SHD' : item.powerUp === 'magnet' ? 'MAG' : 'BST';

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(item.x, y, item.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sym, item.x, y + 0.5);
    }

    ctx.restore();
  }
}
