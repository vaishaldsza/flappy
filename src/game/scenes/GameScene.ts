import Phaser from "phaser";
import { getPokemonById } from "../../data/pokemon";
import { getWorldById, WorldDef } from "../../data/worlds";
import { AbilityContext } from "../abilities/Ability";
import { AbilityController } from "../abilities/AbilityController";
import { soundManager } from "../audio/SoundManager";
import { BossController } from "../boss/BossController";
import { ActivePowerUpHudItem, EventBus } from "../bridge/EventBus";
import {
  CHALLENGES,
  ClassicDifficulty,
  CONFIG,
  GameModeConfig,
  GameModeId,
  GameState,
  MODES,
  ObstacleType,
  PLAYABLE_HEIGHT,
  POWERUP_META,
  PowerUpType,
  SKY_PHASES,
} from "../config";
import { Bird, BirdInputState } from "../entities/Bird";
import { BonusCoin, PokeBallOrb, PowerUpOrb } from "../entities/Collectibles";
import {
  DisappearingObstacle,
  HorizontalMovingPipeObstacle,
  MovingPipeObstacle,
  Obstacle,
  PipeObstacle,
  RotatingObstacle,
  WoodenBarrierObstacle,
} from "../entities/Obstacles";
import { Hazard } from "../hazards/Hazard";
import { hazardRegistry } from "../hazards/HazardRegistry";
import { clamp, computeDifficulty, lerp, lerpColorInt } from "../utils/math";
import { prefersReducedMotion } from "../../utils/animations";

interface CloudState {
  x: number;
  y: number;
  scale: number;
  speed: number;
}

interface StarState {
  x: number;
  y: number;
  r: number;
  phase: number;
}

interface AmbientParticle {
  x: number;
  y: number;
  r: number;
  speedX: number;
  speedY: number;
}

export class GameScene extends Phaser.Scene {
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private hazardGraphics!: Phaser.GameObjects.Graphics;
  private bossGraphics!: Phaser.GameObjects.Graphics;
  private groundGraphics!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private bossLabelText!: Phaser.GameObjects.Text;

  private bird!: Bird;
  private abilityController!: AbilityController;
  private abilityContext!: AbilityContext;
  private bossController = new BossController();
  private hazard: Hazard | null = null;
  private world: WorldDef = getWorldById("sky");

  private abilitySpeedMultiplier = 1;
  private selectedPokemonId = "pikachu";

  private obstacles: Obstacle[] = [];
  private powerUps: PowerUpOrb[] = [];
  private coins: BonusCoin[] = [];
  private pokeBalls: PokeBallOrb[] = [];
  private clouds: CloudState[] = [];
  private stars: StarState[] = [];
  private ambientParticles: AmbientParticle[] = [];

  private gameState: GameState = "mode_select";
  private selectedModeId: GameModeId = "classic";
  private classicDifficulty: ClassicDifficulty = "intermediate";
  private mode: GameModeConfig = MODES.classic;
  private challengeIndex = 0;
  private runCounter = 0;

  private score = 0;
  private pipesPassedRun = 0;
  private coinsEarnedRun = 0;
  private ballsEarnedRun = 0;
  private bossesDefeatedRun = 0;
  private abilityUsesRun = 0;
  private nextBossAtPipe: number = CONFIG.BOSS.PIPES_PER_BOSS;
  private bossIndex = 0;
  private lastHazardText: string | null = null;

  private spawnTimer = 0;
  private groundOffset = 0;
  private elapsedTime = 0;
  private dayNightValue = 0;
  private gameOverTimestamp = 0;

  // Mode-specific runtime tracking
  private timeRemaining = 0;
  private wave = 1;
  private waveObstaclesSpawned = 0;
  private waveBreatherTimer = 0;
  private touchedCeilingThisRun = false;
  private powerUpsCollectedRun = 0;
  private movingPipesPassedRun = 0;
  private hazardsPassedRun = 0;

