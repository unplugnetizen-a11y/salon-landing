# salon·bot Landingpage

Kleine, eigenständige Landingpage für **salon·bot** (WhatsApp-Terminbuchung für Salons mit **studiolution**).
Inhalte und Preisangaben (29 €/Monat zzgl. MwSt., monatlich kündbar, keine Buchungsprovision) orientieren sich am Repo
[`unplugnetizen-a11y/salon-bot`](https://github.com/unplugnetizen-a11y/salon-bot).

## Live (Tailscale Funnel)

- **Öffentlich:** https://ankas-virtual-machine.tail96422a.ts.net:10000
- **Lokaler Upstream:** `http://127.0.0.1:4178`
- **Onboarding & Probe-Buchung** laufen unverändert auf dem bestehenden Piloten (Port 443):
  - https://ankas-virtual-machine.tail96422a.ts.net/onboarding.html
  - https://ankas-virtual-machine.tail96422a.ts.net/preview/

## Lokal starten & testen

Keine externen Pakete nötig (Node.js ≥ 18).

```bash
npm run check   # Syntaxprüfung
npm test        # Smoke- und Security-Tests
npm start       # Server auf http://127.0.0.1:4178
```

Port oder Bind-Adresse können über `PORT` und `HOST` gesetzt werden.

## Aktualisieren (GitHub → Tailscale)

Die Seite wird aus einem Git-Klon dieses Repos gehostet. Nach einem Push auf `main`:

```bash
git pull --ff-only origin main
mkdir -p .run
# Server neu starten (PID steht in .run/server.pid)
kill "$(cat .run/server.pid)" 2>/dev/null || true
nohup node server.mjs > .run/server.log 2>&1 &
echo $! > .run/server.pid
```

## Tailscale Funnel Konfiguration

```bash
tailscale funnel --bg --https=10000 http://127.0.0.1:4178
tailscale funnel status
```

Die bestehenden Funnel-Einträge auf Port `443` (Pilot-Proxy → 8443) und Port `8443` (Web-App → 8899)
werden von dieser Landingpage nicht verändert.
