"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {describeByte} = require("./press.js");
const examples = require("./.kiro/specs/byte-evidence/examples.json");

test("the inspector names visually confusable characters independently of its font", () => {
  for (const [byte, name] of examples) {
    const result = describeByte(String.fromCharCode(byte));
    assert.equal(result.name, name);
    assert.equal(result.hex, "0x" + byte.toString(16).toUpperCase().padStart(2, "0"));
  }
});

test("all byte values agree with the stream parser's accepted ASCII range", () => {
  const controls = new Set([8, 9, 10, 13]);
  for (let byte = 0; byte < 256; byte++) {
    const character = String.fromCharCode(byte);
    if (!controls.has(byte) && (byte < 32 || byte > 126)) {
      assert.throws(() => describeByte(character), RangeError);
      continue;
    }
    const {name, hex} = describeByte(character);
    assert.match(hex, /^0x[0-9A-F]{2}$/);
    assert.equal(Number(hex), byte);
    assert.ok(name.length > 0);
    if (/^[!-~]$/.test(character) && !/[A-Za-z0-9]/.test(character)) {
      assert.equal(name, "'" + character + "'");
    }
  }
  for (const invalid of [null, 65, "", "OO"]) {
    assert.throws(() => describeByte(invalid), TypeError);
  }
});
