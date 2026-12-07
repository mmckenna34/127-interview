# Local intake form prototype

**Status** · Implemented and verified locally

## Goal

Verify that a tester can enter sample personal information, a mailing address, and optional notes in a locally running Next.js form. The tester can submit the form, see that it was saved, and open the saved record on disk.

Each section has its own URL. The form validates each section before advancing. A database, account system, submission dashboard, and deployment are outside this prototype’s scope.

## Page flow

The home page opens the Personal information step. Each page renders its section heading and step indicator on the server. The form controls load after the browser restores the draft.

| Step | Page                                                       | Forward action                                       | Validation                                                                            |
| ---- | ---------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 1    | Personal information at `/intake/personal-information`     | Continue saves personal information to a local draft | Require full name, a valid email address, and a valid phone number                    |
| 2    | Address at `/intake/address`                               | Continue saves the address to the same draft         | Require street address, city, a U.S. state or D.C., and a ZIP code with 5 or 9 digits |
| 3    | Additional information at `/intake/additional-information` | Submit adds notes and saves the complete record      | Allow blank notes and enforce the 2,000-character limit                               |

On Continue or Submit, show inline errors for the current page and focus its first invalid input. Keep the user’s entries and stay on that page until its errors are resolved.

Pages 2 and 3 have a Back action that keeps in-progress edits while moving between pages. The browser tab keeps the draft ID in session storage. Refreshing restores the personal information and address most recently saved on Continue. Edits made since Continue, including notes entered before Submit, stay in memory. Opening a later page without its saved prerequisites sends the user to the first incomplete page.

## Form fields

The prototype uses a U.S. mailing address. Apartment, suite, or unit and notes are optional.

| Section                | Field                     | Required | Behavior                                                                                                |
| ---------------------- | ------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| Personal information   | Full name                 | Yes      | One text field                                                                                          |
| Personal information   | Email                     | Yes      | Validate email format                                                                                   |
| Personal information   | Phone                     | Yes      | Require a 10-digit North American number. Insert dashes as the user types and store the result as text. |
| Address                | Street address            | Yes      | Address line 1                                                                                          |
| Address                | Apartment, suite, or unit | No       | Save an empty string when left blank                                                                    |
| Address                | City                      | Yes      | Text field                                                                                              |
| Address                | State                     | Yes      | Select a U.S. state or D.C.                                                                             |
| Address                | ZIP code                  | Yes      | Accept five digits or nine digits for ZIP+4. Store as text to preserve leading zeros.                   |
| Additional information | Notes                     | No       | Multiline text, up to 2,000 characters                                                                  |

## Submission behavior

1. Each page uses the shared input components and pure validation rules. Continue submits the current section to `POST /api/drafts`. The server validates and writes that section before the browser advances. A failed save keeps the entries on the current page for retry.
2. The browser sends the draft ID and notes to `POST /api/submissions`. The server loads the saved sections, trims surrounding whitespace, and validates all three sections. If the server finds invalid fields, the form keeps the draft, opens the first page with an error, and displays that page’s field errors. [Next.js Route Handlers](https://nextjs.org/docs/app/api-reference/file-conventions/route)
3. While a save is pending, the form disables the forward action. A pending final submission also locks editing if the tester goes back in browser history. The form clears its draft after receiving a valid confirmation ID for that draft. If the tester went back while waiting, the form returns them to the confirmation. A **Start a new submission** action opens the first page. A failed write or invalid confirmation response keeps the draft available for retry.

## Local storage

Continue saves the validated sections separately to `data/drafts/<id>/personalInformation.json` and `data/drafts/<id>/address.json`. On refresh, `GET /api/drafts` reloads saved sections by draft ID. Submit writes one completed record with the same UUID and a UTC submission timestamp to `data/submissions/<id>.json`. Each write uses a temporary file before publishing. Retrying Submit for a completed draft returns the same ID and preserves the original record. The server attempts to remove the draft files after publishing the completed record. Both storage directories stay outside `public/` and are listed in `.gitignore`.

Example saved record with the unit and notes left blank. The `notes` field is omitted when blank.

```json
{
  "id": "80f0c361-5faa-43b7-80f4-1e55f1ce60d6",
  "submittedAt": "2026-12-07T18:00:00.000Z",
  "personalInformation": {
    "fullName": "Jordan Lee",
    "email": "jordan@example.com",
    "phone": "617-555-0100"
  },
  "address": {
    "line1": "10 Example Street",
    "line2": "",
    "city": "Boston",
    "state": "MA",
    "postalCode": "02108",
    "country": "US"
  },
  "additionalInformation": {}
}
```

## Implementation completed

- The three App Router pages share a draft layout and reusable input components under `app/`.
- Browser checks and server endpoints use the same pure rules in `app/validate-submission.ts`. The input components apply phone formatting and keep ZIP input digits-only.
- The local storage module under `app/intake-storage.ts` reads draft sections and writes the final JSON record.
- Browser and API checks covered navigation, validation, refresh recovery, failed writes, and repeat Submit requests. The completed records and saved draft were verified after restarting the server.

## Run locally

From the project directory, install the locked dependencies and start the development server. [Next.js installation guide](https://nextjs.org/docs/app/getting-started/installation)

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:3000` and enter sample data across all three pages. Open `data/submissions/` and match the JSON filename to the confirmation ID. For subsequent sessions, run only the dev-server command after dependencies are installed.

## Acceptance checks

- The home page opens Personal information. Each section has its own URL, heading, and step indicator, with keyboard navigation and no horizontal scrolling at narrow widths.
- Invalid entries stay on their current page, preserve the draft, show field errors, and focus the first invalid input. Required fields reject blank or whitespace-only values.
- Typing `6175550100` displays `617-555-0100`. The browser and server reject country-code prefixes, letters, incorrect lengths, and malformed area codes or exchanges.
- The ZIP field keeps only digits and requires 5 or 9 of them. The server rejects new ZIP values with letters, punctuation, or other lengths.
- Back and Continue preserve prior entries. A refresh in the same tab restores saved sections. Opening a later step without its saved prerequisites routes to the first incomplete page.
- Each successful Continue writes its own section to the same local draft. A valid final submission creates one parseable JSON file whose filename matches the confirmation ID and removes the draft files.
- A direct API request with invalid values creates no file. If final API validation reports an error on an earlier page, the form opens that page and shows its errors with the draft intact.
- Leaving notes and unit blank succeeds. Notes longer than 2,000 characters fail validation. A leading-zero ZIP remains intact in the saved record.
- A double-click during submission sends one request. Two separate valid submissions create two distinct files.
- Browser Back during a pending final submission preserves the draft and keeps earlier pages locked until the request finishes. A malformed successful response leaves the draft available for retry.
- If the data directory is unwritable, the form shows a save error, keeps the entries, and allows a retry. It shows no success confirmation for the failed attempt.
- After restarting the dev server, previously saved records remain on disk.
