/* =========================================================================
   ELEMENT CULTURE — hero3d.js
   Interactive 3D laptop hero, adapted from Ksenia Kondrashova's open MacBook
   scroll demo (ksenia-k.com) for a music context:
     - the debug GUI and webcam features are removed (production hero, not a
       debug tool)
     - the screen plays a looping playlist of real Element session clips
       (music-9 -> music-10 -> music-11 -> repeat) via a VideoTexture
     - the backdrop is an animated white/yellow/green/red color cycle,
       set in style.css on .hero__bg
   ========================================================================= */

import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";

(() => {
  const canvasEl = document.querySelector("#heroCanvas");
  if (!canvasEl) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isCoarsePointer = window.matchMedia("(hover: none), (pointer: coarse)").matches;
  if (prefersReducedMotion) return;

  let mainTl, laptopAppearTl, laptopOpeningTl, screenOnTl, floatingTl;
  let scene, camera, renderer, orbit;
  let darkPlasticMaterial, cameraMaterial, baseMetalMaterial, logoMaterial, screenMaterial, keyboardMaterial;
  let macGroup, lidGroup, bottomGroup, screenMesh, lightHolder, screenLight;

  const screenSize = [29.4, 20];

  /* ===================== SCREEN VIDEO PLAYLIST ===================== */
  const SCREEN_PLAYLIST = ["videos/music-9.mp4", "videos/music-10.mp4", "videos/music-11.mp4"];

  function buildScreenTexture() {
    const videoEl = document.createElement("video");
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.autoplay = true;
    videoEl.crossOrigin = "anonymous";

    let track = 0;
    videoEl.addEventListener("ended", () => {
      track = (track + 1) % SCREEN_PLAYLIST.length;
      videoEl.src = SCREEN_PLAYLIST[track];
      videoEl.play().catch(() => {});
    });
    videoEl.src = SCREEN_PLAYLIST[track];
    videoEl.play().catch(() => {});

    const tex = new THREE.VideoTexture(videoEl);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ===================== Three.js scene ===================== */
  function initScene() {
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 10, 1000);
    camera.position.z = 75;

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, canvas: canvasEl });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    scene.add(new THREE.AmbientLight(0xffffff, 0.25));

    lightHolder = new THREE.Group();
    scene.add(lightHolder);
    const light = new THREE.PointLight(0xF3EFE6, 0.9);
    light.position.set(0, 5, 50);
    lightHolder.add(light);

    orbit = new OrbitControls(camera, renderer.domElement);
    orbit.minDistance = 45;
    orbit.maxDistance = 120;
    // OrbitControls suppresses the browser's context menu unconditionally
    // (regardless of enablePan), so with pan off, right-click did nothing
    // at all. Enabling it gives right-drag an actual purpose again —
    // left-drag rotates, right-drag pans.
    orbit.enablePan = true;
    orbit.panSpeed = 0.6;
    orbit.enableZoom = false;
    orbit.enableDamping = true;
    if (isCoarsePointer) orbit.enabled = false;

    macGroup = new THREE.Group();
    macGroup.position.z = -10;
    scene.add(macGroup);
    lidGroup = new THREE.Group();
    macGroup.add(lidGroup);
    bottomGroup = new THREE.Group();
    macGroup.add(bottomGroup);
  }

  function updateSceneSize() {
    camera.aspect = window.innerWidth / window.innerHeight;

    // a narrow/portrait viewport shrinks the camera's *horizontal* FOV
    // (vertical fov is fixed), which visually crops/zooms into a wide
    // object like this laptop — pull the camera back on narrow widths so
    // it stays fully framed instead of overflowing into the hero text.
    let targetZ = 75;
    if (window.innerWidth <= 480) targetZ = 175;
    else if (window.innerWidth <= 768) targetZ = 110;
    orbit.maxDistance = Math.max(120, targetZ + 15);
    camera.position.z = targetZ;

    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function createMaterials() {
    screenMaterial = new THREE.MeshBasicMaterial({
      map: buildScreenTexture(), transparent: true, opacity: 0, side: THREE.BackSide
    });

    const keyboardTexture = new THREE.TextureLoader().load("https://ksenia-k.com/img/threejs/keyboard-overlay.png");
    keyboardMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, alphaMap: keyboardTexture, transparent: true });

    darkPlasticMaterial = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.9, metalness: 0.9 });
    cameraMaterial = new THREE.MeshBasicMaterial({ color: 0x333333 });
    baseMetalMaterial = new THREE.MeshStandardMaterial({ color: 0xCECFD3 });
    logoMaterial = new THREE.MeshStandardMaterial({ color: 0xC99A46, roughness: 0.5, metalness: 0.6 });
  }

  function render() {
    orbit.update();
    lightHolder.quaternion.copy(camera.quaternion);
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }

  function parseModel(glb) {
    [...glb.scene.children].forEach(child => {
      if (child.name === "_top") {
        lidGroup.add(child);
        [...child.children].forEach(mesh => {
          if (mesh.name === "lid") mesh.material = baseMetalMaterial;
          else if (mesh.name === "logo") mesh.material = logoMaterial;
          else if (mesh.name === "screen-frame") mesh.material = darkPlasticMaterial;
          else if (mesh.name === "camera") mesh.material = cameraMaterial;
        });
      } else if (child.name === "_bottom") {
        bottomGroup.add(child);
        [...child.children].forEach(mesh => {
          if (mesh.name === "base") mesh.material = baseMetalMaterial;
          else if (mesh.name === "legs") mesh.material = darkPlasticMaterial;
          else if (mesh.name === "keyboard") mesh.material = darkPlasticMaterial;
          else if (mesh.name === "inner") mesh.material = darkPlasticMaterial;
        });
      }
    });
  }

  function addScreen() {
    screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenSize[0], screenSize[1]), screenMaterial);
    screenMesh.position.set(0, 10.5, -0.11);
    screenMesh.rotation.set(Math.PI, 0, 0);
    lidGroup.add(screenMesh);

    screenLight = new THREE.RectAreaLight(0xE7C36C, 0, screenSize[0], screenSize[1]);
    screenLight.position.set(0, 10.5, 0);
    screenLight.rotation.set(Math.PI, 0, 0);
    lidGroup.add(screenLight);

    const darkScreen = screenMesh.clone();
    darkScreen.position.set(0, 10.5, -0.111);
    darkScreen.rotation.set(Math.PI, Math.PI, 0);
    darkScreen.material = darkPlasticMaterial;
    lidGroup.add(darkScreen);
  }

  function addKeyboard() {
    const keyboardKeys = new THREE.Mesh(new THREE.PlaneGeometry(27.7, 11.6), keyboardMaterial);
    keyboardKeys.rotation.set(-0.5 * Math.PI, 0, 0);
    keyboardKeys.position.set(0, 0.045, 7.21);
    bottomGroup.add(keyboardKeys);
  }

  /* ===================== Timelines ===================== */
  function createTimelines() {
    floatingTl = gsap.timeline({ repeat: -1 })
      .to([lidGroup.position, bottomGroup.position], { duration: 1.5, y: "+=1", ease: "power1.inOut" }, 0)
      .to([lidGroup.position, bottomGroup.position], { duration: 1.5, y: "-=1", ease: "power1.inOut" })
      .timeScale(0);

    screenOnTl = gsap.timeline({ paused: true })
      .to(screenMaterial, { duration: 0.1, opacity: 0.96 }, 0)
      .to(screenLight, { duration: 0.1, intensity: 1.4 }, 0);

    laptopOpeningTl = gsap.timeline({ paused: true })
      .from(lidGroup.position, { duration: 0.75, z: "+=.5" }, 0)
      .fromTo(lidGroup.rotation, { duration: 1, x: 0.5 * Math.PI }, { x: -0.2 * Math.PI }, 0)
      .to(screenOnTl, { duration: 0.06, progress: 1 }, 0.05);

    laptopAppearTl = gsap.timeline({ paused: true })
      .fromTo(macGroup.rotation, { x: 0.5 * Math.PI, y: 0.2 * Math.PI }, { duration: 2, x: 0.05 * Math.PI, y: -0.1 * Math.PI }, 0)
      .fromTo(macGroup.position, { y: -50 }, { duration: 1, y: -8 }, 0);

    mainTl = gsap.timeline({ defaults: { ease: "none" } })
      .to(laptopAppearTl, { duration: 1.5, progress: 1 }, 0)
      .to(laptopOpeningTl, { duration: 1, progress: 0.34 }, 0.5)
      .to(floatingTl, { duration: 1, timeScale: 1 }, 1);
  }

  /* ===================== Boot ===================== */
  try {
    initScene();
  } catch (e) {
    return; // WebGL unavailable — CSS gradient backdrop remains as the fallback hero
  }
  createMaterials();

  new GLTFLoader().load(
    "https://ksenia-k.com/models/mac-noUv.glb",
    glb => {
      parseModel(glb);
      addScreen();
      addKeyboard();
      createTimelines();
      mainTl.play(0);

      render();
      updateSceneSize();
      window.addEventListener("resize", () => updateSceneSize());
    }
  );
})();
