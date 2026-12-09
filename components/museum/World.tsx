"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor, Sparkles, Stars, useTexture } from "@react-three/drei";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { makeBrilliantGeometry, makeDiamondGeometry } from "@/lib/diamond";
import { DOOR_GAP, DOOR_H, DOOR_W, FACADE_Z, HALLS, LOBBY, PLAZA, ROOM_H, ROOM_R, SHOP_D, SHOP_X, VITRINE_R, hallFor, zoneFor, type Hall, type Zone } from "@/lib/museum";
import { sound } from "@/lib/sound";
import { SHOP_OPEN } from "@/lib/flags";
import { openShopPeek } from "@/lib/shoppeek";
import { CameraPro, LetterPro, MerchPro, NotebookPro, TurntablePro } from "./ExhibitsPro";
import { I, O, S, camPose, diveFx, ease, hallGo, gemFx, gemHue, introTime, seg, stage, useStage } from "@/lib/stage";
import { enterMuseum } from "@/lib/travel";
import { ProductMesh, useBrand, useProductGeo } from "./Goods";
import Ceiling, { latticeTexture } from "./Ceiling";
import { beam, coffers, engraved, glow, grooves, marble, radial, worldMap } from "./textures";

/* ---------------------------------------------------------------
   Rendimiento: sin postproceso, sin reflector, sin sombras ni haces
   volumétricos. Los efectos "caros" se falsean con texturas aditivas
   y el mapa de entorno. Luces reales: las mínimas.
---------------------------------------------------------------- */

/* Niveles compartidos: <Director/> los calcula cada frame según la fase. */
const L = { vit: [1, 1, 1, 1, 1, 1], center: 1, amb: 1, door: 0, outside: false, shopDoor: 0, interior: true };

/** zona actual (la escribe el Rig) y temporizadores de la salida del museo */
const ZONE: { current: Zone } = { current: "museo" };
const doorHold = { until: 0 };
const via = { until: 0 };

const shopHold = { until: 0 };

function computeLevels() {
  const s = stage.get();
  const now = performance.now();
  if (s.phase === "site") {
    const z = ZONE.current;
    L.vit.fill(1);
    const hold = now < doorHold.until;
    L.door += ((hold ? 1 : 0) - L.door) * 0.2;
    const shopOpen = z === "tienda" || now < shopHold.until ? 1 : s.hover === "tienda" ? 0.3 : 0;
    L.shopDoor += (shopOpen - L.shopDoor) * 0.1;
    Object.assign(L, { center: 1, amb: 1, outside: z !== "museo" || hold, interior: z === "museo" || hold });
    return;
  }
  const t = s.phase === "gate" ? 0 : introTime();
  if (s.intro === "open") {
    L.vit.fill(1);
    Object.assign(L, { center: 1, amb: 0.15 + 0.85 * seg(t, 0, O.end * 0.75), door: 0, outside: true, interior: false, shopDoor: 0 });
    return;
  }
  if (s.intro === "shop") {
    L.vit.fill(1);
    Object.assign(L, { center: 1, amb: 1, door: 0, outside: true, interior: false, shopDoor: ease(seg(t, 0.9, 1.9)) });
    return;
  }
  L.vit.forEach((_, i) => (L.vit[i] = t > I.lights + i * 0.18 ? 1 : 0.04));
  Object.assign(L, {
    center: t > I.walk + 0.3 ? 1 : 0.15,
    amb: s.fromPlaza ? 1 : 0.15 + 0.85 * seg(t, I.walk, I.reveal),
    door: ease(seg(t, I.walk, I.doorsOpen)) * (1 - ease(seg(t, I.doorsClose, I.doorsClose + 0.6))),
    outside: t < I.doorsClose + 0.6,
    interior: true,
    shopDoor: 0,
  });
}

function Director({ mobile }: { mobile: boolean }) {
  const scene = useThree((s) => s.scene);
  useFrame(() => {
    computeLevels();
    scene.environmentIntensity = 0.1 + L.amb * (mobile ? 0.95 : 0.8);
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      fog.near += ((L.outside ? 52 : 18) - fog.near) * 0.08;
      fog.far += ((L.outside ? 150 : 70) - fog.far) * 0.08;
    }
  }, -1);
  return null;
}

/* ---------------------------------------------------------------
   Cámara
   · intro: recorrido continuo calle → puertas → vestíbulo → vista alta del lobby
   · lobby: mirada libre (arrastrar / giroscopio)
   · sala: viaje a la vitrina; el panel se compensa con un desplazamiento de vista
---------------------------------------------------------------- */
const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));

const PATH = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(1.4, 1.35, FACADE_Z + 17),
    new THREE.Vector3(0.4, 1.6, FACADE_Z + 8.5),
    new THREE.Vector3(0, 1.75, FACADE_Z + 3.2),
    new THREE.Vector3(0, 2.0, ROOM_R + 1.0),
    new THREE.Vector3(0, 4.3, LOBBY.z + 0.3),
    new THREE.Vector3(LOBBY.x, LOBBY.y, LOBBY.z),
  ],
  false,
  "centripetal",
);
const PATH_T = [0, 1.6, I.doorsOpen, I.inside, I.reveal, I.end];

function pathAt(t: number, out: THREE.Vector3) {
  let i = PATH_T.findIndex((k) => k > t) - 1;
  if (i < 0) i = t <= 0 ? 0 : PATH_T.length - 2;
  const local = seg(t, PATH_T[i], PATH_T[i + 1]);
  const u = (i + (i === PATH_T.length - 2 ? ease(local) : local)) / (PATH_T.length - 1);
  return PATH.getPoint(Math.min(1, u), out);
}

const LOOK_DOOR = new THREE.Vector3(0, 2.7, FACADE_Z);
const LOOK_CENTER = new THREE.Vector3(0, 1.5, 0);

function lobbyLook(yaw: number, pitch: number, out: THREE.Vector3) {
  return out.set(LOBBY.x - Math.sin(yaw) * 10 * Math.cos(pitch), LOBBY.y + Math.sin(pitch) * 10, LOBBY.z - Math.cos(yaw) * 10 * Math.cos(pitch));
}
const HOME_PITCH = -Math.atan((LOBBY.y - 1.5) / LOBBY.z) + 0.13;

const vPos = new THREE.Vector3();
const vLook = new THREE.Vector3();
const vTmp = new THREE.Vector3();

const NAV_H = 64;

/** Pose de la cámara en la plaza: f = 0 museo · 1 tienda (en escritorio se ven los dos). */
function plazaTarget(f: number, mobile: boolean, time: number, pos: THREE.Vector3, look: THREE.Vector3) {
  const d = mobile ? PLAZA.mobileDist : PLAZA.dist;
  const cx = mobile ? f * SHOP_X : SHOP_X / 2 + (f - 0.5) * 9 + Math.sin(time * 0.15) * 0.8;
  pos.set(cx, PLAZA.y, FACADE_Z + d);
  look.set(cx, 3.6, FACADE_Z - 1);
}
const pTmp = new THREE.Vector3();
const DV = new THREE.Vector3();
const DL = new THREE.Vector3();
const lookNow = new THREE.Vector3();

/** Cámara dentro de la tienda según el paso del recorrido */
const SHOP_POSES: Record<string, { p: [number, number, number]; l: [number, number, number]; fov: number }> = {
  // entrada: desde la puerta, toda la tienda
  entrada: { p: [SHOP_X - 1.6, 2.0, SHOP_D - 0.8], l: [SHOP_X + 1.4, 1.7, 3], fov: 52 },
  // sectores: cada uno mira a una zona de la tienda
  camisas: { p: [SHOP_X - 1.6, 1.7, 9.4], l: [SHOP_X - 7.2, 1.3, 7.2], fov: 56 },
  hoodies: { p: [SHOP_X - 1.2, 1.8, 5.4], l: [SHOP_X - 3.4, 1.6, 0.6], fov: 54 },
  accesorios: { p: [SHOP_X + 1.6, 1.8, 5.4], l: [SHOP_X + 4.2, 1.5, 0.6], fov: 54 },
  musica: { p: [SHOP_X + 1.6, 1.9, 8.2], l: [SHOP_X + 7.4, 2.0, 7.0], fov: 58 },
  fumadores: { p: [SHOP_X + 2.4, 1.7, 10.4], l: [SHOP_X + 6.2, 1.0, 7.4], fov: 50 },
  caja: { p: [SHOP_X - 2.8, 1.7, 7.0], l: [SHOP_X - 5.4, 1.2, 3.2], fov: 46 },
  // un producto concreto girando sobre el mostrador central
  producto: { p: [SHOP_X - 0.9, 1.7, 11.4], l: [SHOP_X, 1.4, 7.6], fov: 44 },
};
const prevZone: { current: Zone | null } = { current: null };
const fxState = { step: "entrada", kick: 0, px: 0, py: 0 };

