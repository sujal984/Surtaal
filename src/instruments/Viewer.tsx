import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { model } from "./models";
import { components, type Spec, type Point } from "./registry";
type Events = {
  s: Spec;
  active: number[];
  guide?: number;
  still: boolean;
  mirror: boolean;
  strike: number;impactDelay:number;
  onPlay: (key: string, i: number, pt?: Point) => void;
  onBend: (key: string, amount: number) => void;
  onEnd: (key: string) => void;
  onExit: () => void;
};
export default function Viewer(props: Events) {
  const canvas = useRef<HTMLCanvasElement>(null),
    current = useRef(props),
    refresh = useRef<(reset?: boolean) => void>(() => {}),
    [failed, fail] = useState(false);
  const { s } = props;
  useEffect(() => {
    current.current = props;
    refresh.current();
  }, [props]);
  useEffect(() => {
    const el = canvas.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        canvas: el,
        alpha: true,
        antialias: true,
      });
    } catch {
      fail(true);
      return;
    }
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-500, 500, 250, -250, 1, 5000),
      pivot = new T.Group();
    const { body, targets, shake } = model(s);
    shake(1000, -1);
    pivot.add(body);
    scene.add(pivot);
    const light = new T.DirectionalLight(0xfff4e3, 2.4);
    light.position.set(-3, 5, 6);
    const side = new T.DirectionalLight(0xffdeae, 1.45);
    side.position.set(3, 2, -4);
    scene.add(light, side, new T.HemisphereLight(0xfffaff, 0xcbbcae, 1.65));
    camera.position.z = 1800;
    const ray = new T.Raycaster();
    let frame = 0,
      last = 0,
      action = -1,
      start = -1000,
      yaw = 0,
      pitch = 0;
    function render(reset = false) {
      if (reset) {
        yaw = s.id === "damru" ? -0.32 : -0.14;
        pitch = -0.37;
      }
      const p = current.current;
      if (p.strike && p.strike !== last) {
        last = p.strike;
        action = p.active.at(-1) ?? -1;
        start = performance.now();
      }
      const age = p.still || !p.strike ? 1000 : performance.now() - start;
      shake(age, action,p.impactDelay);
      pivot.rotation.set(pitch, yaw, 0, "YXZ");
      const highlighted =
        p.guide === undefined ? [] : components(s.id, p.guide);
      for (const t of targets) {
        const i = t.userData.index;
        t.material.emissive.setHex(
          p.active.includes(i)
            ? 0x168673
            : highlighted.includes(i)
              ? 0xb57420
              : 0,
        );
      }
      const bounds = new T.Box3().setFromObject(pivot),
        size = bounds.getSize(new T.Vector3()),
        center = bounds.getCenter(new T.Vector3());
      const aspect = el.clientWidth / Math.max(1, el.clientHeight);
      const half =
        s.id === "damru"
          ? Math.max(310, 430 / aspect)
          : Math.max(size.y / 2, size.x / (2 * aspect)) * 1.09;
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.top = half;
      camera.bottom = -half;
      camera.position.x = s.id === "damru" ? 0 : center.x;
      camera.position.y = s.id === "damru" ? -94 : center.y;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      cancelAnimationFrame(frame);
      if (age < 370 && s.id === "damru")
        frame = requestAnimationFrame(() => render());
    }
    refresh.current = render;
    const resize = new ResizeObserver(() => {
      if (el.clientWidth && el.clientHeight) {
        renderer.setPixelRatio(Math.min(2, devicePixelRatio));
        renderer.setSize(el.clientWidth, el.clientHeight, false);
        render();
      }
    });
    resize.observe(el);
    render(true);
    const contacts = new Map<
      number,
      { x: number; y: number; i: number; start: number; fret: number }
    >();
    let point: Point | undefined;
    function target(e: PointerEvent) {
      const r = el.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          (((e.clientX - r.left) / r.width) * 2 - 1) *
            (current.current.mirror ? -1 : 1),
          1 - (2 * (e.clientY - r.top)) / r.height,
        ),
        camera,
      );
      const hit = ray.intersectObjects(body.children, false)[0];
      const i = hit?.object.userData.index ?? -1;
      point = undefined;
      if (i >= 0 && s.kind === "frets") {
        const local = body.worldToLocal(hit.point);
        point = [Math.max(80, Math.min(920, local.x + 500)), s.zones[i].y];
      }
      return i;
    }
    function down(e: PointerEvent) {
      if (e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      const i = target(e);
      contacts.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        i,
        start: e.clientX,
        fret: point ? Math.floor((point[0] - 325) / 99) : -1,
      });
      if (i >= 0) current.current.onPlay("mesh" + e.pointerId, i, point);
    }
    function move(e: PointerEvent) {
      const item = contacts.get(e.pointerId);
      if (!item) return;
      if (item.i < 0) {
        yaw += (e.clientX - item.x) * 0.014;
        pitch = Math.max(
          -1.52,
          Math.min(1.52, pitch + (e.clientY - item.y) * 0.014),
        );
        render();
      } else if (
        (s.id === "tabla" && item.i === 0) ||
        (s.id === "sitar" && item.i < 13)
      ) {
        current.current.onBend(
          "mesh" + e.pointerId,
          (e.clientX - item.start) / 90,
        );
      } else if (s.kind !== "drum" || s.id === "damru") {
        const i = target(e);
        const fret = point ? Math.floor((point[0] - 325) / 99) : -1;
        if (
          i >= 0 &&
          (i !== item.i || (s.id === "bass" && fret !== item.fret))
        ) {
          const key = "mesh" + e.pointerId;
          current.current.onEnd(key);
          if ((s.kind === "frets" || s.kind === "bars") && item.i !== i) {
            const dir = Math.sign(i - item.i);
            for (let j = item.i + dir; j !== i; j += dir) {
              current.current.onPlay(
                key,
                j,
                point ? [point[0], s.zones[j].y] : undefined,
              );
              current.current.onEnd(key);
            }
          }
          current.current.onPlay(key, i, point);
          item.i = i;
          item.fret = fret;
        }
      }
      item.x = e.clientX;
      item.y = e.clientY;
    }
    function end(e: PointerEvent) {
      if (contacts.delete(e.pointerId))
        current.current.onEnd("mesh" + e.pointerId);
    }
    function clear() {
      contacts.clear();
      start = -1000;
      render();
    }
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("lostpointercapture", end);
    window.addEventListener("halt", clear);
    return () => {
      refresh.current = () => {};
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("halt", clear);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("lostpointercapture", end);
      body.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [s]);
  return (
    <div className="three-view">
      <canvas
        aria-label={s.name + " 3D"}
        style={{ transform: props.mirror ? "scaleX(-1)" : undefined }}
        ref={canvas}
      />
      {failed ? (
        <button onClick={props.onExit}>3D unavailable · Return to play</button>
      ) : (
        <div>
          Drag outside the playing areas to rotate{" "}
          <button onClick={() => refresh.current(true)}>Reset view</button>
        </div>
      )}
    </div>
  );
}
