/* A reversible index of an ASCII impact-print stream. Byte positions start at one
   in the interface. A position of zero means the paper is still blank. */
(function (host) {
  "use strict";
  const LIMIT = 32 * 1024;
  function parse(source) {
    if (source.length > LIMIT) throw Error("This workbench opens files up to 32 KiB.");
    const lines = [new Map()];
    const events = [];
    const extents = [0];
    let row = 0, col = 0, ink = 0, layered = 0;
    for (let i = 0; i < source.length; i++) {
      const char = source[i], code = source.charCodeAt(i);
      const atRow = row, atCol = col;
      if (code === 8) col = Math.max(0, col - 1);
      else if (code === 9) col += 8 - col % 8;
      else if (code === 10) {
        row++; col = 0; lines.push(new Map()); extents.push(0);
      } else if (code === 13) col = 0;
      else if (code >= 32 && code <= 126) {
        let strikes = lines[row].get(col);
        if (char !== " ") {
          if (!strikes) lines[row].set(col, strikes = []);
          if (strikes.length === 1) layered++;
          strikes.push({at: i + 1, char});
          ink++;
        }
        col++;
      } else {
        throw Error("Unsupported byte at position " + (i + 1) + ". Use printable ASCII, tabs, line feeds, carriage returns or backspaces.");
      }
      extents[row] = Math.max(extents[row], col);
      events.push({atRow, atCol, row, col, char});
    }
    return {source, lines, events, extents, ink, layered};
  }
  function countAt(strikes, position) {
    let lo = 0, hi = strikes.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (strikes[mid].at <= position) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  function interpret(strikes, count = strikes.length) {
    if (count === 0) return {mark:" ", kind:"blank", underline:false, bold:false, choices:[]};
    const counts = new Map();
    let underscores = 0;
    for (let i = 0; i < count; i++) {
      const c = strikes[i].char;
      if (c === "_") underscores++;
      else counts.set(c, 1 + (counts.get(c) || 0));
    }
    const choices = Array.from(counts.keys());
    const underline = underscores > 0 && choices.length > 0;
    const bold = choices.length === 0 ? underscores > 1 : Array.from(counts.values()).some(n=>n>1);
    const kind = choices.length > 1 ? "conflict" : underline && bold ? "mixed" :
      underline ? "underline" : bold ? "bold" : "single";
    return {mark: choices[0] || "_", kind, underline, bold, choices};
  }
  function transcription(doc) {
    return doc.lines.map((cells,r) => {
      const line = Array(doc.extents[r]).fill(" ");
      for (const [column, strikes] of cells) {
        const cell = interpret(strikes);
        line[column] = cell.kind === "conflict" ? "⟦" + cell.choices.join("│") + "⟧" : cell.mark;
      }
      return line.join("");
    }).join("\n");
  }
  function eventName(c) {
    return ({"\b":"Backspace","\t":"Tab","\r":"Carriage return","\n":"Line feed"," ":"Space"})[c] || "Strike " + c;
  }
  function describeByte(character) {
    if (typeof character !== 'string' || character.length !== 1) {
      throw new TypeError('describeByte expects a single-character string');
    }

    const code = character.charCodeAt(0);
    const hex = '0x' + code.toString(16).toUpperCase().padStart(2, '0');

    const controls = {
      0x08: 'Backspace',
      0x09: 'Tab',
      0x0A: 'Line feed',
      0x0D: 'Carriage return'
    };

    if (Object.prototype.hasOwnProperty.call(controls, code)) {
      return { name: controls[code], hex };
    }

    if (code < 0x20 || code > 0x7E) {
      throw new RangeError('Unsupported byte: ' + code);
    }

    if (code === 0x20) return { name: 'Space', hex };

    if (code === 0x30) return { name: 'Digit zero', hex };
    if (code === 0x31) return { name: 'Digit one',  hex };
    if (code >= 0x32 && code <= 0x39) return { name: 'Digit ' + character, hex };

    if (code === 0x49) return { name: 'Capital I', hex };
    if (code === 0x4F) return { name: 'Capital O', hex };
    if (code >= 0x41 && code <= 0x5A) return { name: 'Capital ' + character, hex };

    if (code === 0x6C) return { name: 'Lowercase l', hex };
    if (code === 0x6F) return { name: 'Lowercase o', hex };
    if (code >= 0x61 && code <= 0x7A) return { name: 'Lowercase ' + character, hex };

    return { name: "'" + character + "'", hex };
  }
  const api = {LIMIT, parse, interpret, countAt, transcription, eventName, describeByte};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else host.Press = api;
})(globalThis);
