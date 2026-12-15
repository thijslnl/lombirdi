#!/usr/bin/env python3
"""Rebuild data/lombirdi.json for lombirdi.com.

History before 1999 comes from data/bird_games_pre1999.csv (FiveThirtyEight
nfl-elo-game dataset, fixed). Everything from 1999 on is fetched live from
nflverse (github.com/nflverse/nfldata), so running this weekly keeps the
site current. Standard library only.

Rules
- Bird teams: Cardinals (ARI, incl. Chicago/St. Louis), Eagles (PHI),
  Falcons (ATL), Seahawks (SEA), Ravens (BAL, 1996+; not the Baltimore Colts).
- The Cardinals, the oldest franchise, hold the Lombirdi from their first
  NFL game (1920).
- Any game (regular season or playoffs) between the holder and another bird
  team is a title game. Win it and the trophy changes hands. Ties: holder keeps it.
- Preseason doesn't count. The 1943 Steagles and 1944 Card-Pitt merged teams
  don't count as bird teams.
"""
import csv, io, json, urllib.request, datetime, pathlib

ROOT = pathlib.Path(__file__).parent
BIRDS = {"ARI", "PHI", "ATL", "SEA", "BAL"}
NFLVERSE = "https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv"
INAUGURAL = {"date": "1920-10-10", "label": "Chicago Cardinals' first NFL game (1920)"}
GTYPE = {"REG": "Regular season", "WC": "Wild Card", "DIV": "Divisional",
         "CON": "Conference Championship", "SB": "Super Bowl"}


def load_games():
    games = []
    with open(ROOT / "data" / "bird_games_pre1999.csv") as f:
        for r in csv.DictReader(f):
            playoff = r["playoff"] == "True"
            games.append(dict(date=r["date"], season=int(r["season"]),
                              type="Playoff" if playoff else "Regular season",
                              playoff=playoff, neutral=r["neutral"] == "True",
                              home=r["home"], away=r["away"],
                              hs=int(r["hs"]), as_=int(r["as"]), ot=None))
    raw = urllib.request.urlopen(NFLVERSE, timeout=60).read().decode()
    upcoming = []
    for r in csv.DictReader(io.StringIO(raw)):
        if r["home_team"] not in BIRDS or r["away_team"] not in BIRDS:
            continue
        g = dict(date=r["gameday"], season=int(r["season"]),
                 type=GTYPE.get(r["game_type"], r["game_type"]),
                 playoff=r["game_type"] != "REG", neutral=r["location"] == "Neutral",
                 home=r["home_team"], away=r["away_team"], ot=r["overtime"] == "1",
                 time=r["gametime"] or None)
        if r["home_score"] in ("", "NA"):
            upcoming.append(g)
            continue
        g["hs"], g["as_"] = int(r["home_score"]), int(r["away_score"])
        games.append(g)
    games.sort(key=lambda g: g["date"])
    upcoming.sort(key=lambda g: g["date"])
    return games, upcoming


def build():
    games, upcoming = load_games()
    holder = "ARI"
    reigns = [dict(team="ARI", start=INAUGURAL["date"], start_game=None, from_team=None,
                   defenses=0, end=None, end_game=None)]
    out = []
    for i, g in enumerate(games):
        hs, as_ = g.pop("hs"), g.pop("as_")
        winner = g["home"] if hs > as_ else g["away"] if as_ > hs else None
        title = holder in (g["home"], g["away"])
        change = title and winner is not None and winner != holder
        rec = dict(id=i, **g, home_score=hs, away_score=as_, winner=winner,
                   title=title, change=change, holder_before=holder)
        if change:
            reigns[-1]["end"], reigns[-1]["end_game"] = g["date"], i
            reigns.append(dict(team=winner, start=g["date"], start_game=i, from_team=holder,
                               defenses=0, end=None, end_game=None))
            holder = winner
        elif title:
            reigns[-1]["defenses"] += 1
            rec["defense"] = True
        rec["holder_after"] = holder
        out.append(rec)
    for n, r in enumerate(reigns, 1):
        r["n"] = n
    for u in upcoming:
        u["title"] = holder in (u["home"], u["away"])
    return dict(generated=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
                inaugural=INAUGURAL, holder=holder, reigns=reigns, games=out,
                upcoming=upcoming)


if __name__ == "__main__":
    data = build()
    p = ROOT / "data" / "lombirdi.json"
    p.write_text(json.dumps(data, separators=(",", ":")))
    cur = data["reigns"][-1]
    print(f"{len(data['games'])} games, {len(data['reigns'])} reigns, holder {cur['team']} since {cur['start']}")
