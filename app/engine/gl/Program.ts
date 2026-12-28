import commonSource from '../shaders/common.glsl?raw'
import vertexSource from '../shaders/fullscreen.vert.glsl?raw'
import type { RenderTarget } from './RenderTarget'

export interface ParallelCompile { readonly COMPLETION_STATUS_KHR: number }

/**
 * A fragment shader that fills a whole target. Compilation starts in the constructor
 * and goes on in the background: call `finish()` before the first `use()`.
 */
export class Program {
  private readonly handle: WebGLProgram
  private readonly shaders: WebGLShader[]
  private readonly uniforms = new Map<string, WebGLUniformLocation>()
  private nextTextureUnit = 0

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly name: string,
    fragmentSource: string,
  ) {
    this.handle = gl.createProgram()
    this.shaders = [
      this.compile(gl.VERTEX_SHADER, vertexSource),
      this.compile(gl.FRAGMENT_SHADER, commonSource + fragmentSource),
    ]
    gl.bindAttribLocation(this.handle, 0, 'position')
    gl.linkProgram(this.handle)
  }

  /** Asking the driver for the result too early would freeze the page, so ask if it is ready. */
  isReady(extension: ParallelCompile): boolean {
    return this.gl.getProgramParameter(this.handle, extension.COMPLETION_STATUS_KHR) === true
  }

  finish(): void {
    const { gl, handle } = this
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      const log = this.shaders.map(shader => gl.getShaderInfoLog(shader)).join('\n')
      throw new Error(`Shader "${this.name}" failed: ${log}\n${gl.getProgramInfoLog(handle)}`)
    }
    const count: number = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS)
    for (let index = 0; index < count; index++) {
      const uniform = gl.getActiveUniform(handle, index)
      const location = uniform && gl.getUniformLocation(handle, uniform.name)
      if (location) this.uniforms.set(uniform.name.replace('[0]', ''), location)
    }
  }

  /** Makes this program current and points it at a target. `null` is the screen. */
  use(target: RenderTarget | null): void {
    const { gl } = this
    gl.useProgram(this.handle)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null)
    gl.viewport(0, 0, target?.width ?? gl.drawingBufferWidth, target?.height ?? gl.drawingBufferHeight)
    this.nextTextureUnit = 0
  }

  setTexture(name: string, texture: WebGLTexture): void {
    const { gl } = this
    gl.activeTexture(gl.TEXTURE0 + this.nextTextureUnit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.uniform1i(this.location(name), this.nextTextureUnit)
    this.nextTextureUnit += 1
  }

  setFloat(name: string, value: number): void {
    this.gl.uniform1f(this.location(name), value)
  }

  setVec2(name: string, x: number, y: number): void {
    this.gl.uniform2f(this.location(name), x, y)
  }

  setVec3(name: string, x: number, y: number, z: number): void {
    this.gl.uniform3f(this.location(name), x, y, z)
  }

  setColor(name: string, color: Float32Array): void {
    this.gl.uniform3fv(this.location(name), color)
  }

  setVec2Array(name: string, values: Float32Array): void {
    this.gl.uniform2fv(this.location(name), values)
  }

  setVec4Array(name: string, values: Float32Array): void {
    this.gl.uniform4fv(this.location(name), values)
  }

  destroy(): void {
    for (const shader of this.shaders) this.gl.deleteShader(shader)
    this.gl.deleteProgram(this.handle)
  }

  /** WebGL ignores a `null` location: that is a uniform this shader does not use. */
  private location(name: string): WebGLUniformLocation | null {
    return this.uniforms.get(name) ?? null
  }

  private compile(type: GLenum, source: string): WebGLShader {
    const { gl } = this
    const shader = gl.createShader(type)
    if (!shader) throw new Error(`Cannot create a shader for "${this.name}"`)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(this.handle, shader)
    return shader
  }
}
