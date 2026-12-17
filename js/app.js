/* Idea Vault: app logic. Plain JS, no build step. Data stays in this browser. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const IKEY = "ideaVault.items.v2", SKEY = "ideaVault.settings.v1";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  let items = load(IKEY, []);
  let S = Object.assign({ aiOn: false, webOn: false, prov: "gemini", providers: {}, lang: "en-IN", genieVoice: true, voiceName: "", pitch: 0.6, rate: 0.9, engine: "browser", cloudVoice: {}, oaKey: "" }, load(SKEY, {}));
  const saveItems = () => localStorage.setItem(IKEY, JSON.stringify(items));
  const saveSet = () => localStorage.setItem(SKEY, JSON.stringify(S));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const ytId = u => { const m = (u || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/); return m && m[1]; };

  /* ---------- toast / bubble / speech out ---------- */
  let toastT;
  function toast(msg, undo) {
    const t = $("toast"); t.innerHTML = esc(msg) + (undo ? '<button type="button" id="undoBtn">Undo</button>' : "");
    t.style.display = "block";
    if (undo) $("undoBtn").onclick = () => { undo(); t.style.display = "none"; };
    clearTimeout(toastT); toastT = setTimeout(() => t.style.display = "none", 5000);
  }
  const say = txt => { $("bubble").textContent = txt; };
  /* Genie voice: an adult male voice if the device has one, low pitch, slower pace. */
  let voices = [];
  const loadVoices = () => { if ("speechSynthesis" in window) voices = speechSynthesis.getVoices(); };
  loadVoices(); if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = () => { loadVoices(); fillVoices(); };
  const MALE = /(david|mark|guy|george|ravi|hemant|james|daniel|alex|fred|christopher|eric|roger|brian|andrew|ryan|liam|prabhat|rishi|male|aaron|thomas|oliver|arthur|ralph|lee)/i;
  const FEMALE = /(female|zira|samantha|susan|heera|neerja|aria|jenny|hazel|karen|victoria|moira|tessa|fiona|veena|kalpana|google us english|google uk english female|emma|sara|natasha)/i;
  function pickVoice() {
    if (!voices.length) return null;
    const named = voices.find(v => v.name === S.voiceName); if (named) return named;
    const lang = S.lang.slice(0, 2);
    const pool = voices.filter(v => v.lang.toLowerCase().startsWith(lang)); const list = pool.length ? pool : voices;
    const score = v => (MALE.test(v.name) ? 5 : 0) - (FEMALE.test(v.name) ? 6 : 0) + (v.lang === S.lang ? 2 : 0) + (v.localService ? 0 : 1);
    return list.slice().sort((a, b) => score(b) - score(a))[0];
  }
  function speakBrowser(txt, onend) {
    if (!S.genieVoice || !("speechSynthesis" in window)) { onend && setTimeout(onend, Math.min(6000, 1200 + txt.length * 45)); return; }
    try {
      speechSynthesis.cancel();
      const parts = txt.match(/[^.!?…\n]+[.!?…]*/g) || [txt], v = pickVoice(); let done = false;
      const fin = () => { if (!done) { done = true; onend && onend(); } };
      parts.map(x => x.trim()).filter(Boolean).forEach((part, i, arr) => {
        const u = new SpeechSynthesisUtterance(part); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = S.lang;
        u.pitch = S.pitch; u.rate = S.rate; u.volume = 1;
        if (i === arr.length - 1) { u.onend = fin; u.onerror = fin; }
        speechSynthesis.speak(u);
      });
      setTimeout(fin, 30000);
    } catch (e) { onend && onend(); }
  }
  const stopSpeaking = () => { try { speechSynthesis.cancel(); } catch (e) { } try { audioEl && audioEl.pause(); } catch (e) { } };
  /* Natural voices from an AI service (needs a key). Falls back to the browser voice if the call fails. */
  const CLOUD = {
    gemini: { label: "Gemini", voices: ["Charon", "Algenib", "Alnilam", "Orus", "Gacrux", "Rasalgethi"], def: "Charon" },
    openai: { label: "OpenAI", voices: ["onyx", "echo", "ash", "ballad", "sage"], def: "onyx" }
  };
  let audioEl = null, cloudWarned = false;
  const b64 = a => Uint8Array.from(atob(a), c => c.charCodeAt(0));
  function pcmToWav(pcm, rate) {
    const h = new DataView(new ArrayBuffer(44)), w = (o, t) => [...t].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
    w(0, "RIFF"); h.setUint32(4, 36 + pcm.length, true); w(8, "WAVEfmt "); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
    h.setUint32(24, rate, true); h.setUint32(28, rate * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); w(36, "data"); h.setUint32(40, pcm.length, true);
    return new Blob([h, pcm], { type: "audio/wav" });
  }
  async function cloudAudio(txt) {
    const voice = S.cloudVoice[S.engine] || CLOUD[S.engine].def;
    if (S.engine === "gemini") {
      const key = S.providers.gemini?.key; if (!key) throw new Error("Add your Gemini key above");
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent", { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: "Say this in a deep, slow, calm, authoritative adult male voice, like an ancient wise genie: " + txt }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status);
      const d = j.candidates?.[0]?.content?.parts?.find(x => x.inlineData)?.inlineData; if (!d) throw new Error("No audio returned");
      const rate = +(/rate=(\d+)/.exec(d.mimeType || "") || [0, 24000])[1];
      return URL.createObjectURL(pcmToWav(b64(d.data), rate));
    }
    if (!S.oaKey) throw new Error("Add your OpenAI key");
    const r = await fetch("https://api.openai.com/v1/audio/speech", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + S.oaKey },
      body: JSON.stringify({ model: "gpt-4o-mini-tts", voice, input: txt, instructions: "Speak in a deep, slow, calm, authoritative adult male voice, like an ancient wise genie.", response_format: "mp3" }) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error?.message || r.status); }
    return URL.createObjectURL(await r.blob());
  }
  function speak(txt, onend) {
    if (!S.genieVoice) return speakBrowser(txt, onend);
    if (S.engine === "browser" || !CLOUD[S.engine]) return speakBrowser(txt, onend);
    let done = false; const fin = () => { if (!done) { done = true; onend && onend(); } };
    cloudAudio(txt).then(url => {
      stopSpeaking(); audioEl = new Audio(url); audioEl.onended = () => { URL.revokeObjectURL(url); fin(); }; audioEl.onerror = fin;
      return audioEl.play();
    }).catch(e => {
      if (!cloudWarned) { cloudWarned = true; toast("Natural voice failed: " + e.message + ". Using the browser voice."); }
      speakBrowser(txt, fin);
    });
  }


  /* ---------- tabs ---------- */
  function go(tab) {
    document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === "s-" + tab));
    document.querySelectorAll(".tabs button").forEach(b => b.toggleAttribute("aria-current", b.dataset.tab === tab));
    document.querySelectorAll(".tabs button").forEach(b => { if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    if (tab === "vault") renderVault();
    if (tab === "lamp") renderStats();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => go(b.dataset.tab));

  /* ---------- lamp: rub to wake the genie ---------- */
  const stage = $("stage"), cv = $("spark"), cx = cv.getContext("2d");
  let parts = [], rubbing = false, dist = 0, last = null, busy = false, raf = 0;
  function fitCanvas() { const r = stage.getBoundingClientRect(), d = window.devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function burst(x, y, n, spread) {
    for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * spread, vy: -Math.random() * 2 - .4, life: 1, r: Math.random() * 2.4 + 1, c: Math.random() < .5 ? "255,233,160" : "125,224,255" });
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += .02; p.life -= .017; cx.fillStyle = `rgba(${p.c},${Math.max(p.life, 0)})`; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
    raf = parts.length ? requestAnimationFrame(tick) : 0;
  }
  function pos(e) { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  stage.addEventListener("pointerdown", e => { if (busy) return; rubbing = true; dist = 0; last = pos(e); stage.setPointerCapture(e.pointerId); stage.classList.add("rub"); fitCanvas(); });
  stage.addEventListener("pointermove", e => {
    if (!rubbing || busy) return; const p = pos(e);
    dist += Math.hypot(p.x - last.x, p.y - last.y); last = p;
    burst(p.x, p.y, 2, 2.2); $("rubFill").style.width = Math.min(100, dist / 5.5) + "%";
    if (dist > 550) { rubbing = false; awaken(); }
  });
  const endRub = () => { rubbing = false; stage.classList.remove("rub"); $("rubFill").style.width = "0"; dist = 0; };
  stage.addEventListener("pointerup", endRub); stage.addEventListener("pointercancel", endRub);
  $("rubBtn").onclick = () => { if (!busy) { fitCanvas(); burst(cv.clientWidth * .3, cv.clientHeight * .45, 40, 4); awaken(); } };

  /* ---------- genie greeting: once per new idea ---------- */
  function awaken() {
    if (busy) return; busy = true; endRub();
    if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
    const line = "Yes Master, what can I do for you today?";
    $("gtext").textContent = line; $("genie").hidden = false; say(line);
    let opened = false;
    const next = () => { if (opened) return; opened = true; $("genie").hidden = true; busy = false; aiReady() ? openTalk() : openWish(true); };
    $("genie").onclick = next;
    speak(line, () => setTimeout(next, 500));
  }

  /* ---------- live conversation with the genie ---------- */
  const aiReady = () => S.aiOn && !!S.providers[S.prov]?.key;
  const SRX = window.SpeechRecognition || window.webkitSpeechRecognition;
  let tMsgs = [], tRec = null, tState = "idle", tQuiet = 0, tCancel = false;
  const tStatus = (txt, cls) => { const e = $("talkStatus"); e.textContent = txt; e.className = "status " + (cls || ""); };
  function tAdd(role, text, live) {
    const d = document.createElement("div"); d.className = "msg " + (role === "assistant" ? "g" : "u") + (live ? " live" : ""); d.textContent = text;
    $("talkLog").appendChild(d); $("talkLog").scrollTop = 1e6; return d;
  }
  function openTalk() {
    tMsgs = []; tQuiet = 0; tCancel = false; tState = "idle"; $("talkLog").innerHTML = ""; $("talkNote").textContent = ""; $("talkIn").value = "";
    tAdd("assistant", "Yes Master, what can I do for you today?"); tMsgs.push({ role: "assistant", content: "Yes Master, what can I do for you today?" });
    $("talk").showModal(); tListen();
  }
  function tListen() {
    if (tCancel || !$("talk").open) return;
    if (!SRX) { tStatus("Voice typing is not supported here. Type your reply below."); return; }
    tStatus("Listening…"); tState = "listen"; $("talkMic").textContent = "⏸ Pause";
    let finalText = "", liveEl = null;
    tRec = new SRX(); tRec.lang = S.lang; tRec.interimResults = true; tRec.continuous = false;
    tRec.onresult = ev => {
      let interim = ""; finalText = "";
      for (let i = 0; i < ev.results.length; i++) { const r = ev.results[i]; if (r.isFinal) finalText += r[0].transcript + " "; else interim += r[0].transcript; }
      const shown = (finalText + interim).trim(); if (shown) { liveEl = liveEl || tAdd("user", "", true); liveEl.textContent = shown; $("talkLog").scrollTop = 1e6; }
    };
    tRec.onerror = ev => { if (ev.error === "not-allowed" || ev.error === "service-not-allowed") { tCancel = true; tState = "idle"; tStatus("Microphone is blocked. Allow it in the site settings, or type below."); } };
    tRec.onend = () => {
      if (tCancel || tState !== "listen") { liveEl && liveEl.remove(); return; }
      const text = finalText.trim();
      if (text) { liveEl && liveEl.remove(); tUser(text); }
      else { liveEl && liveEl.remove(); if (++tQuiet < 3) tListen(); else { tState = "idle"; $("talkMic").textContent = "🎙️ Talk"; tStatus("I am here when you are ready. Tap Talk."); } }
    };
    try { tRec.start(); } catch (e) { tState = "idle"; }
  }
  function tStopRec() { try { tRec && tRec.abort(); } catch (e) { } }
  const FINISH = /\b(that'?s all|that is all|i'?m done|i am done|finish|finished|save it|save this|summari[sz]e|wrap up|end (the )?(chat|conversation))\b/i;
  async function tUser(text) {
    tQuiet = 0; tStopRec(); tState = "think"; tAdd("user", text); tMsgs.push({ role: "user", content: text }); $("talkNote").textContent = "";
    if (FINISH.test(text) && text.length < 60) { return tFinish(); }
    tStatus("The genie is thinking…", "think");
    try {
      const reply = await window.chatAI(S.prov, S.providers[S.prov], { system: window.GENIE_SYSTEM(), messages: tMsgs, search: S.webOn && !!window.PROVIDERS[S.prov].search, maxTokens: 400 });
      if (tCancel || !$("talk").open) return;
      tMsgs.push({ role: "assistant", content: reply }); tAdd("assistant", reply); tStatus("The genie speaks…", "speak"); tState = "speak";
      speak(reply, () => { if (!tCancel && $("talk").open && tState === "speak") tListen(); });
    } catch (e) {
      tMsgs.pop(); tState = "idle"; $("talkMic").textContent = "🎙️ Talk";
      tStatus("I could not reach the AI."); $("talkNote").textContent = e.message + " (Some services block calls from a web page. Check the key in Settings, or try Gemini or Claude.)";
    }
  }
  async function tFinish() {
    tCancel = true; tStopRec(); stopSpeaking(); tState = "think";
    const said = tMsgs.filter(m => m.role === "user").length;
    if (!said) { $("talk").close(); toast("Nothing to save yet"); return; }
    tStatus("Writing your summary…", "think");
    const transcript = tMsgs.map(m => (m.role === "user" ? "Master: " : "Genie: ") + m.content).join("\n");
    const userText = tMsgs.filter(m => m.role === "user").map(m => m.content).join(" ");
    let it, how;
    try {
      const r = await window.summarizeWithAI(S.prov, S.providers[S.prov], transcript);
      it = { id: null, title: r.title || firstLine(userText), text: r.summary + (r.next.length ? "\n\nNext steps:\n- " + r.next.join("\n- ") : ""), url: "", cat: r.cat, sub: r.sub, tags: r.tags, status: "New", pri: "Medium" };
      how = "Summary of our conversation, written by " + window.PROVIDERS[S.prov].label + ". Check it, then confirm.";
    } catch (e) {
      const w = window.sortByWords(userText);
      it = { id: null, title: firstLine(userText), text: userText, url: "", cat: w.cat, sub: w.sub, tags: w.tags, status: "New", pri: "Medium" };
      how = "The AI summary failed (" + e.message + "). Saved your own words, sorted by matching words.";
    }
    $("talk").close(); openReview(it, how);
  }
  $("talkSend").onclick = () => { const t = $("talkIn").value.trim(); if (!t) return; $("talkIn").value = ""; stopSpeaking(); tState = "think"; tUser(t); };
  $("talkIn").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("talkSend").click(); } });
  $("talkMic").onclick = () => { if (tState === "listen") { tState = "idle"; tStopRec(); $("talkMic").textContent = "🎙️ Talk"; tStatus("Paused. Tap Talk to continue."); } else { stopSpeaking(); tCancel = false; tQuiet = 0; tListen(); } };
  $("talkDone").onclick = tFinish;
  $("talkX").onclick = () => { tCancel = true; tStopRec(); stopSpeaking(); $("talk").close(); toast("Conversation discarded"); };
  $("talk").addEventListener("cancel", () => { tCancel = true; tStopRec(); stopSpeaking(); });

  /* ---------- wish sheet: speak or type ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false;
  function setMic(on) { listening = on; $("mic").setAttribute("aria-pressed", on); $("micLbl").textContent = on ? "Listening… tap to stop" : (SR ? "Tap to speak" : "Voice not supported here"); }
  function startMic() {
    if (!SR) { $("wishNote").textContent = "This browser has no voice typing. Use Chrome on Android or desktop, or type below."; return; }
    if (listening) return;
    rec = new SR(); rec.lang = S.lang; rec.continuous = true; rec.interimResults = true;
    const base = $("wishText").value.trim(); let finals = "";
    rec.onresult = ev => {
      let interim = ""; for (let i = ev.resultIndex; i < ev.results.length; i++) { const r = ev.results[i]; if (r.isFinal) finals += r[0].transcript + " "; else interim += r[0].transcript; }
      $("wishText").value = (base ? base + " " : "") + (finals + interim).trim();
    };
    rec.onerror = ev => { $("wishNote").textContent = ev.error === "not-allowed" ? "Microphone is blocked. Allow it in the browser's site settings." : "Voice problem: " + ev.error; setMic(false); };
    rec.onend = () => setMic(false);
    try { rec.start(); setMic(true); $("wishNote").textContent = ""; } catch (e) { setMic(false); }
  }
  function stopMic() { try { rec && rec.stop(); } catch (e) { } setMic(false); }
  $("mic").onclick = () => listening ? stopMic() : startMic();
  function openWish(auto) {
    $("wishText").value = ""; $("wishUrl").value = ""; $("wishNote").textContent = ""; setMic(false);
    $("wishTitle").textContent = auto ? "Speak, Master. I am listening." : "Write down your idea";
    $("wish").showModal();
    if (auto) setTimeout(startMic, 250); else $("wishText").focus();
  }
  const closeWish = () => { stopMic(); speechSynthesis && speechSynthesis.cancel && speechSynthesis.cancel(); $("wish").close(); };
  $("wishX").onclick = closeWish; $("wishCancel").onclick = closeWish;
  $("typeBtn").onclick = () => openWish(false);

  /* ---------- sorting ---------- */
  function firstLine(t) { const s = t.replace(/\s+/g, " ").trim(); const cut = s.split(/[.!?]\s/)[0]; return (cut.length > 70 ? cut.slice(0, 67) + "…" : cut) || "Untitled idea"; }
  $("wishGo").onclick = async () => {
    stopMic();
    const text = $("wishText").value.trim(), url = $("wishUrl").value.trim();
    if (!text && !url) { $("wishNote").textContent = "Say or type something first."; return; }
    const btn = $("wishGo"); btn.disabled = true; btn.textContent = "Sorting…";
    const words = window.sortByWords(text + " " + url);
    let res = { title: firstLine(text || url), cat: words.cat, sub: words.sub, tags: words.tags, why: "" }, how = "Sorted by matching words.";
    const cfg = S.providers[S.prov];
    if (S.aiOn && cfg?.key) {
      try { const a = await window.sortWithAI(S.prov, cfg, text || url); res = { ...res, ...a, title: a.title || res.title }; how = "Sorted by " + window.PROVIDERS[S.prov].label + ". Check it, then confirm."; }
      catch (e) { how = "AI sorting failed (" + e.message + "). Used word matching instead."; }
    }
    btn.disabled = false; btn.textContent = "Sort it ✨";
    $("wish").close();
    openReview({ id: null, title: res.title, text, url, cat: res.cat, sub: res.sub, tags: res.tags, status: "New", pri: "Medium" }, how);
  };

  /* ---------- review / edit sheet ---------- */
  let editing = null;
  function fillCat(sel, cur) { sel.innerHTML = window.TAXONOMY.map(c => `<option${c.name === cur ? " selected" : ""}>${esc(c.name)}</option>`).join(""); }
  function fillSub(catName, cur) { const subs = Object.keys(window.catByName(catName).subs); $("rSub").innerHTML = subs.map(s => `<option${s === cur ? " selected" : ""}>${esc(s)}</option>`).join(""); }
  $("rCat").onchange = () => fillSub($("rCat").value);
  $("rStat").innerHTML = window.STATUSES.map(s => `<option>${s}</option>`).join("");
  function openReview(it, how) {
    editing = it; const isNew = !it.id;
    $("revTitle").textContent = isNew ? "Where shall I keep it?" : "Edit idea";
    $("revHow").textContent = how || ""; $("revSave").textContent = isNew ? "Grant wish ✨" : "Save";
    $("revDel").hidden = isNew;
    $("rTitle").value = it.title || ""; fillCat($("rCat"), it.cat); fillSub(it.cat, it.sub);
    $("rStat").value = it.status; $("rPri").value = it.pri; $("rTags").value = (it.tags || []).join(", ");
    $("rUrl").value = it.url || ""; $("rText").value = it.text || ""; $("review").showModal();
  }
  $("revX").onclick = () => $("review").close();
  $("revSave").onclick = () => {
    const d = { title: $("rTitle").value.trim() || firstLine($("rText").value), cat: $("rCat").value, sub: $("rSub").value, status: $("rStat").value, pri: $("rPri").value,
      tags: $("rTags").value.split(",").map(t => t.trim().replace(/^#/, "").toLowerCase()).filter(Boolean), url: $("rUrl").value.trim(), text: $("rText").value.trim() };
    const isNew = !editing.id;
    if (isNew) items.unshift({ id: uid(), fav: false, added: Date.now(), ...d }); else Object.assign(items.find(i => i.id === editing.id), d);
    saveItems(); $("review").close();
    if (isNew) { const m = "Your wish is granted, Master."; say(m); speak(m); toast("Saved in " + d.cat + " › " + d.sub); go("lamp"); } else { toast("Saved"); renderVault(); }
  };
  $("revDel").onclick = () => { const id = editing.id; $("review").close(); del(id); };

  /* ---------- vault ---------- */
  let fcat = "";
  function renderStats() {
    const n = items.length, nw = items.filter(i => i.status === "New").length, dn = items.filter(i => i.status === "Doing").length;
    $("stats").innerHTML = `<div class="stat"><b>${n}</b><span>Treasures</span></div><div class="stat"><b>${nw}</b><span>New</span></div><div class="stat"><b>${dn}</b><span>Doing</span></div>`;
  }
  function renderChips() {
    $("chips").innerHTML = `<button class="chip" role="tab" aria-selected="${fcat === ""}" data-c="" type="button">All</button>` +
      window.TAXONOMY.map(c => `<button class="chip" role="tab" aria-selected="${fcat === c.name}" data-c="${esc(c.name)}" style="--g:${c.gem}" type="button"><i class="gem"></i>${esc(c.name)}</button>`).join("");
    $("chips").querySelectorAll(".chip").forEach(b => b.onclick = () => { fcat = b.dataset.c; $("fsub").value = ""; renderVault(); });
  }
  function fillFilters() {
    const subs = fcat ? Object.keys(window.catByName(fcat).subs) : [...new Set(window.TAXONOMY.flatMap(c => Object.keys(c.subs)))];
    const cs = $("fsub").value; $("fsub").innerHTML = '<option value="">All sub-categories</option>' + subs.map(s => `<option>${esc(s)}</option>`).join(""); $("fsub").value = subs.includes(cs) ? cs : "";
    if (!$("fstat").options.length || $("fstat").options.length === 1) window.STATUSES.forEach(s => $("fstat").add(new Option(s, s)));
    const tags = [...new Set(items.flatMap(i => i.tags || []))].sort(), ct = $("ftag").value;
    $("ftag").innerHTML = '<option value="">Any tag</option>' + tags.map(t => `<option>${esc(t)}</option>`).join(""); $("ftag").value = tags.includes(ct) ? ct : "";
  }
  function renderVault() {
    renderChips(); fillFilters();
    const q = $("q").value.toLowerCase().trim(), sub = $("fsub").value, st = $("fstat").value, tg = $("ftag").value;
    const list = items.filter(i => (!fcat || i.cat === fcat) && (!sub || i.sub === sub) && (!st || i.status === st) && (!tg || (i.tags || []).includes(tg)) &&
      (!q || [i.title, i.text, i.url, i.cat, i.sub, (i.tags || []).join(" ")].join(" ").toLowerCase().includes(q)))
      .sort((a, b) => (b.fav - a.fav) || (b.added - a.added));
    $("count").textContent = items.length ? `${list.length} of ${items.length} treasures` : "";
    if (!list.length) { $("list").innerHTML = `<div class="empty"><img src="img/chest.jpg" alt=""><p>${items.length ? "Nothing matches. Try fewer filters." : "The chest is empty. Rub the lamp and tell the genie your first idea."}</p></div>`; return; }
    $("list").innerHTML = list.map(i => {
      const c = window.catByName(i.cat), y = ytId(i.url), d = new Date(i.added).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
      return `<article class="card" style="--g:${c.gem}"><h3>${i.fav ? "⭐" : '<i class="gem" style="margin-top:4px"></i>'}<span>${esc(i.title)}</span></h3>
      <div class="meta">${esc(i.cat)} › ${esc(i.sub)} · ${esc(i.pri)} · ${d}</div>
      ${y ? `<img class="th" loading="lazy" src="https://i.ytimg.com/vi/${y}/mqdefault.jpg" alt="">` : ""}
      ${i.url ? `<a href="${esc(i.url)}" target="_blank" rel="noopener noreferrer">${esc(i.url)}</a>` : ""}
      ${i.text ? `<p>${esc(i.text.length > 260 ? i.text.slice(0, 257) + "…" : i.text)}</p>` : ""}
      ${(i.tags || []).length ? `<div class="tags">${i.tags.map(t => `<span class="tag">#${esc(t)}</span>`).join("")}</div>` : ""}
      <div class="acts"><select data-st="${i.id}" aria-label="Status">${window.STATUSES.map(s => `<option${s === i.status ? " selected" : ""}>${s}</option>`).join("")}</select>
      <button type="button" data-fav="${i.id}">${i.fav ? "Unstar" : "⭐ Star"}</button><button type="button" data-ed="${i.id}">Edit</button><button type="button" data-del="${i.id}">Delete</button></div></article>`;
    }).join("");
  }
  $("list").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.fav) { const i = items.find(x => x.id === b.dataset.fav); i.fav = !i.fav; saveItems(); renderVault(); }
    if (b.dataset.ed) openReview({ ...items.find(x => x.id === b.dataset.ed) });
    if (b.dataset.del) del(b.dataset.del);
  });
  $("list").addEventListener("change", e => { const s = e.target.dataset.st; if (s) { items.find(x => x.id === s).status = e.target.value; saveItems(); renderStats(); } });
  ["q", "fsub", "fstat", "ftag"].forEach(id => $(id).addEventListener("input", renderVault));
  function del(id) {
    const idx = items.findIndex(i => i.id === id), it = items[idx]; items.splice(idx, 1); saveItems(); renderVault(); renderStats();
    toast("Deleted", () => { items.splice(idx, 0, it); saveItems(); renderVault(); renderStats(); });
  }
  $("pickBtn").onclick = () => {
    const pool = items.filter(i => i.status === "New" || i.status === "Exploring");
    if (!pool.length) { say("Your chest has nothing waiting, Master. Make a new wish!"); toast("No unfinished ideas yet"); return; }
    const it = pool[Math.floor(Math.random() * pool.length)]; say("How about this one, Master: " + it.title); openReview({ ...it }, "The genie picked this idea for you.");
  };

  /* ---------- settings ---------- */
  function provCfg() { return S.providers[S.prov] || (S.providers[S.prov] = {}); }
  function showProv() {
    const p = window.PROVIDERS[S.prov], c = provCfg();
    $("key").value = c.key || ""; $("model").value = c.model || ""; $("model").placeholder = p.model || "model name";
    $("url").value = c.url || ""; $("url").placeholder = p.url || "https://…/v1/chat/completions"; $("urlWrap").style.display = S.prov === "custom" ? "block" : "none";
  }
  $("prov").innerHTML = Object.entries(window.PROVIDERS).map(([k, p]) => `<option value="${k}">${esc(p.label)}</option>`).join("");
  $("prov").value = S.prov; $("aiOn").checked = S.aiOn; $("webOn").checked = S.webOn; $("pitch").value = S.pitch; $("rate").value = S.rate; $("lang").value = S.lang; $("genieVoice").checked = S.genieVoice; showProv();
  $("prov").onchange = () => { S.prov = $("prov").value; saveSet(); showProv(); };
  $("aiOn").onchange = () => { S.aiOn = $("aiOn").checked; saveSet(); };
  $("webOn").onchange = () => { S.webOn = $("webOn").checked; saveSet(); };
  $("pitch").oninput = () => { S.pitch = +$("pitch").value; saveSet(); };
  $("rate").oninput = () => { S.rate = +$("rate").value; saveSet(); };
  $("voiceSel").onchange = () => { S.voiceName = $("voiceSel").value; saveSet(); };
  $("engine").onchange = () => { S.engine = $("engine").value; cloudWarned = false; saveSet(); showEngine(); };
  $("cloudVoice").onchange = () => { S.cloudVoice[S.engine] = $("cloudVoice").value; saveSet(); };
  $("oaKey").addEventListener("input", () => { S.oaKey = $("oaKey").value.trim(); saveSet(); });
  function showEngine() {
    const c = CLOUD[S.engine]; $("cvWrap").style.display = c ? "block" : "none"; $("oaWrap").style.display = S.engine === "openai" ? "block" : "none"; $("bvWrap").style.display = c ? "none" : "block";
    if (c) { $("cloudVoice").innerHTML = c.voices.map(v => `<option>${v}</option>`).join(""); $("cloudVoice").value = S.cloudVoice[S.engine] || c.def; }
  }
  $("engine").value = S.engine; $("oaKey").value = S.oaKey; showEngine();
  $("testVoice").onclick = () => speak("Yes Master. I have guarded this treasure for a thousand years. Tell me, what idea shall we keep tonight?");
  function fillVoices() {
    const list = voices.filter(v => /^(en|hi|mr)/i.test(v.lang));
    $("voiceSel").innerHTML = '<option value="">Automatic (deep male if available)</option>' + list.map(v => `<option value="${esc(v.name)}">${esc(v.name)} (${esc(v.lang)})</option>`).join("");
    $("voiceSel").value = S.voiceName;
  }
  fillVoices();
  $("lang").onchange = () => { S.lang = $("lang").value; saveSet(); };
  $("genieVoice").onchange = () => { S.genieVoice = $("genieVoice").checked; saveSet(); };
  ["key", "model", "url"].forEach(id => $(id).addEventListener("input", () => { provCfg()[id] = $(id).value.trim(); saveSet(); }));
  $("showKey").onclick = () => { const h = $("key").type === "password"; $("key").type = h ? "text" : "password"; $("showKey").textContent = h ? "Hide" : "Show"; };
  $("testAi").onclick = async () => {
    $("aiMsg").textContent = "Testing…";
    try { const r = await window.sortWithAI(S.prov, provCfg(), "Idea: backtest a Nifty weekly calendar spread"); $("aiMsg").textContent = "Works. Filed under " + r.cat + " › " + r.sub; }
    catch (e) { $("aiMsg").textContent = "Failed: " + e.message; }
  };
  $("taxo").innerHTML = window.TAXONOMY.map(c => `<details><summary><i class="gem" style="--g:${c.gem}"></i>${c.icon} ${esc(c.name)}</summary><ul>${Object.keys(c.subs).map(s => `<li>${esc(s)}</li>`).join("")}</ul></details>`).join("");
  $("exportBtn").onclick = () => {
    const blob = new Blob([JSON.stringify({ app: "idea-vault", version: 2, exported: new Date().toISOString(), items }, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "idea-vault-" + new Date().toISOString().slice(0, 10) + ".json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $("importBtn").onclick = () => $("importFile").click();
  $("importFile").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const j = JSON.parse(await f.text()); const inc = (j.items || []).filter(i => i && i.id && i.title); const have = new Set(items.map(i => i.id)); const add = inc.filter(i => !have.has(i.id)); items = add.concat(items); saveItems(); toast("Imported " + add.length + " ideas"); renderStats(); }
    catch (err) { toast("That file could not be read"); }
    e.target.value = "";
  };

  /* ---------- boot ---------- */
  renderStats(); go("lamp");
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => { });
})();
