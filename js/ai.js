/* AI layer. The key stays in this browser (localStorage) and is sent only to the provider you choose.
   Used for (1) the live conversation with the genie, (2) the final summary, (3) one-shot sorting.
   If a call fails (wrong key, no network, or the provider blocks browser calls) the app falls back to word matching. */
window.PROVIDERS = {
  claude:   { label: "Claude (Anthropic)",  kind: "anthropic", url: "https://api.anthropic.com/v1/messages", model: "claude-sonnet-5-5", search: true },
  gemini:   { label: "Google Gemini",       kind: "gemini",    url: "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent", model: "gemini-flash-latest", search: true },
  grok:     { label: "Grok (xAI)",          kind: "openai",    url: "https://api.x.ai/v1/chat/completions", model: "grok-3-mini" },
  deepseek: { label: "DeepSeek",            kind: "openai",    url: "https://api.deepseek.com/chat/completions", model: "deepseek-chat" },
  qwen:     { label: "Qwen (Alibaba)",      kind: "openai",    url: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions", model: "qwen-plus" },
  nvidia:   { label: "NVIDIA NIM",          kind: "openai",    url: "https://integrate.api.nvidia.com/v1/chat/completions", model: "meta/llama-3.1-70b-instruct" },
  custom:   { label: "Other (OpenAI-style)", kind: "openai",   url: "", model: "" }
};

(function () {
  const taxonomyText = () => window.TAXONOMY.map(c => c.name + ": " + Object.keys(c.subs).join(" | ")).join("\n");

  /* One chat turn. messages = [{role:"user"|"assistant", content}]. Returns the reply text. */
  async function chat(providerId, cfg, { system, messages, search, maxTokens }) {
    const p = window.PROVIDERS[providerId];
    if (!p || !cfg?.key) throw new Error("No API key saved");
    const model = cfg.model || p.model, url = (cfg.url || p.url).replace("{model}", encodeURIComponent(model)), max = maxTokens || 500;
    let res, body;
    if (p.kind === "anthropic") {
      const req = { model, max_tokens: max, system, messages };
      if (search) req.tools = [{ type: "web_search_20250305", name: "web_search", max_uses: 3 }];
      res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-api-key": cfg.key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify(req) });
      body = await res.json(); if (!res.ok) throw new Error(body.error?.message || res.status);
      return (body.content || []).filter(b => b.type === "text").map(b => b.text).join("").trim();
    }
    if (p.kind === "gemini") {
      const req = { systemInstruction: { parts: [{ text: system }] }, contents: messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })), generationConfig: { maxOutputTokens: max } };
      if (search) req.tools = [{ google_search: {} }];
      res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": cfg.key }, body: JSON.stringify(req) });
      body = await res.json(); if (!res.ok) throw new Error(body.error?.message || res.status);
      return (body.candidates?.[0]?.content?.parts || []).map(x => x.text || "").join("").trim();
    }
    res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + cfg.key },
      body: JSON.stringify({ model, max_tokens: max, temperature: 0.6, messages: [{ role: "system", content: system }, ...messages] }) });
    body = await res.json(); if (!res.ok) throw new Error(body.error?.message || res.status);
    return (body.choices?.[0]?.message?.content || "").trim();
  }
  window.chatAI = chat;

  window.GENIE_SYSTEM = () =>
    "You are the Genie of the Idea Vault, speaking by voice with your Master about an idea they want to keep. " +
    "Voice: a deep, calm, wise adult. Warm but weighty, never childish, never cartoonish. Say 'Master' only now and then. " +
    "Style: spoken language, 1 to 3 short sentences, at most 45 words, no lists, no markdown, no emojis. Reply in the language the Master speaks. " +
    "Method: listen, then ask ONE sharp follow-up question at a time to understand the idea (goal, why now, who it is for, next step). " +
    "Early on, suggest which category and sub-category it belongs in and why, using ONLY this list, and ask if they agree. " +
    "Where useful, offer one concrete fact, tool, example or related idea you know" + " (or find online if searching is available), and say plainly when you are unsure. " +
    "Never invent links, prices or statistics. When the Master says they are done, answer with one short closing line and tell them you will write the summary.\n\nCATEGORIES:\n" + taxonomyText();

  function pickCat(j) {
    const cat = window.TAXONOMY.find(c => c.name.toLowerCase() === String(j.category || "").toLowerCase());
    if (!cat) throw new Error("Unknown category: " + j.category);
    const sub = Object.keys(cat.subs).find(s => s.toLowerCase() === String(j.sub || "").toLowerCase()) || Object.keys(cat.subs)[0];
    return { cat: cat.name, sub };
  }
  const parseJson = raw => { const m = raw.match(/\{[\s\S]*\}/); if (!m) throw new Error("The model did not return JSON"); return JSON.parse(m[0]); };
  const tagList = j => (j.tags || []).map(t => String(t).toLowerCase().replace(/^#/, "")).slice(0, 6);

  /* Final summary of a whole conversation. */
  window.summarizeWithAI = async function (providerId, cfg, transcript) {
    const system = "Turn this voice conversation between a person (Master) and their genie into a vault entry. Reply with ONLY one JSON object: " +
      '{"title":"under 8 words","category":"exact category name","sub":"exact sub-category name","tags":["up to 6 lowercase tags"],"summary":"3 to 5 plain sentences: the idea, the key points discussed, and any suggestions or facts the genie gave","next_steps":["up to 4 short actions"]}. ' +
      "Write the summary in the language the Master used. Use only these categories:\n" + taxonomyText();
    const raw = await chat(providerId, cfg, { system, messages: [{ role: "user", content: transcript }], maxTokens: 700 });
    const j = parseJson(raw);
    return { ...pickCat(j), title: String(j.title || "").slice(0, 80), tags: tagList(j), summary: String(j.summary || ""), next: (j.next_steps || []).map(String).slice(0, 4) };
  };

  /* One-shot sort of a typed or dictated note (no conversation). */
  window.sortWithAI = async function (providerId, cfg, text) {
    const system = 'You file a person\'s ideas into their vault. Reply with ONLY one JSON object: {"title":"under 8 words","category":"exact category name","sub":"exact sub-category name","tags":["up to 5 lowercase tags"]}. Use only:\n' + taxonomyText();
    const j = parseJson(await chat(providerId, cfg, { system, messages: [{ role: "user", content: text }], maxTokens: 300 }));
    return { ...pickCat(j), title: String(j.title || "").slice(0, 80), tags: tagList(j) };
  };
})();
