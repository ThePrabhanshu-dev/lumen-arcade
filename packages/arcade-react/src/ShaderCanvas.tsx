'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

import { FULLSCREEN_VERTEX_SHADER } from '@lumen/shader-kit';

import {
  ShaderCompileError,
  createProgram,
  createUniformApplier,
  type UniformValue,
} from './webgl';

export interface FrameClock {
  /** Seconds since this canvas started rendering. */
  elapsed: number;
  /** Clamped seconds since the previous frame. */
  delta: number;
  /** Monotonic frame counter. */
  frame: number;
}

export interface ShaderCanvasProps {
  fragmentSource: string;
  vertexSource?: string;
  /** Returns uniform values by name. Called once per rendered frame. */
  uniforms?: (clock: FrameClock) => Record<string, UniformValue>;
  /** Optional draw callback after uniforms are applied and before drawArrays. */
  onFrame?: (gl: WebGL2RenderingContext, program: WebGLProgram, clock: FrameClock) => void;
  onReady?: (info: { compileMs: number }) => void;
  /** Called with shader name and line number only. Source is never reported. */
  onCompileError?: (error: ShaderCompileError) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
  paused?: boolean;
  dprCap?: number;
  maxRenderScale?: number;
  minRenderScale?: number;
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
  fallbackMessage?: string;
}

interface CallbackRefs {
  uniforms: ShaderCanvasProps['uniforms'];
  onFrame: ShaderCanvasProps['onFrame'];
  onReady: ShaderCanvasProps['onReady'];
  onCompileError: ShaderCanvasProps['onCompileError'];
  onContextLost: ShaderCanvasProps['onContextLost'];
  onContextRestored: ShaderCanvasProps['onContextRestored'];
  paused: boolean;
}

interface GpuState {
  program: WebGLProgram | null;
  vao: WebGLVertexArrayObject | null;
  applyUniforms: ((values: Record<string, UniformValue>) => void) | null;
}

/**
 * One WebGL2 context, one fullscreen triangle. Handles shader errors, context loss,
 * adaptive render scale, and StrictMode double mounts. Always render it through next/dynamic
 * or from inside a client-only game bundle.
 */
