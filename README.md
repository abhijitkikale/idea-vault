# Idea Vault

A personal idea keeper with an Aladdin's cave theme. Rub the lamp, the genie says *"Yes Master, what can I do for you today?"*, you speak your idea, and it is filed under a category and sub-category. Find it again later with search and filters.

No account, no server, no ads. Everything is stored in your own browser. Plain HTML, CSS and JavaScript, no build step. Installable on Android (Chrome: Install app) and iPhone (Safari: Share, Add to Home Screen), and works offline.

## How it works
- **Rub the lamp** (swipe over it, or tap the button). The genie greets you once for each new idea.
- **Live conversation (with an AI key).** The genie talks back in a deep voice, asks one question at a time, suggests a category and sub-category, offers ideas and facts (and can search online with Claude or Gemini), and when you say "that's all" it writes a summary for you to confirm.
- **Speak or type.** Voice typing uses the browser's speech feature (best in Chrome). Choose English, Hindi or Marathi in Settings.
- **Auto-sorting.** By default the app matches words against a category map. Optionally add an API key and let an AI model sort and title the idea.
- **Confirm.** You see the suggested category, sub-category, tags and title, change anything, then "Grant wish".
- **Vault.** Search, filter by category, sub-category, status and tag, star favourites, change status (New, Exploring, Doing, Done, Dropped), delete with Undo. YouTube links show a thumbnail.
- **Genie's pick.** Suggests one of your unfinished ideas.
- **Backup.** Export and import a JSON file.

## Categories
Trading & Markets, Property & Land, Claude & AI Tools, Content & Video, Health & Fitness, Apps & Tools to Build, Career & Learning, Travel & Places, Money, Tax & Insurance, Home & Family, Other. Each has sub-categories; see `js/categories.js` to edit them.

## AI keys (optional)
Settings has a box for a key from Claude, Google Gemini, Grok (xAI), DeepSeek, Qwen, NVIDIA NIM, or any OpenAI-style endpoint. The key is kept in this browser's local storage and sent only to the service you pick. Some services block calls made directly from a web page (CORS); if a call fails the app falls back to word matching. Do not use a key you cannot afford to lose on a shared computer.

## Run it
Open `index.html`, or serve the folder:
```
python -m http.server 8000
```
then visit `http://127.0.0.1:8000`. Voice typing and install need `http://localhost` or `https`.

## Put it online (GitHub Pages)
Repo Settings, Pages, deploy from branch `main`, folder `/ (root)`. Then open the page on your phone and add it to the Home Screen.

## Privacy
Ideas never leave the device, except: voice typing (the browser's speech service) and AI sorting (only if you add a key).
