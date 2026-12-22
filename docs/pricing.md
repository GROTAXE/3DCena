[Guide index](README.md)

# Costs and pricing

Use [Calculator](https://grotaxe.github.io/3DCena/#calculator) to answer two questions. What does this job cost you? What price covers that cost and your target profit?

## Build the cost

| Line | Rule |
| --- | --- |
| Material | grams × (1 + reserve % / 100) × price per kg / 1,000 |
| Electricity | average watts / 1,000 × (hours + minutes / 60) × rate per kWh |
| Labor | minutes of hands-on work / 60 × hourly rate |
| Wear / Service | Fixed amount for this job |
| Packaging | Fixed amount for this job |

- Choose a material **before** editing the price. PLA starts at 18 and PETG at 22. Other materials start at zero. Select **Custom** for an unlisted material or brand. Changing the brand leaves the price alone.
- For a €16 spool with 800 g of usable filament, enter **20** per kg. Choose EUR, USD, CZK, UAH, PLN, GBP or JPY first. Currency changes keep the numbers unchanged.
- Choose a printer brand before its model. **Auto** offers example profiles of 120 W (0.4 mm) or 150 W (0.6 mm). For measured consumption use **Manual**. Neither printer selection nor nozzle size measures power.
- Labor requires both time and rate. Uncheck an expense to exclude it while retaining the input for later. If one labor field stays enabled it can still appear in the report parameters.

## Choose a profit target

At €10 cost and 20% in each mode, the basis for the percentage changes.

| Mode | Price before tax | Profit | With 20% tax |
| --- | ---: | ---: | ---: |
| Pricing disabled | €10.00 | €0.00 | €12.00 |
| Markup on cost | €10 × 1.20 = €12.00 | €2.00 | €14.40 |
| Margin on selling price | €10 / 0.80 = €12.50 | €2.50 | €15.00 |

**Markup** adds a percentage of cost. **Margin** divides cost by `(1 − margin / 100)`. The maximum margin is 99.99%. Each mode remembers its own rate while you switch. Only the active mode appears in the report.

## Check the last cent

3DCena rounds each expense before summing, then rounds the pre-tax selling price. It calculates tax from that rounded price and rounds the tax before adding it. JPY uses whole yen. Other supported currencies use two decimal places. Tax can be enabled independently of pricing.

[Check the desk organizer example](quickstart.md)

---

[Guide index](README.md) · [Next — STL and 3MF](models.md)
