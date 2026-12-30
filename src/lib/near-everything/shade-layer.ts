import type { CustomLayerInterface, Map as MapLibreMap } from 'maplibre-gl';
import type { Box } from './geometry.js';
import { ALL, ONE_MISSING } from './shade.js';

/**
 * Draws the shading in the map's own canvas, so it sits under the streets and their names. Full where
 * everything is in reach, striped where one thing is missing: a pattern, not only a tint.
 */
const VERTEX = `#version 300 es
in vec2 corner;
uniform mat4 matrix;
out vec2 at;
void main() {
  at = corner;
  gl_Position = matrix * vec4(corner, 0.0, 1.0);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
precision highp usampler2D;
in vec2 at;
uniform usampler2D cells;
/** The area's size on screen, in device pixels. */
uniform vec2 size;
uniform float dpr;
uniform vec3 colour;
out vec4 result;
uint state(vec2 p) {
  ivec2 n = textureSize(cells, 0);
  // The first row of cells is the southern one; corners run from the north.
  return texelFetch(cells, clamp(ivec2(vec2(p.x, 1.0 - p.y) * vec2(n)), ivec2(0), n - 1), 0).r;
}
void main() {
  uint here = state(at);
  if (here < ${ONE_MISSING}u) discard;
  vec2 px = at * size;
  vec2 step = 1.5 * dpr / size;
  bool edge = state(at + vec2(step.x, 0.0)) != here || state(at - vec2(step.x, 0.0)) != here
    || state(at + vec2(0.0, step.y)) != here || state(at - vec2(0.0, step.y)) != here;
  float alpha;
  if (here == ${ALL}u) alpha = edge ? 0.95 : 0.55;
  else alpha = mod(px.x + px.y, 9.0 * dpr) < 2.5 * dpr ? 0.5 : 0.1;
  result = vec4(colour * alpha, alpha);
}`;

export interface Shade {
	box: Box;
	cols: number;
	rows: number;
	cells: Uint8Array;
	/** 0 to 1 each. */
	colour: [number, number, number];
}

const mercatorY = (lat: number) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;
const mercatorX = (lon: number) => (lon + 180) / 360;

export class ShadeLayer implements CustomLayerInterface {
	readonly id = 'shade';
	readonly type = 'custom' as const;
	private map?: MapLibreMap;
	private program: WebGLProgram | null = null;
	private corners: WebGLBuffer | null = null;
	private texture: WebGLTexture | null = null;
	private vao: WebGLVertexArrayObject | null = null;
	private fresh = false;

	constructor(private shade: Shade | null = null) {}

	set(shade: Shade | null) {
		this.shade = shade;
		this.fresh = false;
		this.map?.triggerRepaint();
	}

	onAdd(map: MapLibreMap, gl: WebGL2RenderingContext) {
		this.map = map;
		this.fresh = false;
		const program = (this.program = gl.createProgram());
		for (const [type, source] of [
			[gl.VERTEX_SHADER, VERTEX],
			[gl.FRAGMENT_SHADER, FRAGMENT]
		] as const) {
			const shader = gl.createShader(type)!;
			gl.shaderSource(shader, source);
			gl.compileShader(shader);
			gl.attachShader(program, shader);
			gl.deleteShader(shader);
		}
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS))
			console.error('Shading:', gl.getProgramInfoLog(program));
		this.vao = gl.createVertexArray();
		gl.bindVertexArray(this.vao);
		this.corners = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.corners);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
		const corner = gl.getAttribLocation(program, 'corner');
		gl.enableVertexAttribArray(corner);
		gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
		gl.bindVertexArray(null);
		this.texture = gl.createTexture();
	}

	onRemove(_: MapLibreMap, gl: WebGL2RenderingContext) {
		gl.deleteProgram(this.program);
		gl.deleteBuffer(this.corners);
		gl.deleteTexture(this.texture);
		gl.deleteVertexArray(this.vao);
		this.map = undefined;
	}

	render: CustomLayerInterface['render'] = (gl, { defaultProjectionData }) => {
		const { shade, program } = this;
		if (!shade || !program) return;
		gl.useProgram(program);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.texture);
		if (!this.fresh) {
			// The map leaves its own upload settings behind.
			gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
			gl.texImage2D(
				gl.TEXTURE_2D,
				0,
				gl.R8UI,
				shade.cols,
				shade.rows,
				0,
				gl.RED_INTEGER,
				gl.UNSIGNED_BYTE,
				shade.cells
			);
			for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
				gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
			for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
				gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
			this.fresh = true;
		}
		const { box } = shade;
		const x = mercatorX(box.west);
		const y = mercatorY(box.north);
		const w = mercatorX(box.east) - x;
		const h = mercatorY(box.south) - y;
		// Placed in double precision here: in the shader's, a close-up map would jitter.
		const m = defaultProjectionData.mainMatrix;
		const matrix = new Float32Array(16);
		for (let i = 0; i < 4; i++) {
			matrix[i] = m[i] * w;
			matrix[4 + i] = m[4 + i] * h;
			matrix[8 + i] = m[8 + i];
			matrix[12 + i] = m[i] * x + m[4 + i] * y + m[12 + i];
		}
		const uniform = (name: string) => gl.getUniformLocation(program, name);
		const world = 512 * 2 ** this.map!.getZoom() * this.map!.getPixelRatio();
		gl.uniformMatrix4fv(uniform('matrix'), false, matrix);
		gl.uniform2f(uniform('size'), w * world, h * world);
		gl.uniform1f(uniform('dpr'), this.map!.getPixelRatio());
		gl.uniform3f(uniform('colour'), ...shade.colour);
		gl.uniform1i(uniform('cells'), 0);
		gl.bindVertexArray(this.vao);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		gl.bindVertexArray(null);
	};
}
