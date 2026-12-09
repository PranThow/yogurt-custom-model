# yogurt-custom-model

A fork of [Yogurt](https://github.com/FrigadeHQ/yogurt) with four additions, all under **Settings → Beta**. The own-server support and the Thai fixes are built on [Ruchkung/yogurt-thai](https://github.com/Ruchkung/yogurt-thai) (MIT).

## Your own AI servers

Two servers, each an address with an optional model name and API key. A blank address uses Yogurt's own model.

- **Speech server.** Either whisper-server (`http://127.0.0.1:8178`, posting to `/inference`), or any OpenAI-style `…/audio/transcriptions` API, for example `https://api.groq.com/openai/v1/audio/transcriptions` or `https://api.opentyphoon.ai/v1/audio/transcriptions`. When an API refuses `verbose_json`, Yogurt asks for plain text from then on and makes each chunk one line. A speech server reads every language: Parakeet isn't used while one is set.
- **Notes server.** Any OpenAI-compatible chat server, such as llama-server, LM Studio, Ollama, OpenRouter or OpenAI. Yogurt detects llama-server by its `/props` endpoint and uses that server's context size, `/tokenize` and thinking switch. Other servers get only standard fields plus the model name, and their tokens are estimated. If the server can't report a context size, set one in Settings; otherwise Yogurt assumes 4096 and splits long meetings to fit. Embeddings (search across meetings) stay on Yogurt's own model.
- **API keys.** Keys are sealed with Electron safeStorage (DPAPI on Windows) and never sent back to the page. If secure storage isn't available, the key isn't saved.
- **Servers you run yourself.** Start them before the meeting. Yogurt doesn't start, restart or time out your own servers, so pass flags like `--vad` yourself.

Example, Thai Whisper fine-tune on your own GPU:

```
whisper-server -m ggml-typhoon-turbo-q5_0.bin --port 8178 -l th --vad -vm ggml-silero-vad.bin
```

## Record the call from one app (Windows)

When this is on, a picker appears in the meeting header next to *Add to folder*. It chooses where the other side is recorded from: the call's own app (the default), a specific app (Chrome, Edge, Brave, Firefox, Arc, Zoom, Teams), or every app. You can change it during a recording without stopping.

It uses Windows process loopback in include mode: the chosen app plus every process it started. A browser's audio service is a child of the browser, so it's covered. Windows can't record a single tab, so play music in a different app from the call, for example Spotify desktop while the call is in Chrome. If the app isn't running, Yogurt records the whole output, as it does with the setting off.

## Name the other person in one-to-one calls

Yogurt names each line from whoever the call app shows talking. It can only read the window while the call is visible: another browser tab in front, or a minimised window, leaves lines as *Them*. With this on, after the meeting those lines get the other person's name, provided exactly one other person was seen across the whole call and the app never showed more than two people.

## Thai fixes

- Word splitting keeps Thai vowel and tone marks inside their words. Before, the echo and repetition checks cut Thai words apart.
- Thai is split into words for the search-index chunks, so a "300-word" chunk really holds about 300 words.
- Whisper's Thai sign-offs over quiet audio ("ขอบคุณที่รับชม") are dropped, the same way the English ones are.
