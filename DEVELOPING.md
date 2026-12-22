# Build and publish 3DCena

[Overview](README.md) · [User guide](docs/README.md) · [Contributing](CONTRIBUTING.md)

## Local workflow

Use Node.js 24 and npm. Run from the directory containing `package.json`. No API credentials, database or backend are needed.

```sh
npm ci
npm run dev
```

Use the address printed by Vite. For a production preview, stop the development server and run the following.

```sh
npm test
npm run build
npm run preview
```

The tests cover calculations, imports, dates, localization, history and reports. The build checks TypeScript, bundles the app, renders the documentation and copies downloads to `dist/`. Serve this directory over HTTP. The development server covers the app, and the production preview includes the generated guide.

## Project map

| Area | Source |
| --- | --- |
| Navigation, theme, app state | [App.tsx](src/App.tsx), [style.css](src/style.css) |
| Cost and weight rules | [cost.ts](src/domain/cost.ts), [filament.ts](src/domain/filament.ts), [objectEstimation.ts](src/domain/objectEstimation.ts) |
| Printer and material lists | [catalog.ts](src/domain/catalog.ts), [materials.ts](src/domain/materials.ts) |
| Import and WebGL preview | [Object module](src/features/object/), [limits.ts](src/features/object/limits.ts) |
| Browser storage | [history.ts](src/lib/history.ts), [storage.ts](src/lib/storage.ts) |
| Report writers and ZIP | [reports](src/reports/) |
| Eight app locales | [translations](src/locales/), [i18n.ts](src/i18n.ts) |
| Tests | [tests](tests/) |
| User documentation | [docs](docs/), [generator](scripts/docs.mjs), [styles](scripts/guide.css) |

## Editing the guide

Add chapters to the ordered list in `scripts/docs.mjs`. Preserve the opening GitHub navigation paragraph, one level-one heading and the closing horizontal rule with navigation. The site supplies its own navigation and builds the section index from level-two headings. Keep example files and screenshots in [docs/assets](docs/assets/). Use relative Markdown links. Review rendered pages with `npm run preview` after each build.

## GitHub Pages

1. Use [GROTAXE/3DCena](https://github.com/GROTAXE/3DCena) with the app, `docs/` and `.github/` at its root.
2. Select **Settings → Pages → Build and deployment → Source → GitHub Actions**. See [GitHub's publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
3. Push to `main` or `master`, or run **Actions → Deploy 3DCena → Run workflow** on the default branch. The [workflow](.github/workflows/pages.yml) installs locked dependencies, tests, builds and deploys `dist/`.
4. Check [the app](https://grotaxe.github.io/3DCena/) and [user guide](https://grotaxe.github.io/3DCena/docs/). A project site includes the repository name in its [default path](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). Keep the capital letters in `3DCena`.

Vite uses a relative base. Hash routes such as `#object` load the app without server rewrites. When publishing under another account, update repository, profile and site URLs in the source, Markdown, HTML metadata, package metadata and documentation generator. Regenerate sample reports if their footer changes.

## Release check

- Follow [the worked example](docs/quickstart.md). Confirm €10.00 cost and €15.00 final. Switch to 20% markup and confirm €14.40.
- Open [Helix.stl](docs/assets/Helix.stl), verify 90 mm height, inspect the mesh and transfer the result. Check that the reserve applies once.
- Switch app languages, try narrow and wide layouts, open the English guide from F.A.Q. and test chapter navigation.
- Export PDF, DOCX and XLSX. Reopen one record, then export history and check the ZIP.
- Match the version in the package, lockfile, app footer, release badge, guide and [release notes](CHANGELOG.md). Check [third-party credits](THIRD_PARTY.md) and [license](LICENSE).
