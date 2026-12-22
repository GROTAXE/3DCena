[Guide index](README.md)

# Troubleshooting

## The price looks wrong

- **Zero material cost** — check grams and price per kg after changing materials. Convert the spool price to a kilogram rate.
- **Missing labor** — enable both minutes and hourly rate. Machine time only drives energy cost.
- **Unexpected total** — check markup versus margin, the separate tax switch and whether the reserve duplicates supports already counted. [Compare the formulas](pricing.md).
- **Changing currency did nothing to the numbers** — enter local rates manually. There is no exchange-rate feed.

## The model looks wrong

- **Too large or small** — verify the STL unit against a known dimension. Try the [90 mm control model](models.md).
- **No mesh volume** — inspect open edges, overlapping shells or inconsistent faces in your modeling tool. Repair and export again or use the bounding box as a rough estimate.
- **Import refused** — simplify large meshes, export one STL or a standard single-part 3MF and [check limits](models.md).
- **No 3D view** — use a WebGL-capable browser with graphics acceleration. Measurements and material estimates remain available without the viewer.

## The report or history is missing

Check the date or clear it, allow downloads and retry with a connection so export modules can load. If storage is blocked or full, keep the downloaded file. Check the original browser profile and site address. A different device, localhost or a cleared profile will not show the same history.

If the problem persists, [open an issue](https://github.com/GROTAXE/3DCena/issues) with your browser, language, steps and expected result. Use sample values and remove customer details.

---

[Guide index](README.md)