function Rig() {
  const path = usePathname();
  const size = useThree((s) => s.size);
  const portrait = size.width < size.height;
  const mobile = size.width < 768;
  const pol = useRef({ a: 0, r: 30, y: 1.4 });
  const look = useRef(new THREE.Vector3().copy(LOOK_DOOR));
  const fov = useRef(50);
  const off = useRef({ x: 0, y: 0 });

  useFrame((state, dt) => {
    const s = stage.get();
    const cam = state.camera as THREE.PerspectiveCamera;
    const k = 1 - Math.exp(-2.8 * dt);
    const now = performance.now();
    let ox = 0;
    let oy = 0;

    const zone = zoneFor(path);
    if (prevZone.current === null) prevZone.current = zone;
    else if (zone !== prevZone.current) {
      const was = prevZone.current;
      prevZone.current = zone;
      if (was === "museo" && zone !== "museo" && zone !== "tienda") {
        // salir del museo: las puertas se abren y la cámara sale por ellas
        doorHold.until = now + 3000;
        via.until = now + 1400;
      } else if (was === "tienda" && zone === "museo") {
        // de la tienda al museo: la cámara sale de la vitrina dorada hacia el lobby
        const hh = HALLS.find((x) => x.id === "tienda")!;
        const vx = Math.sin(hh.angle) * VITRINE_R;
        const vz = Math.cos(hh.angle) * VITRINE_R;
        Object.assign(diveFx, { active: true, rev: true, hold: false, fov: 16, t0: now, px: vx - Math.sin(hh.angle) * 0.55, py: 1.72, pz: vz - Math.cos(hh.angle) * 0.55, lx: vx, ly: 1.66, lz: vz });
        return;
      } else if (was === "tienda" && zone !== "tienda") {
        shopHold.until = now + 2600;
        via.until = now + 1100;
      } else if (was === "plaza" && zone === "tienda" && s.phase === "site") {
        camPose.blend = { pos: [...camPose.pos], look: [...camPose.look], fov: camPose.fov };
        stage.set({ phase: "intro", intro: "shop", introSpeed: 1, introStart: now, fromPlaza: true, hover: null });
        return;
      } else if (was === "plaza" && zone === "museo" && s.phase === "site") {
        // entrar al museo desde la plaza o la tienda (menú, enlaces): mismo cruce de puertas
        camPose.blend = { pos: [...camPose.pos], look: [...camPose.look], fov: camPose.fov };
        stage.set({ phase: "intro", intro: "museum", introSpeed: 1.5, introStart: now - (0.7 * 1000) / 1.5, fromPlaza: true, hover: null, yaw: 0, pitch: 0 });
        return;
      }
    }
    ZONE.current = zone;
    // paralaje suave con el puntero y "empujón" de zoom al cambiar de sector
    fxState.px += (s.px - fxState.px) * (1 - Math.exp(-4 * dt));
    fxState.py += (s.py - fxState.py) * (1 - Math.exp(-4 * dt));
    if (s.shopStep !== fxState.step) {
      fxState.step = s.shopStep;
      fxState.kick = 1;
    }
    fxState.kick *= Math.exp(-3.2 * dt);

    if (s.phase !== "site") {
      const t = s.phase === "gate" ? 0 : introTime();
      if (s.intro === "open") {
        // la plaza de noche: la cámara llega desde lejos y se acomoda frente a los dos edificios
        const u = ease(seg(t, 0, O.end));
        plazaTarget(stage.get().plazaF, mobile, 0, vPos, vLook);
        vPos.lerp(pTmp.set(vPos.x - 16, 1.4, FACADE_Z + 52), 1 - u);
        vLook.lerp(pTmp.set(vLook.x - 6, 4.5, FACADE_Z - 1), 1 - u);
        pol.current = { a: Math.atan2(vPos.x, vPos.z), r: Math.hypot(vPos.x, vPos.z), y: vPos.y };
        look.current.copy(vLook);
        fov.current = portrait ? 82 : 46;
        off.current = { x: 0, y: 0 };
      } else if (s.intro === "shop") {
        // plaza → puertas de cristal → interior de la tienda
        const b = camPose.blend;
        const e = SHOP_POSES.entrada;
        const p0 = b ? b.pos : [SHOP_X, 2.3, SHOP_D + 18.5];
        const l0 = b ? b.look : [SHOP_X, 2.9, SHOP_D];
        const a1 = ease(seg(t, 0, 1.7));
        const a2 = ease(seg(t, 1.5, S.walk));
        vPos.set(p0[0] + (SHOP_X - p0[0]) * a1, p0[1] + (1.8 - p0[1]) * a1, p0[2] + (SHOP_D + 4.2 - p0[2]) * a1);
        vPos.set(vPos.x + (e.p[0] - vPos.x) * a2, vPos.y + (e.p[1] - vPos.y) * a2, vPos.z + (e.p[2] - vPos.z) * a2);
        vLook.set(l0[0] + (SHOP_X - l0[0]) * a1, l0[1] + (1.8 - l0[1]) * a1, l0[2] + (6 - l0[2]) * a1);
        vLook.set(vLook.x + (e.l[0] - vLook.x) * a2, vLook.y + (e.l[1] - vLook.y) * a2, vLook.z + (e.l[2] - vLook.z) * a2);
        const f0 = b ? b.fov : 46;
        fov.current = (f0 + (portrait ? 64 : 50 - f0) * 0) + ((portrait ? e.fov + 16 : e.fov) - f0) * a2;
        // final: el maniquí con el cartel; la cámara se acerca hasta que el cartel llena la pantalla
        const a3 = ease(seg(t, S.walk, S.hold));
        const a4 = seg(t, S.hold, S.push);
        const k4 = a4 * a4;
        const P1 = [SHOP_X, 1.6, 13.3], L1 = [SHOP_X, 1.25, 10.8], P2 = [SHOP_X, 1.3, 11.3], L2 = [SHOP_X, 1.2, 10.8];
        for (const [axis, i] of [["x", 0], ["y", 1], ["z", 2]] as const) {
          vPos[axis] += (P1[i] - vPos[axis]) * a3;
          vLook[axis] += (L1[i] - vLook[axis]) * a3;
          vPos[axis] += (P2[i] - vPos[axis]) * k4;
          vLook[axis] += (L2[i] - vLook[axis]) * k4;
        }
        fov.current += ((portrait ? 62 : 44) - fov.current) * a3;
        fov.current += ((portrait ? 52 : 34) - fov.current) * k4;
        pol.current = { a: Math.atan2(vPos.x, vPos.z), r: Math.hypot(vPos.x, vPos.z), y: vPos.y };
        look.current.copy(vLook);
        off.current = { x: 0, y: 0 };
      } else {
        pathAt(t, vPos);
        lobbyLook(0, HOME_PITCH, vTmp);
        vLook.copy(LOOK_DOOR).lerp(LOOK_CENTER, ease(seg(t, I.doorsOpen - 0.2, I.inside + 0.5))).lerp(vTmp, ease(seg(t, I.reveal, I.end)));
        const wide = ease(seg(t, I.inside, I.reveal)) * (1 - ease(seg(t, I.reveal, I.end)));
        if (t < I.inside) vPos.y += Math.sin(t * 7.2) * 0.012;
        let f = (portrait ? 70 : 46) + wide * (portrait ? 14 : 18);
        // viene de la plaza: se funde desde la pose en la que estaba la cámara
        const b = camPose.blend;
        if (b) {
          const a = ease(seg(t, 0.7, 1.75));
          if (a >= 1) camPose.blend = null;
          vPos.set(b.pos[0] + (vPos.x - b.pos[0]) * a, b.pos[1] + (vPos.y - b.pos[1]) * a, b.pos[2] + (vPos.z - b.pos[2]) * a);
          vLook.set(b.look[0] + (vLook.x - b.look[0]) * a, b.look[1] + (vLook.y - b.look[1]) * a, b.look[2] + (vLook.z - b.look[2]) * a);
          f = b.fov + (f - b.fov) * a;
        }
        pol.current = { a: Math.atan2(vPos.x, vPos.z), r: Math.hypot(vPos.x, vPos.z), y: vPos.y };
        look.current.copy(vLook);
        fov.current = f;
        off.current = { x: 0, y: 0 };
      }
    } else {
      const hall = hallFor(path);
      const p = pol.current;
      let ta: number, tr: number, ty: number, targetFov: number;
      if (zone === "museo" && hall) {
        ta = hall.angle;
        tr = VITRINE_R - (mobile ? 4.7 : 4.5);
        ty = mobile ? 2.1 : 1.95;
        vTmp.set(Math.sin(hall.angle) * VITRINE_R, 1.58, Math.cos(hall.angle) * VITRINE_R);
        targetFov = portrait ? 62 : 42;
        if (mobile) oy = 0.5 - (NAV_H / size.height + s.sheetTop) / 2;
        else ox = s.panelFrac / 2;
      } else if (zone === "museo") {
        ta = Math.atan2(LOBBY.x, LOBBY.z);
        tr = Math.hypot(LOBBY.x, LOBBY.z);
        ty = LOBBY.y;
        const idle = !s.dragging && now - s.lastDrag > 3000;
        if (idle) stage.mutate({ yaw: s.yaw + (Math.sin(state.clock.elapsedTime * 0.12) * 0.25 - s.yaw) * dt * 0.15 });
        const c = stage.get();
        lobbyLook(c.yaw + c.tiltX, HOME_PITCH + c.pitch + c.tiltY, vTmp);
        targetFov = portrait ? 72 : 48;
      } else if (now < via.until) {
        // saliendo por la puerta del museo hacia la plaza
        ta = 0;
        tr = FACADE_Z + 7;
        ty = 1.9;
        vTmp.set(0, 2.6, FACADE_Z + 40);
        targetFov = portrait ? 72 : 48;
      } else if (zone === "tienda") {
        // dentro de la tienda, mirando la pared de producto; el panel de catálogo tapa la derecha
        const pose = SHOP_POSES[s.shopStep] ?? SHOP_POSES.entrada;
        ta = Math.atan2(pose.p[0], pose.p[2]);
        tr = Math.hypot(pose.p[0], pose.p[2]);
        ty = pose.p[1];
        vTmp.set(pose.l[0] + Math.sin(state.clock.elapsedTime * 0.25) * 0.5 + fxState.px * 0.9, (portrait ? pose.l[1] - 1.2 : pose.l[1]) - fxState.py * 0.45, pose.l[2]);
        targetFov = (portrait ? pose.fov + 16 : pose.fov) - fxState.kick * 7;
        // la hoja de producto tapa parte de la pantalla: se desplaza la vista
        if (s.shopStep === "producto") {
          if (mobile) oy = 0.16;
          else ox = 0.17;
        }
      } else {
        plazaTarget(s.plazaF, mobile, state.clock.elapsedTime, vPos, vTmp);
        vTmp.x += fxState.px * 1.6;
        vTmp.y += -fxState.py * 0.9;
        ta = Math.atan2(vPos.x, vPos.z);
        tr = Math.hypot(vPos.x, vPos.z);
        ty = vPos.y;
        targetFov = portrait ? 82 : 46;
      }
      p.a += wrap(ta - p.a) * k;
      p.r += (tr - p.r) * k;
      p.y += (ty - p.y) * k;
      look.current.lerp(vTmp, k);
      fov.current += (targetFov - fov.current) * k;
      off.current.x += (ox - off.current.x) * k;
      off.current.y += (oy - off.current.y) * k;
      vPos.set(Math.sin(p.a) * p.r, p.y, Math.cos(p.a) * p.r);
    }

    let fovNow = fov.current;
    lookNow.copy(look.current);
    if (diveFx.active) {
      const ms = performance.now() - diveFx.t0;
      // 0–0.9 s: la cámara se mete en la vitrina; 0.9–1.7 s: vuelve suave a la pose de la sala
      // hacia dentro: 0–0.9 s se mete en la vitrina y 0.9–1.7 s vuelve a la pose de la sala; hacia atrás: sale de la vitrina en 1.4 s
      const u = diveFx.hold ? ease(seg(ms, 0, 900)) : diveFx.rev ? 1 - ease(seg(ms, 0, 1400)) : ms < 900 ? ease(seg(ms, 0, 900)) : 1 - ease(seg(ms, 900, 1700));
      if (!diveFx.hold && ms > (diveFx.rev ? 1400 : 1700)) diveFx.active = false;
      DV.set(diveFx.px, diveFx.py, diveFx.pz);
      DL.set(diveFx.lx, diveFx.ly, diveFx.lz);
      vPos.lerp(DV, u);
      lookNow.lerp(DL, Math.min(1, u * 1.15));
      fovNow += (diveFx.fov - fovNow) * u;
    }
    cam.position.copy(vPos);
    cam.lookAt(lookNow);
    if (Math.abs(cam.fov - fovNow) > 0.01) {
      cam.fov = fovNow;
      cam.updateProjectionMatrix();
    }
    const { x, y } = off.current;
    if (Math.abs(x) + Math.abs(y) > 0.001) cam.setViewOffset(size.width, size.height, x * size.width, y * size.height, size.width, size.height);
    else if (cam.view) cam.clearViewOffset();
    camPose.pos = [vPos.x, vPos.y, vPos.z];
    camPose.look = [look.current.x, look.current.y, look.current.z];
    camPose.fov = cam.fov;
  });
  return null;
}

