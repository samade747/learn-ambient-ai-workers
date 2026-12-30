export interface Keys {
  SUNRISE_KEY: string;
  CRESCENT_KEY: string;
}
export function identity(req: Request, keys: Keys) {
  const auth = req.headers.get("Authorization");
  if (
    !keys.SUNRISE_KEY ||
    !keys.CRESCENT_KEY ||
    keys.SUNRISE_KEY === keys.CRESCENT_KEY
  )
    return;
  if (auth === "Bearer " + keys.SUNRISE_KEY) return "sunrise";
  if (auth === "Bearer " + keys.CRESCENT_KEY) return "crescent";
}
