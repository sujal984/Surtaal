import { useId, useRef, useEffect } from "react";
function Cord({ on, delay, tag }: { on: boolean; delay: number; tag: string }) {
  const group = useRef<SVGGElement>(null);
  useEffect(() => {
    const el = group.current;
    if (
      !el ||
      !on ||
      el.closest("[data-still=true]") ||
      matchMedia("(prefers-reduced-motion:reduce)").matches
    )
      return;
    const paths = el.querySelectorAll("path"),
      bead = el.querySelector("circle")!;
    let frame = 0;
    const start = performance.now() + delay;
    function move() {
      const age = performance.now() - start;
      const t = Math.min(1, Math.max(0, (age - 24) / 211));
      const swing = age < 0 ? 0 : Math.cos((t * Math.PI) / 2) ** 2;
      const x = 601 + swing * 333,
        y = 447 - 191 * swing + 63 * Math.sin(swing * Math.PI);
      const shape =
        "M586 311Q" +
        (594 + swing * 241) +
        " " +
        (390 - 36 * swing) +
        " " +
        x +
        " " +
        y;
      paths.forEach((path) => path.setAttribute("d", shape));
      bead.setAttribute("cx", String(x));
      bead.setAttribute("cy", String(y));
      if (age < 240) frame = requestAnimationFrame(move);
    }
    move();
    return () => cancelAnimationFrame(frame);
  }, [on, delay]);
  return (
    <g ref={group}>
      <path
        d="M586 311Q594 390 601 447"
        stroke="#8c1913"
        strokeWidth={9}
        fill="none"
      />
      <path
        d="M586 311Q594 390 601 447"
        stroke="#ee4b22"
        strokeWidth={4}
        strokeDasharray="5 3"
        fill="none"
      />
      <circle cx={601} cy={447} r={26} fill={"url(#" + tag + "bead)"} />
    </g>
  );
}
export function Damru({ strike, action,delay }: { strike: number; action: number;delay:number }) {
  const tag = useId().replaceAll(":", "");
  return (
    <g>
      <defs>
        <clipPath id={tag}>
          <path d="M0 0H1000V460H639V405H596V321H405V405H360V460H0Z" />
        </clipPath>
        <radialGradient id={tag + "bead"} cx=".3" cy=".2" r=".8">
          <stop stopColor="#edb575" />
          <stop offset=".48" stopColor="#943608" />
          <stop offset="1" stopColor="#351506" />
        </radialGradient>
      </defs>
      <g key={strike} className={strike ? "twist" : ""}>
        <image
          href="/damru.png"
          width="1000"
          height="500"
          clipPath={"url(#" + tag + ")"}
        />
        {[-1, 1].map((d) => {
          const on = !!strike && (action === 1 || action === d + 1);
          return (
            <g key={d} transform={d < 0 ? "translate(1000 0) scale(-1 1)" : ""}>
              <Cord tag={tag} on={on} delay={action === 1 && d > 0 ? delay : 0} />
              {on && (
                <circle
                  className="beadContact"
                  style={{
                    animationDelay: action === 1 && d > 0 ? delay+"ms" : "0ms",
                  }}
                  cx={927}
                  cy={269}
                  r={20}
                  stroke="#fff4bf"
                  strokeWidth={6}
                  fill="none"
                />
              )}
            </g>
          );
        })}
      </g>
    </g>
  );
}
