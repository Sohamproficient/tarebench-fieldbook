# Contributing to Fieldbook

A good starting point is a small fictional weigh-in that reveals a calculation, handling or reporting error. Include the visible scale unit, till unit, price per kg, charge and what should happen. Explain the arithmetic independently. Use synthetic test data throughout.

## Source and checks

Use Node.js 20 or newer. There is no dependency installation step.

```sh
node tools/build.mjs
node --test
```

The builder joins the plain named-import modules under `src/` into the offline page at `docs/index.html`. It normalizes line endings in text files. The bundle tests compare the checked-in page byte for byte and repeat the build from a copy with Windows line endings. Keep the generated page in the same change as its inputs. Regenerate the example if its output changes.

```sh
node tools/example.mjs
```

For a UI change, run this command from the repository root with Python 3. Use a clean checkout containing only project files.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the browser checks](http://127.0.0.1:8000/tests/browser.html). On Windows, `py -3` can replace `python3`. The checks need a same-origin frame to drive the page. They use in-memory example files and intercept test downloads. Check for zero failures and stop the server with Ctrl+C. The actual offline worksheet can be opened by double-clicking the HTML file.

Review the standalone page with the keyboard and at a narrow width. Check a blank sheet, the guided correction, incomplete runs and report export. For changes to printing or saving, verify the real browser dialog on your target device. State which checks ran and what you did not verify.

## Data model

- `src/session.mjs` owns the v1 draft shape, decimal parsing, conversions, handling outcomes, completeness rules and limits. Drafts store typed strings. Recompute outcomes from those strings on every load.
- `src/report.mjs` builds a shared ordered list for the visible report, print and Markdown export. Keep free text inside literal spans in Markdown. Never include credentials or external images.
- `src/app.mjs` owns the controls. Use text nodes for entries. Maintain the separation between practice exercises and manual observations. Do not add an action that turns a practice sheet into an observation.
- Empty runs stay out of the denominator. An incomplete or failed run stays in it. A clean outcome needs exact quantity, exact charge and explicit confirmation of motion, duplicate handling and reset. A failed or partial recovery check never counts as a successful primary attempt.
- Route manual changes to the scale, till and charge through `setReading`. Editing a value clears an earlier pass while preserving failures and notes. Keep value-preserving unit conversions separate.
- The reader accepts UTF-8 JSON files up to 96 KiB and rejects duplicate or extra fields. Treat any imported file as an unverified draft. It can be edited outside the app.

Update tests with behavior changes. Please keep the offline build self-contained and provide a concise explanation of any new rounding policy. Avoid adding account creation, automatic data collection or device access.