/* ---------------------------------------------------------------
   Materiales
---------------------------------------------------------------- */
function useMaterials(mobile: boolean) {
  return useMemo(() => {
    const px = mobile ? 256 : 512;
    const blackMarble = marble("#08090c", "#7f8a9a", 3, px, 34, true);
    blackMarble.repeat.set(3, 3);
    const wallMarble = marble("#0b0d12", "#4d5a6c", 11, px, 26);
    wallMarble.repeat.set(7, 1);
    const whiteMarble = marble("#c9d0db", "#97a3b6", 21, px, 14);
    const plinthMarble = marble("#0a0b0f", "#93a1b4", 31, px, 20, true);
    const dome = latticeTexture();
    return {
      floorMap: blackMarble,
      wallMap: wallMarble,
      white: new THREE.MeshStandardMaterial({ map: whiteMarble, color: "#b8c3d6", roughness: 0.4 }),
      plinth: new THREE.MeshStandardMaterial({ map: plinthMarble, roughness: 0.2, metalness: 0.15 }),
      plinthDark: new THREE.MeshStandardMaterial({ color: "#0b1220", roughness: 0.35, metalness: 0.5 }),
      chrome: new THREE.MeshStandardMaterial({ color: "#d9e4f2", metalness: 1, roughness: 0.14 }),
      steel: new THREE.MeshStandardMaterial({ color: "#7d8ca3", metalness: 1, roughness: 0.3 }),
      blueLine: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.75, 2.2), toneMapped: false }),
      dome: new THREE.MeshStandardMaterial({ map: dome, emissiveMap: dome, emissive: "#ffffff", emissiveIntensity: 1.15, roughness: 0.7, side: THREE.BackSide }),
      glass: new THREE.MeshPhysicalMaterial({ color: "#eaf4ff", roughness: 0, metalness: 0, transparent: true, opacity: 0.09, envMapIntensity: 2.2, depthWrite: false }),
      velvet: new THREE.MeshStandardMaterial({ color: "#0d2150", roughness: 0.85 }),
      glowTex: glow(),
      poolTex: radial(),
      beamTex: beam(),
    };
  }, [mobile]);
}
type Mats = ReturnType<typeof useMaterials>;

/* ---------------------------------------------------------------
   Luces: las mínimas (ambiente, hemisférica, luna, foco central)
---------------------------------------------------------------- */
function Lights() {
  const hemi = useRef<THREE.HemisphereLight>(null);
  const moon = useRef<THREE.DirectionalLight>(null);
  useFrame(() => {
    if (hemi.current) hemi.current.intensity = 0.2 + 0.5 * L.amb;
    if (moon.current) moon.current.intensity = L.outside ? 0.85 : 0;
  });
  return (
    <>
      <hemisphereLight ref={hemi} args={["#9db8e8", "#05070c", 0.6]} />
      <directionalLight ref={moon} position={[-18, 26, 30]} color="#9db8e8" />
    </>
  );
}

/* ---------------------------------------------------------------
   Rotonda
---------------------------------------------------------------- */
const PILASTERS = [Math.PI - 1.05, Math.PI - 0.35, Math.PI + 0.35, Math.PI + 1.05, 0.62, -0.62, 1.2, -1.2];

