import { Damru } from "./Damru";
import { useId } from "react";
import { type Zone, type Spec } from "./registry";
export function Shape({
  z,
  ...props
}: { z: Zone } & Omit<React.SVGProps<SVGElement>, "z">) {
  return z.round ? (
    <ellipse
      cx={z.x}
      cy={z.y}
      rx={z.w}
      ry={z.h}
      {...(props as React.SVGProps<SVGEllipseElement>)}
    />
  ) : (
    <rect
      x={z.x - z.w / 2}
      y={z.y - z.h / 2}
      width={z.w}
      height={z.h}
      rx={6}
      {...(props as React.SVGProps<SVGRectElement>)}
    />
  );
}
export function Art({
  s,
  active = [],
  areas = false,
  frets = [],
  offset = 0,
  air = 1,
  strike = 0, impactDelay=100,
}: {
  s: Spec;
  active?: number[];
  areas?: boolean;
  frets?: number[];
  offset?: number;
  air?: number;
  strike?: number;impactDelay?:number;
}) {
  const uid = useId().replaceAll(":", ""),
    wood = "url(#" + uid + "w)",
    gold = "url(#" + uid + "g)",
    skin = "url(#" + uid + "s)";
  const { id, kind, zones } = s;
  const lines = (n: number) => Array.from({ length: n }, (_, i) => i);
  const paint = (i: number, fill: string) =>
    active.includes(i) ? "#58bda7" : fill;
  return (
    <g pointerEvents="none">
      <defs>
        {[
          ["w", "#39190e", "#bc6934", "#803414", "#4c2114"],
          ["g", "#996122", "#ffe195", "#c99039", "#efce82"],
          ["s", "#caa374", "#fff0ce", "#f5deb9", "#e6c59c"],
        ].map(([k, ...colors]) => (
          <linearGradient key={k} id={uid + k} x2="0.15" y2="1">
            {colors.map((c, i) => (
              <stop key={i} offset={i / 3} stopColor={c} />
            ))}
          </linearGradient>
        ))}
      </defs>
      {id === "damru" && <Damru delay={impactDelay} strike={strike} action={active.at(-1) ?? 1} />}
      {id === "tabla" && (
        <image href={"/" + id + ".png"} width="1000" height="500" />
      )}
      {id === "dholak" && (
        <>
          <path d="M240 60 Q540 5 760 80V380Q540 455 240 400Z" fill={wood} />
          {lines(7).map((i) => (
            <path
              key={i}
              d={`M245 ${i * 48 + 70}l255 29 253 -22`}
              stroke={gold}
              strokeWidth={9}
            />
          ))}
          <rect x="464" y="210" width="72" height="80" rx="12" fill={gold} />
          <text x="500" y="258" textAnchor="middle">
            Mute
          </text>
        </>
      )}
      {(id==='shaker'||id==='tambourine')&&<>{zones.map((z,i)=><g key={i}><Shape z={z} fill={paint(i,id==='shaker'?wood:skin)} stroke={gold} strokeWidth={15}/><circle cx={z.x} cy={z.y} r="95" fill="none" stroke={id==='shaker'?"#de9f52":"#a57639"} strokeDasharray={id==='shaker'?'5 4':'28 20'} strokeWidth={id==='shaker'?20:38}/><circle cx={z.x} cy={z.y} r="46" fill={gold}/></g>)}</>}
      {["bongos","congas","mridangam","dhol"].includes(id) && (
        <rect x="400" y="200" width="200" height="65" rx="8" fill={wood} />
      )}
      {id === "manjira" && (
        <>
          <path
            d="M275 240Q500 110 725 240"
            stroke="#803218"
            fill="none"
            strokeWidth="14"
          />
          {zones.map((z, i) => (
            <g key={i}>
              <Shape
                z={z}
                fill={paint(i, i === 2 ? wood : gold)}
                stroke="#855415"
                strokeWidth="6"
              />
              {i < 2 &&
                [0.35, 0.46, 0.9].map((f) => (
                  <ellipse
                    key={f}
                    cx={z.x}
                    cy={z.y}
                    rx={z.w * f}
                    ry={z.h * f}
                    stroke="#9d6d36"
                    fill={f === 0.35 ? gold : "none"}
                    strokeWidth="5"
                  />
                ))}
            </g>
          ))}
        </>
      )}
      {["kit","dholak","bongos","congas","mridangam","dhol"].includes(id) &&
        zones
          .map((z, i) => ({ z, i }))
          .sort((a, b) => b.z.w - a.z.w)
          .map(({ z, i }) => {
            const cym = id === "kit" && i >= 5;
            return (
              z.round && (
                <g
                  key={i}
                  style={{ transformOrigin: z.x + "px " + z.y + "px" }}
                  className={active.includes(i) && cym ? "wobble" : ""}
                  transform={active.includes(i) ? "translate(0 6)" : ""}
                >
                  <Shape z={{ ...z, y: z.y + 14 }} fill={wood} />
                  <Shape
                    z={z}
                    stroke={gold}
                    strokeWidth="11"
                    fill={paint(i, cym ? gold : skin)}
                  />
                  {cym && (
                    <ellipse cx={z.x} cy={z.y} rx="24" ry="13" fill={wood} />
                  )}
                </g>
              )
            );
          })}
      {id === "kit" && (
        <path
          d="M469 440h62l8 53h-78Z"
          transform={active.includes(0) ? "translate(0 6)" : ""}
          fill={gold}
          stroke="#392012"
          strokeWidth="4"
        />
      )}
      {id === "cajon" && (
        <>
          <rect
            x="298"
            y={active.length ? 35 : 30}
            width="404"
            height="440"
            rx="18"
            fill={wood}
            stroke="#402018"
            strokeWidth="14"
          />
          {lines(56).map((i) => (
            <path
              key={i}
              d={`M${310 + i * 6.9} 36q${(i % 5) * 4} 230 0 425`}
              stroke="#ffdc91"
              opacity=".16"
              fill="none"
            />
          ))}
          {[320, 680].map((x) =>
            lines(6).map((i) => (
              <circle key={i} cx={x} cy={55 + i * 78} r="6" fill={gold} />
            )),
          )}
        </>
      )}
      {kind === "keys" && (
        <>
          <rect
            x="55"
            y="24"
            width="890"
            height="414"
            rx="22"
            stroke={gold}
            strokeWidth="6"
            fill={id === "piano" ? "#262323" : wood}
          />
          <rect x="90" y="76" width="821" height="20" fill="#962530" />
          {[false, true].map((black) =>
            zones.map(
              (z, i) =>
                z.name.includes("♯") === black && (
                  <g
                    key={i}
                    transform={active.includes(i) ? "translate(0 7)" : ""}
                  >
                    <Shape
                      z={z}
                      fill={paint(i, black ? "#191716" : "#fffaf0")}
                      stroke="#39281e"
                      strokeWidth="3"
                    />
                    <path
                      d={`M${z.x - z.w * 0.4} ${z.y + z.h / 2 - 13}h${z.w * 0.8}`}
                      stroke={black ? "#595550" : "#cfc5af"}
                      strokeWidth="8"
                    />
                  </g>
                ),
            ),
          )}
          {id === "harmonium" &&
            lines(5).map((i) => (
              <rect
                key={i}
                x="80"
                y={427 + i * (3 + air * 10)}
                width="840"
                height="9"
                fill={i % 2 ? gold : "#14564e"}
              />
            ))}
        </>
      )}
      {kind === "bars" && (
        <>
          <rect x="50" y="145" width="897" height="206" rx="18" fill={wood} />
          {zones.map((z, i) => (
            <g key={i}>
              <Shape z={{ ...z, y: z.y + 9 }} fill="#371908" />
              <Shape
                z={z}
                fill={paint(i, id === "marimba" ? wood :id==="kalimba"?"#ccc8b8":id==="santoor"||id==="harp"?gold:i % 2 ? gold : skin)}
              />
              {[-1, 1].map((d) => (
                <circle
                  key={d}
                  cx={z.x}
                  cy={250 + d * z.h * 0.35}
                  r="6"
                  fill="#452718"
                />
              ))}
            </g>
          ))}
        </>
      )}
      {kind === "frets" && (
        <>
          <path
            d="M250 55Q150 -30 63 84Q-32 244 65 423Q170 532 265 435Q320 388 389 429Q528 455 522 257T374 62Q312 108 250 55"
            fill={id==="electric"?"#952f21":id === "bass" ? "#185248" : gold}
            stroke={wood}
            strokeWidth="12"
          />
          <circle
            cx="206"
            cy="250"
            r="103"
            fill="#271712"
            stroke={wood}
            strokeWidth="14"
          />
          <rect x="325" y="119" width="603" height="265" rx="6" fill={wood} />
          {lines(7).map((i) => (
            <g key={i}>
              <path
                d={`M${325 + i * 99} 119v265`}
                stroke="#dccbb8"
                strokeWidth="6"
              />
              <text x={374 + i * 99} y="105" textAnchor="middle" fontSize="23">
                {i < 6 ? offset + i + 1 : ""}
              </text>
            </g>
          ))}
          {zones.map((z, i) => (
            <g key={i}>
              <path
                d={`M80 ${z.y}H924`}
                stroke="#39231f"
                strokeWidth={10 - i}
              />
              <path
                d={`M80 ${z.y}H924`}
                stroke="#f7e8b3"
                strokeWidth={7 - i * 0.85}
              />
              {active.includes(i) && (
                <path
                  className="string"
                  d={`M80 ${z.y}H${frets[i] > offset && frets[i] <= offset + 6 ? 275 + (frets[i] - offset) * 99 : 924}`}
                  stroke="#71e8c4"
                  strokeWidth={id === "bass" ? 8 : 5}
                />
              )}
              {frets[i]===-1&&<text x="315" y={z.y+8} fontSize="27" fill="white" stroke="#7b2d15" strokeWidth="2">×</text>}
              {frets[i] > offset && frets[i] <= offset + 6 && (
                <circle
                  cx={275 + (frets[i] - offset) * 99}
                  cy={z.y}
                  r="16"
                  fill="#e69733"
                />
              )}
            </g>
          ))}
        </>
      )}
      {kind === "neck" && (
        <>
          {s.family !== "Wind" && (
            <path
              d={
                id === "violin"
                  ? "M220 65C-56 -8 -20 526 204 431Q266 368 322 404C526 481 507 30 326 88Q265 136 220 65"
                  : "M195 44C-43 39 -43 457 195 457Q322 460 390 250Q322 44 195 44"
              }
              fill={wood}
              stroke={gold}
              strokeWidth="9"
            />
          )}
          <rect
            x="74"
            y="173"
            width="858"
            height="154"
            rx="21"
            fill={s.family === "Wind" ? (id==="flute"?"#c5c5bf":gold) : "#38251e"}
          />
          {zones.map((z, i) => (
            <Shape
              key={i}
              z={z}
              fill={paint(i, i > 12 ? gold : "#ffebbf30")}
              stroke="#ac8854"
              strokeWidth="2"
            />
          ))}
          {s.family !== "Wind" &&
            lines(id === "sitar" ? 1 : 4).map((i) => (
              <path
                key={i}
                d={`M102 ${id === "sitar" ? 250 : 198 + i * 35}H922`}
                stroke={gold}
                strokeWidth="5"
              />
            ))}
        </>
      )}
      {zones.map(
        (z, i) =>
          z.w > 0 &&
          (areas || active.includes(i)) && (
            <Shape
              key={i}
              z={z}
              fill={active.includes(i) ? "#39dfbc33" : "#08988315"}
              stroke={areas ? "#097969" : "none"}
              strokeDasharray="9 6"
              strokeWidth="3"
            />
          ),
      )}
      {id === "violin" && active.length > 0 && (
        <path
          d={`M${active[0] % 2 ? 135 : 160} 80l-30 340`}
          stroke="#fff2ca"
          strokeWidth="11"
        />
      )}
      {areas && id === "tabla" && (
        <ellipse
          cx="363"
          cy="140"
          rx="73"
          ry="59"
          fill="none"
          stroke="#ffdfa1"
          strokeWidth="3"
        />
      )}
    </g>
  );
}
