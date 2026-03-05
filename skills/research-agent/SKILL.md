# Research Agent Skill

Comprehensive web research and analysis.

## What It Does

- Web search via Brave API
- Content extraction via r.jina.ai
- Reddit monitoring (.json endpoint)
- Synthesis and report generation

## Requirements

- Node.js 18+
- Brave Search API key (optional, has free tier)

## Usage

```bash
node research.js "openclaw ai agent"
node reddit-monitor.js
```

## Files

- `research.js` - Web search and extraction
- `reddit-monitor.js` - Reddit scanning
- `synthesize.js` - Report generation

## Output

Generates markdown reports in `~/research-output/`

## License

MIT