function Room({ m }: { m: Mats }) {
  const oculus = useRef<THREE.MeshBasicMaterial>(null);
  const niches = useRef<THREE.MeshBasicMaterial[]>([]);
  useFrame(() => {
    oculus.current?.color.setScalar(0.25 + L.center * 2.2);
    niches.current.forEach((mat, i) => mat?.color.setScalar(L.vit[i] * 1.1));
  });

  return (
    <group>
      {/* suelo: mármol negro pulido (brillo por entorno, sin reflector) */}
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[ROOM_R, 96]} />
        <meshStandardMaterial map={m.floorMap} roughness={0.2} metalness={0.6} envMapIntensity={1.6} />
      </mesh>
      {[2.4, 5.4, 9.4].map((r) => (
        <mesh key={r} rotation-x={-Math.PI / 2} position-y={0.004} material={m.blueLine}>
          <ringGeometry args={[r, r + 0.025, 128]} />
        </mesh>
      ))}

      {/* muro con hueco para la puerta + dintel encima */}
      <mesh position-y={ROOM_H / 2}>
        <cylinderGeometry args={[ROOM_R, ROOM_R, ROOM_H, 96, 1, true, DOOR_GAP / 2, Math.PI * 2 - DOOR_GAP]} />
        <meshStandardMaterial map={m.wallMap} roughness={0.32} side={THREE.BackSide} />
      </mesh>
      <mesh position-y={DOOR_H + (ROOM_H - DOOR_H) / 2}>
        <cylinderGeometry args={[ROOM_R, ROOM_R, ROOM_H - DOOR_H, 8, 1, true, -DOOR_GAP / 2, DOOR_GAP]} />
        <meshStandardMaterial map={m.wallMap} roughness={0.32} side={THREE.BackSide} />
      </mesh>
      <group rotation-y={-DOOR_GAP / 2 - Math.PI / 2}>
        <mesh position-y={0.18} rotation-x={Math.PI / 2} material={m.chrome}>
          <torusGeometry args={[ROOM_R - 0.06, 0.045, 6, 128, Math.PI * 2 - DOOR_GAP]} />
        </mesh>
      </group>
      {[ROOM_H - 0.25, ROOM_H - 0.05].map((y) => (
        <mesh key={y} position-y={y} rotation-x={Math.PI / 2} material={m.chrome}>
          <torusGeometry args={[ROOM_R - 0.06, 0.05, 6, 128]} />
        </mesh>
      ))}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (DOOR_W / 2 + 0.18), DOOR_H / 2, ROOM_R - 0.2]} material={m.white}>
          <boxGeometry args={[0.36, DOOR_H, 0.5]} />
        </mesh>
      ))}
      <mesh position={[0, DOOR_H + 0.2, ROOM_R - 0.2]} material={m.white}>
        <boxGeometry args={[DOOR_W + 0.72, 0.4, 0.5]} />
      </mesh>

      {/* nichos iluminados detrás de cada vitrina */}
      {HALLS.map((h, i) => (
        <group key={h.id} rotation-y={h.angle + Math.PI}>
          <mesh position={[0, 3.1, -(ROOM_R - 0.08)]}>
            <planeGeometry args={[3.2, 6.2]} />
            <meshBasicMaterial
              ref={(el) => {
                if (el) niches.current[i] = el;
              }}
              map={m.glowTex}
              transparent
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          {[-1.7, 1.7].map((x) => (
            <mesh key={x} position={[x, ROOM_H / 2, -(ROOM_R - 0.12)]} material={m.blueLine}>
              <boxGeometry args={[0.025, ROOM_H - 0.6, 0.025]} />
            </mesh>
          ))}
        </group>
      ))}
      {PILASTERS.map((a) => (
        <group key={a} rotation-y={a}>
          <mesh position={[0, ROOM_H / 2, ROOM_R - 0.3]} material={m.white}>
            <boxGeometry args={[0.9, ROOM_H, 0.5]} />
          </mesh>
          <mesh position={[0, ROOM_H - 0.55, ROOM_R - 0.55]} material={m.chrome}>
            <boxGeometry args={[1.1, 0.16, 0.2]} />
          </mesh>
          <mesh position={[0, 0.3, ROOM_R - 0.55]} material={m.steel}>
            <boxGeometry args={[1.1, 0.16, 0.2]} />
          </mesh>
        </group>
      ))}

      <Ceiling />
      {/* cúpula con retícula luminosa y óculo */}
      <mesh position-y={ROOM_H} scale={[1, 0.5, 1]} material={m.dome}>
        <sphereGeometry args={[ROOM_R, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position-y={ROOM_H + ROOM_R * 0.5 - 0.02} rotation-x={Math.PI / 2}>
        <circleGeometry args={[1.5, 48]} />
        <meshBasicMaterial ref={oculus} color="#ffffff" toneMapped={false} />
      </mesh>
      <mesh position-y={ROOM_H + ROOM_R * 0.5 - 0.06} rotation-x={Math.PI / 2} material={m.chrome}>
        <torusGeometry args={[1.55, 0.07, 8, 64]} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------
   Exterior: plaza de noche, fachada, puertas y vestíbulo
---------------------------------------------------------------- */
function Exterior({ m, mobile }: { m: Mats; mobile: boolean }) {
  const group = useRef<THREE.Group>(null);
  const leftDoor = useRef<THREE.Group>(null);
  const rightDoor = useRef<THREE.Group>(null);
  const spill = useRef<THREE.MeshBasicMaterial>(null);
  const router = useRouter();
  const cover = useTexture("/cover.webp");
  const frieze = useMemo(
    () =>
      engraved([
        { text: "MUSEO FRONTI", size: 150, spacing: 30 },
        { text: "El Lápiz Endiamantau", size: 72, italic: true, font: "serif", color: "#3c4a5e" },
      ], 2048, 320, "#aeb8c8"),
    [],
  );
  const banner = useMemo(
    () =>
      engraved(
        [
          { text: "FRONTI", size: 110, spacing: 18, color: "#e8f3ff" },
          { text: "Colección", size: 64, italic: true, font: "serif", color: "#9cc8ff" },
          { text: "permanente", size: 64, italic: true, font: "serif", color: "#9cc8ff" },
        ],
        512,
        640,
        "#0a1a3d",
      ),
    [],
  );
  const pediment = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-9.2, 0);
    sh.lineTo(9.2, 0);
    sh.lineTo(0, 2.6);
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: false });
  }, []);
  const z = FACADE_Z;
  const cols = [-7.4, -4.6, -1.9, 1.9, 4.6, 7.4];

  useFrame(() => {
    if (group.current) group.current.visible = L.outside;
    const a = L.door * 1.45;
    if (leftDoor.current) leftDoor.current.rotation.y = a;
    if (rightDoor.current) rightDoor.current.rotation.y = -a;
    if (spill.current) spill.current.opacity = Math.max(0.9 * L.door, stage.get().hover === "museo" ? 0.55 : 0);
  });

  return (
    <group>
      <group ref={group}>
        {/* plaza mojada */}
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, z + 20]}>
          <planeGeometry args={[90, 50]} />
          <meshStandardMaterial color="#06080c" metalness={0.8} roughness={0.2} envMapIntensity={1.2} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 0.09 + i * 0.18, z + 2.6 - i * 0.45]} material={m.white}>
            <boxGeometry args={[19, 0.18, 0.9]} />
          </mesh>
        ))}
        <mesh position={[-(DOOR_W / 2 + 4.5), 5, z]} material={m.white}>
          <boxGeometry args={[9, 10, 0.8]} />
        </mesh>
        <mesh position={[DOOR_W / 2 + 4.5, 5, z]} material={m.white}>
          <boxGeometry args={[9, 10, 0.8]} />
        </mesh>
        <mesh position={[0, DOOR_H + (10 - DOOR_H) / 2, z]} material={m.white}>
          <boxGeometry args={[DOOR_W, 10 - DOOR_H, 0.8]} />
        </mesh>
        {cols.map((x) => (
          <group key={x} position={[x, 0.72, z + 1.5]}>
            <mesh position-y={3.9} material={m.white}>
              <cylinderGeometry args={[0.38, 0.44, 7.8, 24]} />
            </mesh>
            <mesh position-y={0.1} material={m.white}>
              <boxGeometry args={[1.1, 0.2, 1.1]} />
            </mesh>
            <mesh position-y={7.85} material={m.white}>
              <boxGeometry args={[1.1, 0.25, 1.1]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 9.2, z + 1.1]} material={m.white}>
          <boxGeometry args={[18.6, 1.3, 1.9]} />
        </mesh>
        <mesh position={[0, 9.2, z + 2.06]}>
          <planeGeometry args={[12, 1.2]} />
          <meshStandardMaterial map={frieze} roughness={0.5} />
        </mesh>
        <mesh geometry={pediment} position={[0, 9.85, z + 0.6]} material={m.white} />
        {[-3.25, 3.25].map((x) => (
          <group key={x} position={[x, 5.2, z + 0.5]}>
            <mesh position-y={1.05}>
              <planeGeometry args={[1.5, 1.5]} />
              <meshStandardMaterial map={cover} roughness={0.7} />
            </mesh>
            <mesh position-y={-0.85}>
              <planeGeometry args={[1.5, 1.9]} />
              <meshStandardMaterial map={banner} roughness={0.7} />
            </mesh>
          </group>
        ))}
        {/* farolas: bombilla + charco de luz falso (sin luces reales) */}
        {[-6.5, 6.5].map((x) => (
          <group key={x} position={[x, 0, z + 9]}>
            <mesh position-y={2} material={m.steel}>
              <cylinderGeometry args={[0.06, 0.09, 4, 8]} />
            </mesh>
            <mesh position-y={4.15}>
              <sphereGeometry args={[0.24, 16, 12]} />
              <meshBasicMaterial color={[3, 3.4, 4]} toneMapped={false} />
            </mesh>
            <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
              <planeGeometry args={[11, 11]} />
              <meshBasicMaterial map={m.poolTex} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
          </group>
        ))}
        {/* luz que se derrama por las puertas al abrirse */}
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.2, z + 3.4]}>
          <planeGeometry args={[7, 8]} />
          <meshBasicMaterial ref={spill} map={m.poolTex} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh position={[-30, 31, -50]}>
          <sphereGeometry args={[3, 20, 12]} />
          <meshBasicMaterial color={[2.2, 2.4, 2.8]} toneMapped={false} />
        </mesh>
        {/* la fachada entera es clicable desde la plaza */}
        <mesh
          position={[0, 5, z + 1.2]}
          onClick={(e) => {
            e.stopPropagation();
            const st = stage.get();
            if (st.phase !== "site" || st.dragDist > 8 || location.pathname !== "/") return;
            enterMuseum(router.push);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            if (stage.get().phase !== "site" || location.pathname !== "/") return;
            stage.set({ hover: "museo" });
            document.body.style.cursor = "pointer";
            sound.hover();
          }}
          onPointerOut={() => {
            if (stage.get().hover === "museo") stage.set({ hover: null });
            document.body.style.cursor = "";
          }}
        >
          <boxGeometry args={[19, 11, 3]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
        <Stars radius={110} depth={30} count={mobile ? 700 : 1800} factor={4} saturation={0} fade speed={0.3} />
        <mesh position-y={ROOM_H}>
          <cylinderGeometry args={[ROOM_R + 0.3, ROOM_R + 0.3, ROOM_H * 2, 64, 1, true, DOOR_GAP, Math.PI * 2 - DOOR_GAP * 2]} />
          <meshStandardMaterial color="#9aa6ba" roughness={0.6} />
        </mesh>
        <mesh position-y={ROOM_H} scale={[1, 0.5, 1]}>
          <sphereGeometry args={[ROOM_R + 0.3, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#1b2a44" metalness={0.8} roughness={0.35} />
        </mesh>
      </group>

      {/* vestíbulo entre la fachada y la rotonda */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (DOOR_W / 2 + 0.05), DOOR_H / 2, (ROOM_R + z) / 2]} material={m.white}>
          <boxGeometry args={[0.1, DOOR_H, z - ROOM_R + 0.4]} />
        </mesh>
      ))}
      <mesh position={[0, DOOR_H, (ROOM_R + z) / 2]} material={m.white}>
        <boxGeometry args={[DOOR_W + 0.2, 0.1, z - ROOM_R + 0.4]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, (ROOM_R + z) / 2]}>
        <planeGeometry args={[DOOR_W, z - ROOM_R + 0.4]} />
        <meshStandardMaterial map={m.floorMap} roughness={0.2} metalness={0.4} />
      </mesh>
      {[
        { ref: leftDoor, x: -DOOR_W / 2, dir: 1 },
        { ref: rightDoor, x: DOOR_W / 2, dir: -1 },
      ].map((d) => (
        <group key={d.x} ref={d.ref} position={[d.x, 0, z - 0.1]}>
          <mesh position={[(d.dir * DOOR_W) / 4, DOOR_H / 2, 0]}>
            <boxGeometry args={[DOOR_W / 2 - 0.02, DOOR_H - 0.02, 0.12]} />
            <meshStandardMaterial color="#14223a" metalness={0.9} roughness={0.35} />
          </mesh>
          {[1.1, 3].map((y) => (
            <mesh key={y} position={[(d.dir * DOOR_W) / 4, y, 0.07]} material={m.steel}>
              <boxGeometry args={[DOOR_W / 2 - 0.35, 1.2, 0.02]} />
            </mesh>
          ))}
          <mesh position={[d.dir * (DOOR_W / 2 - 0.15), 2.1, 0.12]} material={m.chrome}>
            <cylinderGeometry args={[0.025, 0.025, 0.7, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ---------------------------------------------------------------
   Pieza central: el diamante, cordones de terciopelo, haz de luz
---------------------------------------------------------------- */
function Rope({ a, b, m }: { a: THREE.Vector3; b: THREE.Vector3; m: Mats }) {
  const geo = useMemo(() => {
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.22;
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 16, 0.028, 6, false);
  }, [a, b]);
  return <mesh geometry={geo} material={m.velvet} />;
}

/** Paleta del diamante: cada clic pasa a la siguiente. */
export const GEMS = [
  { name: "Azul hielo", base: "#d6e8ff", glow: "#2a62c8", core: [0.25, 0.6, 2] as [number, number, number], spark: "#cfe6ff" },
  { name: "Oro", base: "#ffe6a8", glow: "#c98a12", core: [2, 1.2, 0.2] as [number, number, number], spark: "#ffe39a" },
  { name: "Rosa", base: "#ffd0e8", glow: "#c2267a", core: [2, 0.3, 1.1] as [number, number, number], spark: "#ffc4e2" },
  { name: "Esmeralda", base: "#c9ffe6", glow: "#12a06a", core: [0.2, 1.8, 0.9] as [number, number, number], spark: "#baffdc" },
  { name: "Violeta", base: "#e2d4ff", glow: "#6a32d6", core: [1, 0.5, 2.2] as [number, number, number], spark: "#d8c8ff" },
];
const CALLOUT = new THREE.Vector3();
const GB = new THREE.Color();
const GG = new THREE.Color();
const GK = new THREE.Color();

function CenterPiece({ m, mobile }: { m: Mats; mobile: boolean }) {
  const diamond = useRef<THREE.Group>(null);
  const gemMat = useRef<THREE.MeshPhysicalMaterial>(null);
  const coreMat = useRef<THREE.MeshBasicMaterial>(null);
  const hov = useRef(0);
  const [spark, setSpark] = useState("#cfe6ff");
  useEffect(() => {
    const id = setInterval(() => setSpark(`hsl(${Math.round(gemHue() * 360)} 100% 82%)`), 1000);
    return () => clearInterval(id);
  }, []);
  const spot = useRef<THREE.SpotLight>(null);
  const beamMat = useRef<THREE.MeshBasicMaterial>(null);
  // talla brillante real (mesa, estrellas, biseles, filetín y pabellón) en vez de 8 facetas lisas
  const geometry = useMemo(() => makeBrilliantGeometry(8), []);
  const target = useMemo(() => new THREE.Object3D(), []);
  const posts = useMemo(
    () => Array.from({ length: 6 }, (_, i) => new THREE.Vector3(Math.sin((i / 6) * Math.PI * 2) * 1.75, 0.92, Math.cos((i / 6) * Math.PI * 2) * 1.75)),
    [],
  );

  useFrame((state, dt) => {
    const d = diamond.current;
    const hue = gemHue();
    GB.setHSL(hue, 0.55, 0.86);
    GG.setHSL(hue, 0.85, 0.48);
    GK.setHSL(hue, 1, 0.55).multiplyScalar(2.2);
    hov.current += ((stage.get().hover === "diamante" ? 1 : 0) - hov.current) * Math.min(1, dt * 8);
    gemFx.kick *= Math.exp(-2.2 * dt);
    if (d) {
      d.rotation.y += dt * (0.35 + hov.current * 0.9 + gemFx.kick * 7);
      d.position.y = 2.35 + Math.sin(state.clock.elapsedTime * 0.8) * 0.06 + gemFx.kick * 0.18;
      d.scale.setScalar(1 + hov.current * 0.08 + gemFx.kick * 0.22);
    }
    if (gemMat.current) {
      gemMat.current.color.copy(GB);
      gemMat.current.emissive.copy(GG);
      gemMat.current.emissiveIntensity = 0.55 + hov.current * 0.5 + gemFx.kick * 1.4;
    }
    if (coreMat.current) coreMat.current.color.copy(GK);
    // etiqueta HTML "Mapa del museo" pegada al diamante (se mueve con la cámara)
    const tip = document.getElementById("gem-callout");
    if (tip) {
      const v = CALLOUT.set(0, 3.35, 0).project(state.camera);
      const onHome = location.pathname === "/" || location.pathname === "/museo";
      const show = onHome && stage.get().phase === "site" && !stage.get().mapOpen && !stage.get().shopPeek && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      tip.style.opacity = show ? "1" : "0";
      tip.style.pointerEvents = show ? "auto" : "none";
      tip.style.transform = `translate(${(v.x * 0.5 + 0.5) * state.size.width}px, ${(-v.y * 0.5 + 0.5) * state.size.height}px) translate(-50%, -100%)`;
    }
    if (spot.current) spot.current.intensity = 45 * L.center;
    if (beamMat.current) beamMat.current.opacity = 0.2 * L.center;
  });

  return (
    <group>
      <mesh position-y={0.58} material={m.plinth}>
        <cylinderGeometry args={[0.62, 0.7, 1.16, 48]} />
      </mesh>
      <mesh position-y={1.17} material={m.chrome}>
        <cylinderGeometry args={[0.68, 0.68, 0.04, 48]} />
      </mesh>
      <mesh position-y={0.04} material={m.chrome}>
        <cylinderGeometry args={[0.78, 0.8, 0.08, 48]} />
      </mesh>

      {/* diamante: pulido espejo con iridiscencia y núcleo azul (sin transmisión: coste mínimo) */}
      <group ref={diamond} position-y={2.35}>
        <mesh geometry={geometry} scale={0.62}>
          <meshPhysicalMaterial
            ref={gemMat}
            color="#d6e8ff"
            metalness={0.3}
            roughness={0.04}
            envMapIntensity={4}
            emissive="#2a62c8"
            emissiveIntensity={0.55}
            transparent
            opacity={0.78}
            side={THREE.DoubleSide}
            iridescence={1}
            iridescenceIOR={1.7}
            iridescenceThicknessMinimum={180}
            iridescenceThicknessMaximum={620}
            clearcoat={1}
          />
        </mesh>
        <mesh geometry={geometry} scale={0.4}>
          <meshBasicMaterial ref={coreMat} color={[0.25, 0.6, 2]} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        {/* zona pulsable: abre el mapa del museo */}
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            const s = stage.get();
            if (s.phase !== "site" || s.dragDist > 8 || (location.pathname !== "/museo" && location.pathname !== "/")) return;
            sound.click();
            navigator.vibrate?.(12);
            gemFx.kick = 1;
            stage.set({ mapOpen: true });
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            if (stage.get().phase !== "site" || (location.pathname !== "/museo" && location.pathname !== "/")) return;
            stage.set({ hover: "diamante" });
            document.body.style.cursor = "pointer";
            sound.hover();
          }}
          onPointerOut={() => {
            if (stage.get().hover === "diamante") stage.set({ hover: null });
            document.body.style.cursor = "";
          }}
        >
          <sphereGeometry args={[0.8, 12, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
      <Sparkles position={[0, 2.35, 0]} count={mobile ? 12 : 26} scale={[1.6, 1.6, 1.6]} size={2.2} speed={0.3} opacity={0.9} color={spark} />

      {posts.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position-y={0.48} material={m.chrome}>
            <cylinderGeometry args={[0.025, 0.03, 0.9, 10]} />
          </mesh>
          <mesh position-y={0.95} material={m.chrome}>
            <sphereGeometry args={[0.055, 12, 8]} />
          </mesh>
          <mesh position-y={0.02} material={m.chrome}>
            <cylinderGeometry args={[0.14, 0.16, 0.04, 16]} />
          </mesh>
        </group>
      ))}
      {posts.map((p, i) => (
        <Rope key={i} a={p} b={posts[(i + 1) % posts.length]} m={m} />
      ))}

      {/* haz del óculo falso: cilindro aditivo con degradado */}
      <mesh position-y={7.6}>
        <cylinderGeometry args={[1.4, 2.0, 11, 32, 1, true]} />
        <meshBasicMaterial ref={beamMat} map={m.beamTex} transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
        <planeGeometry args={[7, 7]} />
        <meshBasicMaterial map={m.poolTex} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>

      <primitive object={target} position={[0, 2.2, 0]} />
      <spotLight ref={spot} target={target} position={[0, ROOM_H + ROOM_R * 0.5 - 0.3, 0]} angle={0.3} penumbra={0.6} distance={16} decay={1.1} color="#eaf3ff" />
    </group>
  );
}

/* ---------------------------------------------------------------
   Piezas de las vitrinas: cada una cuenta su sala
---------------------------------------------------------------- */

/** I · Discografía: giradiscos con el vinilo girando y la funda con la portada. */
function Turntable({ m }: { m: Mats }) {
  const vinyl = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const cover = useTexture("/cover.webp");
  const groove = useMemo(() => grooves(), []);
  useFrame((s, dt) => {
    if (vinyl.current) vinyl.current.rotation.y -= dt * 3.2;
    if (arm.current) arm.current.rotation.y = 0.45 + Math.sin(s.clock.elapsedTime * 0.7) * 0.012;
  });
  const sleeveSide = { color: "#0d1424" };
  return (
    <group rotation-y={-0.2} scale={1.12}>
      <mesh position={[0, -0.5, 0.08]} material={m.plinthDark}>
        <boxGeometry args={[0.94, 0.1, 0.66]} />
      </mesh>
      <mesh position={[0, -0.448, 0.08]} material={m.blueLine}>
        <boxGeometry args={[0.95, 0.006, 0.67]} />
      </mesh>
      <mesh position={[-0.1, -0.42, 0.08]} material={m.chrome}>
        <cylinderGeometry args={[0.3, 0.3, 0.03, 48]} />
      </mesh>
      <group ref={vinyl} position={[-0.1, -0.397, 0.08]}>
        <mesh>
          <cylinderGeometry args={[0.285, 0.285, 0.014, 64]} />
          <meshStandardMaterial map={groove} roughness={0.2} metalness={0.6} envMapIntensity={2} />
        </mesh>
        <mesh position-y={0.0075} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.1, 40]} />
          <meshStandardMaterial map={cover} roughness={0.6} />
        </mesh>
      </group>
      <mesh position={[-0.1, -0.37, 0.08]} material={m.chrome}>
        <cylinderGeometry args={[0.008, 0.008, 0.05, 8]} />
      </mesh>
      {/* brazo */}
      <group ref={arm} position={[0.33, -0.38, -0.14]}>
        <mesh material={m.chrome}>
          <cylinderGeometry args={[0.04, 0.045, 0.07, 16]} />
        </mesh>
        <mesh position={[-0.16, 0.03, 0]} rotation-z={Math.PI / 2} material={m.chrome}>
          <cylinderGeometry args={[0.009, 0.009, 0.32, 8]} />
        </mesh>
        <mesh position={[-0.33, 0.02, 0.01]} rotation-y={0.25} material={m.steel}>
          <boxGeometry args={[0.07, 0.018, 0.034]} />
        </mesh>
        <mesh position={[0.07, 0.03, 0]} rotation-z={Math.PI / 2} material={m.steel}>
          <cylinderGeometry args={[0.022, 0.022, 0.05, 12]} />
        </mesh>
      </group>
      {/* funda apoyada detrás */}
      <mesh position={[0.02, -0.25, -0.4]} rotation-x={-0.1}>
        <boxGeometry args={[0.6, 0.6, 0.012]} />
        <meshStandardMaterial attach="material-0" {...sleeveSide} />
        <meshStandardMaterial attach="material-1" {...sleeveSide} />
        <meshStandardMaterial attach="material-2" {...sleeveSide} />
        <meshStandardMaterial attach="material-3" {...sleeveSide} />
        <meshStandardMaterial attach="material-4" map={cover} roughness={0.45} />
        <meshStandardMaterial attach="material-5" {...sleeveSide} />
      </mesh>
    </group>
  );
}