  private inputState: BirdInputState = { up: false, down: false };
  private screenShakeEnabled = true;
  private dyingTimer = 0;
  private pendingGameOver: { title: string; subText: string; completedChallengeId?: string } | null = null;
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super("GameScene");
  }

  private getViewWidth(): number {
    return this.scale?.width > 0 ? this.scale.width : CONFIG.CANVAS.LOGICAL_WIDTH;
  }

  private handleViewportResize(): void {
    const w = this.getViewWidth();
    if (this.scoreText) {
      this.scoreText.setX(w / 2);
    }
    this.stars = Array.from({ length: Math.max(36, Math.round(w / 11)) }, (_, i) => ({
      x: (i * 73 + 19) % w,
      y: (i * 41 + 11) % (PLAYABLE_HEIGHT * 0.65),
      r: i % 3 === 0 ? 2 : 1.2,
      phase: i * 0.7,
    }));
  }

  create(): void {
    this.bgGraphics = this.add.graphics().setDepth(0);
    this.hazardGraphics = this.add.graphics().setDepth(12);
    this.bossGraphics = this.add.graphics().setDepth(17);
    this.groundGraphics = this.add.graphics().setDepth(18);

    this.scoreText = this.add
      .text(this.getViewWidth() / 2, 62, "0", {
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: "42px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#543847",
        strokeThickness: 6,
      })
      .setOrigin(0.5, 0)
      .setDepth(30)
      .setVisible(false);

    this.bossLabelText = this.add
      .text(0, 0, "", {
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#0f172a",
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setDepth(21)
      .setVisible(false);

    this.bird = new Bird(this, this.selectedPokemonId);
    this.bird.setVisible(false);
    this.bird.setOnHazardHit(() => this.handleFatalOrShieldHit());

    this.abilityController = new AbilityController(this.bird.getPokemon().abilityId);
    this.abilityContext = {
      bird: this.bird,
      setObstacleSpeedMultiplier: (multiplier: number) => {
        this.abilitySpeedMultiplier = multiplier;
      },
      emitBurst: (x: number, y: number, colorInt: number) => {
        this.bird.emitBurst(x, y, colorInt, 14);
      },
      playActivateSfx: (abilityId) => {
        soundManager.playAbilityActivate(abilityId);
      },
      playEndSfx: () => {
        soundManager.playAbilityEnd();
      },
      playConsumeSfx: () => {
        soundManager.playShieldBreak();
      },
    };

    this.clouds = [
      { x: 55, y: 95, scale: 0.9, speed: 18 },
      { x: 205, y: 145, scale: 1.15, speed: 24 },
      { x: 345, y: 75, scale: 0.78, speed: 15 },
      { x: 470, y: 170, scale: 1.0, speed: 21 },
    ];
    this.stars = Array.from({ length: 36 }, (_, i) => ({
      x: (i * 73 + 19) % CONFIG.CANVAS.LOGICAL_WIDTH,
      y: (i * 41 + 11) % (PLAYABLE_HEIGHT * 0.65),
      r: i % 3 === 0 ? 2 : 1.2,
      phase: i * 0.7,
    }));

    const onScaleResize = (): void => this.handleViewportResize();
    this.scale.on(Phaser.Scale.Events.RESIZE, onScaleResize);
    this.unsubscribers.push(() => this.scale.off(Phaser.Scale.Events.RESIZE, onScaleResize));

    this.applyWorld("sky");
    this.setupInputs();
    this.setupBridge();

    EventBus.emit("abilityState", this.abilityController.getSnapshot());
    EventBus.emit("state-changed", this.gameState);
  }

  private setupInputs(): void {
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (this.gameState === "ready" || this.gameState === "playing") {
        if (this.bird.superWingsTimer > 0) {
          this.bird.targetPointerY = clamp(
            pointer.y,
            this.bird.radius,
            PLAYABLE_HEIGHT - this.bird.radius
          );
        }
        this.handlePrimaryAction();
      }
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (this.gameState === "playing" && this.bird.superWingsTimer > 0 && pointer.isDown) {
        this.bird.targetPointerY = clamp(
          pointer.y,
          this.bird.radius,
          PLAYABLE_HEIGHT - this.bird.radius
        );
      }
    });

    this.input.on("pointerup", () => {
      this.bird.targetPointerY = null;
    });

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        this.inputState.up = true;
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        this.inputState.down = true;
      }

      if (
        e.code === "KeyM" &&
        (this.gameState === "ready" || this.gameState === "playing" || this.gameState === "paused")
      ) {
        const muted = soundManager.toggleMute();
        EventBus.emit("mute-changed", muted);
        return;
      }

      if (e.code === "KeyP" || e.code === "Escape") {
        if (this.gameState === "playing" || this.gameState === "paused") {
          e.preventDefault();
          this.togglePause();
        }
        return;
      }

      if (
        (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyE") &&
        this.gameState === "playing" &&
        !e.repeat
      ) {
        e.preventDefault();
        this.triggerAbility();
        return;
      }

      if (e.code === "Space") {
        if (this.gameState === "ready" || this.gameState === "playing") {
          e.preventDefault();
          if (!e.repeat) this.handlePrimaryAction();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent): void => {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        this.inputState.up = false;
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        this.inputState.down = false;
      }
    };

    const onBlur = (): void => {
      this.inputState.up = false;
      this.inputState.down = false;
    };

    const onVisibility = (): void => {
      if (document.hidden && this.gameState === "playing") {
        this.setGameState("paused");
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      for (const unsub of this.unsubscribers) unsub();
      this.unsubscribers = [];
    });
  }

  private setupBridge(): void {
    this.unsubscribers.push(
      EventBus.on(
        "startGame",
        ({ mode, pokemonId, worldId, classicDifficulty, challengeIndex, isEvolved }) => {
          this.selectedModeId = mode;
          this.classicDifficulty = classicDifficulty ?? "intermediate";
          this.mode = MODES[mode];
          this.challengeIndex = clamp(challengeIndex ?? 0, 0, CHALLENGES.length - 1);
          this.applyWorld(worldId);
          this.applySelectedPokemon(pokemonId, Boolean(isEvolved));
          this.enterReadyState();
        }
      ),
      EventBus.on("trigger-ability", () => {
        if (this.gameState === "playing") {
          this.triggerAbility();
        }
      }),
      EventBus.on("restart", () => {
        this.tryRestart();
      }),
      EventBus.on("return-to-menu", () => {
        this.returnToModeSelect();
      }),
      EventBus.on("pause", () => {
        if (this.gameState === "playing") this.setGameState("paused");
      }),
      EventBus.on("resume", () => {
        if (this.gameState === "paused") this.setGameState("playing");
      }),
      EventBus.on("setMute", (muted) => {
        soundManager.setMuted(muted);
      }),
      EventBus.on("setVolume", (volume) => {
        soundManager.setVolume(volume);
      }),
      EventBus.on("setScreenShake", (enabled) => {
        this.screenShakeEnabled = enabled;
      })
    );
  }

  private applyWorld(worldId: string): void {
    this.world = getWorldById(worldId);
    this.hazard = hazardRegistry.create(this.world.hazardId);
    const count = Math.min(this.world.ambientParticles.count, CONFIG.LIMITS.MAX_AMBIENT_PARTICLES);
    this.ambientParticles = Array.from({ length: count }, () => ({
      x: Math.random() * CONFIG.CANVAS.LOGICAL_WIDTH,
      y: Math.random() * PLAYABLE_HEIGHT,
      r: 1.5 + Math.random() * 2,
      speedX: -20 - Math.random() * 25,
      speedY: this.world.ambientParticles.speedY,
    }));
  }

  private applySelectedPokemon(pokemonId: string, evolved: boolean): void {
    const pokemon = getPokemonById(pokemonId);
    this.selectedPokemonId = pokemon.id;
    this.bird.setPokemon(pokemon.id, evolved);
    this.abilityController.setAbility(pokemon.abilityId);
    this.abilityController.setModifiers(
      evolved ? CONFIG.EVOLUTION.DURATION_MULTIPLIER : 1,
      evolved ? CONFIG.EVOLUTION.COOLDOWN_MULTIPLIER : 1
    );
    EventBus.emit("abilityState", this.abilityController.getSnapshot());
  }

  private triggerAbility(): void {
    if (this.abilityController.trigger(this.abilityContext)) {
      this.abilityUsesRun += 1;
      EventBus.emit("abilityUsed", this.selectedPokemonId);
      EventBus.emit("abilityState", this.abilityController.getSnapshot());
    }
  }

  // --------------------------------------------------------------------------
  // State Transitions & Reset
  // --------------------------------------------------------------------------

  private clearEntities(): void {
    for (const obs of this.obstacles) obs.destroy();
    for (const p of this.powerUps) p.destroy();
    for (const c of this.coins) c.destroy();
    for (const b of this.pokeBalls) b.destroy();
    this.obstacles = [];
    this.powerUps = [];
    this.coins = [];
    this.pokeBalls = [];
  }

  private resetRunState(): void {
    this.clearEntities();
    this.abilityController.reset();
    this.bossController.reset();
    this.hazard?.reset();
    this.abilitySpeedMultiplier = 1;
    this.bird.reset();

    this.runCounter += 1;
    this.score = 0;
    this.pipesPassedRun = 0;
    this.coinsEarnedRun = 0;
    this.ballsEarnedRun = 0;
    this.bossesDefeatedRun = 0;
    this.abilityUsesRun = 0;
    this.nextBossAtPipe = CONFIG.BOSS.PIPES_PER_BOSS;
    this.bossIndex = 0;
    this.lastHazardText = null;

    this.spawnTimer = 0;
    this.dayNightValue = 0;
    this.dyingTimer = 0;
    this.pendingGameOver = null;
    this.inputState = { up: false, down: false };

    this.timeRemaining = this.mode.timeLimit ?? 0;
    this.wave = 1;
    this.waveObstaclesSpawned = 0;
    this.waveBreatherTimer = 0;

    this.touchedCeilingThisRun = false;
    this.powerUpsCollectedRun = 0;
    this.movingPipesPassedRun = 0;
    this.hazardsPassedRun = 0;

    this.scoreText.setText("0").setVisible(false);
    this.bossLabelText.setVisible(false);
    EventBus.emit("score", 0);
    EventBus.emit("coins", 0);
    EventBus.emit("balls", 0);
    EventBus.emit("hazardState", null);
    EventBus.emit("bossState", this.bossController.getSnapshot());
    EventBus.emit("abilityState", this.abilityController.getSnapshot());
  }

  private enterReadyState(): void {
    this.resetRunState();
    this.bird.setVisible(true);
    this.setGameState("ready");
    this.emitHudUpdate();
  }

  private returnToModeSelect(): void {
    this.resetRunState();
    this.bird.setVisible(false);
    this.setGameState("mode_select");
  }

  private setGameState(next: GameState): void {
    this.gameState = next;
    EventBus.emit("state-changed", next);
  }

  private togglePause(): void {
    if (this.gameState === "playing") {
      this.setGameState("paused");
    } else if (this.gameState === "paused") {
      this.setGameState("playing");
    }
  }

  private handlePrimaryAction(): void {
    if (this.gameState === "ready") {
      this.setGameState("playing");
      this.scoreText.setVisible(true);
      this.spawnTimer =
        computeDifficulty(this.mode, this.score, this.wave, this.classicDifficulty).spawnInterval *
        0.55;
      if (this.mode.waveSize) {
        EventBus.emit("banner-show", { text: `Wave ${this.wave}`, durationMs: 1600 });
      }
      this.flapWithPokemonSfx();
    } else if (this.gameState === "playing") {
      if (this.bird.superWingsTimer > 0) {
        this.bird.vy = -CONFIG.BIRD.SUPER_WINGS_SPEED * 0.8;
      } else {
        this.flapWithPokemonSfx();
      }
    }
  }

  private flapWithPokemonSfx(): void {
    this.bird.flap();
    const sfx = this.bird.getPokemon().flapSfx;
    soundManager.playFlap(sfx.startFreq, sfx.endFreq, sfx.wave);
  }

  private tryRestart(): void {
    if (
      this.gameState === "game_over" &&
      performance.now() - this.gameOverTimestamp < CONFIG.RESTART_COOLDOWN_MS
    ) {
      return;
    }
    this.enterReadyState();
  }

  private handleFatalOrShieldHit(): void {
    if (
      this.bird.invincibleTimer > 0 ||
      this.bird.abilityInvincible ||
      this.bird.abilityIntangible
    ) {
      return;
    }
    const abilityRes = this.abilityController.onObstacleCollision();
    if (abilityRes === "survived" || abilityRes === "burned_obstacle") {
      return;
    }
    if (this.bird.hasShield) {
      this.bird.hasShield = false;
      this.bird.invincibleTimer = CONFIG.BIRD.SHIELD_INVINCIBLE_SEC;
      soundManager.playShieldBreak();
      return;
    }
    this.triggerGameOver();
  }

  private triggerCameraShake(durationMs = 140, intensity = 0.01): void {
    if (!this.screenShakeEnabled || prefersReducedMotion()) return;
    this.cameras.main.shake(durationMs, intensity);
  }

  private spawnFloatingText(x: number, y: number, label: string, color = "#fde047"): void {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: "15px",
        fontStyle: "bold",
        color,
        stroke: "#0f172a",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(28);
    this.tweens.add({
      targets: txt,
      y: y - 28,
      alpha: 0,
      duration: 520,
      ease: "Cubic.easeOut",
      onComplete: () => txt.destroy(),
    });
  }

  private popScoreText(): void {
    if (prefersReducedMotion()) return;
    this.scoreText.setScale(1);
    this.tweens.add({
      targets: this.scoreText,
      scale: 1.22,
      duration: 85,
      yoyo: true,
      ease: "Quad.easeOut",
    });
  }

  private triggerGameOver(
    reasonTitle = "Game Over",
    subText = "",
    completedChallengeId?: string
  ): void {
    if (this.gameState === "game_over" || this.pendingGameOver) return;
    this.abilityController.reset();
    this.bossController.reset();
    this.abilitySpeedMultiplier = 1;

    if (reasonTitle === "Mission Complete!" || reasonTitle === "Time's Up!") {
      soundManager.playPowerUp();
      this.finalizeGameOver(reasonTitle, subText, completedChallengeId);
      return;
    }

    soundManager.playHit();
    this.triggerCameraShake(160, 0.012);
    this.pendingGameOver = { title: reasonTitle, subText, completedChallengeId };
    this.dyingTimer = prefersReducedMotion() ? 0 : CONFIG.BIRD.DEATH_SEQUENCE_SEC;
    if (this.dyingTimer === 0) {
      this.finalizeGameOver(reasonTitle, subText, completedChallengeId);
    }
  }

  private finalizeGameOver(
    reasonTitle: string,
    subText: string,
    completedChallengeId?: string
  ): void {
    this.pendingGameOver = null;
    this.dyingTimer = 0;
    this.gameOverTimestamp = performance.now();
    this.setGameState("game_over");

    EventBus.emit("bossState", this.bossController.getSnapshot());
    EventBus.emit("abilityState", this.abilityController.getSnapshot());
    this.emitHudUpdate();
    EventBus.emit("gameOver", {
      runId: `${Date.now()}-${this.runCounter}`,
      mode: this.selectedModeId,
      pokemonId: this.selectedPokemonId,
      title: reasonTitle,
      subText,
      score: this.score,
      bestScore: this.score,
      coinsEarned: this.coinsEarnedRun,
      ballsEarned: this.ballsEarnedRun,
      bossesDefeated: this.bossesDefeatedRun,
      abilityUses: this.abilityUsesRun,
      isNewBest: false,
      completedChallengeId,
    });
  }

  // --------------------------------------------------------------------------
  // Main Loop
  // --------------------------------------------------------------------------

  override update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);

    if (this.pendingGameOver) {
      this.dyingTimer = Math.max(0, this.dyingTimer - dt);
      this.bird.y = Math.min(PLAYABLE_HEIGHT - this.bird.radius, this.bird.y + 180 * dt);
      this.bird.rotation = Math.min(1.4, this.bird.rotation + 4 * dt);
      if (this.dyingTimer === 0) {
        const p = this.pendingGameOver;
        this.finalizeGameOver(p.title, p.subText, p.completedChallengeId);
      }
      this.renderScene();
      return;
    }

    if (this.gameState !== "paused") {
      this.stepSimulation(dt);
    }

    this.renderScene();
  }

  private stepSimulation(dt: number): void {
    this.elapsedTime += dt;
    const powerUpSlow = this.bird.slowMoTimer > 0 ? CONFIG.POWERUPS.SLOWMO_FACTOR : 1;
    const speedScale = Math.min(powerUpSlow, this.abilitySpeedMultiplier);
    const { speed, spawnInterval } = computeDifficulty(
      this.mode,
      this.score,
      this.wave,
      this.classicDifficulty
    );

    if (
      this.gameState === "mode_select" ||
      this.gameState === "ready" ||
      this.gameState === "playing"
    ) {
      for (const c of this.clouds) {
        c.x -= c.speed * speedScale * dt;
        if (c.x < -80) c.x = this.getViewWidth() + 80;
      }
      for (const ap of this.ambientParticles) {
        ap.x += ap.speedX * speedScale * dt;
        ap.y += ap.speedY * speedScale * dt;
        if (ap.x < -10) ap.x = this.getViewWidth() + 10;
        if (ap.y > PLAYABLE_HEIGHT + 10) ap.y = -10;
        if (ap.y < -10) ap.y = PLAYABLE_HEIGHT + 10;
      }
      this.groundOffset = (this.groundOffset + speed * speedScale * dt) % 24;
    }

    if (this.gameState === "ready") {
      this.bird.updateIdle(dt, this.elapsedTime);
      return;
    }

    if (this.gameState !== "playing") return;

    this.abilityController.update(dt, false);
    EventBus.emit("abilityState", this.abilityController.getSnapshot());

    if (this.mode.dayNightEnabled) {
      const targetPhase = Math.floor(this.score / CONFIG.DAY_NIGHT.POINTS_PER_PHASE);
      const diff = targetPhase - this.dayNightValue;
      this.dayNightValue += diff * Math.min(1, dt * CONFIG.DAY_NIGHT.TRANSITION_SPEED);
    }

    if (this.mode.timeLimit) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining === 0) {
        this.triggerGameOver("Time's Up!", `Final Score: ${this.score}`);
        return;
      }
    }

    // World hazard update & apply (not in Classic mode)
    const pipeList = this.obstacles.filter((o): o is PipeObstacle => o instanceof PipeObstacle);
    if (this.hazard && this.selectedModeId !== "classic") {
      const hCtx = { speedScale, pipes: pipeList, isPaused: false };
      this.hazard.update(dt, hCtx);
      this.hazard.apply(this.bird, dt, hCtx);
      if (this.gameState !== "playing") return;

      const warn = this.hazard.getWarningText();
      if (warn !== this.lastHazardText) {
        this.lastHazardText = warn;
        EventBus.emit("hazardState", warn);
      }
    }

    this.bird.update(dt, this.inputState);

    // Ceiling check
    if (this.bird.y - this.bird.radius <= 0) {
      this.touchedCeilingThisRun = true;
      if (
        this.bird.hasShield ||
        this.bird.abilityShieldCharges > 0 ||
        this.bird.invincibleTimer > 0 ||
        this.bird.abilityInvincible ||
        this.bird.superWingsTimer > 0
      ) {
        this.bird.y = this.bird.radius + 2;
        this.bird.vy = 80;
      } else {
        this.bird.y = this.bird.radius;
        this.triggerGameOver();
        return;
      }
    }

    // Ground check
    if (this.bird.y + this.bird.radius >= PLAYABLE_HEIGHT) {
      if (this.bird.abilityShieldCharges > 0) {
        this.abilityController.onObstacleCollision();
        this.bird.y = PLAYABLE_HEIGHT - this.bird.radius - 6;
        this.bird.flap();
      } else if (this.bird.hasShield) {
        this.bird.hasShield = false;
        this.bird.invincibleTimer = CONFIG.BIRD.SHIELD_INVINCIBLE_SEC;
        this.bird.y = PLAYABLE_HEIGHT - this.bird.radius - 6;
        this.bird.flap();
        soundManager.playShieldBreak();
      } else if (
        this.bird.invincibleTimer > 0 ||
        this.bird.abilityInvincible ||
        this.bird.superWingsTimer > 0
      ) {
        this.bird.y = PLAYABLE_HEIGHT - this.bird.radius - 2;
        this.bird.vy = -120;
      } else {
        this.bird.y = PLAYABLE_HEIGHT - this.bird.radius;
        this.triggerGameOver();
        return;
      }
    }

    // Boss Battle update
    if (this.bossController.isActive()) {
      const bossRes = this.bossController.update(dt, false);
      EventBus.emit("bossState", this.bossController.getSnapshot());

      if (this.bossController.checkCollision(this.bird.x, this.bird.y, this.bird.radius)) {
        this.handleFatalOrShieldHit();
        if (this.gameState !== "playing") return;
      }

      if (bossRes === "defeated") {
        const rewards = this.bossController.getRewards();
        this.coinsEarnedRun += rewards.coins;
        this.ballsEarnedRun += rewards.balls;
        this.bossesDefeatedRun += 1;
        this.bossIndex += 1;
        this.nextBossAtPipe = this.pipesPassedRun + CONFIG.BOSS.PIPES_PER_BOSS;
        soundManager.playPowerUp();
        EventBus.emit("coins", this.coinsEarnedRun);
        EventBus.emit("balls", this.ballsEarnedRun);
        EventBus.emit("bossDefeated", this.selectedPokemonId);
        EventBus.emit("banner-show", {
          text: `Boss Defeated! +${rewards.coins}🪙 +${rewards.balls}🔴`,
          durationMs: 2200,
        });
      }
    } else {
      // Pipe Spawning (paused during Boss Battle)
      if (this.waveBreatherTimer > 0) {
        this.waveBreatherTimer = Math.max(0, this.waveBreatherTimer - dt);
      } else {
        this.spawnTimer += dt * speedScale;
        if (this.spawnTimer >= spawnInterval) {
          this.spawnTimer -= spawnInterval;
          this.spawnObstacle();

          if (this.mode.waveSize) {
            this.waveObstaclesSpawned += 1;
            if (this.waveObstaclesSpawned >= this.mode.waveSize) {
              this.wave += 1;
              this.waveObstaclesSpawned = 0;
              this.waveBreatherTimer = this.mode.waveBreather ?? 2.2;
              EventBus.emit("banner-show", { text: `Wave ${this.wave}!`, durationMs: 2000 });
            }
          }
        }
      }
    }

    // Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i]!;
      obs.update(dt, speed, speedScale);

      if (obs.collidesWith(this.bird)) {
        if (
          this.bird.invincibleTimer > 0 ||
          this.bird.abilityInvincible ||
          this.bird.abilityIntangible
        ) {
          // Safe pass
        } else {
          const abilityRes = this.abilityController.onObstacleCollision();
          if (abilityRes === "burned_obstacle") {
            this.awardPipePoint(obs.type);
            obs.destroy();
            this.obstacles.splice(i, 1);
            if (this.gameState !== "playing") return;
            continue;
          } else if (abilityRes === "survived") {
            // Thunder Shield absorbed hit
          } else if (this.bird.hasShield) {
            this.bird.hasShield = false;
            this.bird.invincibleTimer = CONFIG.BIRD.SHIELD_INVINCIBLE_SEC;
            soundManager.playShieldBreak();
          } else {
            this.triggerGameOver();
            return;
          }
        }
      }

      if (!obs.passed && obs.getScoreX() < this.bird.x) {
        obs.passed = true;
        this.awardPipePoint(obs.type);
        if (this.gameState !== "playing") return;
      }

      if (obs.isOffscreen()) {
        obs.destroy();
        this.obstacles.splice(i, 1);
      }
    }

    // PowerUps
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i]!;
      p.update(dt, speed, speedScale);
      if (p.collidesWith(this.bird)) {
        this.bird.activatePowerUp(p.type);
        this.powerUpsCollectedRun += 1;
        soundManager.playPowerUp();
        p.destroy();
        this.powerUps.splice(i, 1);
        this.checkChallengeProgress();
        if (this.gameState !== "playing") return;
      } else if (p.isOffscreen()) {
        p.destroy();
        this.powerUps.splice(i, 1);
      }
    }

    // Coins
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i]!;
      c.update(dt, speed, speedScale, this.bird);
      if (c.collidesWith(this.bird)) {
        this.score += 1;
        this.coinsEarnedRun += 1;
        this.scoreText.setText(String(this.score));
        this.popScoreText();
        this.spawnFloatingText(c.x, c.y - 8, "+1 🪙", "#fde047");
        EventBus.emit("score", this.score);
        EventBus.emit("coins", this.coinsEarnedRun);
        soundManager.playScore();
        c.destroy();
        this.coins.splice(i, 1);
        this.checkChallengeProgress();
        if (this.gameState !== "playing") return;
      } else if (c.isOffscreen()) {
        c.destroy();
        this.coins.splice(i, 1);
      }
    }

    // Poké Balls
    for (let i = this.pokeBalls.length - 1; i >= 0; i--) {
      const b = this.pokeBalls[i]!;
      b.update(dt, speed, speedScale, this.bird);
      if (b.collidesWith(this.bird)) {
        this.ballsEarnedRun += 1;
        this.spawnFloatingText(b.x, b.y - 8, "+1 🔴", "#fca5a5");
        EventBus.emit("balls", this.ballsEarnedRun);
        soundManager.playPowerUp();
        b.destroy();
        this.pokeBalls.splice(i, 1);
      } else if (b.isOffscreen()) {
        b.destroy();
        this.pokeBalls.splice(i, 1);
      }
    }

    this.emitHudUpdate();
  }

  private awardPipePoint(obsType: ObstacleType): void {
    this.score += 1;
    this.pipesPassedRun += 1;
    this.coinsEarnedRun += 1;
    this.scoreText.setText(String(this.score));
    this.popScoreText();
    EventBus.emit("score", this.score);
    EventBus.emit("pipesPassed", 1);
    EventBus.emit("coins", this.coinsEarnedRun);
    soundManager.playScore();

    if (obsType === "moving") this.movingPipesPassedRun += 1;
    if (obsType === "wooden" || obsType === "rotating") this.hazardsPassedRun += 1;
    this.checkChallengeProgress();
    if (this.gameState !== "playing") return;

    // Trigger Boss every 25 pipes (when enabled for the mode)
    if (
      this.mode.bossesEnabled &&
      !this.bossController.isActive() &&
      this.pipesPassedRun >= this.nextBossAtPipe
    ) {
      this.bossController.startEncounter(this.bossIndex);
      EventBus.emit("bossState", this.bossController.getSnapshot());
      EventBus.emit("banner-show", {
        text: `⚠️ ${this.bossController.getSnapshot().name} Approaches!`,
        durationMs: 2000,
      });
    }
  }

  private pickObstacleType(): ObstacleType {
    if (!this.mode.specialObstacles) return "standard";

    const progress = this.mode.waveSize ? this.score + (this.wave - 1) * 5 : this.score;
    const pool: Array<{ type: ObstacleType; weight: number }> = [{ type: "standard", weight: 45 }];

    if (progress >= 3 || this.selectedModeId === "challenge") pool.push({ type: "moving", weight: 22 });
    if (progress >= 7 || this.selectedModeId === "challenge") {
      pool.push({ type: "horizontal", weight: 16 });
      pool.push({ type: "wooden", weight: 15 });
    }
    if (progress >= 12 || this.selectedModeId === "challenge") pool.push({ type: "rotating", weight: 14 });
    if (progress >= 18) pool.push({ type: "disappearing", weight: 12 });

    const total = pool.reduce((sum, item) => sum + item.weight, 0);
    let r = Math.random() * total;
    for (const item of pool) {
      r -= item.weight;
      if (r <= 0) return item.type;
    }
    return "standard";
  }

  private spawnObstacle(): void {
    const { gap } = computeDifficulty(
      this.mode,
      this.score,
      this.wave,
      this.classicDifficulty
    );
    const type = this.pickObstacleType();
    const spawnX = this.getViewWidth() + 30;
    const minCenter = CONFIG.OBSTACLES.MIN_MARGIN + gap / 2;
    const maxCenter = PLAYABLE_HEIGHT - CONFIG.OBSTACLES.MIN_MARGIN - gap / 2;
    const gapCenterY = minCenter + Math.random() * (maxCenter - minCenter);
    const skin = this.world.obstacleSkin;

    let obstacle: Obstacle;
    let safeY = gapCenterY;

    switch (type) {
      case "moving":
        obstacle = new MovingPipeObstacle(this, spawnX, gapCenterY, gap, skin);
        break;
      case "horizontal":
        obstacle = new HorizontalMovingPipeObstacle(this, spawnX, gapCenterY, gap, skin);
        break;
      case "disappearing":
        obstacle = new DisappearingObstacle(this, spawnX, gapCenterY, gap, skin);
        break;
      case "wooden": {
        const w = CONFIG.OBSTACLES.WOODEN_WIDTH;
        const h = CONFIG.OBSTACLES.WOODEN_HEIGHT;
        const lane = Math.floor(Math.random() * 3);
        const y =
          lane === 0
            ? 50
            : lane === 1
              ? PLAYABLE_HEIGHT / 2 - h / 2
              : PLAYABLE_HEIGHT - h - 50;
        obstacle = new WoodenBarrierObstacle(this, spawnX, y, w, h);
        safeY = lane === 0 ? y + h + 65 : lane === 2 ? y - 65 : 75;
        break;
      }
      case "rotating": {
        const cy = 120 + Math.random() * (PLAYABLE_HEIGHT - 240);
        obstacle = new RotatingObstacle(this, spawnX + 35, cy);
        safeY = cy < PLAYABLE_HEIGHT / 2 ? cy + 95 : cy - 95;
        break;
      }
      default:
        obstacle = new PipeObstacle(this, spawnX, gapCenterY, gap, "standard", skin);
        break;
    }

    this.obstacles.push(obstacle);

    const itemX = obstacle.getScoreX();
    // ~20% Poké Ball spawn chance per pipe (outside Classic)
    if (this.selectedModeId !== "classic" && Math.random() < CONFIG.POWERUPS.POKEBALL_SPAWN_CHANCE) {
      this.pokeBalls.push(new PokeBallOrb(this, itemX, safeY));
    } else if (this.mode.powerUpsEnabled) {
      if (Math.random() < CONFIG.POWERUPS.SPAWN_CHANCE) {
        const types = Object.keys(POWERUP_META) as PowerUpType[];
        const pType = types[Math.floor(Math.random() * types.length)]!;
        this.powerUps.push(new PowerUpOrb(this, itemX, safeY, pType));
      } else if (Math.random() < CONFIG.POWERUPS.COIN_SPAWN_CHANCE) {
        this.coins.push(new BonusCoin(this, itemX, safeY));
      }
    }
  }

  private checkChallengeProgress(): void {
    if (this.selectedModeId !== "challenge") return;
    const ch = CHALLENGES[this.challengeIndex];
    if (!ch) return;

    let current = this.score;
    if (ch.type === "score_no_ceiling") {
      current = this.touchedCeilingThisRun ? 0 : this.score;
    } else if (ch.type === "powerups") {
      current = this.powerUpsCollectedRun;
    } else if (ch.type === "moving_pipes") {
      current = this.movingPipesPassedRun;
    } else if (ch.type === "hazards") {
      current = this.hazardsPassedRun;
    }

    if (current >= ch.target) {
      this.ballsEarnedRun += 1;
      EventBus.emit("balls", this.ballsEarnedRun);
      this.triggerGameOver("Mission Complete!", `${ch.title}: ${ch.desc}`, ch.id);
    }
  }

  private emitHudUpdate(): void {
    let modeInfoText: string | null = null;
    if (this.mode.timeLimit) {
      modeInfoText = `⏱ ${Math.ceil(this.timeRemaining)}s`;
    } else if (this.mode.waveSize) {
      modeInfoText = `🌊 Wave ${this.wave}`;
    } else if (this.selectedModeId === "challenge") {
      const ch = CHALLENGES[this.challengeIndex];
      if (ch) {
        if (ch.type === "score_no_ceiling" && this.touchedCeilingThisRun) {
          modeInfoText = `❌ Touched ceiling — ${ch.desc}`;
        } else {
          let prog = this.score;
          if (ch.type === "powerups") prog = this.powerUpsCollectedRun;
          else if (ch.type === "moving_pipes") prog = this.movingPipesPassedRun;
          else if (ch.type === "hazards") prog = this.hazardsPassedRun;
          modeInfoText = `🎯 ${Math.min(prog, ch.target)}/${ch.target} — ${ch.desc}`;
        }
      }
    }

    const activePowerUps: ActivePowerUpHudItem[] = [];
    if (this.bird.hasShield) {
      activePowerUps.push({ type: "shield", pct: 100, text: "Active" });
    }
    if (this.bird.magnetTimer > 0) {
      activePowerUps.push({
        type: "magnet",
        pct: (this.bird.magnetTimer / CONFIG.POWERUPS.MAGNET_DURATION) * 100,
        text: `${this.bird.magnetTimer.toFixed(1)}s`,
      });
    }
    if (this.bird.slowMoTimer > 0) {
      activePowerUps.push({
        type: "slowmo",
        pct: (this.bird.slowMoTimer / CONFIG.POWERUPS.SLOWMO_DURATION) * 100,
        text: `${this.bird.slowMoTimer.toFixed(1)}s`,
      });
    }
    if (this.bird.superWingsTimer > 0) {
      activePowerUps.push({
        type: "superwings",
        pct: (this.bird.superWingsTimer / CONFIG.POWERUPS.SUPER_WINGS_DURATION) * 100,
        text: `${this.bird.superWingsTimer.toFixed(1)}s`,
      });
    }

    EventBus.emit("hud-updated", {
      modeId: this.selectedModeId,
      score: this.score,
      bestScore: 0,
      modeInfoText,
      activePowerUps,
    });
  }

  // --------------------------------------------------------------------------
  // Rendering
  // --------------------------------------------------------------------------

  private getSkyState(): {
    top: number;
    mid: number;
    bottom: number;
    cloud: number;
    starAlpha: number;
    night: number;
  } {
    const wp = this.world.palette;
    if (!this.mode.dayNightEnabled || this.world.id !== "sky") {
      return {
        top: wp.skyTop,
        mid: wp.skyMid,
        bottom: wp.skyBottom,
        cloud: wp.cloud,
        starAlpha: this.world.id === "space" ? 0.9 : 0,
        night: this.world.id === "space" || this.world.id === "volcano" ? 0.45 : 0,
      };
    }

    const total = SKY_PHASES.length;
    const wrapped = ((this.dayNightValue % total) + total) % total;
    const idxA = Math.floor(wrapped);
    const idxB = (idxA + 1) % total;
    const t = wrapped - idxA;
    const a = SKY_PHASES[idxA]!;
    const b = SKY_PHASES[idxB]!;

    return {
      top: lerpColorInt(a.top, b.top, t),
      mid: lerpColorInt(a.mid, b.mid, t),
      bottom: lerpColorInt(a.bottom, b.bottom, t),
      cloud: lerpColorInt(a.cloud, b.cloud, t),
      starAlpha: lerp(a.starAlpha, b.starAlpha, t),
      night: lerp(a.night, b.night, t),
    };
  }

  private renderScene(): void {
    const sky = this.getSkyState();
    const bg = this.bgGraphics;
    const w = this.getViewWidth();
    bg.clear();

    bg.fillGradientStyle(sky.top, sky.top, sky.mid, sky.mid, 1);
    bg.fillRect(0, 0, w, PLAYABLE_HEIGHT * 0.65);
    bg.fillGradientStyle(sky.mid, sky.mid, sky.bottom, sky.bottom, 1);
    bg.fillRect(0, PLAYABLE_HEIGHT * 0.65, w, PLAYABLE_HEIGHT * 0.35);

    // 3 Procedural Parallax Layers
    const layers = this.world.parallaxLayers;
    for (let l = 0; l < 3; l++) {
      const layerH = 55 + l * 18;
      const baseY = PLAYABLE_HEIGHT - layerH;
      const offset = (this.groundOffset * (0.25 + l * 0.2)) % 80;
      bg.fillStyle(layers[l]!, 0.35 + l * 0.12);
      for (let x = -80; x < w + 80; x += 80) {
        bg.fillCircle(x - offset + 40, baseY + 35, 48);
      }
    }

    if (sky.starAlpha > 0.02) {
      for (const s of this.stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(this.elapsedTime * 3 + s.phase);
        bg.fillStyle(0xffffeb, sky.starAlpha * twinkle);
        bg.fillCircle(s.x, s.y, s.r);
      }
    }

    // Ambient world particles
    bg.fillStyle(this.world.ambientParticles.colorInt, 0.45);
    for (const ap of this.ambientParticles) {
      bg.fillCircle(ap.x, ap.y, ap.r);
    }

    bg.fillStyle(sky.cloud, 0.85);
    for (const c of this.clouds) {
      bg.fillCircle(c.x, c.y, 20 * c.scale);
      bg.fillCircle(c.x + 20 * c.scale, c.y - 6 * c.scale, 24 * c.scale);
      bg.fillCircle(c.x + 42 * c.scale, c.y, 18 * c.scale);
      bg.fillCircle(c.x + 20 * c.scale, c.y + 8 * c.scale, 20 * c.scale);
    }

    for (const obs of this.obstacles) obs.draw(sky.night);
    for (const c of this.coins) c.draw();
    for (const p of this.powerUps) p.draw();
    for (const b of this.pokeBalls) b.draw();

    this.hazardGraphics.clear();
    if (this.selectedModeId !== "classic") {
      this.hazard?.draw(this.hazardGraphics);
    }

    this.bossGraphics.clear();
    this.bossController.draw(this.bossGraphics, this.bossLabelText);

    this.drawGround(sky.night);
    this.bird.draw(this.elapsedTime);
  }

  private drawGround(nightFactor: number): void {
    const g = this.groundGraphics;
    const y = PLAYABLE_HEIGHT;
    const w = this.getViewWidth();
    const h = CONFIG.CANVAS.GROUND_HEIGHT;
    const wp = this.world.palette;

    g.clear();
    g.fillStyle(lerpColorInt(wp.groundBase, 0x3b3a28, nightFactor * 0.6), 1);
    g.fillRect(0, y, w, h);

    g.fillStyle(lerpColorInt(wp.groundTop, 0x264215, nightFactor * 0.6), 1);
    g.fillRect(0, y, w, 18);

    g.fillStyle(this.world.obstacleSkin.highlight, 0.85);
    for (let x = -24; x < w + 24; x += 24) {
      const sx = x - this.groundOffset;
      g.fillTriangle(sx, y + 3, sx + 12, y + 3, sx + 6, y + 15);
      g.fillTriangle(sx, y + 3, sx + 6, y + 15, sx - 6, y + 15);
    }

    g.fillStyle(0x543847, 1);
    g.fillRect(0, y, w, 3);
    g.fillStyle(this.world.obstacleSkin.stroke, 1);
    g.fillRect(0, y + 18, w, 3);
  }
}
