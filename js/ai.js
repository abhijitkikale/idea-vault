/* Optional AI sorting. The key stays in this browser (localStorage) and is sent only to the provider you choose.
   If a call fails (wrong key, network, or the provider blocks browser calls), the app falls back to word matching. */
window.PROVIDERS = {
  claude:   { label: "Claude (Anthropic)",  kind: "anthropic", url: "https://api.anthropic.com/v1/messages", model: "claude-haiku-5-5" },
  gemini:   { label: "Google Gemini",       kind: "gemini",    url: "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent", model: "gemini-flash-latest" },
  grok:     { label: "Grok (xAI)",          kind: "openai",    url: "https://api.x.ai/v1/chat/completions", model: "grok-3-mini" },
  deepseek: { label: "DeepSeek",            kind: "openai",    url: "https://api.deepseek.com/chat/completions", model: "deepseek-chat" },
  qwen:     { label: "Qwen (Alibaba)",      kind: "openai",    url: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions", model: "qwen-plus" },
  nvidia:   { label: "NVIDIA NIM",          kind: "openai",    url: "https://integrate.api.nvidia.com/v1/chat/completions", model: "meta/llama-3.1-70b-instruct" },
  custom:   { label: "Other (OpenAI-style)", kind: "openai",   url: "", model: "" }
};

(function () {
  function taxonomyText() {
    return window.TAXONOMY.map(c => c.name + ": " + Object.keys(c.subs).join(" | ")).join("\n");
  }
  const SYSTEM = "You file a person's spoken ideas into their personal vault. Reply with ONLY one JSON object, no prose: " +
    '{"title":"short title under 8 words","category":"exact category name","sub":"exact sub-category name","tags":["up to 5 lowercase tags"],"why":"one short line on why it matters or the next step"}. ' +
    "Use only the categories and sub-categories listed. If nothing fits use Other / Unsorted.\n\nCATEGORIES:\n";

  async function call(p, cfg, userText) {
    const model = cfg.model || p.model;
    const url = (cfg.url || p.url).replace("{model}", encodeURIComponent(model));
    const sys = SYSTEM + taxonomyText();
    let res, body;
    if (p.kind === "anthropic") {
      res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-api-key": cfg.key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
        body: JSON.stringify({ model, max_tokens: 400, system: sys, messages: [{ role: "user", content: userText }] }) });
      body = await res.json(); if (!res.ok) throw new Error(body.error?.message || res.status);
      return body.content?.map(b => b.text || "").join("") || "";
    }
    if (p.kind === "gemini") {
      res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": cfg.key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: "user", parts: [{ text: userText }] }], generationConfig: { maxOutputTokens: 400 } }) });
      body = await res.json(); if (!res.ok) throw new Error(body.error?.message || res.status);
      return body.candidates?.[0]?.content?.parts?.map(x => x.text || "").join("") || "";
    }
    res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + cfg.key },
      body: JSON.stringify({ model, max_tokens: 400, temperature: 0.2, messages: [{ role: "system", content: sys }, { role: "user", content: userText }] }) });
    body = await res.json(); if (!res.ok) throw new Error(body.error?.message || res.status);
    return body.choices?.[0]?.message?.content || "";
  }

  /* Returns { title, cat, sub, tags, why } or throws */
  window.sortWithAI = async function (providerId, cfg, text) {
    const p = window.PROVIDERS[providerId];
    if (!p || !cfg?.key) throw new Error("No API key saved");
    const raw = await call(p, cfg, text);
    const m = raw.match(/\{[\s\S]*\}/); if (!m) throw new Error("The model did not return JSON");
    const j = JSON.parse(m[0]);
    const cat = window.TAXONOMY.find(c => c.name.toLowerCase() === String(j.category || "").toLowerCase());
    if (!cat) throw new Error("Unknown category: " + j.category);
    const sub = Object.keys(cat.subs).find(s => s.toLowerCase() === String(j.sub || "").toLowerCase()) || Object.keys(cat.subs)[0];
    return { title: String(j.title || "").slice(0, 80), cat: cat.name, sub, tags: (j.tags || []).map(t => String(t).toLowerCase().replace(/^#/, "")).slice(0, 5), why: String(j.why || "") };
  };
})();