const TOUR_CITIES: [number, number][] = [
  [18.47, -66.11], [18.49, -69.93], [25.76, -80.19], [28.54, -81.38], [40.71, -74.01], [41.88, -87.63], [19.43, -99.13], [4.71, -74.07], [10.49, -66.88], [40.42, -3.7], [41.39, 2.17], [34.05, -118.24],
];

/** II · Tour: bola del mundo con las ciudades marcadas con chinchetas de luz. */
function Globe({ m }: { m: Mats }) {
  const ball = useRef<THREE.Group>(null);
  const map = useMemo(() => worldMap(TOUR_CITIES), []);
  const pins = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    return TOUR_CITIES.map(([lat, lon]) => {
      const phi = ((90 - lat) * Math.PI) / 180;
      const th = ((lon + 180) * Math.PI) / 180;
      const n = new THREE.Vector3(-Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
      return { pos: n.clone().multiplyScalar(0.385), q: new THREE.Quaternion().setFromUnitVectors(up, n) };
    });
  }, []);
  useFrame((_, dt) => {
    if (ball.current) ball.current.rotation.y += dt * 0.4;
  });
  return (
    <group scale={1.12}>
      <group rotation-z={0.41} position-y={0.0}>
        <group ref={ball} rotation-y={-1.8}>
          <mesh>
            <sphereGeometry args={[0.36, 48, 36]} />
            <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.75} roughness={0.3} metalness={0.25} />
          </mesh>
          {pins.map((p, i) => (
            <mesh key={i} position={p.pos} quaternion={p.q}>
              <coneGeometry args={[0.012, 0.05, 6]} />
              <meshBasicMaterial color={[2.5, 3, 4]} toneMapped={false} />
            </mesh>
          ))}
        </group>
        <mesh material={m.chrome}>
          <torusGeometry args={[0.42, 0.01, 8, 64]} />
        </mesh>
        <mesh material={m.chrome}>
          <cylinderGeometry args={[0.008, 0.008, 0.98, 8]} />
        </mesh>
      </group>
      <mesh position-y={-0.5} material={m.chrome}>
        <cylinderGeometry args={[0.02, 0.03, 0.12, 10]} />
      </mesh>
      <mesh position-y={-0.55} material={m.chrome}>
        <cylinderGeometry args={[0.17, 0.2, 0.04, 32]} />
      </mesh>
    </group>
  );
}

