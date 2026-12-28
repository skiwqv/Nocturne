/** A texture that shaders can draw into. RGBA16F, because smoke needs fractions and signs. */
export class RenderTarget {
  readonly texture: WebGLTexture
  readonly framebuffer: WebGLFramebuffer

  constructor(
    private readonly gl: WebGL2RenderingContext,
    readonly width: number,
    readonly height: number,
  ) {
    this.texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, this.texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

    this.framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      this.destroy()
      throw new Error('This GPU cannot draw into RGBA16F textures')
    }
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }

  destroy(): void {
    this.gl.deleteFramebuffer(this.framebuffer)
    this.gl.deleteTexture(this.texture)
  }
}

/**
 * A shader cannot read the texture it is writing to. So there are two: read the old
 * state, write the new one, then swap them.
 */
export class SwapTarget {
  private front: RenderTarget
  private back: RenderTarget

  constructor(gl: WebGL2RenderingContext, readonly width: number, readonly height: number) {
    this.front = new RenderTarget(gl, width, height)
    this.back = new RenderTarget(gl, width, height)
  }

  get texture(): WebGLTexture {
    return this.front.texture
  }

  get next(): RenderTarget {
    return this.back
  }

  swap(): void {
    const written = this.back
    this.back = this.front
    this.front = written
  }

  destroy(): void {
    this.front.destroy()
    this.back.destroy()
  }
}
