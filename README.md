# Spec Compass

Ask questions about Markdown requirements and trace the answers back to source passages. Run browser regression tests with a portable Codex skill.

[Try the browser demo](https://karthik1210100.github.io/spec-compass/) · [Tester skill](skills/qa-journeys/SKILL.md) · [Sample test plan](tests/journeys.json)

![Chrome showing a refund question with expanded evidence](preview.png)

## Run locally

Use Node.js 22 or newer. The app itself has no npm dependencies.

```sh
git clone https://github.com/karthik1210100/spec-compass.git
cd spec-compass
npm start
```

Open http://127.0.0.1:4180. Load up to 30 Markdown or text files (1 MB combined). A selection replaces the example library. Ask a question, expand Evidence and download a JSON report. Reload to clear local documents. The report contains the question and retrieved text, so review it before sharing.

## Retrieval and generation

The hosted demo runs retrieval in your tab and returns exact excerpts. The parser splits headings and chunks sections at 1,200 UTF-16 code units. BM25 ranks passages with extra weight on titles. Up to three matches are returned. Exact term matching can miss synonyms or select incidental matches. A question with no matching terms produces no answer.

For generative RAG, run the local Node server with a local Ollama instance on port 11434. Install a model with `ollama pull qwen2.5:3b` or set `OLLAMA_MODEL` to an installed local model before starting the server. Click **Generate with local Ollama** to send the question and selected evidence through the loopback server. No API key is required. Use a local model and trusted documents. The client rejects missing or out-of-range citation numbers but cannot guarantee the cited text supports each claim. Verify answers against the source. The screenshot shows local mode.

## Automated QA

```sh
npm ci
npm test
npx playwright install chromium
# Keep npm start running in another terminal
npm run qa
node tests/upload.mjs
```

Use `HEADED=1 BROWSER_CHANNEL=chrome npm run qa` to watch installed Google Chrome. Each case starts in a fresh context. Inspect the per-run screenshots and report.json in qa-results. Failures return a nonzero exit status. The upload test simulates a model reply. CI runs these checks and stores browser artifacts for seven days.

## Reuse the tester skill

Copy the complete skills/qa-journeys folder into ~/.codex/skills/ or a project's .agents/skills/ directory. Install Playwright in the target project. Example prompt for Codex

> $qa-journeys Test the local checkout against the acceptance criteria in specs/checkout.md. Use synthetic orders. Save the JSON journeys, run them and show screenshots for any failures.

You can also run the JSON plan directly from the target project with `node /path/to/qa-journeys/scripts/run.mjs plan.json`. The runner accepts localhost or 127.0.0.1 over HTTP and blocks cross-origin HTTP requests. Use disposable test data. Browser actions can change application state.

MIT licensed.
