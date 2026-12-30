<div align="center">

<img src="frontend/public/stockportfolio-icon.png" alt="StockPortfolio icon" width="96" height="96">

# StockPortfolio

**Self-hosted portfolio tracking with tolerance-band rebalancing.**

English · [Deutsch](README.de.md)

[![Version](https://img.shields.io/github/package-json/v/MikeMitterer/stockportfolio?filename=frontend%2Fpackage.json)](CHANGELOG.md)
[![Docker Hub](https://img.shields.io/docker/v/mangolila/stockportfolio?label=docker&sort=semver)](https://hub.docker.com/r/mangolila/stockportfolio)
[![License: AGPL 3.0](https://img.shields.io/badge/license-AGPL%203.0-blue.svg)](LICENSE)

[Features](#features) · [StockInfo](#sister-app-stockinfo) · [Quick start](#quick-start) · [Configuration](#configuration) · [User guide](docs/user-guide.md) · [Docker guide](docker/README.md)

</div>

StockPortfolio replaces the rebalancing spreadsheet. You set target allocations
and tolerance bands; the app values your holdings with current prices and shows
which positions left their band and how many units to buy or sell to get back on
target.

It is meant for private investors who run their own server at home.

Prices come from its sister app
[StockInfo](https://github.com/MikeMitterer/stockinfo), which you run yourself.

![StockPortfolio dashboard](docs/images/dashboard.png)

_The dashboard: portfolio groups at the top, positions below. Each row shows
holding, target and actual share and the trade needed in units. Arrows mark
positions below (↓) or above (↑) their band. The screenshot shows the built-in
sample portfolio with test prices._

> [!WARNING]
> Do not expose StockPortfolio or StockInfo to the internet. Run both only in
> your home network and connect from outside through a VPN, for example
> WireGuard or Tailscale.

## Features

- **[Dashboard and portfolio groups](#dashboard-and-portfolio-groups)** – positions in six groups with target, actual share, band status and trade delta in units.
- **Tolerance bands and schedule** – rebalance when a position leaves its band, on a fixed schedule, or both.
- **[Rebalancing simulation](#rebalancing-simulation)** – try trades and see costs, resulting shares and how to fund the plan. Nothing is booked.
- **[Position details and price history](#position-details-and-price-history)** – price chart from one month to "max", valuation and fund data such as TER and volatility.
- **[Safety buffer and investment reserve](#calculation-safety-buffer-and-investment-reserve)** – keep a cash cushion and see how much is free to invest.
- **Several portfolios** – each with its own base currency, holdings, asset selection and settings.
- **Currency conversion** – foreign prices are converted with StockInfo exchange rates; stale rates are flagged, missing ones exclude the position.
- **Value history** – recorded daily portfolio values, a look-back of today's holdings at past prices and an optional reference index, such as a FTSE All-World ETF, as comparison line. Earlier daily values can be imported from Portfolio Performance.
- **Withdrawal planning** – how long a regular withdrawal lasts up to your 90th-percentile life expectancy: x% rule with or without inflation adjustment and Vanguard Dynamic Spending, side by side, simulated many times over the real price history of an index from StockInfo or, without one, of a security you choose. A withdrawal plan tells you the possible amount for the current year and forecasts the years after it.
- **[Accounts and user management](#accounts-and-user-management)** – each account keeps its own portfolios on your server.
- **Live sync** – open browsers of the same account update each other without a reload.
- **Backup and restore** – JSON export per portfolio; restore shows the contents and asks before overwriting.
- **German and English, light and dark themes, mobile reading view.**

## Main features

### Dashboard and portfolio groups

The dashboard is the place where you work every day. Positions are grouped into
ETFs, stocks, bonds, precious metals, money market and cash. For each position
you see holding, target and actual share, whether it left its band and how many
units would bring it back. Rebalancing is off by default for cash and money
market: they may drift from their target and show a neutral ↔ instead of ↓ or
↑. The Rebalancing switch in the position dialog changes that per position.

Holdings and targets can be edited directly in the table.

Bands are relative to the target: a 10 % target with a 6 % lower band triggers
at 9.4 %.

### Rebalancing simulation

![Rebalancing simulation](docs/images/rebalancing.png)

In _Rebalancing_ you take over suggested trades or enter your own unit counts
and trial target shares. The plan shows the costs, the resulting shares and
bands and whether the money is there. Below each price it shows the band
prices: the price at which the share would reach the lower or upper band if all
other prices stayed the same. If it is not, _Cover from_ suggests liquid
positions to sell.

> [!NOTE]
> Rebalancing is a simulation. The app does not place orders and does not
> check whether a trade suits you.
>
> Place orders at your bank, then update the holdings on the dashboard.

### Position details and price history

![Opened position with price history](docs/images/drilldown.png)

Open a position to see its price history, from one month up to "max", with price
and percentage change on two axes.

The _Valuation_ tab shows market value, target and bands; _Information_ lists
the data StockInfo supplies for that instrument, such as TER, fund size,
provider and volatility.

### Calculation, safety buffer and investment reserve

![Settings → Calculation](docs/images/settings-calculation.png)

Under _Settings → Calculation_ you choose when to rebalance: on bands, on a
fixed schedule in months, or both.

Here you also set the minimum trade size and the safety buffer.

The safety buffer is money you never want to invest.

The investment reserve shows what is left: money market and cash minus the
buffer. It is for information only and does not start any investment.

### Accounts and user management

![User management](docs/images/user-admin.png)

Accounts, sessions and portfolios live in a SQLite database on your server, not
in the browser.

You can sign in from any browser or device and find the same portfolios.

Admins create and manage accounts under **Users**, but they cannot open another
account's portfolios. There, admins also change their own password with the
current one. Other accounts do not change their password themselves: an admin
resets it, and the person sets a new one at the next sign-in.

## Sister app StockInfo

StockInfo is a separate service that collects market data. StockPortfolio does
not run without it: every price, exchange rate, fund metric and price history
comes from your StockInfo instance.

StockInfo also works on its own, for example for scripts or spreadsheets.

```mermaid
flowchart LR
    Browser -- "app, /api/*" --> SP["StockPortfolio<br/>(Vue app + account API)"]
    SP -- "accounts, portfolios" --> DB[("SQLite<br/>/data")]
    SP -- "prices, FX rates,<br/>fund data, history" --> SI["StockInfo<br/>(your instance)"]
    SI --> SRC["Market data sources"]
```

The browser only talks to StockPortfolio. The server forwards permitted
StockInfo requests for signed-in users, without cookies. StockInfo never
learns about your holdings.

| | StockInfo | StockPortfolio |
|---|---|---|
| Purpose | Prices, price history, fund metrics | Portfolios, valuation, rebalancing |
| Runs on its own | Yes | No – needs StockInfo |
| Repository | [MikeMitterer/stockinfo](https://github.com/MikeMitterer/stockinfo) | [MikeMitterer/stockportfolio](https://github.com/MikeMitterer/stockportfolio) |
| Docker image | [`mangolila/stockinfo`](https://hub.docker.com/r/mangolila/stockinfo) | [`mangolila/stockportfolio`](https://hub.docker.com/r/mangolila/stockportfolio) |

## Quick start

You need a running StockInfo instance that the container can reach.

```bash
docker run -d --name stockportfolio \
    -p 8080:8080 \
    --mount type=volume,source=stockportfolio-data,target=/data \
    -e STOCKINFO_API_URL=https://stockinfo.example.com \
    --restart unless-stopped \
    mangolila/stockportfolio:latest
```

1. Read the one-time setup code: `docker logs stockportfolio`.
2. Open <http://localhost:8080> and create the first admin account.
3. Add positions, or load the sample portfolio to look around.

`STOCKINFO_API_URL` must be reachable **from the container**; `localhost` means
the container itself.

If the address uses a domain, as in the example, add that name to
`ALLOWED_HOSTS` in StockInfo. Otherwise StockInfo rejects every request and
prices stay empty. IP addresses and names such as `tower` need no entry; see
[Hostnames](https://github.com/MikeMitterer/stockinfo/blob/master/docker/README.md#hostnames).

The [Docker guide](docker/README.md) also covers Docker Compose, data and
backups, updates, reverse proxies and troubleshooting.

For Unraid, see the [Unraid guide](unraid/README.md).

## Configuration

| Setting | Default | Meaning |
|---|---|---|
| `STOCKINFO_API_URL` | none (required) | Address of your StockInfo instance, reachable from the container. Without it, login works but prices stay empty. |
| `STOCKINFO_DASHBOARD_URL` | `STOCKINFO_API_URL` | Address of the StockInfo dashboard as the browser opens it, linked on the status page. Only needed when it differs from `STOCKINFO_API_URL`. |
| `/data` volume | – | Accounts, sessions, portfolios and daily values. Keep it when updating the container. |
| Port `8080/tcp` | `8080` | Web interface; map it to any host port. |
| `STOCKPORTFOLIO_PUBLIC_ORIGIN` | – | Exact address in the browser's address bar when a reverse proxy serves StockPortfolio (e.g. over HTTPS): scheme, host and port, e.g. `https://portfolio.example.com`. Setup and login check it. |
| `STOCKPORTFOLIO_SECURE_COOKIES` | `false` | Set to `true` when the browser uses HTTPS. |
| `STOCKPORTFOLIO_SESSION_IDLE_DAYS` | `7` | Days without use before you have to sign in again. Every use starts the period anew. Whole days from 1 to 365. |

All settings, reverse-proxy notes and the status page are described in the
[Docker guide](docker/README.md#configuration).

## Development

Setup, commands, the test stack and the release process are described in the
[developer guide](docs/development.md).

## Further documentation

- [User guide](docs/user-guide.md) – how the app calculates and how to use each page (German)
- [Docker guide](docker/README.md) – container setup, configuration, backups and updates
- [Unraid guide](unraid/README.md) – installation through Unraid Apps
- [Changelog](CHANGELOG.md) – changes per release

## Support

StockPortfolio is built for its author's own use and shared free of charge.

[Issues](https://github.com/MikeMitterer/stockportfolio/issues) and pull
requests are read, but there is no promise of a reply, a fix or a new feature.
Code from others needs a [written agreement](LICENSING.md#contributions) first.

## License

Copyright © 2026 Michael Mitterer. **MangoLila GmbH** is the provider and
licensor.

StockPortfolio is licensed under the **[GNU AGPL 3.0](LICENSE)**, version 3 only.
It permits personal and commercial use, changes, redistribution, sale and
hosting without a paid license. Running StockPortfolio unchanged on your own
server creates no obligations.

If you redistribute StockPortfolio or a changed version, keep the copyright and
license notices, mark your changes and provide the corresponding source under
the same license. If others use your changed version over a network, offer
them its source as well.

A commercial license without these obligations is available on request.

The warranty and liability exclusions in Sections 15 and 16 of the license
also apply to consumers, as far as the law permits. Mandatory rights remain
unaffected, including liability for intent, gross negligence, personal injury
and product liability. No additional guarantee is given.

Versions 0.4.0 to 0.13.0 remain under the
[EUPL 1.2](LICENSING.md#earlier-versions). Third-party components retain their
own licenses.

Contact: **office@MangoLila.at**.

Details: [LICENSE](LICENSE) · [Provider and consumer
declaration](LICENSING.md) · [Third-party
notices](THIRD_PARTY_NOTICES.md) · [Source code](SOURCE.md)
