[Guide index](README.md)

# Reports and history

Choose the language before exporting. Labels change with the interface, while project names, notes and brands stay as typed. Review internal rates and notes before sharing a breakdown.

## Pick an output

| Action in Calculator | Best for | What you get |
| --- | --- | --- |
| Copy Text | A message | Plain text, with manual copy if clipboard access fails |
| Save Calculation → PDF | Print or review | [A4 example](assets/Desk-organizer-en.pdf) with an itemized total |
| Save Calculation → DOCX | Editing | Word tables and headings |
| Save Calculation → XLSX | Comparing orders | Numeric values at export time, without recalculation formulas |

A date is optional. Follow the field hint or choose it on the calendar. A partial or invalid date blocks copying and export. The project name appears in the filename if provided.

## Repeat a job

1. Download a report. Starting each DOCX, XLSX or PDF download adds a snapshot when storage is available. Canceling the browser download afterwards leaves the entry. Opening the format menu or copying text creates none.
2. In [History](https://grotaxe.github.io/3DCena/#history), choose **Open**. This replaces the draft with the saved inputs, switches and currency. Export an important draft first.
3. Change a rate and save again. The old entry remains intact. To remove an entry, select the trash icon and confirm. **Clear History** removes all entries after confirmation. Files on disk remain.

## Archive and privacy

**Save History** downloads `3DCena - History.zip` with `history.json` and a regenerated report per entry in the current language, original format and original currency. The JSON includes disabled values. Keep this archive private. There is no ZIP restore function in v0.1.0.

| Data | Lifetime |
| --- | --- |
| Active model and unsaved job | In memory. Reloading discards them. Source geometry stays out of history. |
| Language and exported jobs | Browser local storage for this origin. No account sync. Clearing site data removes them. |
| Downloaded files | On your device until you remove them. |

The browser fetches site assets, including report tools and fonts, as needed. The calculator does not upload models or estimates. Keep a connection available for resources that have not loaded yet.

---

[Guide index](README.md) · [Next — Troubleshooting](faq.md)
