'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import * as THREE from 'three';

import {
  GameHost,
  GameHud,
  useFixedStep,
  useGameAudio,
  useHud,
  useInputMap,
  useStorage,
  type GameHostApi,
  type InputMapConfig,
} from '@lumen/arcade-react';

import {
  ARENA_RADIUS,
  OrbitSimulation,
  SEED_LIMIT,
  THORN_LIMIT,
  type SimEvent,
} from './simulation';

const INPUT: InputMapConfig = {
  left: { keys: ['ArrowLeft', 'KeyA'], axes: [{ axis: 0, direction: -1 }] },
  right: { keys: ['ArrowRight', 'KeyD'], axes: [{ axis: 0, direction: 1 }] },
  up: { keys: ['ArrowUp', 'KeyW'], axes: [{ axis: 1, direction: -1 }] },
  down: { keys: ['ArrowDown', 'KeyS'], axes: [{ axis: 1, direction: 1 }] },
};

function hasWebGL2(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

export function Game() {
  return (
    <GameHost gameId="orbit-garden" preloadMs={450}>
      {(host) => <OrbitSession host={host} />}
    </GameHost>
  );
}

function OrbitSession({ host }: { host: GameHostApi }) {
  const [sim] = useState(() => new OrbitSimulation());
  const [webgl2] = useState(hasWebGL2);
  const [best, saveBest] = useStorage('best', 0, { namespace: 'orbit-garden' });
  const [announcement, setAnnouncement] = useState('');
  const hud = useHud(() => sim.getHud(), sim.getHud());
  const audio = useGameAudio('orbit-garden');
  const input = useInputMap(INPUT, host.phase === 'playing');
  const reportedRef = useRef(false);
  const pointerRef = useRef({ x: 0, z: 0, active: false });
  const arenaRef = useRef<HTMLDivElement | null>(null);

  const announce = useCallback(
    (events: SimEvent[]) => {
      for (const event of events) {
        if (event.type === 'seed') {
          setAnnouncement(`Seed collected. Plus ${event.score}. Combo ${event.combo}.`);
          audio.playTone(360 + event.combo * 70, 90, 'sine');
        } else if (event.type === 'hurt') {
          setAnnouncement(`Thorn touch. ${event.lives} lives left.`);
          audio.playTone(110, 180, 'sawtooth');
        } else {
          const message = event.reason === 'time' ? 'Time is up.' : 'Out of lives.';
          setAnnouncement(`${message} Final score ${sim.score}.`);
          audio.playTone(150, 260, 'triangle');
        }
      }
    },
    [audio, sim],
  );

  useFixedStep({
    paused: host.phase !== 'playing',
    step: (dt) => {
      if (sim.over) return;
      const pointer = pointerRef.current;
      const events = sim.step(dt, {
        dirX: Number(input.isDown('right')) - Number(input.isDown('left')),
        dirZ: Number(input.isDown('down')) - Number(input.isDown('up')),
        pointerActive: pointer.active,
        pointerX: pointer.x,
        pointerZ: pointer.z,
      });
      if (events.length > 0) announce(events);
      if (sim.over && !reportedRef.current) {
        reportedRef.current = true;
        const finalScore = sim.score;
        if (finalScore > best) saveBest(finalScore);
        host.finishGame(finalScore);
      }
    },
  });

  const startRun = () => {
    reportedRef.current = false;
    pointerRef.current.active = false;
    setAnnouncement('Collect golden seeds. Avoid coral thorns.');
    audio.playTone(520, 100, 'triangle');
    host.start();
  };

  const replay = () => {
    sim.reset();
    reportedRef.current = false;
    pointerRef.current.active = false;
    setAnnouncement('New run. Collect golden seeds.');
    host.restart();
  };

  const updatePointer = (event: ReactPointerEvent<HTMLElement>) => {
    const element = arenaRef.current;
    if (!element) return;
    if ((event.target as HTMLElement).closest('button')) {
      pointerRef.current.active = false;
      return;
    }
    const rect = element.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const nz = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    pointerRef.current = { x: nx * ARENA_RADIUS, z: nz * ARENA_RADIUS, active: true };
  };

  const releasePointer = () => {
    pointerRef.current.active = false;
  };

  return (
    <main
      ref={arenaRef}
      className="orbit-garden"
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest('button')) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        updatePointer(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) updatePointer(event);
      }}
      onPointerUp={releasePointer}
      onPointerCancel={releasePointer}
      aria-label="Orbit Garden play field"
    >
      {webgl2 ? (
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 7.4, 7.8], fov: 42 }}
          gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
          aria-label="A glowing orb in a circular garden with golden seeds and coral thorns"
        >
          <color attach="background" args={['#08111f']} />
          <fog attach="fog" args={['#08111f', 10, 22]} />
          <ambientLight intensity={0.65} />
          <directionalLight position={[4, 9, 5]} intensity={2.2} color="#ffe7b0" />
          <pointLight position={[-4, 3, -3]} intensity={22} color="#36d6c4" />
          <Scene sim={sim} />
        </Canvas>
      ) : (
        <div className="orbit-fallback" role="alert">
          Orbit Garden needs WebGL2. Turn on hardware acceleration or use a current browser. The
          portal catalog and your best score are still available.
        </div>
      )}

      <GameHud
        values={hud}
        announcement={announcement}
        paused={host.phase === 'paused'}
        muted={audio.muted}
        onPause={host.pause}
        onResume={host.resume}
        onToggleMute={audio.toggleMute}
        title="Orbit Garden status"
      />

      {host.phase === 'menu' || host.phase === 'preload' || host.phase === 'boot' ? (
        <section className="orbit-overlay" aria-labelledby="orbit-title">
          <p className="orbit-kicker">Lumen Arcade original · 3D</p>
          <h1 id="orbit-title">Orbit Garden</h1>
          <p className="orbit-lead">
            Gather golden seeds before the light fades. Coral thorns cost one of three lives.
          </p>
          <div className="orbit-controls">
            <span>Move: drag, WASD, arrows, or left stick</span>
            <span>45 seconds · collect fast for a combo</span>
          </div>
          <button
            type="button"
            className="orbit-play"
            onClick={startRun}
            disabled={host.phase !== 'menu'}
          >
            {host.phase === 'menu' ? 'Start growing' : 'Preparing garden…'}
          </button>
          {best > 0 ? (
            <p className="orbit-best">Your best: {best.toLocaleString('en-IN')}</p>
          ) : null}
        </section>
      ) : null}

      {host.phase === 'paused' ? (
        <section className="orbit-overlay orbit-overlay--soft" aria-labelledby="orbit-paused">
          <p className="orbit-kicker">Paused</p>
          <h2 id="orbit-paused">The garden is waiting.</h2>
          <p className="orbit-lead">Press Resume or tap below to continue. The clock is stopped.</p>
          <button
            type="button"
            className="orbit-play"
            onClick={() => {
              audio.playTone(440, 80, 'sine');
              host.resume();
            }}
          >
            Resume run
          </button>
        </section>
      ) : null}

      {host.phase === 'gameOver' ? (
        <section className="orbit-overlay" aria-labelledby="orbit-over">
          <p className="orbit-kicker">{sim.endReason === 'time' ? 'Time is up' : 'Out of lives'}</p>
          <h2 id="orbit-over">Final score {sim.score.toLocaleString('en-IN')}</h2>
          <p className="orbit-lead">
            {sim.score >= best && sim.score > 0
              ? 'A new personal best. The garden remembers it.'
              : `Your best is ${Math.max(best, sim.score).toLocaleString('en-IN')}.`}
          </p>
          <button type="button" className="orbit-play" onClick={replay}>
            Play again
          </button>
        </section>
      ) : null}
    </main>
  );
}

