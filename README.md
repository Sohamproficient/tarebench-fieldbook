# TareBench Fieldbook

**[Try the ₹5 example](https://sohamproficient.github.io/tarebench-fieldbook/)** · [Download the offline worksheet](https://github.com/Sohamproficient/tarebench-fieldbook/releases/download/v0.1.2/TareBench-Fieldbook-v0.1.2.html) · [Simulate a scale with TareBench](https://github.com/Sohamproficient/tarebench)

A scale shows **500 g**. The checkout records **0.525 kg** and charges **₹105** at ₹200 per kg. The arithmetic on the bill is correct. The customer still pays **₹5 extra**.

![Two bars comparing a 500 g display to a 525 g checkout, with a ₹5 difference](examples/weight-vs-charge.svg)

Fieldbook is an offline worksheet for people testing scales with point-of-sale software. Enter the display, the checkout quantity and the amount on the line. Fieldbook checks each against the display, records handling failures and prepares a Markdown report you can share with a developer.

## Try the example

Download [the standalone HTML](docs/index.html) using the download button in GitHub’s file view and open the saved file in a modern browser. The file includes the whole app. No installation, account, scale or internet connection is needed to try it.

1. The app opens on the fictional second run. Read the two weights in grams and compare the charges.
2. Select **Fix example run 02**. The till quantity changes to 0.500 kg and the bill to ₹100.00. All three runs now match.
3. Try entering 100.01 for the second charge. The amount changes by one paisa while the weights agree.
4. Open **Report**. Every export from this session stays marked as practice. Here is the [original practice report](examples/practice.md).

## Record a physical test

- Choose **New test**. Use an isolated checkout, one device configuration, a fictional item priced per kilogram and a known rounding rule. Disable discounts and taxes. Cancel each test before payment.
- Choose the units before entering readings. Copy one stable reading into **Scale**, the quantity on the checkout into **Till** and the amount the till calculated into **Charged**. A later unit change converts existing values. Changing the currency only changes its label.
- Select the run number or press **Enter** in a reading. In **Handling**, check whether the till ignored motion, recorded one item and cleared the old reading on removal. Select the first problem and note any others. If no weight arrived, choose **No usable reading** and describe the failure.
- If you change a manual reading after a pass, check handling again. Changing units or writing the same value with more trailing zeros preserves the result. Recorded failures and notes stay with the attempt. Use a separate row for a different sale.
- Repeat the sale with different loads. The starter sheet has three rows and supports up to 12. Each row is a separate attempt. If you stop early, explain why under **Setup**.
- Record the software build, device, connection and steps in **Setup**. In **Recovery**, leave unobserved checks as **Untested**. Test only conditions you can produce safely with normal device controls.
- Review **Report**. Copy Markdown, download a report or print. Incomplete observations are labelled as drafts. A known discrepancy counts even if another field is invalid. One attempt with several problems counts once. Unfinished attempts can also have known problems. Recovery outcomes are counted separately from weigh-ins.

**Save draft** downloads a JSON file. **Open draft** restores it. Check that the download completed before leaving the tab. A browser can still warn you about manual edits after a download request. There is no automatic storage. A downloaded Markdown report cannot restore the worksheet.

Drafts from earlier releases use the same format. If you changed any previously confirmed readings in an older version, review handling again before sharing. Those files contain the last selection without an edit history.

## How to interpret the result

Quantities are compared exactly in integer milligrams. The expected amount uses the display weight and the per-kg rate, rounded **half up** to two decimals for one line. A price of 2.01 per kg at 500 g gives 1.005, rounded to 1.01. A wrong quantity still counts as a problem when the rounded amount happens to match.

Use a decimal point without thousands separators. Paste one cell at a time. Grams accept three decimal places, kilograms six. The scale load and price must be positive. The till quantity and charge may be zero. Enter zero only if the till displayed it. Leave an absent reading blank. The maximum load is 999999.999999 kg and the maximum price is 9999999.99 per kg.

Different rounding, a price per 100 g, tax-inclusive totals, cash rounding and item-level discounts can all change the result. Confirm the setup before attributing a discrepancy to software. Fieldbook reads only what you type. It never opens a serial port, runs a payment or certifies scale accuracy.

## Privacy and reproducibility

The worksheet makes no network requests after opening. It does not sign or authenticate entries. Drafts are plain text. Keep drafts local and review all fields before sharing reports. Omit customer details, receipts, addresses, credentials, serial numbers and store identifiers. Never submit a practice run as hardware evidence.

To reproduce the example in JavaScript with Node.js 20 or newer, run the following from the repository root.

```sh
node --input-type=module -e "import {example,summary} from './src/session.mjs'; console.log(summary(example()).rows[1])"
```

The second run has a difference of 25,000 milligrams and 500 minor currency units. See [contributing](CONTRIBUTING.md) for build instructions, automated checks and field definitions.

## License

The application and its documentation use the [MIT license](LICENSE). The bundled Inter font files use the [SIL Open Font License](fonts/OFL.txt). Both notices travel with the offline HTML.