/** III · Galería: cámara de fotos clásica con una fotografía enmarcada detrás. */
function CameraPiece({ m }: { m: Mats }) {
  const ref = useRef<THREE.Group>(null);
  const cover = useTexture("/fronti/foto-1.jpg");
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.5) * 0.35;
  });
  const leather = <meshStandardMaterial color="#070b14" roughness={0.9} />;
  return (
    <group ref={ref} scale={1.1}>
      {/* foto enmarcada */}
      <group position={[0, -0.12, -0.4]}>
        <mesh material={m.chrome}>
          <boxGeometry args={[0.62, 0.74, 0.04]} />
        </mesh>
        <mesh position-z={0.022}>
          <planeGeometry args={[0.54, 0.66]} />
          <meshStandardMaterial map={cover} roughness={0.5} />
        </mesh>
      </group>
      {/* cámara */}
      <group position={[0, -0.36, 0.1]}>
        <mesh>
          <boxGeometry args={[0.64, 0.3, 0.22]} />
          <meshStandardMaterial color="#c9d6e8" metalness={1} roughness={0.22} />
        </mesh>
        <mesh position-y={-0.03}>
          <boxGeometry args={[0.65, 0.17, 0.225]} />
          {leather}
        </mesh>
        <mesh position={[0, 0.19, 0]} material={m.chrome}>
          <boxGeometry args={[0.52, 0.09, 0.2]} />
        </mesh>
        <mesh position={[-0.2, 0.26, 0.02]} material={m.steel}>
          <boxGeometry args={[0.1, 0.05, 0.08]} />
        </mesh>
        <mesh position={[0.22, 0.25, 0]} material={m.chrome}>
          <cylinderGeometry args={[0.04, 0.04, 0.04, 16]} />
        </mesh>
        {/* objetivo */}
        <group position={[0, -0.01, 0.11]} rotation-x={Math.PI / 2}>
          <mesh position-y={0.04} material={m.steel}>
            <cylinderGeometry args={[0.15, 0.15, 0.08, 32]} />
          </mesh>
          <mesh position-y={0.1} material={m.chrome}>
            <cylinderGeometry args={[0.125, 0.13, 0.06, 32]} />
          </mesh>
          <mesh position-y={0.132}>
            <cylinderGeometry args={[0.1, 0.1, 0.01, 32]} />
            <meshPhysicalMaterial color="#12356b" metalness={1} roughness={0.02} envMapIntensity={3} clearcoat={1} />
          </mesh>
          <mesh position-y={0.139} rotation-x={0}>
            <circleGeometry args={[0.04, 16]} />
            <meshBasicMaterial color={[0.6, 1.2, 2.6]} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** IV · Biografía: libreta abierta y el lápiz endiamantau encima. */
function Notebook({ m }: { m: Mats }) {
  const pencil = useRef<THREE.Group>(null);
  const gem = useMemo(makeDiamondGeometry, []);
  const left = useMemo(() => engraved([{ text: "Presión", size: 72, italic: true, font: "serif", color: "#16345f" }, { text: "Brillo", size: 72, italic: true, font: "serif", color: "#16345f" }, { text: "Corte", size: 72, italic: true, font: "serif", color: "#16345f" }], 512, 640, "#eef3fa"), []);
  const right = useMemo(() => engraved([{ text: "El Lápiz", size: 84, italic: true, font: "serif", color: "#16345f" }, { text: "ENDIAMANTAU", size: 52, spacing: 8, color: "#2a5aa8" }], 512, 640, "#eef3fa"), []);
  useFrame((s) => {
    if (pencil.current) pencil.current.position.y = -0.3 + Math.sin(s.clock.elapsedTime * 1.2) * 0.02;
  });
  return (
    <group rotation-y={-0.35} scale={1.08}>
      <mesh position-y={-0.52} material={m.plinthDark}>
        <boxGeometry args={[1.0, 0.06, 0.7]} />
      </mesh>
      {/* páginas */}
      <group position-y={-0.46}>
        <mesh position={[-0.23, 0.012, 0]} rotation-z={0.05}>
          <boxGeometry args={[0.46, 0.014, 0.62]} />
          <meshStandardMaterial attach="material-0" color="#dfe7f2" />
          <meshStandardMaterial attach="material-1" color="#dfe7f2" />
          <meshStandardMaterial attach="material-2" map={left} roughness={0.9} />
          <meshStandardMaterial attach="material-3" color="#dfe7f2" />
          <meshStandardMaterial attach="material-4" color="#dfe7f2" />
          <meshStandardMaterial attach="material-5" color="#dfe7f2" />
        </mesh>
        <mesh position={[0.23, 0.012, 0]} rotation-z={-0.05}>
          <boxGeometry args={[0.46, 0.014, 0.62]} />
          <meshStandardMaterial attach="material-0" color="#dfe7f2" />
          <meshStandardMaterial attach="material-1" color="#dfe7f2" />
          <meshStandardMaterial attach="material-2" map={right} roughness={0.9} />
          <meshStandardMaterial attach="material-3" color="#dfe7f2" />
          <meshStandardMaterial attach="material-4" color="#dfe7f2" />
          <meshStandardMaterial attach="material-5" color="#dfe7f2" />
        </mesh>
        <mesh position-y={-0.005}>
          <boxGeometry args={[0.98, 0.02, 0.66]} />
          <meshStandardMaterial color="#0f2a5c" roughness={0.5} metalness={0.3} />
        </mesh>
      </group>
      {/* el lápiz endiamantau */}
      <group ref={pencil} position={[0.02, -0.3, 0.06]} rotation={[0, 0.5, 0.18]}>
        <group rotation-z={Math.PI / 2}>
          <mesh>
            <cylinderGeometry args={[0.032, 0.032, 0.62, 6]} />
            <meshStandardMaterial color="#143a80" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position-y={0.33} material={m.chrome}>
            <cylinderGeometry args={[0.034, 0.034, 0.06, 20]} />
          </mesh>
          <mesh position-y={0.375}>
            <cylinderGeometry args={[0.03, 0.03, 0.04, 20]} />
            <meshStandardMaterial color="#cfe0f5" roughness={0.8} />
          </mesh>
          <mesh position-y={-0.36}>
            <coneGeometry args={[0.032, 0.1, 6]} />
            <meshStandardMaterial color="#dcc9a0" roughness={0.8} />
          </mesh>
          <mesh geometry={gem} position-y={-0.43} rotation-x={Math.PI} scale={0.034}>
            <meshPhysicalMaterial color="#ffffff" metalness={1} roughness={0.02} envMapIntensity={3} iridescence={1} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** V · Contacto: carta lacrada con el sello del diamante y una tarjeta asomando. */
function Letter({ m }: { m: Mats }) {
  const ref = useRef<THREE.Group>(null);
  const flap = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.4, 0.26);
    sh.lineTo(0.4, 0.26);
    sh.lineTo(0, -0.06);
    sh.closePath();
    return new THREE.ShapeGeometry(sh);
  }, []);
  const card = useMemo(() => engraved([{ text: "BOOKING", size: 70, spacing: 10, color: "#16345f" }, { text: "& PRENSA", size: 70, spacing: 10, color: "#16345f" }], 512, 320, "#f6f9fd"), []);
  const gem = useMemo(makeDiamondGeometry, []);
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.6) * 0.4;
    ref.current.position.y = Math.sin(s.clock.elapsedTime * 1.2) * 0.025;
  });
  return (
    <group ref={ref} rotation-x={-0.1} scale={1.08}>
      {/* tarjeta que asoma */}
      <mesh position={[0, 0.2, 0.0]}>
        <boxGeometry args={[0.66, 0.46, 0.012]} />
        <meshStandardMaterial attach="material-0" color="#f6f9fd" />
        <meshStandardMaterial attach="material-1" color="#f6f9fd" />
        <meshStandardMaterial attach="material-2" color="#f6f9fd" />
        <meshStandardMaterial attach="material-3" color="#f6f9fd" />
        <meshStandardMaterial attach="material-4" map={card} roughness={0.9} />
        <meshStandardMaterial attach="material-5" color="#f6f9fd" />
      </mesh>
      {/* sobre */}
      <mesh position={[0, -0.05, 0.015]}>
        <boxGeometry args={[0.84, 0.54, 0.02]} />
        <meshStandardMaterial color="#e6edf7" roughness={0.85} />
      </mesh>
      <mesh geometry={flap} position={[0, -0.05, 0.027]}>
        <meshStandardMaterial color="#d5dff0" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {/* sello de lacre */}
      <mesh position={[0, -0.11, 0.04]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.075, 0.075, 0.02, 32]} />
        <meshStandardMaterial color="#1b4fb0" roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh geometry={gem} position={[0, -0.11, 0.058]} scale={0.045} rotation-x={Math.PI / 2}>
        <meshStandardMaterial color="#dbe9ff" metalness={1} roughness={0.15} />
      </mesh>
      <mesh position={[0, -0.5, 0]} material={m.chrome}>
        <boxGeometry args={[0.5, 0.02, 0.16]} />
      </mesh>
    </group>
  );
}

