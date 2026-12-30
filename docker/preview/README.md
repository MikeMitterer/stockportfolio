# StockPortfolio

Manage your portfolio in the browser: market data, valuation, price charts, target allocations and rebalancing simulations.

**[GitHub repository — documentation, source code and setup](https://github.com/MikeMitterer/stockportfolio)**

**Network access:** Do not put StockPortfolio or StockInfo on the internet. Use both only in your home network. From outside, connect to your home network with a VPN, for example WireGuard or Tailscale.

StockPortfolio is a web app. Market data comes from a separate [StockInfo](https://github.com/MikeMitterer/stockinfo) instance that you provide. It does not connect to a brokerage or place orders.

![StockPortfolio dashboard](https://raw.githubusercontent.com/MikeMitterer/stockportfolio/master/docs/images/dashboard.png)

*The dashboard: portfolio groups at the top, positions below. Holdings and targets are editable in place and through the position dialog. Arrows mark positions below (↓) or above (↑) their band. The screenshot shows the built-in sample portfolio with test quotes, in English with the MangoLila theme.*

### StockInfo first

StockPortfolio was built as a companion to [StockInfo](https://github.com/MikeMitterer/stockinfo) and needs it for prices, exchange rates and fund metrics. StockInfo also runs on its own, without StockPortfolio.

|  | StockInfo | StockPortfolio |
|----|----|----|
| Purpose | Quotes, price history, ETF metrics | Portfolios, valuation, rebalancing |
| Runs without the other app | Yes | No, it needs StockInfo for prices |
| Docker image | [`mangolila/stockinfo`](https://hub.docker.com/r/mangolila/stockinfo) | [`mangolila/stockportfolio`](https://hub.docker.com/r/mangolila/stockportfolio) |

1.  Start the [`mangolila/stockinfo`](https://hub.docker.com/r/mangolila/stockinfo) container and check that it answers.
2.  Start StockPortfolio with `STOCKINFO_API_URL` set to an address of that StockInfo instance which the StockPortfolio container can reach (see [Quick start](#quick-start) and [Configuration](#configuration)).

## Features

- Track holdings, cash and target allocations in portfolio groups. Rebalancing is off by default for cash and money market, so they may drift from their target.
- Value positions in your portfolio's base currency, with currency conversion.
- View price history, asset information and your own position notes.
- Plan rebalancing trades using tolerance bands or a schedule.
- See how long a regular withdrawal lasts: the x% rule and Vanguard Dynamic Spending side by side, simulated over the real price history of an index from StockInfo or, without one, of a security you choose, up to your life expectancy. A withdrawal plan tells you the possible amount for the current year and forecasts the years after it.
- Read the short note below both tables: buy and sell amounts are calculated from your own targets; the app does not check whether a trade suits you and places no orders.
- Use the responsive interface in English or German, with light and dark themes.
- Export and restore portfolios and settings as JSON backups.

## Quick start

Replace the example API URL with your StockInfo address:

``` bash
docker run -d --name stockportfolio \
  -p 8080:8080 \
  --mount type=volume,source=stockportfolio-data,target=/data \
  -e STOCKINFO_API_URL=https://stockinfo.example.com \
  --restart unless-stopped \
  mangolila/stockportfolio:latest
```

Read the latest setup code with `docker logs stockportfolio`, then open `http://localhost:8080` and create the first admin account. The setup page closes after that account is created. There are no default credentials or public self-registration. New passwords need 12 to 1024 characters, including an uppercase letter, a number and a special character. Each login requires ticking that you have read a short notice on what the calculated buy and sell values mean; the tick is not stored.

![StockPortfolio login](https://raw.githubusercontent.com/MikeMitterer/stockportfolio/master/docs/images/login.png)

The port mapping above accepts connections on the Docker host's network interfaces. StockPortfolio forwards StockInfo requests only for signed-in users, but its login does not protect StockInfo's own address: anyone who reaches that address can use StockInfo. Keep the host port off the internet. To allow access only from the Docker host, use `-p 127.0.0.1:8080:8080` instead.

**The container talks to StockInfo, not the browser.** The browser only calls StockPortfolio under `/api/stockinfo/*`; the container forwards these requests to `STOCKINFO_API_URL` for signed-in users. The address must therefore be reachable from the container, for example a Docker-internal name such as `http://stockinfo:8000` on a shared Docker network or the server's LAN address. `localhost` means the container itself. StockInfo needs no CORS setting for StockPortfolio.

**If the address uses a domain** such as `stockinfo.example.com`, add that name to `ALLOWED_HOSTS` in StockInfo. Otherwise StockInfo rejects every request with `403`, prices stay empty and the status page names the reason. IP addresses and names without a dot need no entry; the full rules are in StockInfo's Docker guide under [Hostnames](https://github.com/MikeMitterer/stockinfo/blob/master/docker/README.md#hostnames).

If a reverse proxy in your home network serves the app over HTTPS, set `STOCKPORTFOLIO_PUBLIC_ORIGIN` to the exact browser origin and `STOCKPORTFOLIO_SECURE_COOKIES=true`. Use only scheme, host and port, for example `https://portfolio.example.com`. A trailing slash is ignored; a path, query or fragment stops the start with an error in the log. If setup or login reports that the browser address does not match the server configuration, compare this value with the address bar.

The container also serves its own account API at `/api/*`. It is separate from StockInfo. Without a StockInfo address, setup and login still work, while the portfolio view shows a configuration error. The active StockInfo address, a link to the StockInfo dashboard and the connection status are visible on the separate **Status** page, opened from the API entry in the bottom status bar. Admins reach **User management** directly from the people icon in the top bar; there they also change their own password with the current one, while other accounts are reset by an admin. The account icon at the top right opens a menu with the username and the sign-out action; its tooltip and accessible name contain the username. The logo opens the dashboard, and the other navigation targets remain available. Rebalancing keeps its text on phones where it fits; on the smallest screens it uses an icon with an accessible name.

## Docker Compose

``` yaml
services:
  stockportfolio:
    image: mangolila/stockportfolio:latest
    ports:
      - "8080:8080"
    volumes:
      - stockportfolio-data:/data
    environment:
      STOCKINFO_API_URL: https://stockinfo.example.com
      TZ: Europe/Vienna
    restart: unless-stopped
volumes:
  stockportfolio-data:
```

Start with `docker compose up -d`.

## Configuration

| Setting | Meaning |
|----|----|
| Container port `8080/tcp` | Web interface; map it to your preferred host port. |
| `STOCKINFO_API_URL` | Your StockInfo API URL, reachable from the container. Set it when starting the container. A domain must be listed in StockInfo's `ALLOWED_HOSTS`. |
| `STOCKINFO_DASHBOARD_URL` | Optional. StockInfo dashboard address as the browser opens it, linked on the status page. Defaults to `STOCKINFO_API_URL`; set it when the container reaches StockInfo under an internal name. |
| `/data` volume | Persistent SQLite accounts and sessions. Reuse it when recreating the container. |
| `STOCKPORTFOLIO_PUBLIC_ORIGIN` | Exact browser origin, including scheme and port, without a path (for example `https://portfolio.example.com`). A trailing slash is ignored. Required behind a reverse proxy. |
| `STOCKPORTFOLIO_SECURE_COOKIES` | Set to `true` when the browser uses HTTPS. Local HTTP testing uses `false`. |
| `STOCKPORTFOLIO_SESSION_IDLE_DAYS` | Days without use before users have to sign in again; defaults to `7`. Every use starts the period anew. Whole days from 1 to 365; any other value stops the start with an error in the log. |
| `TZ` | Container log timezone; defaults to `UTC`. The interface uses the browser's timezone. |

Restart the container after changing its environment variables. Open browsers signed in to the same account receive change notices through `/api/data/events` and reload changed portfolio data from the account API. After a manual price refresh, the other open browsers fetch current prices from StockInfo without reloading their pages. The status bar warns when the live connection is unavailable. While the connection is up, the app relies on these notices and does not poll; while it is down, it checks the server every 30 seconds. After reconnecting, and when you return to the tab, it fetches the current data once. Concurrent edits still use revision conflicts. The app tells the browser to run scripts only from its own server and never to show it inside another page (`Content-Security-Policy`, `X-Frame-Options`). Embedding StockPortfolio in a dashboard as a frame therefore does not work; use a link instead. A reverse proxy should pass these headers on unchanged; scripts it injects into the page are blocked. If a reverse proxy fronts the container, pass the SSE stream without buffering and allow an idle timeout longer than its 15-second keep-alive interval. The container takes over `/data` on start and then runs the app without root privileges. This also fixes a host directory that Docker created as root, and data written by older images is taken over on the first start. If ownership cannot be changed, for example on a network share, the container logs a warning and starts as long as the app can create files in `/data` and read and write an existing database (`stockportfolio.sqlite` and its `-wal`, `-shm` and `-journal` files); other files there do not matter. Otherwise it stops with a message naming the blocked path. With `--user`, no switch happens and `/data` must already be writable for that user. Its healthcheck calls the local `/healthz` endpoint; it does not test StockInfo. The default build targets `linux/amd64`.

## Status and logs

``` bash
docker ps --filter name=stockportfolio
docker logs --tail 100 stockportfolio
```

The container should become `healthy` after startup. For missing quotes or API connection errors, also check **Status** from the bottom status bar.

## Data and backups

**Accounts, sessions, portfolios, settings, asset selection and recorded daily values live in SQLite under `/data`.** Back up the Docker volume. Each account, including each admin, sees only its own portfolios. An admin can manage accounts without access to other accounts' portfolios.

![StockPortfolio user management](https://raw.githubusercontent.com/MikeMitterer/stockportfolio/master/docs/images/user-admin.png)

Use **Settings → Backup** to download a JSON backup or restore one. Downloads are saved by your browser, normally in its Downloads folder. A second browser loads the same server data after login with the same account. A restored file is applied in one server transaction after confirmation. Other open browsers of the same account show the restored data without a page reload. In an empty portfolio, **Restore backup …** opens **Settings → Backup** directly.

Keep the same `/data` mapping when updating. If the account API is unavailable, portfolio changes cannot be saved. Clearing browser site data removes market caches and preferences, but server portfolios remain.

Old IndexedDB portfolios are imported only after the original setup account confirms the preview in that browser profile. Before import or explicit discard, those old portfolios remain readable through browser developer tools even after sign-out. Other accounts cannot see their contents or names. The bulk import runs once; further old browsers can export one portfolio per file for the regular restore flow. An existing account database made before the setup-account marker cannot prove entitlement to old browser data. For a disposable test installation, reset only the StockPortfolio API database and create a new setup account while preserving the browser's old data.

## Updating

See the [changelog](https://github.com/MikeMitterer/stockportfolio/blob/master/CHANGELOG.md) for changes grouped by Git release. A Git release does not by itself publish a new container image.

With Compose:

``` bash
docker compose pull
docker compose up -d
```

For `docker run`, pull the new image and recreate the container with the same environment, host port and `/data` volume. Without that volume, setup starts again with an independent empty account database.

**Upgrading from an older image:** the container port changed from `80` to `8080`. Update the container side of the mapping while keeping the host port unchanged, for example `8088:80` becomes `8088:8080`.

## License and source

Copyright © 2026 Michael Mitterer. **MangoLila GmbH** is the provider and licensor.

StockPortfolio is licensed under the **[GNU AGPL 3.0](https://github.com/MikeMitterer/stockportfolio/blob/master/LICENSE)**, version 3 only. What it permits and requires, the consumer declaration and the contact are in the [License section of the README](https://github.com/MikeMitterer/stockportfolio/blob/master/README.md#license).

In the app, **Settings → About** links to the license text, the consumer declaration and the page `/legal.html` with the source code of the running version. That page also opens without signing in. The **About StockPortfolio** link in the status bar opens it; on phones the link is hidden to keep the bar on one line.

Production images include the license documents, the license texts of the bundled packages and `/stockportfolio-source.tgz` under `/app/public`. The archive is made from the same working files as the app and includes build instructions in [SOURCE.md](https://github.com/MikeMitterer/stockportfolio/blob/master/SOURCE.md).

## Unraid and support

StockPortfolio is built for its author's own use and shared free of charge. Issues and pull requests are read, but there is no promise of a reply, a fix or a new feature.

- [Unraid installation, configuration, backups and updates](https://github.com/MikeMitterer/stockportfolio/blob/master/unraid/README.md)
- [Full documentation](https://github.com/MikeMitterer/stockportfolio/blob/master/README.md)
- [Report an issue](https://github.com/MikeMitterer/stockportfolio/issues)
