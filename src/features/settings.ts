import {soundSchema,values,type Sound,colors} from "../engine/parameters"
export const defaults = {
 sounds:{} as Record<string,Sound>,
  volume: 75,
  mute: false,
  areas: false,
  three: false,
  keys: true,
  mirror: false,
  still: false,
  announce: false,
  history: true,
  visual: false,
  accent: 1,
  sa: -1,
  window: 45,
  bend: 2,
  favorites: [] as string[],
  recent: [] as string[],
  maps: {} as Record<string, string[]>,
};
export type Settings = typeof defaults;
export function read() {
  try {
    const obj = JSON.parse(localStorage.getItem("surtaal-v1") || "{}");
    const data = { ...defaults,maps:{} as Record<string,string[]>,sounds:{} as Record<string,Sound> };
    for (const [k, v] of Object.entries(defaults)) {
      const value = obj[k];
      if (
        (typeof v === "boolean" && typeof value === "boolean") ||
        (typeof v === "number" &&
          Number.isFinite(value) &&
          Math.abs(value) <= 100) ||
        (Array.isArray(v) &&
          Array.isArray(value) &&
          value.every((i) => typeof i === "string"))
      )
        Object.assign(data, { [k]: value });
    }
    if (obj.maps && typeof obj.maps === "object")
      for (const [key, value] of Object.entries(obj.maps))
        if (
          Array.isArray(value) &&
          value.every((i) => typeof i === "string" && /^[A-Z0-9;]$/.test(i))
        )
          data.maps[key] = value;
for(const id of Object.keys(colors)){
 const source=obj.sounds?.[id];if(!source)continue
 const result=soundSchema.safeParse(values(id,source))
 if(result.success&&colors[id][result.data.voice])data.sounds[id]=result.data
}
    return data;
  } catch {
    return defaults;
  }
}
export type Update = (next: Partial<Settings>) => void;
