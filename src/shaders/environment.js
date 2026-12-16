export const skyVertex = /* glsl */`
varying vec3 vWorld;
void main() {
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const skyFragment = /* glsl */`
varying vec3 vWorld;
uniform vec3 uTop, uHorizon, uBottom, uSunDir, uSunColor;
uniform float uNight, uCloud, uTime, uStorm;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(3.1, 1.7); a *= 0.5; }
  return v;
}
void main() {
  vec3 d = normalize(vWorld);
  float h = max(d.y, 0.0);
  vec3 col = mix(uHorizon, uTop, pow(h, 0.55));
  col = mix(uBottom, col, smoothstep(-0.15, 0.05, d.y));
  float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
  col += uSunColor * pow(sunDot, 18.0) * 0.22;
  col += uSunColor * pow(sunDot, 450.0) * 1.5;
  vec2 uv = d.xz / (abs(d.y) + 0.28) * 1.5 + vec2(uTime * 0.002, 0.0);
  float cl = fbm(uv * 2.2 + uTime * 0.004);
  float cloud = smoothstep(0.53 - uCloud * 0.25, 0.77 - uCloud * 0.16, cl) * smoothstep(-0.05, 0.3, d.y);
  vec3 cc = mix(vec3(0.77, 0.8, 0.82), vec3(0.09, 0.12, 0.16), uStorm);
  col = mix(col, cc, cloud * (0.35 + uCloud * 0.55));
  float milky = pow(max(0.0, 1.0 - abs(d.y * 0.8 + d.x * 0.3 - 0.15) * 3.0), 4.0) * fbm(d.xz * 7.0);
  col += vec3(0.12, 0.14, 0.2) * milky * uNight * (1.0 - uCloud) * (1.0 - uStorm);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const starVertex = /* glsl */`
attribute float aSize;
varying float vTw;
uniform float uTime;
void main() {
  vTw = 0.6 + 0.4 * sin(uTime * 1.2 + position.x * 4.0);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (200.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

export const starFragment = /* glsl */`
varying float vTw;
uniform float uOpacity;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(vec3(0.78, 0.86, 1.0), a * vTw * uOpacity);
}
`;

export const waterVeilVertex = /* glsl */`
varying vec3 vP;
void main() {
  vP = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const waterVeilFragment = /* glsl */`
varying vec3 vP;
uniform float uTime, uRain, uFrost, uNight;
uniform vec3 uColor;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  vec2 p = vP.xz;
  float w = sin(p.x * 0.8 + uTime * 0.45) + sin(p.y * 1.2 - uTime * 0.35) + sin((p.x + p.y) * 2.0 + uTime * 0.7);
  float rip = pow(max(0.0, sin(length(fract(p * 0.23) - 0.5) * 80.0 - uTime * 4.0)), 16.0) * uRain;
  float frost = hash(floor(p * 3.0)) * 0.12 * uFrost;
  vec3 c = uColor * (0.38 + w * 0.035) + vec3(rip * 0.14 + frost);
  gl_FragColor = vec4(c, 0.36 + rip * 0.3 + frost);
}
`;

export const rockVertex = /* glsl */`
varying vec3 vN, vP, vW;
void main() {
  vN = normalize(normalMatrix * normal);
  vP = position;
  vW = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const rockFragment = /* glsl */`
varying vec3 vN, vP, vW;
uniform float uTime, uSnow, uWet;
uniform vec3 uLight;
float hash(vec3 p) { return fract(sin(dot(p, vec3(17.1, 113.5, 27.7))) * 43758.5); }
float n3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
void main() {
  float f = n3(vP * 1.5) * 0.55 + n3(vP * 4.0) * 0.3 + n3(vP * 11.0) * 0.15;
  float cracks = smoothstep(0.47, 0.5, abs(sin(vP.x * 1.8 + vP.z * 0.7 + f * 3.0)));
  vec3 base = mix(vec3(0.07, 0.085, 0.08), vec3(0.21, 0.235, 0.21), f);
  base *= 1.0 - cracks * 0.65;
  float snow = smoothstep(0.45, 0.85, vN.y) * uSnow * (0.5 + f * 0.5);
  base = mix(base, vec3(0.73, 0.82, 0.83), snow);
  float spec = pow(max(dot(reflect(normalize(vec3(-0.5, -1.0, -0.3)), vN), normalize(cameraPosition - vW)), 0.0), 24.0) * uWet;
  gl_FragColor = vec4(base * uLight + spec * 0.5, 1.0);
}
`;
