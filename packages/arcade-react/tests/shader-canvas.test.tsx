import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ShaderCanvas } from '../src/ShaderCanvas';
import { ShaderCompileError, createProgram, createUniformApplier } from '../src/webgl';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

interface FakeGlOptions {
  failCompile?: boolean;
  failCompileAtCall?: number;
  failLink?: boolean;
  noProgram?: boolean;
  noVao?: boolean;
  noShader?: boolean;
}

function makeFakeGl(options: FakeGlOptions = {}) {
  const state = {
    failCompile: options.failCompile ?? false,
    failLink: options.failLink ?? false,
    compileCalls: 0,
  };
  const uniformTypes: [string, number, number][] = [
    ['u_time', 0x1406, 1],
    ['u_arr', 0x8b50, 2],
    ['u_i', 0x1404, 1],
    ['u_ivec', 0x8b55, 1],
    ['u_vec3', 0x8b51, 1],
    ['u_bool', 0x8b56, 1],
    ['u_scalarArr', 0x1406, 2],
    ['u_vec4', 0x8b52, 1],
    ['u_ivec2', 0x8b53, 1],
    ['u_ivec3', 0x8b54, 1],
    ['u_sampler', 0x8b5e, 1],
    ['u_scalarArrI', 0x1404, 2],
    ['u_null', 0x1406, 1],
  ];
  const gl = {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ACTIVE_UNIFORMS: 0x8b86,
    FLOAT: 0x1406,
    FLOAT_VEC2: 0x8b50,
    FLOAT_VEC3: 0x8b51,
    FLOAT_VEC4: 0x8b52,
    INT: 0x1404,
    INT_VEC2: 0x8b53,
    INT_VEC3: 0x8b54,
    INT_VEC4: 0x8b55,
    BOOL: 0x8b56,
    BOOL_VEC2: 0x8b57,
    BOOL_VEC3: 0x8b58,
    BOOL_VEC4: 0x8b59,
    SAMPLER_2D: 0x8b5e,
    SAMPLER_CUBE: 0x8b60,
    FRAMEBUFFER: 0x8d40,
    TRIANGLES: 0x0004,
    createShader: vi.fn(() => (options.noShader ? null : {})),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn((_shader: unknown, parameter: number) => {
      if (parameter === 0x8b81) {
        state.compileCalls += 1;
        if (options.failCompileAtCall === state.compileCalls) return false;
      }
      return !state.failCompile;
    }),
    getShaderInfoLog: vi.fn(() => "ERROR: 0:9: 'oops' : syntax error"),
    deleteShader: vi.fn(),
    createProgram: vi.fn(() => (options.noProgram ? null : {})),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    detachShader: vi.fn(),
    getProgramParameter: vi.fn((_program: unknown, parameter: number) =>
      parameter === 0x8b82 ? !state.failLink : uniformTypes.length,
    ),
    getProgramInfoLog: vi.fn(() => 'ERROR: 0:3: link failed'),
    deleteProgram: vi.fn(),
    getActiveUniform: vi.fn((_program: unknown, index: number) => {
      const entry = uniformTypes[index];
      return entry
        ? {
            name:
              entry[0].startsWith('u_arr') || entry[0] === 'u_scalarArrI'
                ? `${entry[0]}[0]`
                : entry[0],
            type: entry[1],
            size: entry[2],
          }
        : null;
    }),
    getUniformLocation: vi.fn((_program: unknown, name: string) =>
      name === 'u_null' ? null : { name },
    ),
    createVertexArray: vi.fn(() => (options.noVao ? null : {})),
    bindVertexArray: vi.fn(),
    deleteVertexArray: vi.fn(),
    useProgram: vi.fn(),
    bindFramebuffer: vi.fn(),
    viewport: vi.fn(),
    drawArrays: vi.fn(),
    uniform1f: vi.fn(),
    uniform1i: vi.fn(),
    uniform1fv: vi.fn(),
    uniform2fv: vi.fn(),
    uniform3fv: vi.fn(),
    uniform4fv: vi.fn(),
    uniform1iv: vi.fn(),
    uniform2iv: vi.fn(),
    uniform3iv: vi.fn(),
    uniform4iv: vi.fn(),
  };
  return { gl: gl as unknown as WebGL2RenderingContext, spies: gl, state };
}

function installCanvas(gl: WebGL2RenderingContext) {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(gl);
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 640,
    height: 360,
    top: 0,
    left: 0,
    right: 640,
    bottom: 360,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(640);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(360);
}

function installRaf() {
  let nextId = 1;
  const callbacks = new Map<number, FrameRequestCallback>();
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((callback: FrameRequestCallback) => {
      const id = nextId;
      nextId += 1;
      callbacks.set(id, callback);
      return id;
    }),
  );
  vi.stubGlobal(
    'cancelAnimationFrame',
    vi.fn((id: number) => {
      callbacks.delete(id);
    }),
  );
  const run = (time: number) => {
    const entries = [...callbacks.entries()];
    callbacks.clear();
    for (const [, callback] of entries) callback(time);
  };
  return { run, callbacks };
}

const UNIFORMS = {
  u_time: 0.5,
  u_arr: [1, 2, 3, 4],
  u_i: 3,
  u_ivec: [1, 2, 3, 4],
  u_vec3: [1, 2, 3],
  u_bool: true,
  u_scalarArr: new Float32Array([4, 5]),
  u_vec4: [1, 2, 3, 4],
  u_ivec2: [1, 2],
  u_ivec3: new Int32Array([1, 2, 3]),
  u_sampler: 0,
  u_scalarArrI: [7, 8],
  u_null: 1,
  u_missing: 1,
};

