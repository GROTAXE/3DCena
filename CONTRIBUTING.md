# Contributing to 3DCena

[Development setup](DEVELOPING.md) · [User guide](docs/README.md)

## Report a problem

[Open an issue](https://github.com/GROTAXE/3DCena/issues) with the app version, browser, language, currency, steps, expected result and actual result. For a pricing discrepancy include input values, enabled fields and the selected mode. For import issues include the file type, unit, triangle count and warning text.

Use a minimal example you can share publicly. Remove names, private designs, rates and customer notes. A history archive includes disabled fields. Avoid attaching it to a public report.

## Propose a change

1. Create a branch for one change. Describe the maker workflow it improves.
2. Add a regression test for new calculation or import behavior. Keep the text copy, exported files and on-screen totals consistent.
3. For interface text, update all eight locale dictionaries and preserve interpolation keys. For guide changes, update the relevant guide chapters and examples.
4. Run `npm test` and `npm run build`. Review the [release checks](DEVELOPING.md) relevant to your change.
5. In your pull request, include the result, tests run and any limits. For UI work, include a screenshot with sample data.

Review the [Apache 2.0 license](LICENSE) and credit any third-party resources you introduce.
