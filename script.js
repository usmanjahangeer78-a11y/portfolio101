gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

document.getElementById("year").textContent = new Date().getFullYear();

/* ------------------------------------------------------------------
   1. Split the name into letters for the intro animation
------------------------------------------------------------------ */
document.querySelectorAll("#name .line").forEach((line) => {
  const text = line.textContent;
  line.textContent = "";
  [...text].forEach((ch) => {
    const span = document.createElement("span");
    span.className = "char";
    span.textContent = ch;
    span.setAttribute("aria-hidden", "true");
    line.appendChild(span);
  });
});

if (!reduceMotion) {
  gsap.from("#name .char", {
    yPercent: 115,
    duration: 1.1,
    ease: "power4.out",
    stagger: 0.04,
    delay: 0.2,
  });

  gsap.from(".hello, .role, .cta, .scroll-hint", {
    opacity: 0,
    y: 24,
    duration: 0.8,
    ease: "power2.out",
    stagger: 0.12,
    delay: 0.7,
  });

  // Reveal headings and text as they scroll into view
  gsap.utils.toArray(".reveal").forEach((el) => {
    gsap.from(el, {
      opacity: 0,
      y: 40,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" },
    });
  });

  // Cards rise in one after another
  gsap.from(".card", {
    opacity: 0,
    y: 70,
    duration: 0.9,
    ease: "power3.out",
    stagger: 0.14,
    scrollTrigger: { trigger: ".cards", start: "top 82%", toggleActions: "play none none reverse" },
  });
}

/* ------------------------------------------------------------------
   2. Three.js scene
------------------------------------------------------------------ */
const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.z = 7;

// Values that scroll and hover animate. The render loop reads from here.
const state = { x: 2.4, rot: 0, z: 7, opacity: 0.6, hover: 0, boost: 0 };
const accent = new THREE.Color("#FF6B3D");      // color driven by scroll
const hoverColor = new THREE.Color("#FF6B3D");  // color driven by card hover
const tmpColor = new THREE.Color();

const group = new THREE.Group();
scene.add(group);

// Wireframe knot
const knotMat = new THREE.MeshBasicMaterial({
  color: accent,
  wireframe: true,
  transparent: true,
  opacity: state.opacity,
});
const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.4, 0.42, 160, 24), knotMat);
group.add(knot);

// Solid core
const coreMat = new THREE.MeshStandardMaterial({
  color: 0x1b1b2e,
  metalness: 0.8,
  roughness: 0.25,
  emissive: accent,
  emissiveIntensity: 0.4,
});
const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 1), coreMat);
group.add(core);

// Small shapes orbiting the knot
const orbit = new THREE.Group();
group.add(orbit);

const orbitGeos = [
  new THREE.OctahedronGeometry(0.18),
  new THREE.BoxGeometry(0.26, 0.26, 0.26),
  new THREE.TetrahedronGeometry(0.22),
];

for (let i = 0; i < 9; i++) {
  const mat = new THREE.MeshStandardMaterial({
    color: i % 2 ? 0x8b9cff : 0xff6b3d,
    metalness: 0.5,
    roughness: 0.3,
  });
  const mesh = new THREE.Mesh(orbitGeos[i % 3], mat);
  const angle = (i / 9) * Math.PI * 2;
  const radius = 2.6 + (i % 3) * 0.3;
  mesh.position.set(Math.cos(angle) * radius, (Math.random() - 0.5) * 1.6, Math.sin(angle) * radius);
  orbit.add(mesh);
}

// Floating particles
const particleCount = 900;
const positions = new Float32Array(particleCount * 3);
for (let i = 0; i < particleCount * 3; i++) {
  positions[i] = (Math.random() - 0.5) * 30;
}
const particleGeo = new THREE.BufferGeometry();
particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
const particles = new THREE.Points(
  particleGeo,
  new THREE.PointsMaterial({ color: 0x8b9cff, size: 0.03, transparent: true, opacity: 0.7 })
);
scene.add(particles);

// Lights
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const light1 = new THREE.PointLight(0xff6b3d, 1.6, 30);
light1.position.set(5, 4, 5);
scene.add(light1);
const light2 = new THREE.PointLight(0x8b9cff, 1.4, 30);
light2.position.set(-5, -3, 4);
scene.add(light2);

// Mouse parallax
const mouse = { x: 0, y: 0 };
const smooth = { x: 0, y: 0 };
window.addEventListener("pointermove", (e) => {
  mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
  mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
});

// Render loop
const clock = new THREE.Clock();
const speed = reduceMotion ? 0 : 1;
let spin = 0;

