# Setel Journey

Setel Journey is a frontend-first organisational-history MVP with a small local API proxy for AI-assisted document extraction. The AI prepares editable proposals only; a named HR reviewer must approve every event before it enters the in-memory history.

## Run the app

```bash
npm install
copy .env.example .env
npm run dev
```

`npm run dev` starts Vite and the TypeScript API server together. Open the Vite URL shown in the terminal. Production assets can be checked with `npm run build`.

## Configure Ollama

1. Ensure Ollama is installed.
2. Confirm that at least one model already exists:

   ```bash
   ollama list
   ```

3. Start Ollama if it is not already running:

   ```bash
   ollama serve
   ```

4. Set `OLLAMA_MODEL` in `.env` to an installed model name, or leave it empty and select an installed model in the extraction interface.
5. Start Setel Journey with `npm run dev`.
6. Use **Test Connection** before a demo.

The defaults connect to `http://127.0.0.1:11434`. The browser calls only Setel Journey's `/api` proxy. Do not use `ollama pull` unless you intentionally want to download a model; model downloads can be large.

### Platform notes

- Windows: the Ollama desktop app normally starts the local service. If `ollama serve` says the address is already in use, the service is already running. PowerShell users can create `.env` from `.env.example` with `Copy-Item .env.example .env`.
- macOS: launch Ollama from Applications or run `ollama serve` in Terminal.
- Linux: run `ollama serve`, or start the installed system service where applicable.

## Demo extraction

Open **Import Records → Extract from Document**, download `aina-transfer-letter.txt`, upload it, select an installed model, and extract. Review and edit the proposal, complete the HR approval section, then approve it. Reset Demo removes approved AI events and restores the original five intentional data issues.

Supported inputs are pasted text, `.txt`, `.md`, and text-based `.pdf` files up to 5 MB. OCR, persistent storage, authentication, and remote document storage are outside this MVP.
