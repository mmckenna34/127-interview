# Local intake form

This Next.js prototype collects sample personal information and a U.S. mailing address, with an optional notes field.

## Run locally

Use Node.js 20.19 or later in the 20.x line, 22.13 or later in the 22.x line, or 24 and later. Run these commands from the project directory.

```sh
npm ci
npm run dev
```

Open [the form](http://127.0.0.1:3000) and enter sample data.

1. **Personal information.** Enter a name, email, and 10-digit phone number. The phone field adds dashes as you type. Continue validates and saves the section to `data/drafts/<id>/personalInformation.json`.
2. **Mailing address.** Enter a U.S. address and a ZIP code with 5 or 9 digits. The apartment, suite, or unit is optional. Continue validates and saves the address to `data/drafts/<id>/address.json`.
3. **Additional information.** Add notes if needed, then select Submit. The server validates the complete record, saves it as one local JSON file at `data/submissions/<id>.json`, and removes the draft. The confirmation ID matches the JSON filename.

Back keeps your entries as you move between pages. Refreshing in the same tab restores the sections saved on Continue.

## Review the prototype

1. Try to continue with an invalid email, phone number, or ZIP code. Check that the page keeps your entries, shows an inline error, and focuses the first invalid field.
2. Continue with valid sample data, then refresh in the same tab. Check that the saved sections load. Use Back to confirm the previously entered values are still present.
3. Submit with `02108` as the ZIP code and leave the unit and notes blank. Check that the confirmation ID matches the filename, the ZIP keeps its leading zero, `address.line2` is an empty string, and the record omits `notes`.
4. Submit a second sample and check that its confirmation shows a different ID. Restart the server and confirm both completed records are still on disk.

## Project checks

```sh
npm run lint
npm run format:check
npm run typecheck
npx playwright install chromium
npm run test:e2e
```

`npm run format` applies Prettier. The browser tests build the app and use a separate local server and temporary data directory. See [the PRD](PRD.md) for the full acceptance criteria.
