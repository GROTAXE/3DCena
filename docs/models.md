[Guide index](README.md)

# STL and 3MF

[Open Object](https://grotaxe.github.io/3DCena/#object) to check a model’s scale, estimate material and carry the inputs into a quote. File processing runs locally in the browser.

## Try Helix

1. Save [Helix.stl](assets/Helix.stl). On GitHub choose **Download raw file**. Drop the file into **Object** or use **Browse files**.
2. Keep millimeters. The vase should be **90 mm** tall with **12,096 triangles**. Drag to rotate, scroll or pinch to zoom, right-drag or use two fingers to pan. Try the grid, wireframe and bounding box. **Esc** exits the expanded view.
3. Choose EUR, PLA, density **1.24 g/cm³**, price **20/kg**, infill **100%** and reserve **10%**. Choose **Mesh volume estimate**.

![Helix with the mesh volume estimate and material settings](assets/object-en.png)

## Read the estimate

The mesh follows the walls and base of the vase. The bounding box includes the opening, the spaces between ribs and the corners around the vase.

| Method | Volume | Base weight at 100% | With 10% reserve |
| --- | ---: | ---: | ---: |
| Mesh | 48.52 cm³ | 60.16 g | 66.18 g |
| Bounding box | 483.45 cm³ | 599.48 g | 659.42 g |

With the mesh selected, the **material alone costs €1.32**. The app multiplies volume by the fill fraction and density, then adds reserve. An open mesh or potentially overlapping shells can force a box estimate. Even a closed mesh can have self-intersections.

> Fill is a simplified volume fraction. At 0% the formula yields zero, while a real print still has walls and outer layers. Verify weight, supports and time in your slicer.

## Transfer the estimate

- **Use in Calculator** sends the object name, material, brand if present, price, base weight and separate reserve. Confirm replacement if prompted. Enter print time yourself. Existing printer and labor settings remain.
- **Use in Filament Calculator** lets you enter a diameter for length. Editing any dimension switches to the box estimate. Use **Import from Object** to recover the original mesh.

## File support and limits

ASCII and binary STL default to millimeters. Change **STL source unit** to centimeters, meters or inches when needed. A tenfold length error changes volume a thousandfold. A 3MF file can contain multiple objects and transforms in one `.model` part. Its declared unit applies, defaulting to millimeters. Export linked components or required extensions as plain geometry.

| Resource | Limit |
| --- | --- |
| One file / expanded archive / ZIP entries | 24 MiB / 64 MiB / 512 |
| Triangles / vertices / mesh instances | 300,000 / 900,000 / 256 |
| Nodes / nesting depth / import time | 10,000 / 48 / 45 seconds |

If a replacement fails, the previous model remains active. Check the filename before transfer. [More fixes](faq.md)

---

[Guide index](README.md) · [Next — Filament](filament.md)
