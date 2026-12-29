# Practice · fictional weigh-ins

Simulated exercise only. No physical test is represented here.

- **Successful / attempted** ` 2 / 3 `
- **Attempts with problems** ` 1 `
- **Unfinished attempts** ` 0 `
- **Recovery checks performed** ` 0 / 7 · 0 failed or partial `
- **Price per kg** ` INR ₹200.00 `

Reference amount = scale display in kg × price per kg, rounded half up to 0.01 per line. Excludes tax, discounts and cash rounding. A match also requires all three handling checks.

## Test setup

- **Checkout software and version** ` Example till 1.0 (fictional) `
- **Operating system** ` Unrecorded `
- **Scale make and model** ` Example scale (fictional) `
- **Revision and firmware** ` Unrecorded `
- **Connection** ` Unrecorded `
- **Driver and version** ` Unrecorded `
- **Device settings** ` Continuous output, simulated `
- **Display and precision** ` Net, 1 g divisions, till precision 0.001 kg `
- **Steps to reproduce** ` Load once, wait for stability, accept once, wait for repeated readings, remove the item. `
- **Limitations or workarounds** ` Training example only. No device was connected. `

## Weigh-ins

### Attempt 1 · Match

- **Display → till** ` 250 g → 0.250 kg `
- **Weight difference** ` 0 g `
- **Expected → charged** ` ₹50.00 → ₹50.00 `
- **Charged minus expected** ` ₹0.00 `
- **Motion, repeats, reset** ` All three checks passed `

### Attempt 2 · Problem

- **Display → till** ` 500 g → 0.525 kg `
- **Weight difference** ` +25 g `
- **Expected → charged** ` ₹100.00 → ₹105.00 `
- **Charged minus expected** ` +₹5.00 `
- **Motion, repeats, reset** ` All three checks passed `
- **Findings** ` Quantity differs · Charge differs `

### Attempt 3 · Match

- **Display → till** ` 375 g → 0.375 kg `
- **Weight difference** ` 0 g `
- **Expected → charged** ` ₹75.00 → ₹75.00 `
- **Charged minus expected** ` ₹0.00 `
- **Motion, repeats, reset** ` All three checks passed `

## Recovery and fallback

- **Tray and tare** ` Untested `
- **Disconnect** ` Untested `
- **Reconnect** ` Untested `
- **Silent stream** ` Untested `
- **Malformed input** ` Untested `
- **Manual quantity** ` Untested `
- **App restart** ` Untested `

End of fictional example · TareBench Fieldbook
