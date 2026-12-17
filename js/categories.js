/* Idea Vault: the category map. Each category has a gem colour and sub-categories.
   Each sub-category carries keywords used by the offline "word matching" sorter. */
window.TAXONOMY = [
  { id: "trading", name: "Trading & Markets", icon: "💹", gem: "#f2b632", subs: {
    "Nifty & Indian options": ["nifty", "banknifty", "bank nifty", "expiry", "0dte", "option", "options", "calendar spread", "straddle", "strangle", "sensex", "fyers", "india vix", "theta", "iron condor"],
    "US markets & SPY": ["spy", "qqq", "s&p", "sp500", "nasdaq", "us market", "ibkr", "interactive brokers", "wall street", "fed", "fomc"],
    "Bitcoin & crypto": ["bitcoin", "btc", "crypto", "ethereum", "eth", "deribit", "binance", "altcoin"],
    "Gold & futures": ["gold", "mgc", "mnq", "nq", "futures", "comex", "silver", "crude", "es futures"],
    "Order flow & ATAS": ["order flow", "orderflow", "atas", "footprint", "delta", "heatmap", "dom", "level 2", "l2", "volume profile", "absorption", "gex", "gamma"],
    "Indicators & Pine scripts": ["indicator", "pine", "pine script", "tradingview", "ema", "rsi", "macd", "vwap", "supertrend", "smartscript", "oscillator"],
    "Screeners & momentum": ["screener", "chartink", "stockbee", "momentum", "qullamaggie", "scan", "scanner", "breakout", "swing", "relative strength", "rrg", "alpha"],
    "Backtests & strategies": ["backtest", "strategy", "win rate", "drawdown", "edge", "probability", "algo", "trading bot", "paper trade", "paper trading"],
    "Mutual funds & portfolio": ["mutual fund", "nav", "sip", "smallcase", "portfolio", "etf", "allocation", "dividend", "index fund"],
    "Journal & psychology": ["journal", "discipline", "psychology", "risk", "position size", "position sizing", "review", "revenge trade"]
  }},
  { id: "property", name: "Property & Land", icon: "🏞️", gem: "#2fbf71", subs: {
    "Land & plots": ["land", "plot", "naina", "tps", "cidco", "panvel", "karjat", "zoning", "acre", "airport"],
    "Apartments & rentals": ["apartment", "flat", "rent", "rental", "budapest", "lease", "bhk", "landlord"],
    "Redevelopment & society": ["redevelopment", "society", "builder", "tenant", "developer"],
    "Property scanners": ["listing", "property scanner", "99acres", "magicbricks", "housing.com", "commercial space"]
  }},
  { id: "ai", name: "Claude & AI Tools", icon: "🤖", gem: "#3d7bff", subs: {
    "Claude Code & skills": ["claude code", "claude", "skill", "hook", "plugin", "mcp", "agent", "subagent", "anthropic"],
    "Free & cheaper models": ["deepseek", "openrouter", "qwen", "grok", "gemini", "nvidia", "ollama", "free model", "local model", "llama", "kimi"],
    "AI video & images": ["video", "runway", "ltx", "veo", "sora", "image generation", "midjourney", "comfyui", "text to video"],
    "Automation & agents": ["automation", "workflow", "n8n", "zapier", "scraper", "scraping", "api", "cron"],
    "Reverse engineering": ["reverse engineer", "reverse engineering", "decompile", "frida", "apk", "rea"],
    "Prompts & learning": ["prompt", "prompting", "tutorial", "context", "rag", "embedding"]
  }},
  { id: "content", name: "Content & Video", icon: "🎬", gem: "#e0454f", subs: {
    "YouTube": ["youtube", "channel", "thumbnail", "transcript", "shorts", "subscribers", "monetise", "monetize"],
    "Short videos & stories": ["reel", "short video", "story", "script", "hindi", "teacher", "narration"],
    "LinkedIn & social": ["linkedin", "post", "instagram", "twitter", "followers", "personal brand", "facebook"],
    "Live streaming": ["stream", "streaming", "obs", "live stream", "overlay"],
    "Editing & design": ["edit", "editing", "canva", "capcut", "design", "logo", "poster"]
  }},
  { id: "health", name: "Health & Fitness", icon: "💪", gem: "#ff7a59", subs: {
    "Gym & workouts": ["gym", "workout", "squat", "bench", "deadlift", "reps", "sets", "protein", "training"],
    "Body & weight": ["weight", "bmi", "scale", "body fat", "waist", "bluetooth scale"],
    "Diet & sleep": ["diet", "calories", "sleep", "fasting", "supplement", "vitamin"],
    "Doctor & checkups": ["doctor", "checkup", "blood test", "medicine", "hospital"]
  }},
  { id: "apps", name: "Apps & Tools to Build", icon: "🛠️", gem: "#9b6bff", subs: {
    "Mobile apps": ["app", "android", "iphone", "pwa", "expo", "react native", "ios"],
    "Web tools": ["website", "web app", "dashboard", "html", "tool", "converter", "calculator"],
    "Games & fun": ["game", "tambola", "housie", "quiz", "puzzle"],
    "Utilities": ["cleaner", "pdf", "scanner app", "utility", "backup", "storage"]
  }},
  { id: "career", name: "Career & Learning", icon: "🎓", gem: "#26c6da", subs: {
    "Jobs & offers": ["job", "offer", "interview", "salary", "resume", "cv", "qatar", "schlumberger", "slb", "role", "hiring"],
    "Oil & gas": ["oil", "gas", "field development", "upstream", "subsea", "pipeline", "project management", "epc", "interface"],
    "Courses & skills": ["course", "learn", "certificate", "udemy", "skill", "book", "lecture", "study"],
    "Networking": ["network", "mentor", "contact", "connection", "referral"]
  }},
  { id: "travel", name: "Travel & Places", icon: "🧭", gem: "#f08c3a", subs: {
    "Trips & holidays": ["trip", "holiday", "vacation", "itinerary", "beach", "hill station", "flight", "hotel", "resort", "vietnam"],
    "Visas & documents": ["visa", "passport", "embassy", "immigration", "entry requirement"],
    "Restaurants & cafes": ["restaurant", "cafe", "dinner", "brunch", "rooftop"],
    "Weekend & local": ["weekend", "day trip", "temple", "fort", "trek", "waterfall", "picnic"]
  }},
  { id: "money", name: "Money, Tax & Insurance", icon: "🪙", gem: "#c8a24a", subs: {
    "Income tax": ["tax", "itr", "deduction", "filing", "80c", "capital gains", "tds"],
    "Insurance": ["insurance", "policy", "premium", "lic", "medical cover", "term plan", "claim"],
    "Banking & loans": ["bank", "loan", "emi", "credit card", "mortgage", "fd", "fixed deposit"],
    "Legal & documents": ["agreement", "notary", "legal", "noc", "affidavit", "stamp duty"]
  }},
  { id: "home", name: "Home & Family", icon: "🏠", gem: "#d65db1", subs: {
    "Home design": ["interior", "furniture", "kitchen", "bedroom", "decor", "paint", "lighting", "sofa", "wardrobe", "home design"],
    "Smart home & gadgets": ["smart home", "alexa", "sensor", "camera", "gadget", "appliance", "gizmo"],
    "Family & kids": ["daughter", "wife", "kids", "school", "birthday", "anushka", "family"],
    "Gifts & events": ["gift", "anniversary", "party", "wedding", "festival", "diwali"]
  }},
  { id: "other", name: "Other / Unsorted", icon: "✨", gem: "#8c93a8", subs: {
    "Random thoughts": [],
    "To think about": []
  }}
];

