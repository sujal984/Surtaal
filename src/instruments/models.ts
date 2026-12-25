import * as T from "three";
import type { Spec } from "./registry";
const mahogany = 0x93431f,
  dark = 0x35221e,
  gold = 0xcf8d37,
  ivory = 0xffe7bb,
  ink = 0x1b1719,
  teal = 0x08615e;
export function model(s: Spec) {
  const body = new T.Group(),
    { id, zones, kind } = s;
  const targets: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  const cords: {
    pivot: T.Vector3;
    bead: T.Mesh;
    rope: T.Mesh;
    tip: T.Mesh;
    side: number;
  }[] = [];
  function mesh(
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    i = -1,
  ) {
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color: c,
        metalness: c === gold || c === 0xc2b7a4 ? 0.55 : 0.06,
        roughness: 0.46,
      }),
    );
    m.position.set(x, y, z);
    body.add(m);
    if (i >= 0) {
      m.userData.index = i;
      m.name = s.zones[i].name;
      targets.push(m);
    }
    return m;
  }
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    i = -1,
  ) => mesh(new T.BoxGeometry(w, h, d), c, x, y, z, i);
  function cylinder(
    x: number,
    y: number,
    z: number,
    r: number,
    r2: number,
    h: number,
    c: number,
    i = -1,
  ) {
    const m = mesh(new T.CylinderGeometry(r, r2, h, 64), c, x, y, z, i);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function ring(
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    c: number,
    i = -1,
  ) {
    return mesh(new T.TorusGeometry(r, t, 10, 64), c, x, y, z, i);
  }
  function link(m: T.Mesh, a: T.Vector3, b: T.Vector3) {
    m.position.lerpVectors(a, b, 0.5);
    m.scale.y = a.distanceTo(b);
    m.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
  }
  function rod(a: T.Vector3, b: T.Vector3, r: number, c: number, i = -1) {
    const m = mesh(new T.CylinderGeometry(r, r, 1, 10), c, 0, 0, 0, i);
    link(m, a, b);
    return m;
  }
  const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  function drum(
    x: number,
    y: number,
    r: number,
    base: number,
    rim: number,
    metal = false,
  ) {
    const height = id === "kit" ? 65 : 210;
    const bottom = r * (metal ? 0.81 : 0.74),
      top = height / 2;
    cylinder(x, y, 0, r, bottom, height, metal ? 0xc2b7a4 : mahogany);
    ring(x, y, -top, bottom, 14, teal);
    ring(x, y, -top + 12, bottom, 4, gold);
    for (let j = 0; j < 22; j++) {
      const a = (j * Math.PI) / 11,
        dx = Math.cos(a),
        dy = Math.sin(a);
      rod(
        vec(x + dx * r, y + dy * r, top),
        vec(x + dx * bottom, y + dy * bottom, -top),
        4.3,
        ivory,
      );
      if (!metal && j % 2 === 0)
        rod(
          vec(x + dx * r - 12 * dy, y + dy * r + 12 * dx, 0),
          vec(x + dx * r + 12 * dy, y + dy * r - 12 * dx, 0),
          12,
          mahogany,
        );
    }
    cylinder(x, y, top, r, r, 12, ivory, rim);
    cylinder(x, y, top + 7, r * 0.8, r * 0.8, 3, 0xf4d197, base);
    ring(x, y, top + 5, r * 0.98, 8, 0xd5a065, rim);
    ring(x, y, top + 8, r * 0.8, 2, gold, rim);
    if (id === "tabla") {
      const center = metal ? x + r * 0.34 : x;
      cylinder(center, y, top + 10, r * 0.39, r * 0.39, 4, ink, metal ? 0 : 8);
      for (let j = 1; j < 6; j++)
        ring(center, y, top + 12, r * 0.06 * j, 0.6, 0x45342c, metal ? 0 : 8);
    }
  }
  if (id === "tabla") {
    drum(-192, 0, 177, 0, 1, true);
    drum(193, 0, 147, 7, 6);
  } else if (id === "damru") {
    for (const d of [-1, 1]) {
      const i = d + 1;
      const shell = mesh(
        new T.CylinderGeometry(150, 55, 270, 64),
        mahogany,
        d * 135,
        0,
        0,
        i,
      );
      shell.rotation.z = (-d * Math.PI) / 2;
      for (const [x, r, w, c] of [
        [266, 156, 18, ivory],
        [250, 149, 7, gold],
        [36, 76, 12, gold],
      ]) {
        mesh(
          new T.CylinderGeometry(r, r, w, 64),
          c,
          d * x,
          0,
          0,
          i,
        ).rotation.z = Math.PI / 2;
      }
      for (let j = 0; j < 16; j++) {
        const a = (j * Math.PI) / 8,
          b = a + ((j % 2 ? 1 : -1) * Math.PI) / 16;
        rod(
          vec(d * 35, Math.cos(b) * 75, Math.sin(b) * 75),
          vec(d * 257, Math.cos(a) * 154, Math.sin(a) * 154),
          3,
          ivory,
          i,
        );
      }
      const pivot = vec(0, -56, d * 55),
        bead = mesh(new T.SphereGeometry(17, 24, 16), 0x842910, 0, 0, 0, i);
      cords.push({
        pivot,
        bead,
        side: d,
        tip: rod(pivot, vec(0, -150, d * 160), 3.5, 0xb7230f, 1),
        rope: rod(pivot, vec(0, -150, d * 160), 3.5, 0xb7230f, 1),
      });
    }
    mesh(new T.CylinderGeometry(76, 76, 65, 64), teal, 0, 0, 0, 1).rotation.z =
      Math.PI / 2;
    for (let i = -2; i <= 2; i++)
      ring(i * 12, 0, 0, 76, 2, gold, 1).rotation.y = Math.PI / 2;
  } else if (["bongos","dholak","mridangam","congas","dhol"].includes(id)) {
    box(0, 0, 0, 215, 70, 89, mahogany, id === "dholak" ? 4 : -1);
    drum(-184, 0, 159, 0, 1);
    drum(184, 0, 136, 2, 3);
  } else if (id === "kit") {
    for (const i of [0, 1, 3, 4, 5, 6, 7, 8]) {
      const z = zones[i],
        x = z.x - 500,
        y = 250 - z.y;
      if (i < 5) drum(x, y, z.h, i, i === 1 ? 2 : i);
      else {
        cylinder(x, y, 60, 25, z.w, 26, gold, i);
        cylinder(x, y, 76, 13, 26, 16, 0xeab45f, i);
        cylinder(x, y, 0, 5, 5, 120, ink);
      }
    }
  } else if (id==="shaker"||id==="tambourine"){
zones.forEach(({x},i)=>{cylinder(x-500,0,0,118,108,95,id==="shaker"?mahogany:ivory,i);ring(x-500,0,48,117,9,gold,i);ring(x-500,0,-48,109,9,gold,i);for(let j=0;j<12;j++)cylinder(x-500+90*Math.cos(j*Math.PI/6),90*Math.sin(j*Math.PI/6),48,17,15,8,gold,i)})
} else if (id === "manjira") {
    box(0, 0, -36, 398, 24, 30, mahogany, 2);
    for (const i of [0, 1]) {
      const x = i ? 190 : -190;
      cylinder(x, 0, 0, 153, 151, 10, gold, i);
      cylinder(x, 0, 24, 34, 82, 42, gold, i);
      for (let j = 1; j < 6; j++) ring(x, 0, 5, 82 + j * 11, 1.8, 0xffcb68, i);
    }
  } else if (id === "cajon") {
    box(0, 0, 0, 400, 440, 280, dark);
    zones.forEach(({ x, y, w, h }, i) =>
      box(x - 500, 250 - y, 141 + i * 2, w, h, 5, i === 3 ? gold : mahogany, i),
    );
    for (let j = 0; j < 7; j++)
      for (const d of [-1, 1])
        cylinder(d * 182, 202 - j * 67, 151, 5, 5, 4, gold);
  } else if (kind === "keys" || kind === "bars") {
    box(0, 0, -44, 900, 360, 72, id === "piano" ? ink : mahogany);
    if (id === "harmonium")
      for (let i = 0; i < 6; i++)
        box(0, -180 - i * 9, -28, 860, 9, 60, i % 2 ? teal : gold);
    zones.forEach(({ x, y, w, h, name }, i) => {
      const black = name.includes("♯");
      box(
        x - 500,
        250 - y,
        black ? 33 : 0,
        w - 2,
        h,
        black ? 60 : 33,
        kind === "bars"
          ? id === "marimba"
            ? mahogany
            : gold
          : black
            ? ink
            : ivory,
        i,
      );
      if (kind === "bars")
        for (const d of [-1, 1])
          cylinder(x - 500, d * h * 0.35, 17, 5, 5, 4, dark, i);
    });
  } else if (s.family==="Wind") {
    mesh(
      new T.CylinderGeometry(59, 59, 860, 56),
      0xd49344,
      0,
      0,
      0,
    ).rotation.z = Math.PI / 2;
    for (const x of [-406, -382, 377, 402])
      ring(x, 0, 0, 60, 7, teal).rotation.y = Math.PI / 2;
    zones.forEach(({ x }, i) => {
      const m = mesh(
        new T.CylinderGeometry(60, 60, 50, 48),
        i % 2 ? 0xffce7a : 0xf1b356,
        x - 500,
        0,
        0,
        i,
      );
      m.rotation.z = Math.PI / 2;
      cylinder(x - 500, 0, 60, 10, 10, 2, dark, i);
    });
  } else {
    const guitar = kind === "frets",
      color = id === "bass" ? teal : mahogany;
    cylinder(-286, 0, -25, 173, 170, 87, color);
    if (id !== "sitar") cylinder(-119, 0, -25, 140, 137, 86, color);
    if (guitar) {
      cylinder(-264, 0, 22, 79, 79, 5, ink);
      ring(-264, 0, 25, 84, 4, gold);
    }
    box(142, 0, -7, 606, guitar ? 250 : 158, 57, dark);
    box(432, 0, -10, 94, 185, 44, color);
    if (guitar)
      for (let i = 0; i < 7; i++) box(-175 + 99 * i, 0, 23, 4, 250, 7, ivory);
    zones.forEach(({ x, y, w, h }, i) => {
      if (!guitar && i < 13)
        box(x - 500, 250 - y, 27, w - 2, h, 12, i % 2 ? dark : 0x623724, i);
      else {
        box(x - 500, 250 - y, 42, w, 5, 5, gold, i);
        const target = box(x - 500, 250 - y, 44, w, h, 6, gold, i);
        target.material.transparent = true;
        target.material.opacity = 0.035;
      }
    });
    if (!guitar)
      for (let j = 0; j < (id === "violin" ? 4 : 1); j++)
        box(0, 45 - j * 30, 38, 832, 4, 4, gold);
  }
  return {
    body,
    targets,
    shake: (ms: number, action: number, delay=100) => {
      for (const { pivot, side, bead, rope, tip } of cords) {
        const age = ms - (side > 0 && action === 1 ? delay : 0);
        const amount =
          age < 0 || age > 260 || (action !== 1 && action !== side + 1)
            ? 0
            : Math.cos(((age / 260) * Math.PI) / 2) ** 2;
        const swing = (1 - amount) * 1.28;
        const x = side * 268 * Math.cos(swing);
        const rim = vec(
          x,
          -121 - 148 * Math.sin(swing),
          side * (118 + 22 * Math.sin(swing)),
        );
        const turn = Math.min(1, (1 - amount) * 5);
        const end = vec(
          x + side * (24 + 35 * turn),
          rim.y + 32 - 80 * turn,
          rim.z - side * 29 + side * 37 * turn,
        );
        bead.position.copy(end);
        link(rope, pivot, rim);
        link(tip, rim, end);
      }
      if (cords.length)
        body.rotation.x =
          ms < 360
            ? 0.36 * Math.cos(ms * 0.0314) * Math.max(0, 1 - ms / 360)
            : 0;
    },
  };
}