function render() {
  const dt = clock.getDelta();
  spin += dt * speed * (1 + state.boost * 3);

  smooth.x += (mouse.x - smooth.x) * 0.05;
  smooth.y += (mouse.y - smooth.y) * 0.05;

  group.position.x = state.x;
  group.rotation.y = state.rot + spin * 0.18 + smooth.x * 0.5;
  group.rotation.x = spin * 0.1 + smooth.y * 0.4;
  group.scale.setScalar(1 + state.hover * 0.15);

  orbit.rotation.y = spin * 0.5;
  orbit.rotation.z = spin * 0.15;
  core.rotation.y = -spin * 0.4;
  particles.rotation.y = spin * 0.02;

  tmpColor.copy(accent).lerp(hoverColor, state.hover * 0.85);
  knotMat.color.copy(tmpColor);
  coreMat.emissive.copy(tmpColor);
  knotMat.opacity = state.opacity;
  camera.position.z = state.z;

  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
render();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ------------------------------------------------------------------
   3. Scroll animation: the 3D object changes as each section arrives
------------------------------------------------------------------ */
const mm = gsap.matchMedia();

mm.add({ wide: "(min-width: 800px)" }, (ctx) => {
  const wide = ctx.conditions.wide;

  // One stop per section
  const stops = [
    { id: "#home",    x: wide ? 2.4 : 0,  rot: 0,               z: 7,  color: "#FF6B3D", opacity: wide ? 0.6 : 0.3 },
    { id: "#about",   x: wide ? -2.6 : 0, rot: Math.PI * 0.8,   z: 7,  color: "#8B9CFF", opacity: wide ? 0.6 : 0.3 },
    { id: "#work",    x: 0,               rot: Math.PI * 1.6,   z: 11, color: "#F472B6", opacity: 0.18 },
    { id: "#contact", x: 0,               rot: Math.PI * 2.4,   z: 6,  color: "#FF6B3D", opacity: wide ? 0.7 : 0.35 },
  ];

  // Start values for the hero
  state.x = stops[0].x;
  state.rot = stops[0].rot;
  state.z = stops[0].z;
  state.opacity = stops[0].opacity;
  accent.set(stops[0].color);

  for (let i = 1; i < stops.length; i++) {
    const from = stops[i - 1];
    const to = stops[i];
    const fromColor = new THREE.Color(from.color);
    const toColor = new THREE.Color(to.color);

    gsap
      .timeline({
        scrollTrigger: {
          trigger: to.id,
          start: "top bottom",
          end: "top 25%",
          scrub: 1,
        },
      })
      .fromTo(
        state,
        { x: from.x, rot: from.rot, z: from.z, opacity: from.opacity },
        { x: to.x, rot: to.rot, z: to.z, opacity: to.opacity, ease: "none", immediateRender: false },
        0
      )
      .fromTo(
        accent,
        { r: fromColor.r, g: fromColor.g, b: fromColor.b },
        { r: toColor.r, g: toColor.g, b: toColor.b, ease: "none", immediateRender: false },
        0
      );
  }
});

window.addEventListener("load", () => ScrollTrigger.refresh());

/* ------------------------------------------------------------------
   4. Interactive project cards (3D tilt + light + reacts the 3D scene)
------------------------------------------------------------------ */
const ring = document.querySelector(".cursor-ring");

document.querySelectorAll(".card").forEach((card) => {
  card.addEventListener("pointerenter", () => {
    hoverColor.set(card.dataset.color);
    gsap.to(state, { hover: 1, boost: 1, duration: 0.6, ease: "power2.out", overwrite: "auto" });
  });

  card.addEventListener("pointerleave", () => {
    gsap.to(state, { hover: 0, boost: 0, duration: 0.8, ease: "power2.out", overwrite: "auto" });
    if (hasMouse && !reduceMotion) {
      gsap.to(card, { rotationX: 0, rotationY: 0, duration: 0.8, ease: "elastic.out(1, 0.5)" });
    }
  });

  if (hasMouse && !reduceMotion) {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;

      card.style.setProperty("--mx", px * 100 + "%");
      card.style.setProperty("--my", py * 100 + "%");

      gsap.to(card, {
        rotationY: (px - 0.5) * 14,
        rotationX: (0.5 - py) * 14,
        transformPerspective: 900,
        duration: 0.4,
        ease: "power2.out",
        overwrite: "auto",
      });
    });
  }
});

/* ------------------------------------------------------------------
   5. Animated cursor
------------------------------------------------------------------ */
if (hasMouse) {
  document.body.classList.add("has-cursor");

  gsap.set(".cursor-dot, .cursor-ring", { xPercent: -50, yPercent: -50 });

  const dotX = gsap.quickTo(".cursor-dot", "x", { duration: 0.08, ease: "power3" });
  const dotY = gsap.quickTo(".cursor-dot", "y", { duration: 0.08, ease: "power3" });
  const ringX = gsap.quickTo(".cursor-ring", "x", { duration: 0.45, ease: "power3" });
  const ringY = gsap.quickTo(".cursor-ring", "y", { duration: 0.45, ease: "power3" });

  window.addEventListener("pointermove", (e) => {
    dotX(e.clientX);
    dotY(e.clientY);
    ringX(e.clientX);
    ringY(e.clientY);
  });

  document.querySelectorAll("a, button").forEach((el) => {
    el.addEventListener("pointerenter", () => ring.classList.add("is-active"));
    el.addEventListener("pointerleave", () => ring.classList.remove("is-active"));
  });

  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("pointerenter", () => {
      ring.classList.remove("is-active");
      ring.classList.add("is-view");
    });
    card.addEventListener("pointerleave", () => ring.classList.remove("is-view"));
  });
}