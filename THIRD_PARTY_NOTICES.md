# Third-party notices

**StockPortfolio is delivered with the components below. They keep their own
licenses.** All of them are compatible with the AGPL 3.0, under which
StockPortfolio itself is licensed ([LICENSING.md](LICENSING.md)).

## Contents

- [Web interface](#web-interface)
- [Account API](#account-api)
- [Container image](#container-image)
- [Microsoft Codicons](#microsoft-codicons)
- [Lucide Icons](#lucide-icons)
- [Feather Icons](#feather-icons)

## Web interface

Every production build writes the license texts of these packages to
`BUNDLED_LICENSES.md`, linked on the page **License and source code**.

| License | Packages |
|---|---|
| MIT | `vue`, `vue-router`, `pinia` and their `@vue/*` packages, `vue-i18n` and its `@intlify/*` packages, `naive-ui`, `chart.js`, `consola`, `@mmit/ux-foundation`, `@css-render/plugin-bem`, `@css-render/vue3-ssr`, `@emotion/hash`, `@kurkle/color`, `async-validator`, `birpc`, `css-render`, `date-fns`, `date-fns-tz`, `evtd`, `hookable`, `lodash-es`, `perfect-debounce`, `seemly`, `treemate`, `vdirs`, `vooks`, `vueuc` |
| Apache 2.0 | `@juggle/resize-observer` |
| ISC | `idb` |
| SIL Open Font License 1.1 | `@fontsource-variable/inter`, `@fontsource-variable/space-grotesk` |

[↑ Contents](#contents)

## Account API

The license texts are in the folder of each package under
`/app/api/node_modules` in the image. `drizzle-orm` and `@epic-web/invariant`
name their license only in `package.json`.

| License | Packages |
|---|---|
| MIT | `hono`, `@hono/node-server`, `better-sqlite3`, `argon2`, `@epic-web/invariant`, `@phc/format`, `@types/better-sqlite3`, `@types/node`, `cross-env`, `cross-spawn`, `node-addon-api`, `node-gyp-build`, `path-key`, `shebang-command`, `shebang-regex`, `undici-types` |
| Apache 2.0 | `drizzle-orm` |
| ISC | `isexe`, `which` |

`better-sqlite3` contains SQLite, which is in the public domain. `argon2`
contains the Argon2 reference implementation, licensed under CC0 1.0 or Apache
2.0.

[↑ Contents](#contents)

## Container image

The image builds on the official image `node` (slim), which contains Node.js
with `npm` and packages of [Debian](https://www.debian.org/legal/licenses/).
Their sources are available from nodejs.org and Debian. The license texts of the
Debian packages are in the image under `/usr/share/doc/<package>/copyright`.

[↑ Contents](#contents)

## Microsoft Codicons

The `expand-all` and `collapse-all` SVG paths in `GroupActionIcon.vue` are from
[Microsoft vscode-codicons](https://github.com/microsoft/vscode-codicons),
by Microsoft Corporation, licensed under
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).
Paths are unchanged; the Vue wrapper, displayed size and color are adapted
for StockPortfolio.

[↑ Contents](#contents)

## Lucide Icons

The `chart-no-axes-combined`, `layers`, `gem`, `chart-pie`, `coins`,
`scroll-text` and `tag` SVGs in `AssetTypeIcon.vue` are from
[Lucide](https://github.com/lucide-icons/lucide), licensed under ISC.
The `trash` SVG (formerly `trash-2`) in `RebalancingSummary.vue` is also from
Lucide. Its geometry is copied unchanged from
[the original SVG at commit 66d8f9f](https://github.com/lucide-icons/lucide/blob/66d8f9fc394b8530377e5f6112f0b8908ba01280/icons/trash.svg).
The Vue wrappers, displayed sizes, colors and accessibility attributes are
adapted for StockPortfolio.

The Lucide ISC license is reproduced below. The trash icon is derived from
Feather, so the [Feather notice](#feather-icons) applies as well.
[Upstream license](https://github.com/lucide-icons/lucide/blob/66d8f9fc394b8530377e5f6112f0b8908ba01280/LICENSE).

ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

[↑ Contents](#contents)

## Feather Icons

The pencil in `PositionDrilldown.vue` is a slightly redrawn `edit-3` from
[Feather](https://github.com/feathericons/feather). The repository icon in the
status bar and the arrows of `@mmit/ux-foundation` are based on Feather too.

The MIT License (MIT)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

[↑ Contents](#contents)