function Scene({ sim }: { sim: OrbitSimulation }) {
  const playerRef = useRef<THREE.Mesh>(null);
  const seedsRef = useRef<THREE.InstancedMesh>(null);
  const thornsRef = useRef<THREE.InstancedMesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    if (playerRef.current) {
      playerRef.current.position.set(
        sim.player.x,
        0.52 + Math.sin(time * 3.2) * 0.06,
        sim.player.z,
      );
      const blink = sim.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
      playerRef.current.scale.setScalar(blink ? 0.65 : 1);
    }

    if (seedsRef.current) {
      const count = Math.min(sim.seeds.length, SEED_LIMIT);
      seedsRef.current.count = count;
      for (let index = 0; index < count; index += 1) {
        const seed = sim.seeds[index];
        if (!seed) continue;
        dummy.position.set(seed.x, 0.38 + Math.sin(time * 2.4 + index) * 0.08, seed.z);
        dummy.rotation.set(0, time * 1.4 + index, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        seedsRef.current.setMatrixAt(index, dummy.matrix);
      }
      seedsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (thornsRef.current) {
      const count = Math.min(sim.thorns.length, THORN_LIMIT);
      thornsRef.current.count = count;
      for (let index = 0; index < count; index += 1) {
        const thorn = sim.thorns[index];
        if (!thorn) continue;
        dummy.position.set(thorn.x, 0.36, thorn.z);
        dummy.rotation.set(time * 0.6 + index, time * 0.9, 0.3);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        thornsRef.current.setMatrixAt(index, dummy.matrix);
      }
      thornsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (ringRef.current) ringRef.current.rotation.z = time * 0.08;
  });

  return (
    <>
      <mesh position={[0, -0.24, 0]}>
        <cylinderGeometry args={[5.6, 5.9, 0.36, 64]} />
        <meshStandardMaterial color="#10243d" roughness={0.86} metalness={0.08} />
      </mesh>
      <mesh ref={ringRef} position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[5.46, 0.045, 10, 96]} />
        <meshStandardMaterial
          color="#36d6c4"
          emissive="#36d6c4"
          emissiveIntensity={1.4}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.7, 0.02, 8, 72]} />
        <meshStandardMaterial color="#284867" emissive="#284867" emissiveIntensity={0.5} />
      </mesh>
      <mesh ref={playerRef} position={[0, 0.52, 0]}>
        <sphereGeometry args={[0.34, 28, 28]} />
        <meshStandardMaterial
          color="#fff0c2"
          emissive="#ffb627"
          emissiveIntensity={1.45}
          roughness={0.24}
        />
      </mesh>
      <instancedMesh ref={seedsRef} args={[undefined, undefined, SEED_LIMIT]} frustumCulled={false}>
        <sphereGeometry args={[0.24, 16, 16]} />
        <meshStandardMaterial
          color="#ffd166"
          emissive="#ff9f1c"
          emissiveIntensity={1.6}
          roughness={0.3}
        />
      </instancedMesh>
      <instancedMesh
        ref={thornsRef}
        args={[undefined, undefined, THORN_LIMIT]}
        frustumCulled={false}
      >
        <octahedronGeometry args={[0.34, 0]} />
        <meshStandardMaterial
          color="#ff6b6b"
          emissive="#c9184a"
          emissiveIntensity={0.7}
          roughness={0.45}
        />
      </instancedMesh>
    </>
  );
}
