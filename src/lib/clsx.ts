/* Tiny dependency-free classnames helper. */
export type ClassValue =
  | string
  | number
  | null
  | undefined
  | false
  | ClassValue[]
  | Record<string, boolean | null | undefined>;

export function clsx(...inputs: ClassValue[]): string {
  const out: string[] = [];
  for (const input of inputs) {
    if (!input && input !== 0) continue;
    if (typeof input === "string" || typeof input === "number") {
      out.push(String(input));
    } else if (Array.isArray(input)) {
      const nested = clsx(...input);
      if (nested) out.push(nested);
    } else if (typeof input === "object") {
      for (const key of Object.keys(input)) {
        if ((input as Record<string, unknown>)[key]) out.push(key);
      }
    }
  }
  return out.join(" ");
}
