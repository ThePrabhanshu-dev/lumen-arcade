export interface PingPongTarget {
  framebuffer: WebGLFramebuffer;
  texture: WebGLTexture;
}

/**
 * Two framebuffer/texture pairs for multi-pass effects. Uses RGBA16F when float color buffers
 * are available, otherwise RGBA8. Call dispose() in effect cleanup.
 */
export class PingPong {
  readonly gl: WebGL2RenderingContext;
  readonly usesFloat: boolean;
  private targets: [PingPongTarget, PingPongTarget] | null = null;
  private index = 0;
  private width = 0;
  private height = 0;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.usesFloat = gl.getExtension('EXT_color_buffer_float') !== null;
    this.reset(gl.drawingBufferWidth || 1, gl.drawingBufferHeight || 1);
  }

  private createTarget(width: number, height: number): PingPongTarget {
    const gl = this.gl;
    const texture = gl.createTexture();
    const framebuffer = gl.createFramebuffer();
    if (!texture || !framebuffer) throw new Error('Could not allocate a WebGL2 render target.');
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (this.usesFloat) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteFramebuffer(framebuffer);
      gl.deleteTexture(texture);
      throw new Error(`Framebuffer is incomplete (0x${status.toString(16)}).`);
    }
    return { framebuffer, texture };
  }

  reset(width: number, height: number): void {
    this.disposeTargets();
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.targets = [
      this.createTarget(this.width, this.height),
      this.createTarget(this.width, this.height),
    ];
    this.index = 0;
  }

  /** Texture with the result of the previous pass. */
  get read(): PingPongTarget {
    if (!this.targets) throw new Error('PingPong targets have been disposed.');
    return this.targets[this.index] as PingPongTarget;
  }

  /** Framebuffer to draw the next pass into. */
  get write(): PingPongTarget {
    if (!this.targets) throw new Error('PingPong targets have been disposed.');
    return this.targets[1 - this.index] as PingPongTarget;
  }

  swap(): void {
    this.index = 1 - this.index;
  }

  bindWrite(): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.write.framebuffer);
    gl.viewport(0, 0, this.width, this.height);
  }

  private disposeTargets(): void {
    if (!this.targets) return;
    const gl = this.gl;
    for (const target of this.targets) {
      gl.deleteFramebuffer(target.framebuffer);
      gl.deleteTexture(target.texture);
    }
    this.targets = null;
  }

  dispose(): void {
    this.disposeTargets();
  }

  get size(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }
}
