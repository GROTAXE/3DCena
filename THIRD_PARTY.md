# Third-party credits

[Overview](README.md) · [Apache 2.0](LICENSE) · [Development](DEVELOPING.md)

The project license applies to original 3DCena work. Third-party components retain their own licenses. [package-lock.json](package-lock.json) records the dependency versions. The production build includes Vite's [bundle license report](https://grotaxe.github.io/3DCena/third-party-licenses.txt).

| Use | Components |
| --- | --- |
| Interface | React, React DOM, Lucide React, i18next, react-i18next |
| Models and archives | Three.js, saxes, fflate |
| Reports | pdfmake with its bundled Roboto fonts, docx, write-excel-file |
| Build and documentation | Vite, Tailwind CSS, TypeScript, Marked |

## Fonts

- Inter is distributed by [Fontsource](https://github.com/fontsource/fontsource) under SIL OFL 1.1. The build includes the package's license at `docs/Inter-OFL.txt`.
- [Noto Sans JP](https://github.com/google/fonts/tree/main/ofl/notosansjp) is loaded from the site for Japanese PDF text. The [font license](public/fonts/OFL.txt) ships with the font.

## Reference data

[Material presets](src/domain/materials.ts) use approximate densities, with [Fused Materials](https://fusedmaterials.com/pages/filament-fact-sheet/) and [Bitfab](https://bitfab.io/blog/the-densities-of-all-3d-printing-materials/) as references. Use the actual spool specification for a job. Printer and filament brand names identify products in the catalog.

The [Helix sample](docs/assets/Helix.stl) was created for this guide. The example PDF and screenshots show 3DCena with demonstration inputs.
