[Guide index](README.md)

# Filament

[Open Filament](https://grotaxe.github.io/3DCena/#filament) when you know the length of filament or the size of a part. If your slicer already gives grams, enter them directly in [Calculator](https://grotaxe.github.io/3DCena/#calculator).

## From meters to grams

Choose **By filament**. Select PLA, verify **1.24 g/cm³**, set the diameter to **1.75 mm** and enter **10 m**. The result is **29.83 g**. Select **Use estimate** and check the price per kilogram in Calculator.

![Ten meters of 1.75 mm PLA yield 29.83 grams](assets/filament-en.png)

For a round strand, cross-sectional area in mm² is `π × (diameter / 2)²`. Multiply by meters to get cm³, then by density to get grams. Check density against the spool specification, especially for filled or foaming blends. Enter it yourself for **Custom**.

## From dimensions to material

Choose **By object size**, select the material and enter its density and filament diameter. For a **100 × 50 × 20 mm** box the volume is **100 cm³**. If plastic occupies **30%** of that box, including walls, PLA at 1.24 g/cm³ weighs **37.2 g**. The tool also shows length.

Volume in cm³ is `width × depth × height / 1,000` for dimensions in mm. A hollow shape may occupy very little of its box. Use [Object](models.md) for a closer geometric estimate.

## Reuse a model

Choose **By object size → Import from Object**. If the file is already open, enter the filament diameter for a length including reserve. **Manual** returns to the ordinary dimensions form. When transferring to Calculator, keep reserve separate so it is counted once.

---

[Guide index](README.md) · [Next — Reports and history](reports.md)
