[![3DCena • 3D printing cost calculator • Made by makers, for makers](docs/assets/banner.jpeg)](https://grotaxe.github.io/3DCena/)

# 3DCena · FDM print cost calculator

[![Release v0.1.0](docs/badges/release.svg)](CHANGELOG.md)
[![License Apache 2.0](docs/badges/license.svg)](LICENSE)
[![Import STL and 3MF](docs/badges/import.svg)](docs/models.md)
[![Export PDF, DOCX and XLSX](docs/badges/export.svg)](docs/reports.md)
[![Processing on device](docs/badges/privacy.svg)](docs/reports.md#archive-and-privacy)

**[Open 3DCena](https://grotaxe.github.io/3DCena/) · [Read the guide](https://grotaxe.github.io/3DCena/docs/)**

3DCena helps makers and small print shops turn slicer data or a 3D model into an itemized price. Adjust costs, compare markup and margin, then export a report. It runs in your browser on desktop and mobile. No account required. Models and calculations stay on your device.

[![Desk organizer in Calculator with itemized costs, margin and tax](docs/assets/calculator-en.png)](docs/quickstart.md)

## Start with what you have

| You have | Open | What to do |
| --- | --- | --- |
| Grams and print time from a slicer | [Calculator](https://grotaxe.github.io/3DCena/#calculator) | Enter your costs and compare markup with margin. |
| A length of filament or rough dimensions | [Filament](https://grotaxe.github.io/3DCena/#filament) | Estimate grams from density and transfer the result. |
| An STL or 3MF file | [Object](https://grotaxe.github.io/3DCena/#object) | Inspect scale and volume, then transfer weight and reserve. |
| A repeat order | [History](https://grotaxe.github.io/3DCena/#history) | Reopen a previous export and change the spool price or labor. |

## Documentation

| Guide | What you'll learn |
| --- | --- |
| [Guide index](docs/README.md) | Pick a workflow and find the examples. |
| [Your first estimate](docs/quickstart.md) | Price a desk organizer from start to finish. |
| [Costs and pricing](docs/pricing.md) | Audit each line, compare margins and check rounding. |
| [STL and 3MF](docs/models.md) | Try the Helix model, choose units and understand mesh limits. |
| [Filament](docs/filament.md) | Convert meters to grams or estimate a part from its dimensions. |
| [Reports and history](docs/reports.md) | Choose PDF, DOCX or XLSX, reopen a job and archive your data. |
| [Troubleshooting](docs/faq.md) | Resolve import, pricing, storage and download issues. |
| [Release notes](CHANGELOG.md) · [Development](DEVELOPING.md) · [Contributing](CONTRIBUTING.md) | Review v0.1.0, build the site or propose a change. |

## Try a model before slicing

[![Helix in the 3D viewer with dimensions, infill and material cost](docs/assets/object-en.png)](docs/models.md)

Open [Helix.stl](docs/assets/Helix.stl) in **Object**. At 100% fill the mesh represents 48.52 cm³ of material while the bounding box encloses 483.45 cm³. The difference is mostly empty space. Use the slicer to check actual grams, supports and print time before quoting.

## From filament cost to selling price

How much should you charge for a four-hour print? The filament in our desk organizer costs **€2.64**. Add electricity, 15 minutes of hands-on work, wear and packaging, and the job costs **€10.00**. With a 20% margin and 20% example tax, the customer pays **€15.00**.

[Recreate this estimate](docs/quickstart.md) · [View the matching A4 report](docs/assets/Desk-organizer-en.pdf)

## Keep a record

Copy a breakdown into a message, edit a DOCX, keep the numbers in XLSX or print an A4 PDF. Downloading a report saves a snapshot in this browser when local storage is available. Export important jobs before clearing site data.

- **8 interface and report languages** — English, German, Spanish, Russian, Ukrainian, Czech, Polish and Japanese.
- **7 currencies** — EUR, USD, CZK, UAH, PLN, GBP, JPY. Enter prices in the selected currency. There is no exchange-rate conversion.
- **13 material presets**, custom materials and printer names, light and dark themes.

## Run locally

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Run `npm test` and `npm run build` to verify the app and build the [static site and guide](DEVELOPING.md). Use `npm run preview` to view both.

## License

3DCena is released under the [Apache License 2.0](LICENSE). See [third-party credits](THIRD_PARTY.md) for libraries, fonts and reference data.

---

<p align="center">
  <strong>Made by makers, for makers.</strong><br>
  2026
</p>
