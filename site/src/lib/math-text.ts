export type Part = string | { sup: string };

/** Split "2^(3+2) = 2^5" into text and exponents. Balanced parentheses only. */
export function mathParts(text: string): Part[] {
  if (!text.includes("^")) return [text];
  const parts: Part[] = [];
  let buffer = "";
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "^" && i > 0) {
      const rest = text.slice(i + 1);
      let exponent: string | null = null;
      let length = 0;
      if (rest.startsWith("(")) {
        let depth = 0;
        for (let j = 0; j < rest.length; j += 1) {
          if (rest[j] === "(") depth += 1;
          if (rest[j] === ")") depth -= 1;
          if (depth === 0) {
            exponent = rest.slice(1, j);
            length = j + 1;
            break;
          }
        }
      } else {
        const match = /^[−-]?\d+(?:\.\d+)?|^[a-zA-Z]/.exec(rest);
        if (match) {
          exponent = match[0];
          length = match[0].length;
        }
      }
      if (exponent !== null && exponent.length > 0) {
        if (buffer) parts.push(buffer);
        parts.push({ sup: exponent });
        buffer = "";
        i += 1 + length;
        continue;
      }
    }
    buffer += ch;
    i += 1;
  }
  if (buffer) parts.push(buffer);
  return parts;
}
