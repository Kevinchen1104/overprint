(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const samples = window.OverprintSamples;
  const perPage = 12;
  const labels = {
    conflict:["Conflicting glyphs","Different characters share this position. The transcription preserves each distinct reading."],
    mixed:["Bold and underlined","The same letter struck twice, with an underscore at the same position."],
    underline:["Underlined glyph","An underscore and a letter share this position."],
    bold:["Repeated glyph","The same glyph struck this position more than once."],
    single:["Single glyph","One character struck this position."],
    blank:["No impression","No ink has landed here at this byte position."]
  };
  let doc, filename, pos = 0, selectedRow = 0, selectedCol = 0, top = 0, left = 0, cols = 40;
  let layered = [], frame = 0, revision = 0, longest = 0;
  let matches = [], matchIndex = -1;
  const measure = document.createElement("canvas").getContext("2d");
  function stop() { cancelAnimationFrame(frame); frame = 0; }
  function resize() {
    const el = $("rows"), css = getComputedStyle(el);
    measure.font = css.fontSize + " " + css.fontFamily;
    const ch = measure.measureText("0").width;
    cols = Math.max(8, Math.min(100, Math.floor(el.clientWidth / ch - 3.2)));
    reveal(); render();
  }
  function reveal() {
    top = Math.floor(selectedRow / perPage) * perPage;
    left = Math.floor(selectedCol / cols) * cols;
  }
  function load(source, name) {
    const parsed = Press.parse(source);
    stop(); doc = parsed; filename = name; pos = source.length; top = 0; left = 0;
    selectedRow = 0; selectedCol = 0; layered = []; longest = 1;
    for (let r = 0; r < doc.lines.length; r++) {
      longest = Math.max(longest, doc.extents[r]);
      for (const [c, strikes] of doc.lines[r])
        if (strikes.length > 1) layered.push({r,c,kind:Press.interpret(strikes).kind});
    }
    layered.sort((a,b)=>a.r-b.r || a.c-b.c);
    const first = layered.find(cell=>cell.kind==="conflict") || layered[0];
    if (first) {selectedRow = first.r; selectedCol = first.c;}
    $("plain").textContent = Press.transcription(doc);
    $("filename").textContent = filename;
    $("timeline").max = doc.source.length;
    $("message").textContent = "";
    clearSearch(); $("query").value = "";
    $("stats").textContent = doc.ink + " strikes, " + doc.layered + " layered cells";
    resize();
  }
  function paintPaper() {
    const fragment = document.createDocumentFragment();
    const head = pos ? doc.events[pos-1] : {row:0,col:0};
    const match = matches[matchIndex];
    for (let r = top; r < Math.min(top + perPage, doc.lines.length); r++) {
      const line = document.createElement("div"); line.className = "line";
      const lane = document.createElement("span"); lane.className = "lane"; lane.textContent = r + 1; line.append(lane);
      const end = Math.min(left + cols, Math.max(doc.extents[r], r === selectedRow ? selectedCol + 1 : 0, r === head.row ? head.col + 1 : 0));
      for (let c = left; c < end; c++) {
        const strikes = doc.lines[r].get(c) || [];
        const cell = Press.interpret(strikes, Press.countAt(strikes, pos));
        const el = document.createElement("span");
        el.className = ["cell", cell.kind, cell.bold?"bold":"",cell.underline?"under":"",r===selectedRow&&c===selectedCol?"selected":"",r===head.row&&c===head.col?"head":""].join(" ");
        if (match && r === match.row && c >= match.col && c < match.col + match.length) el.classList.add("found");
        el.textContent = cell.mark; el.dataset.row = r; el.dataset.col = c;
        line.append(el);
      }
      fragment.append(line);
    }
    $("rows").replaceChildren(fragment);
    $("rowPage").textContent = "Lines " + (top+1) + "–" + Math.min(top+perPage,doc.lines.length) + " of " + doc.lines.length;
    $("colPage").textContent = "Cols " + (left+1) + "–" + Math.min(left+cols,Math.max(longest,selectedCol+1));
    $("prevRows").disabled = top === 0; $("nextRows").disabled = top + perPage >= doc.lines.length;
    $("prevCols").disabled = left === 0; $("nextCols").disabled = left + cols >= longest;
  }
  function paintHistory() {
    const strikes = doc.lines[selectedRow].get(selectedCol) || [];
    const count = Press.countAt(strikes,pos);
    const cell = Press.interpret(strikes,count);
    $("coord").textContent = "Line " + (selectedRow+1) + ", column " + (selectedCol+1);
    const pad = $("inkpad"); pad.replaceChildren();
    const visible = cell.choices.length ? cell.choices.slice(0,4) : [cell.mark];
    for (const char of visible) {const part = document.createElement("span"); part.textContent = char; pad.append(part);}
    pad.style.textDecoration = cell.underline ? "underline" : "";
    $("kind").textContent = labels[cell.kind][0]; $("meaning").textContent = labels[cell.kind][1];
    $("strikeCount").textContent = count + " / " + strikes.length;
    const history = $("strikes"); history.replaceChildren();
    const start = Math.max(0,count-12);
    for (let i = start; i < count; i++) {
      const item = document.createElement("li"); const char = document.createElement("span");
      const evidence = Press.describeByte(strikes[i].char);
      char.textContent = String(i+1).padStart(2,"0") + "  " + evidence.name + " (" + evidence.hex + ")";
      const jump = document.createElement("button"); jump.type = "button";
      jump.dataset.at = strikes[i].at; jump.textContent = "Byte " + strikes[i].at;
      item.append(char,jump); history.append(item);
    }
    $("older").textContent = start ? "Showing the latest 12 of " + count + " impressions." : "";
    $("nextLayer").disabled = !layered.length;
  }
  function paintControls() {
    $("timeline").value = pos;
    $("byte").textContent = pos + " / " + doc.source.length;
    $("back").disabled = !pos;
    $("next").disabled = pos === doc.source.length;
    $("play").disabled = !doc.source.length;
    $("play").textContent = frame ? "Pause" : pos === doc.source.length ? "Replay" : "Play";
    if (pos) {
      const evidence = Press.describeByte(doc.events[pos-1].char);
      $("operation").textContent = evidence.name + " (" + evidence.hex + ")";
    } else {
      $("operation").textContent = "Start of file";
    }
    const head = pos ? doc.events[pos-1] : {row:0,col:0};
    $("head").textContent = "Head at " + (head.row+1) + ":" + (head.col+1);
  }
  function render() {paintPaper(); paintHistory(); paintControls();}
  function seek(target, follow) {
    if (target < doc.source.length && matchIndex >= 0) clearSearch();
    pos = Math.max(0,Math.min(doc.source.length,target));
    if (follow) {
      const evt = doc.events[pos-1];
      const displaced = evt && evt.char <= " ";
      selectedRow = evt ? (displaced ? evt.row : evt.atRow) : 0;
      selectedCol = evt ? (displaced ? evt.col : evt.atCol) : 0;
      reveal();
    }
    render();
  }
  function move(r,c) {
    stop(); selectedRow = Math.max(0,Math.min(doc.lines.length-1,r));
    selectedCol = Math.max(0,Math.min(Math.max(0,longest-1),c)); reveal(); render();
    $("spoken").textContent = $("coord").textContent + ". " + $("kind").textContent + ".";
  }
  function clearSearch() {
    matches = []; matchIndex = -1; $("nextMatch").hidden = true; $("findStatus").textContent = "";
  }
  function showMatch(index) {
    matchIndex = index; const hit = matches[index]; pos = doc.source.length;
    move(hit.row,hit.ambiguousColumns[0] ?? hit.col);
    const columns = hit.ambiguousColumns.map(c=>c+1);
    $("findStatus").textContent = "Match " + (index+1) + " of " + matches.length + ". Line " + (hit.row+1) + ", column " + (hit.col+1) +
      (columns.length ? ". Possible reading at " + (columns.length===1?"column ":"columns ") + columns.join(", ") : ". Unambiguous");
    $("nextMatch").hidden = matches.length < 2;
  }
  $("find").onsubmit = e => {
    e.preventDefault(); stop(); clearSearch();
    const query = $("query").value;
    if (!query || /[^ -~]/.test(query)) { $("findStatus").textContent = "Enter 1–64 printable ASCII characters."; render(); return; }
    matches = window.findReadings(doc,query,Press.interpret);
    if (matches.length) showMatch(0);
    else { $("findStatus").textContent = "No matching reading in this file."; render(); }
  };
  $("query").oninput = () => {clearSearch(); render();};
  $("nextMatch").onclick = () => showMatch((matchIndex+1) % matches.length);
  function play() {
    if (frame) {stop(); paintControls(); return;}
    if (pos >= doc.source.length) seek(0,true);
    let anchor = performance.now(), credit = 0;
    const tick = now => {
      credit += (now-anchor)/1000 * Number($("speed").value); anchor = now;
      const steps = Math.floor(credit); credit -= steps;
      if (steps) seek(pos+steps,true);
      if (pos >= doc.source.length) {stop(); paintControls();}
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick); paintControls();
  }
  $("play").onclick = play;
  $("back").onclick = () => {stop(); seek(pos-1,true);};
  $("next").onclick = () => {stop(); seek(pos+1,true);};
  $("timeline").oninput = () => {stop(); seek(Number($("timeline").value),true);};
  $("strikes").onclick = e => {
    const button = e.target.closest("button[data-at]"); if (!button) return;
    const at = Number(button.dataset.at);
    const restoreFocus = document.activeElement === button;
    stop(); seek(at,false);
    if (restoreFocus) $("strikes").querySelector('button[data-at="' + at + '"]')?.focus({preventScroll:true});
  };
  $("rows").onclick = e => {
    const cell = e.target.closest(".cell"); if (cell) move(+cell.dataset.row,+cell.dataset.col);
  };
  $("rows").onkeydown = e => {
    const step = {ArrowRight:[0,1],ArrowLeft:[0,-1],ArrowDown:[1,0],ArrowUp:[-1,0]}[e.key];
    if (step) {e.preventDefault(); move(selectedRow+step[0],selectedCol+step[1]);}
  };
  $("nextLayer").onclick = () => {
    const next = layered.find(x=>x.r>selectedRow || (x.r===selectedRow && x.c>selectedCol)) || layered[0];
    if (next) {pos = doc.source.length; move(next.r,next.c);}
  };
  $("prevRows").onclick = ()=>move(top-perPage,selectedCol);
  $("nextRows").onclick = ()=>move(top+perPage,selectedCol);
  $("prevCols").onclick = ()=>move(selectedRow,left-cols);
  $("nextCols").onclick = ()=>move(selectedRow,left+cols);
  $("sample").onchange = () => {
    revision++; const sample = samples[$("sample").value];
    if (sample) {load(sample.source,sample.name); $("sample").querySelector('[value="custom"]')?.remove();}
  };
  $("open").onclick = () => $("upload").click();
  $("upload").onchange = async () => {
    const file = $("upload").files[0]; if (!file) return;
    const token = ++revision; $("upload").value="";
    try {
      if (file.size > Press.LIMIT) throw Error("This workbench opens files up to 32 KiB.");
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (token !== revision) return;
      load(Array.from(bytes,byte=>String.fromCharCode(byte)).join(""),file.name);
      if (!$("sample").querySelector('[value="custom"]')) $("sample").add(new Option("Opened file","custom"));
      $("sample").value = "custom";
    } catch (error) {if (token===revision) $("message").textContent = error.message;}
  };
  $("export").onclick = () => {
    const url = URL.createObjectURL(new Blob([$("plain").textContent],{type:"text/plain;charset=utf-8"}));
    const link = document.createElement("a"); link.href = url; link.download = filename.replace(/\.[^.]+$/,"") + "-transcribed.txt";
    link.click(); setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  load(samples.ticket.source,samples.ticket.name);
  new ResizeObserver(resize).observe($("rows").parentElement);
})();
