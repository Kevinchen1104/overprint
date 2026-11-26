"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Press = require("./press.js");
const fixture = name=>fs.readFileSync(path.join(__dirname,"reference",name),"ascii");
for (const example of JSON.parse(fixture("examples.json"))) {
  test(example.case,()=> {
    const doc = Press.parse(example.input);
    const cells = Array.from({length:doc.extents[0]},(_,col)=>(doc.lines[0].get(col)||[]).map(s=>s.char).join(""));
    assert.deepEqual(cells,example.cells.map(c=>c.glyphs||""));
  });
}
test("recovers the independent CPython plaintext byte for byte",()=> {
  const raw = fixture("print-job.overstrike");
  assert.equal(Buffer.byteLength(raw),708);
  assert.equal(raw.split("\b").length-1,41);
  assert.equal(Press.transcription(Press.parse(raw)),fixture("print-job.txt"));
});
test("export never silently picks a winner from overlapping characters",()=> {
  for (const [source,want] of [["O\b0\bO","⟦O│0⟧"],["_\bK\bK","K"],["_\b_","_"],
    ["A  \r B","AB "],["\nA\r\n","\nA\n"],["A\tB","A       B"],["",""],["A \b ","A "]]) {
    assert.equal(Press.transcription(Press.parse(source)),want);
  }
  assert.equal(Press.interpret(Press.parse("_\bK\bK").lines[0].get(0)).kind,"mixed");
});
test("an invalid or oversized file fails before it replaces the displayed proof",()=> {
  for (const s of ["\x00","\x1b[0m","café","\x7f","\xff","A".repeat(Press.LIMIT+1)])
    assert.throws(()=>Press.parse(s));
  assert.doesNotThrow(()=>Press.parse(" ".repeat(Press.LIMIT)));
});
test("historical cells match a paper-and-carriage simulation at every byte",()=> {
  let state=44121; const random=()=> (state=(Math.imul(state,1664525)+1013904223)>>>0);
  const alphabet = ["K","K","_","0","O"," ","\r","\n","\b","\b","\t"];
  for(let n=0;n<90;n++) {
    const source = Array.from({length:55},()=>alphabet[random()%alphabet.length]).join("");
    const doc=Press.parse(source);
    const paper=[[]]; let x=0,y=0;
    for(let p=0;p<=source.length;p++) {
      for(let r=0;r<paper.length;r++) for(const [c,strikes] of doc.lines[r]) {
        const expected=paper[r][c]||"";
        const live=strikes.slice(0,Press.countAt(strikes,p)).map(s=>s.char).join("");
        assert.equal(live,expected);
      }
      if (p===source.length) break;
      const ch=source[p];
      if(ch==="\n"){paper.push([]);y++;x=0;}
      else if(ch==="\r")x=0;
      else if(ch==="\b")x=Math.max(x-1,0);
      else if(ch==="\t"){do{x++;}while(x%8!==0);}
      else{if(ch!==" ")paper[y][x]=(paper[y][x]||"")+ch;x++;}
      assert.deepEqual([doc.events[p].row,doc.events[p].col],[y,x]);
    }
  }
});
