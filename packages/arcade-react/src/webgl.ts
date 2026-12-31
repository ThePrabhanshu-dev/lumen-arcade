export class ShaderCompileError extends Error {
  readonly shaderName: string;
  readonly line: number;
  readonly detail: string;

  constructor(shaderName: string, line: number, detail: string) {
    super(`${shaderName} failed to compile at line ${line}: ${detail}`);
    this.name = 'ShaderCompileError';
    this.shaderName = shaderName;
    this.line = line;
    this.detail = detail;
  }
}

/** Extract the line number and a short message from a driver log. Never returns shader source. */
export function describeShaderLog(log: string, shaderName: string): ShaderCompileError {
  const lines = log
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const first =
    lines.find((line) => /^(ERROR|WARNING):/i.test(line)) ?? lines[0] ?? 'Unknown error';
  const match = /(?:ERROR|WARNING):\s*\d+:(\d+):\s*(.*)/i.exec(first);
  const line = match?.[1] ? Number.parseInt(match[1], 10) : 0;
  const detail = (match?.[2] ?? first).replace(/\s+/g, ' ').slice(0, 200);
  return new ShaderCompileError(shaderName, Number.isFinite(line) ? line : 0, detail);
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
  shaderName: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new ShaderCompileError(shaderName, 0, 'Could not allocate a shader object.');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? 'Unknown compile error.';
    gl.deleteShader(shader);
    throw describeShaderLog(log, shaderName);
  }
  return shader;
}

/** Compile and link a WebGL2 program. Throws ShaderCompileError without leaking source. */
export function createProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
  shaderNames: { vertex?: string; fragment?: string } = {},
): WebGLProgram {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource, shaderNames.vertex ?? 'vertex');
  let fragment: WebGLShader;
  try {
    fragment = compileShader(
      gl,
      gl.FRAGMENT_SHADER,
      fragmentSource,
      shaderNames.fragment ?? 'fragment',
    );
  } catch (error) {
    gl.deleteShader(vertex);
    throw error;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    throw new ShaderCompileError(
      shaderNames.fragment ?? 'fragment',
      0,
      'Could not allocate a program.',
    );
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) ?? 'Unknown link error.';
    gl.deleteProgram(program);
    throw describeShaderLog(log, 'link');
  }
  return program;
}

export type UniformValue = number | boolean | readonly number[] | Float32Array | Int32Array;

interface ActiveUniform {
  type: number;
  size: number;
}

/** Cache active uniform metadata and return a name-based setter. */
export function createUniformApplier(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
): (values: Record<string, UniformValue>) => void {
  const active = new Map<string, ActiveUniform>();
  const locations = new Map<string, WebGLUniformLocation | null>();
  const count = Number(gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) ?? 0);
  for (let index = 0; index < count; index += 1) {
    const info = gl.getActiveUniform(program, index);
    if (!info) continue;
    const baseName = info.name.replace(/\[0\]$/, '');
    active.set(baseName, { type: info.type, size: info.size });
  }

  const location = (name: string): WebGLUniformLocation | null => {
    if (locations.has(name)) return locations.get(name) ?? null;
    const found = gl.getUniformLocation(program, name);
    locations.set(name, found);
    return found;
  };

  return (values) => {
    for (const [name, rawValue] of Object.entries(values)) {
      const info = active.get(name);
      if (!info) continue;
      const where = location(name);
      if (!where) continue;
      const value = typeof rawValue === 'boolean' ? (rawValue ? 1 : 0) : rawValue;
      if (typeof value === 'number') {
        if (
          info.type === gl.INT ||
          info.type === gl.BOOL ||
          info.type === gl.SAMPLER_2D ||
          info.type === gl.SAMPLER_CUBE
        ) {
          gl.uniform1i(where, Math.trunc(value));
        } else {
          gl.uniform1f(where, value);
        }
        continue;
      }
      const data =
        value instanceof Float32Array || value instanceof Int32Array
          ? value
          : new Float32Array(value);
      const isInteger =
        info.type === gl.INT ||
        info.type === gl.BOOL ||
        info.type === gl.INT_VEC2 ||
        info.type === gl.INT_VEC3 ||
        info.type === gl.INT_VEC4;
      if (isInteger) {
        const intData =
          data instanceof Int32Array ? data : new Int32Array(Array.from(data, Math.trunc));
        switch (info.type) {
          case gl.INT_VEC2:
          case gl.BOOL_VEC2:
            gl.uniform2iv(where, intData);
            break;
          case gl.INT_VEC3:
          case gl.BOOL_VEC3:
            gl.uniform3iv(where, intData);
            break;
          case gl.INT_VEC4:
          case gl.BOOL_VEC4:
            gl.uniform4iv(where, intData);
            break;
          default:
            gl.uniform1iv(where, intData);
        }
        continue;
      }
      const floatData = data instanceof Float32Array ? data : new Float32Array(data);
      const width =
        info.type === gl.FLOAT_VEC2
          ? 2
          : info.type === gl.FLOAT_VEC3
            ? 3
            : info.type === gl.FLOAT_VEC4
              ? 4
              : 1;
      if (width === 1) {
        if (info.size > 1) gl.uniform1fv(where, floatData);
        else gl.uniform1f(where, floatData[0] ?? 0);
      } else if (width === 2) {
        gl.uniform2fv(where, floatData);
      } else if (width === 3) {
        gl.uniform3fv(where, floatData);
      } else {
        gl.uniform4fv(where, floatData);
      }
    }
  };
}
