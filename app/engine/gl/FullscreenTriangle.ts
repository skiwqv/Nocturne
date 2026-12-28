/** The only geometry on the page: one triangle, big enough to cover the screen. */
export class FullscreenTriangle {
  private readonly buffer: WebGLBuffer

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  }

  draw(): void {
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3)
  }

  destroy(): void {
    this.gl.deleteBuffer(this.buffer)
  }
}