window.STATUSES = ["New", "Exploring", "Doing", "Done", "Dropped"];

(function () {
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rules = [];
  for (const c of window.TAXONOMY) for (const [sub, kws] of Object.entries(c.subs))
    for (const k of kws) rules.push({ cat: c.name, sub, kw: k, re: new RegExp("(^|[^a-z0-9])" + esc(k) + "(s|es)?($|[^a-z0-9])", "i") });

  /* Offline word-matching sorter: returns { cat, sub, tags, confidence } */
  window.sortByWords = function (text) {
    const t = " " + text.toLowerCase() + " ";
    const subScore = {}, catScore = {}, hits = {};
    for (const r of rules) {
      if (!r.re.test(t)) continue;
      const w = r.kw.includes(" ") ? 3 : (r.kw.length <= 3 ? 1 : 2);
      const key = r.cat + "||" + r.sub;
      subScore[key] = (subScore[key] || 0) + w;
      catScore[r.cat] = (catScore[r.cat] || 0) + w;
      (hits[key] = hits[key] || []).push(r.kw);
    }
    const bestCat = Object.entries(catScore).sort((a, b) => b[1] - a[1])[0];
    if (!bestCat) return { cat: "Other / Unsorted", sub: "Random thoughts", tags: [], confidence: 0 };
    const cat = bestCat[0];
    const bestSub = Object.entries(subScore).filter(([k]) => k.startsWith(cat + "||")).sort((a, b) => b[1] - a[1])[0];
    const sub = bestSub[0].split("||")[1];
    const tags = [...new Set(Object.entries(hits).filter(([k]) => k.startsWith(cat + "||")).flatMap(([, v]) => v))].slice(0, 5);
    return { cat, sub, tags, confidence: Math.min(1, bestCat[1] / 6) };
  };

  window.catByName = n => window.TAXONOMY.find(c => c.name === n) || window.TAXONOMY[window.TAXONOMY.length - 1];
})();