export function ShaderCanvas({
  fragmentSource,
  vertexSource = FULLSCREEN_VERTEX_SHADER,
  uniforms,
  onFrame,
  onReady,
  onCompileError,
  onContextLost,
  onContextRestored,
  paused = false,
  dprCap = 2,
  maxRenderScale = 1,
  minRenderScale = 0.5,
  className,
  style,
  ariaLabel = 'Animated WebGL2 game canvas',
  fallbackMessage = 'This game needs WebGL2. Turn on hardware acceleration or use a current browser.',
}: ShaderCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const callbacksRef = useRef<CallbackRefs>({
    uniforms,
    onFrame,
    onReady,
    onCompileError,
    onContextLost,
    onContextRestored,
    paused,
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    callbacksRef.current = {
      uniforms,
      onFrame,
      onReady,
      onCompileError,
      onContextLost,
      onContextRestored,
      paused,
    };
  }, [onCompileError, onContextLost, onContextRestored, onFrame, onReady, paused, uniforms]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let lost = false;
    let frameId = 0;
    let last = performance.now();
    let elapsed = 0;
    let frameCount = 0;
    let renderScale = maxRenderScale;
    let averageFrame = 1 / 60;
    let slowSeconds = 0;
    let fastSeconds = 0;

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      depth: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      queueMicrotask(() => {
        if (!disposed) setErrorMessage(fallbackMessage);
      });
      return;
    }

    const gpu: GpuState = { program: null, vao: null, applyUniforms: null };

    const teardown = () => {
      if (gpu.program) gl.deleteProgram(gpu.program);
      if (gpu.vao) gl.deleteVertexArray(gpu.vao);
      gpu.program = null;
      gpu.vao = null;
      gpu.applyUniforms = null;
    };

    const resize = (): void => {
      const rect = canvas.getBoundingClientRect();
      const cssWidth = Math.max(1, rect.width || canvas.clientWidth || 300);
      const cssHeight = Math.max(1, rect.height || canvas.clientHeight || 150);
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap) * renderScale;
      const width = Math.max(1, Math.round(cssWidth * dpr));
      const height = Math.max(1, Math.round(cssHeight * dpr));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
    };

    const loop = (now: number) => {
      if (disposed || lost) return;
      const delta = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed += delta;
      frameCount += 1;
      const clock: FrameClock = { elapsed, delta, frame: frameCount };
      const callbacks = callbacksRef.current;

      if (!callbacks.paused && gpu.program && gpu.vao) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(gpu.program);
        gl.bindVertexArray(gpu.vao);
        const values = callbacks.uniforms?.(clock);
        if (values) gpu.applyUniforms?.(values);
        callbacks.onFrame?.(gl, gpu.program, clock);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
      }

      if (!callbacks.paused && !document.hidden) {
        averageFrame = averageFrame * 0.92 + delta * 0.08;
        if (averageFrame > 1 / 45) {
          slowSeconds += delta;
          fastSeconds = 0;
        } else if (averageFrame < 1 / 58) {
          fastSeconds += delta;
          slowSeconds = 0;
        } else {
          slowSeconds = 0;
          fastSeconds = 0;
        }
        if (slowSeconds > 2 && renderScale > minRenderScale) {
          renderScale = Math.max(minRenderScale, Number((renderScale - 0.1).toFixed(2)));
          slowSeconds = 0;
          resize();
        } else if (fastSeconds > 5 && renderScale < maxRenderScale) {
          renderScale = Math.min(maxRenderScale, Number((renderScale + 0.05).toFixed(2)));
          fastSeconds = 0;
          resize();
        }
      }

      frameId = requestAnimationFrame(loop);
    };

    const start = () => {
      if (disposed || lost || frameId !== 0) return;
      last = performance.now();
      frameId = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (frameId !== 0) cancelAnimationFrame(frameId);
      frameId = 0;
    };

    const build = () => {
      const startedAt = performance.now();
      const program = createProgram(gl, vertexSource, fragmentSource, {
        vertex: 'fullscreen',
        fragment: 'fragment',
      });
      const vao = gl.createVertexArray();
      if (!vao) {
        gl.deleteProgram(program);
        throw new ShaderCompileError('fragment', 0, 'Could not allocate a vertex array object.');
      }
      gl.bindVertexArray(vao);
      gpu.program = program;
      gpu.vao = vao;
      gpu.applyUniforms = createUniformApplier(gl, program);
      resize();
      const compileMs = performance.now() - startedAt;
      callbacksRef.current.onReady?.({ compileMs });
      return compileMs;
    };

    const onLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      stop();
      setContextLost(true);
      callbacksRef.current.onContextLost?.();
    };

    const onRestored = () => {
      if (disposed) return;
      lost = false;
      try {
        gpu.program = null;
        gpu.vao = null;
        build();
        setErrorMessage(null);
        setContextLost(false);
        callbacksRef.current.onContextRestored?.();
        start();
      } catch (error) {
        const failure =
          error instanceof ShaderCompileError
            ? error
            : new ShaderCompileError('fragment', 0, 'Could not rebuild WebGL2 resources.');
        setErrorMessage(failure.message);
        callbacksRef.current.onCompileError?.(failure);
      }
    };

    try {
      build();
    } catch (error) {
      const failure =
        error instanceof ShaderCompileError
          ? error
          : new ShaderCompileError('fragment', 0, 'Could not compile the shader program.');
      queueMicrotask(() => {
        if (disposed) return;
        setErrorMessage(failure.message);
        callbacksRef.current.onCompileError?.(failure);
      });
      return () => {
        disposed = true;
      };
    }

    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            if (!lost) resize();
          });
    observer?.observe(canvas);
    window.addEventListener('resize', resize);
    start();

    return () => {
      disposed = true;
      stop();
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      teardown();
    };
  }, [dprCap, fallbackMessage, fragmentSource, maxRenderScale, minRenderScale, vertexSource]);

  return (
    <div
      className={['lumen-shader', className].filter(Boolean).join(' ')}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#08111f',
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-label={ariaLabel}
        role="img"
        style={{ display: 'block', width: '100%', height: '100%', touchAction: 'none' }}
      />
      {errorMessage ? (
        <div className="lumen-shader__message" role="alert">
          {errorMessage}
        </div>
      ) : null}
      {contextLost && !errorMessage ? (
        <div className="lumen-shader__message" role="status">
          The graphics context was lost. Waiting to restore it.
        </div>
      ) : null}
    </div>
  );
}
