// Moves the smoke to a grid of another size when the window changes.
uniform sampler2D source;

void main() {
  outColor = texture(source, uv);
}