describe('ShaderCanvas WebGL2 path', () => {
  it('compiles, uploads uniforms, draws frames, and disposes in cleanup', () => {
    const fake = makeFakeGl();
    installCanvas(fake.gl);
    const raf = installRaf();
    const onReady = vi.fn();
    const onFrame = vi.fn();
    const { unmount } = render(
      <ShaderCanvas
        fragmentSource="void main() {}"
        uniforms={() => UNIFORMS}
        onFrame={onFrame}
        onReady={onReady}
        dprCap={1.5}
      />,
    );
    expect(onReady).toHaveBeenCalledWith({ compileMs: expect.any(Number) });
    expect(fake.spies.createProgram).toHaveBeenCalled();
    expect(raf.callbacks.size).toBe(1);

    act(() => raf.run(1000));
    act(() => raf.run(1016));
    expect(fake.spies.drawArrays).toHaveBeenCalledWith(0x0004, 0, 3);
    expect(onFrame).toHaveBeenCalledTimes(2);
    expect(fake.spies.uniform1f).toHaveBeenCalled();
    expect(fake.spies.uniform2fv).toHaveBeenCalled();
    expect(fake.spies.uniform3fv).toHaveBeenCalled();
    expect(fake.spies.uniform4fv).toHaveBeenCalled();
    expect(fake.spies.uniform1i).toHaveBeenCalled();
    expect(fake.spies.uniform1iv).toHaveBeenCalled();
    expect(fake.spies.uniform2iv).toHaveBeenCalled();
    expect(fake.spies.uniform3iv).toHaveBeenCalled();
    expect(fake.spies.uniform4iv).toHaveBeenCalled();

    unmount();
    expect(fake.spies.deleteProgram).toHaveBeenCalled();
    expect(fake.spies.deleteVertexArray).toHaveBeenCalled();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it('skips drawing while paused but keeps the canvas mounted', () => {
    const fake = makeFakeGl();
    installCanvas(fake.gl);
    const raf = installRaf();
    render(<ShaderCanvas fragmentSource="void main() {}" uniforms={() => UNIFORMS} paused />);
    act(() => raf.run(1000));
    expect(fake.spies.drawArrays).not.toHaveBeenCalled();
    expect(screen.getByRole('img')).toBeInTheDocument();
  });

  it('reports a shader error with name and line, without source', async () => {
    const fake = makeFakeGl({ failCompileAtCall: 2 });
    installCanvas(fake.gl);
    installRaf();
    const onCompileError = vi.fn();
    render(
      <ShaderCanvas
        fragmentSource="SECRET_SHADER_SOURCE void main() {}"
        onCompileError={onCompileError}
        fallbackMessage="fallback"
      />,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /fragment failed to compile at line 9/,
    );
    expect(onCompileError).toHaveBeenCalledWith(expect.any(ShaderCompileError));
    const error = onCompileError.mock.calls[0]?.[0] as ShaderCompileError;
    expect(error.shaderName).toBe('fragment');
    expect(error.line).toBe(9);
    expect(error.message).not.toContain('SECRET_SHADER_SOURCE');
  });

  it('handles context loss and rebuilds on restore', () => {
    const fake = makeFakeGl();
    installCanvas(fake.gl);
    const raf = installRaf();
    const onContextLost = vi.fn();
    const onContextRestored = vi.fn();
    const onCompileError = vi.fn();
    const { container } = render(
      <ShaderCanvas
        fragmentSource="void main() {}"
        onContextLost={onContextLost}
        onContextRestored={onContextRestored}
        onCompileError={onCompileError}
      />,
    );
    const canvas = container.querySelector('canvas');
    expect(canvas).not.toBeNull();
    const lostEvent = new Event('webglcontextlost', { cancelable: true });
    act(() => canvas?.dispatchEvent(lostEvent));
    expect(lostEvent.defaultPrevented).toBe(true);
    expect(onContextLost).toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent(/context was lost/i);
    expect(raf.callbacks.size).toBe(0);

    fake.state.failCompile = true;
    act(() => canvas?.dispatchEvent(new Event('webglcontextrestored')));
    expect(onCompileError).toHaveBeenCalled();
    expect(onContextRestored).not.toHaveBeenCalled();

    fake.state.failCompile = false;
    act(() => canvas?.dispatchEvent(new Event('webglcontextrestored')));
    expect(onContextRestored).toHaveBeenCalled();
    expect(raf.callbacks.size).toBe(1);
    expect(fake.spies.createProgram).toHaveBeenCalledTimes(2);
  });

  it('shows a fallback when context creation returns null', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<ShaderCanvas fragmentSource="void main() {}" fallbackMessage="No context." />);
    expect(await screen.findByRole('alert')).toHaveTextContent('No context.');
  });
});

describe('WebGL helpers', () => {
  it('throws a clean error if shader allocation fails', () => {
    const fake = makeFakeGl({ noShader: true });
    expect(() => createProgram(fake.gl, 'v', 'f')).toThrow(ShaderCompileError);
  });

  it('throws a clean link error and deletes the program', () => {
    const fake = makeFakeGl({ failLink: true });
    expect(() => createProgram(fake.gl, 'v', 'f')).toThrow(/link failed.*line 3/);
    expect(fake.spies.deleteProgram).toHaveBeenCalled();
  });

  it('throws when program allocation fails', () => {
    const fake = makeFakeGl({ noProgram: true });
    expect(() => createProgram(fake.gl, 'v', 'f')).toThrow(/Could not allocate a program/);
  });

  it('ignores unknown and null uniforms', () => {
    const fake = makeFakeGl();
    const apply = createUniformApplier(fake.gl, {} as WebGLProgram);
    apply({ u_unknown: 1, u_null: 2 });
    expect(fake.spies.uniform1f).not.toHaveBeenCalled();
  });
});