/** Vitrina de la tienda: un hoodie de la colección girando dentro de la urna. */
function Merch({ m }: { m: Mats }) {
  const g = useRef<THREE.Group>(null);
  const geo = useProductGeo();
  const brand = useBrand();
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.7;
  });
  return (
    <group ref={g}>
      <group scale={0.62} position-y={-0.02}>
        <ProductMesh kind="hoodie" color="#0a0f1f" geo={geo} brand={brand} chrome={m.chrome as THREE.Material} />
      </group>
      <mesh position={[0, -0.5, 0]} material={m.chrome}>
        <cylinderGeometry args={[0.22, 0.26, 0.02, 24]} />
      </mesh>
    </group>
  );
}

/** Etiqueta dorada tipo notificación sobre la vitrina de la tienda. */
function noteTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 1024, 0);
  gr.addColorStop(0, "#f7d77a");
  gr.addColorStop(1, "#d9a93a");
  g.fillStyle = gr;
  g.beginPath();
  g.roundRect(8, 28, 1008, 200, 100);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.65)";
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = "#3a2600";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "800 58px 'Arial Black', Arial, sans-serif";
  g.fillText(SHOP_OPEN ? "¡NUEVO!" : "CERRADO POR OBRAS", 512, 92);
  g.font = "800 82px 'Arial Black', Arial, sans-serif";
  g.fillText(SHOP_OPEN ? "TIENDA OFICIAL" : "PRÓXIMAMENTE", 512, 168);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const EXHIBITS: Record<Hall["id"], (p: { m: Mats }) => React.JSX.Element> = {
  tienda: MerchPro,
  discografia: TurntablePro,
  tour: Globe,
  galeria: CameraPro,
  biografia: NotebookPro,
  contacto: LetterPro,
};

/* ---------------------------------------------------------------
   Vitrina = sala de la web
---------------------------------------------------------------- */
const ONE = new THREE.Vector3(1, 1, 1);
const BIG = new THREE.Vector3(1.1, 1.1, 1.1);

/** Largo de la cinta que cubre una repetición de la textura (en metros): fija el tamaño de las letras. */
const TAPE_REPEAT = 1.5;
const TAPE_W = 0.17;

