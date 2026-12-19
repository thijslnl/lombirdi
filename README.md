# Lombirdi

The website [lombirdi.com](https://lombirdi.com): who holds the Lombirdi, a fan-made title passed between the five NFL bird
teams.

The Cardinals, Eagles, Falcons, Seahawks and Ravens share one imaginary trophy. Beat the holder and you take it, like a lineal
boxing title. The site shows the current holder, the next title game and every reign since 1920.

I follow the Philadelphia Eagles, came across the idea on Reddit (r/BIRDTEAMS) and thought it would be fun to turn it into a
public website.

## Architecture

```mermaid
flowchart LR
    H[FiveThirtyEight<br/>games to 1998, fixed CSV] --> U[update.py]
    N[nflverse<br/>games from 1999, live] --> U
    A[GitHub Actions<br/>Tuesday and Friday] -->|runs| U
    U --> J[lombirdi.json<br/>committed to this repo]
    J --> S[Static pages<br/>HTML and JavaScript]
```

- `update.py` replays every game between two bird teams in date order and works out who held the title. It uses only the
  Python standard library.
- The pages are plain HTML, CSS and JavaScript. No framework, no build step, no database.
- There is no AI in this project: it is a small data pipeline that runs by itself.

The rules: regular season and playoff games count, preseason does not, and the holder keeps the title after a tie. The
Cardinals, the oldest of the five teams, hold it first.

## Security and trust

- No secrets, accounts, cookies or tracking code. The workflow can only write to this repo.
- Data from outside is converted and escaped before it goes on a page.
- If a download fails, the job stops and the last good data stays in place.
- Fonts are loaded from Google Fonts, so Google sees a visitor's IP address.

## How I know it works

There are no automated tests. The result can be checked by hand: [history.html](https://lombirdi.com/history.html) lists the
game behind every change of holder.

## Quick start

You need Python 3. There is nothing to install.

```bash
git clone https://github.com/thijslnl/lombirdi.git && cd lombirdi
python3 update.py                # downloads the latest games and rebuilds the data
python3 -m http.server 8000      # open http://localhost:8000
```

## Limitations

- It depends on the nflverse file keeping its format, and on FiveThirtyEight's data for the years before 1999.
- The data in this repo is updated twice a week. Publishing it to lombirdi.com is a separate step, so the site can be behind.
- Unofficial fan site, not affiliated with the NFL or any team.