/** Textura de la cinta de precinto: amarillo oro saturado, bordes negros y "PRÓXIMAMENTE ◆ COMING SOON ◆" en negro, con arrugas. */
function tapeTexture() {
  const W = 1024;
  const H = 128;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#ffd34f");
  bg.addColorStop(0.5, "#f2b723");
  bg.addColorStop(1, "#ffcf47");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // arrugas del plástico: franjas verticales tenues, claras y oscuras
  for (let i = 0; i < 170; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "60,30,0"},${0.025 + Math.random() * 0.06})`;
    g.fillRect(Math.random() * W, 0, 1 + Math.random() * 6, H);
  }
  // bordes negros
  g.fillStyle = "#140d00";
  g.fillRect(0, 9, W, 7);
  g.fillRect(0, H - 16, W, 7);

  const words = ["PRÓXIMAMENTE", "COMING SOON"];
  let size = 64;
  const gap = 8;
  const measure = (s: number) => {
    g.font = `800 ${s}px Georgia, 'Times New Roman', serif`;
    let total = 0;
    for (const wd of words) {
      for (const ch of wd) total += g.measureText(ch).width + gap;
      total += s * 1.9; // espacio + rombo
    }
    return total;
  };
  while (size > 30 && measure(size) > W - 24) size -= 2;
  g.font = `800 ${size}px Georgia, 'Times New Roman', serif`;
  g.fillStyle = "#140d00";
  g.textBaseline = "middle";
  let x = 14;
  const mid = H / 2 + 2;
  for (const wd of words) {
    for (const ch of wd) {
      g.fillText(ch, x, mid);
      x += g.measureText(ch).width + gap;
    }
    x += size * 0.45;
    // rombo
    const dc = x + size * 0.3;
    g.beginPath();
    g.moveTo(dc - size * 0.3, mid - size * 0.12);
    g.lineTo(dc - size * 0.15, mid - size * 0.32);
    g.lineTo(dc + size * 0.15, mid - size * 0.32);
    g.lineTo(dc + size * 0.3, mid - size * 0.12);
    g.lineTo(dc, mid + size * 0.34);
    g.closePath();
    g.fill();
    x += size * 1.45;
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

type RibbonCfg = { y0: number; y1: number; turns: number; r0: number; r1: number; dir: 1 | -1; start: number };

/** Cinta enrollada en espiral alrededor del cristal (como la que se enrolla a un cordón policial):
 *  una tira continua que da vueltas subiendo o bajando, con UV en metros para que el texto no se estire. */
function ribbonGeometry(cfg: RibbonCfg) {
  const per = 96; // vértices por vuelta (múltiplo de 8: hay un vértice justo en cada esquina del cristal)
  const n = Math.round(cfg.turns * per);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let len = 0;
  let prev: THREE.Vector3 | null = null;
  const end = { x: 0, y: 0, z: 0 };
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const th = cfg.start + cfg.dir * u * cfg.turns * Math.PI * 2;
    const half = cfg.r0 + (cfg.r1 - cfg.r0) * u;
    const sn = Math.sin(th);
    const cs = Math.cos(th);
    const rad = half / Math.max(Math.abs(sn), Math.abs(cs)); // distancia al borde del cuadrado en ese ángulo
    const x = sn * rad;
    const z = cs * rad;
    const y = cfg.y0 + (cfg.y1 - cfg.y0) * u;
    const cur = new THREE.Vector3(x, y, z);
    if (prev) len += cur.distanceTo(prev);
    prev = cur;
    pos.push(x, y - TAPE_W / 2, z, x, y + TAPE_W / 2, z);
    uv.push(len / TAPE_REPEAT, 0, len / TAPE_REPEAT, 1);
    if (i < n) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    end.x = x;
    end.y = y;
    end.z = z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return { geo, end };
}

/** Punta suelta de la cinta que cuelga y se mece un poco. */
function TapeTail({ at, mat, phase }: { at: { x: number; y: number; z: number }; mat: THREE.Material; phase: number }) {
  const ref = useRef<THREE.Group>(null);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.42, TAPE_W);
    g.translate(0.21, 0, 0);
    g.rotateZ(-Math.PI / 2); // cuelga hacia abajo desde el extremo de la cinta
    const uv = g.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (0.42 / TAPE_REPEAT));
    return g;
  }, []);
  useFrame((s) => {
    if (!ref.current) return;
    const t = s.clock.elapsedTime * 1.5 + phase;
    ref.current.rotation.z = Math.sin(t) * 0.09;
    ref.current.rotation.x = Math.sin(t * 0.7 + 1) * 0.07;
  });
  const face = Math.atan2(at.x, at.z);
  return (
    <group position={[at.x, at.y + TAPE_W / 2, at.z]} rotation-y={face}>
      <group ref={ref} position-z={0.012}>
        <mesh geometry={geo} material={mat} />
      </group>
    </group>
  );
}

/** Cintas de precinto enrolladas en cruz alrededor del cristal de la vitrina de la tienda ("cerrado por obras"). */
function ShopTape() {
  const tex = useMemo(tapeTexture, []);
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: "#ffffff", emissiveIntensity: 0.4, roughness: 0.6, metalness: 0.05, side: THREE.DoubleSide }),
    [tex],
  );
  const ribbons = useMemo(
    () => [
      ribbonGeometry({ y0: 1.2, y1: 2.0, turns: 1.25, r0: 0.592, r1: 0.6, dir: 1, start: Math.PI / 4 }),
      ribbonGeometry({ y0: 2.02, y1: 1.22, turns: 1.25, r0: 0.622, r1: 0.63, dir: -1, start: (3 * Math.PI) / 4 }),
    ],
    [],
  );
  return (
    <group>
      {ribbons.map((r, i) => (
        <group key={i}>
          <mesh geometry={r.geo} material={mat} />
          <TapeTail at={r.end} mat={mat} phase={i * 2.1} />
        </group>
      ))}
    </group>
  );
}

function Vitrine({ hall, idx, m, mobile }: { hall: Hall; idx: number; m: Mats; mobile: boolean }) {
  const router = useRouter();
  const light = useRef<THREE.PointLight>(null);
  const piece = useRef<THREE.Group>(null);
  const plate = useRef<THREE.MeshStandardMaterial>(null);
  const Exhibit = EXHIBITS[hall.id];
  const main = hall.id === "tienda";
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const note = useRef<THREE.Group>(null);
  const dot = useRef<THREE.Mesh>(null);
  const tagTex = useMemo(() => (main ? noteTexture() : null), [main]);
  const gold = useMemo(() => (main ? new THREE.MeshStandardMaterial({ color: "#e9bd4f", metalness: 1, roughness: 0.2, emissive: "#a86a00", emissiveIntensity: 0.5 }) : null), [main]);
  const frame = (main && gold ? gold : m.chrome) as THREE.Material;
  const plateTex = useMemo(
    () =>
      engraved(
        [
          { text: `SALA ${hall.n}`, size: 44, spacing: 16, color: main ? "#ffd166" : "#7fb8ff" },
          { text: hall.title.toUpperCase(), size: 104, spacing: 8, color: main ? "#fff3d1" : "#f1f7ff" },
          { text: hall.sub, size: 62, italic: true, font: "serif", color: main ? "#f0cf8a" : "#a9c4e8" },
        ],
        1280,
        540,
        "#050a14",
        true,
      ),
    [hall, main],
  );

  useFrame(() => {
    const hov = stage.get().hover === hall.id;
    const t = performance.now() / 1000;
    if (light.current) light.current.intensity = (main ? 26 : 14) * L.vit[idx] * (hov ? 1.5 : 1);
    if (plate.current) plate.current.emissiveIntensity = (main ? 0.8 + Math.sin(t * 2.2) * 0.25 : hov ? 0.9 : 0.35) * L.vit[idx];
    if (ring.current) ring.current.opacity = (0.55 + Math.sin(t * 2.2) * 0.25) * L.vit[idx];
    if (note.current) note.current.position.y = 2.72 + Math.sin(t * 1.8) * 0.05;
    if (dot.current) dot.current.scale.setScalar(1 + Math.max(0, Math.sin(t * 4)) * 0.35);
    piece.current?.scale.lerp(hov ? BIG : ONE, 0.12);
  });

  const go = (e?: { stopPropagation: () => void }) => {
    e?.stopPropagation();
    const s = stage.get();
    if (s.phase !== "site" || s.dragDist > 8) return;
    if (diveFx.active) return;
    // tienda en "Próximamente": se ve la vitrina de cerca y un panel deja elegir si entrar
    if (hall.id === "tienda" && !SHOP_OPEN) return openShopPeek(hall.angle);
    sound.click();
    navigator.vibrate?.(8);
    // meterse dentro de la vitrina: la cámara se lanza hacia el cristal y un destello cubre la pantalla; después se abre la sala
    const vx = Math.sin(hall.angle) * VITRINE_R;
    const vz = Math.cos(hall.angle) * VITRINE_R;
    Object.assign(diveFx, { active: true, rev: false, hold: false, fov: 16, t0: performance.now(), px: vx - Math.sin(hall.angle) * 0.55, py: 1.72, pz: vz - Math.cos(hall.angle) * 0.55, lx: vx, ly: 1.66, lz: vz });
    stage.set({ dive: true });
    setTimeout(() => router.push(hall.href), 820);
    setTimeout(() => stage.set({ dive: false }), 1500);
  };
  hallGo[hall.id] = go;

  return (
    <group
      position={[Math.sin(hall.angle) * VITRINE_R, 0, Math.cos(hall.angle) * VITRINE_R]}
      rotation-y={hall.angle + Math.PI}
      onClick={go}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (stage.get().phase !== "site") return;
        stage.set({ hover: hall.id });
        document.body.style.cursor = "pointer";
        sound.hover();
      }}
      onPointerOut={() => {
        if (stage.get().hover === hall.id) stage.set({ hover: null });
        document.body.style.cursor = "";
      }}
    >
      {main && (
        <>
          <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
            <ringGeometry args={[0.95, 1.12, 64]} />
            <meshBasicMaterial ref={ring} color={[2.4, 1.6, 0.3]} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
            <circleGeometry args={[1.25, 48]} />
            <meshBasicMaterial color={[0.9, 0.55, 0.05]} transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          {tagTex && (
            <group ref={note} position={[0, 2.72, 0]}>
              <mesh>
                <planeGeometry args={[1.5, 0.375]} />
                <meshBasicMaterial map={tagTex} transparent toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
              </mesh>
              <mesh ref={dot} position={[0.7, 0.17, 0.01]}>
                <circleGeometry args={[0.07, 20]} />
                <meshBasicMaterial color={[2.2, 0.15, 0.2]} toneMapped={false} depthWrite={false} />
              </mesh>
            </group>
          )}
        </>
      )}
      <mesh position-y={0.55} material={m.plinth}>
        <boxGeometry args={[1.25, 1.1, 1.25]} />
      </mesh>
      <mesh position-y={1.08} material={(main && gold ? gold : m.blueLine) as THREE.Material}>
        <boxGeometry args={[1.27, 0.015, 1.27]} />
      </mesh>
      <mesh position-y={0.05} material={m.steel}>
        <boxGeometry args={[1.32, 0.1, 1.32]} />
      </mesh>
      {/* placa grabada con el nombre de la sala */}
      <mesh position={[0, 0.58, 0.628]} material={frame}>
        <boxGeometry args={[1.02, 0.45, 0.01]} />
      </mesh>
      <mesh position={[0, 0.58, 0.636]}>
        <planeGeometry args={[0.98, 0.41]} />
        <meshStandardMaterial ref={plate} map={plateTex} emissiveMap={plateTex} emissive="#ffffff" emissiveIntensity={0.35} roughness={0.5} metalness={0.2} />
      </mesh>

      <mesh position-y={1.66} material={m.glass}>
        <boxGeometry args={[1.12, 1.16, 1.12]} />
      </mesh>
      {[
        [-0.56, -0.56],
        [0.56, -0.56],
        [-0.56, 0.56],
        [0.56, 0.56],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.66, z]} material={frame}>
          <boxGeometry args={[0.016, 1.16, 0.016]} />
        </mesh>
      ))}
      <mesh position-y={2.25} material={frame}>
        <boxGeometry args={[1.16, 0.025, 1.16]} />
      </mesh>

      <group ref={piece} position-y={1.66}>
        <Exhibit m={m} />
      </group>
      {main && !SHOP_OPEN && <ShopTape />}

      {!mobile && <pointLight ref={light} position={[0, 2.5, 1.5]} color={main ? "#ffd58a" : "#eef5ff"} distance={6} decay={2} />}
    </group>
  );
}

/* ---------------------------------------------------------------
   Lienzo
---------------------------------------------------------------- */
/** Oculta (y deja de dibujar) una parte de la escena cuando no se ve: menos llamadas de dibujo = más fluidez. */
function Gate({ show, children }: { show: () => boolean; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const v = show();
    if (ref.current && ref.current.visible !== v) ref.current.visible = v;
  });
  return <group ref={ref}>{children}</group>;
}

/** Precompila todos los shaders (también los del interior, que empieza oculto) y avisa a la pantalla de carga. */
function Ready() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let alive = true;
    (async () => {
      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
      });
      try {
        await gl.compileAsync(scene, camera);
      } catch {
        /* si el navegador no soporta compilación asíncrona, se compila al vuelo como siempre */
      }
      hidden.forEach((o) => (o.visible = false));
      // dos fotogramas para que ya haya pintado algo antes de soltar la intro
      requestAnimationFrame(() => requestAnimationFrame(() => alive && stage.set({ worldReady: true })));
    })();
    return () => {
      alive = false;
    };
  }, [gl, scene, camera]);
  return null;
}

function Museum() {
  const size = useThree((s) => s.size);
  const mobile = size.width < 768;
  const m = useMaterials(mobile);
  return (
    <>
      <Director mobile={mobile} />
      <Rig />
      <Lights />
      <Gate show={() => L.interior}>
        <Room m={m} />
        <CenterPiece m={m} mobile={mobile} />
      </Gate>
      <Suspense fallback={null}>
        <Exterior m={m} mobile={mobile} />
        <Gate show={() => L.interior}>
          {HALLS.map((h, i) => (
            <Vitrine key={h.id} hall={h} idx={i} m={m} mobile={mobile} />
          ))}
        </Gate>
        <Ready />
      </Suspense>
    </>
  );
}

export default function World() {
  const path = usePathname();
  const covered = useStage((s) => s.covered);
  const last = useRef<{ x: number; y: number } | null>(null);
  const mobile = typeof window !== "undefined" && window.innerWidth < 768;
  const maxDpr = mobile ? 1.5 : 1.75;
  const [dpr, setDpr] = useState(mobile ? 1.25 : 1.5);
  const home = path === "/museo" || path === "/";
  const plaza = false;

  // móvil: inclinar el teléfono mira alrededor en el lobby (Android; iOS pide permiso)
  useEffect(() => {
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      stage.mutate({ tiltX: THREE.MathUtils.clamp(-e.gamma / 90, -0.35, 0.35), tiltY: THREE.MathUtils.clamp((45 - e.beta) / 180, -0.15, 0.15) });
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, []);

  const down = (e: React.PointerEvent) => {
    last.current = { x: e.clientX, y: e.clientY };
    stage.mutate({ dragging: true, dragDist: 0 });
  };
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "touch") stage.mutate({ px: (e.clientX / window.innerWidth) * 2 - 1, py: (e.clientY / window.innerHeight) * 2 - 1 });
    if (!last.current) return;
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    last.current = { x: e.clientX, y: e.clientY };
    const s = stage.get();
    stage.mutate({ dragDist: s.dragDist + Math.abs(dx) + Math.abs(dy) });
    if (plaza && s.phase === "site") {
      const k = window.innerWidth < 768 ? 1.5 : 0.55;
      stage.mutate({ plazaF: THREE.MathUtils.clamp(s.plazaF - (dx / window.innerWidth) * k, 0, 1) });
    }
    if (home && s.phase === "site") {
      const sens = e.pointerType === "touch" ? 0.006 : 0.0042;
      stage.mutate({ yaw: s.yaw + dx * sens, pitch: THREE.MathUtils.clamp(s.pitch + dy * sens * 0.6, -0.35, 0.45) });
    }
  };
  const up = () => {
    last.current = null;
    stage.mutate({ dragging: false, lastDrag: performance.now() });
  };

  return (
    <div
      className="fixed inset-0 z-0 h-dvh w-full touch-none"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={up}
      onWheel={(e) => {
        if (home && stage.get().phase === "site") stage.mutate({ yaw: stage.get().yaw + e.deltaY * 0.0012, lastDrag: performance.now() });
        if (plaza && stage.get().phase === "site") stage.mutate({ plazaF: THREE.MathUtils.clamp(stage.get().plazaF + e.deltaY * 0.0006, 0, 1) });
      }}
    >
      <Canvas
        frameloop={covered ? "never" : "always"}
        dpr={dpr}
        camera={{ position: [1.4, 1.35, FACADE_Z + 17], fov: 50, near: 0.05, far: 140 }}
        gl={{ antialias: !mobile, powerPreference: "high-performance", stencil: false }}
      >
        {/* calidad adaptativa: si baja el rendimiento, baja la resolución de render */}
        <PerformanceMonitor onChange={({ factor }) => setDpr(THREE.MathUtils.clamp(0.75 + factor * 1.0, 0.75, maxDpr))} />
        <color attach="background" args={["#02040a"]} />
        <fog attach="fog" args={["#02040a", 18, 70]} />
        <Environment resolution={128} frames={1}>
          <Lightformer form="ring" intensity={2} position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={3} color="#eef6ff" />
          <Lightformer form="rect" intensity={1.1} position={[0, 3, -10]} scale={[14, 4, 1]} color="#a9cdff" />
          <Lightformer form="rect" intensity={1.1} position={[0, 3, 10]} rotation-y={Math.PI} scale={[14, 4, 1]} color="#dbe9ff" />
          <Lightformer form="rect" intensity={0.8} position={[10, 3, 0]} rotation-y={-Math.PI / 2} scale={[14, 4, 1]} color="#6fa8ff" />
          <Lightformer form="rect" intensity={0.8} position={[-10, 3, 0]} rotation-y={Math.PI / 2} scale={[14, 4, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={3} position={[4, 6, 4]} rotation={[-0.9, 0.6, 0]} scale={[2, 6, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={3} position={[-5, 5, -3]} rotation={[-0.7, -0.8, 0]} scale={[2, 6, 1]} color="#bcd8ff" />
          <Lightformer form="rect" intensity={2} position={[0, 1, 8]} rotation={[0, Math.PI, 0]} scale={[5, 1.2, 1]} color="#ffffff" />
        </Environment>
        <Museum />
      </Canvas>
    </div>
  );
}
