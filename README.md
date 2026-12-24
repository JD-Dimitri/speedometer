# speedometer
Real-time GPS speedometer and navigation platform for land, air, sea and space vehicles, featuring live speed, altitude, trajectory tracking, interactive maps and journey analytics.



# SPEEDOMETER

### Universal Real-Time Speed & Navigation Platform

Developed by J3DS Digital Solutions.

## Overview

SPEEDOMETER is a cross-platform application designed
to measure, display and analyze vehicle speed,
GPS position and trajectories in real time.

## Supported Vehicles

- Cars and motorcycles
- Bicycles, walking, running, swimming, horse riding, roller, ski, kayak and sailing
- Trucks and buses
- Trains
- Aircraft and helicopters
- Boats and ships
- Rockets and spacecraft (external telemetry)

## Core Features

- Real-time GPS positioning
- Digital and analog speedometer
- Interactive navigation map
- Departure and arrival markers
- Live trajectory tracking
- Current, average and maximum speed
- Altitude and heading
- Acceleration and deceleration
- Distance and journey duration
- GPS accuracy and signal quality
- Speed history and interactive charts
- Journey recording and replay
- Multiple measurement units
- GPX, CSV and JSON export
- Responsive desktop and mobile interface
- Progressive Web App (PWA)
- Real and simulation modes

## Technology Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- MapLibre GL JS
- OpenStreetMap
- Geolocation API
- IndexedDB
- Vitest
- Playwright
- GitHub Actions

## Architecture

src/
  components/
  modules/
    speedometer/
    geolocation/
    navigation/
    telemetry/
    vehicles/
    simulation/
    analytics/
    history/
  services/
  hooks/
  types/
  utils/
  tests/

## Development Roadmap

- [x] Project foundations
- [x] Responsive dashboard
- [x] GPS acquisition engine
- [x] Real-time speedometer
- [x] Interactive maps
- [x] Trajectory recording
- [x] Vehicle profiles
- [x] Journey analytics
- [x] External telemetry integration
- [x] Simulation engine
- [x] Automated tests
- [ ] Security audit
- [x] PWA installation
- [ ] Production deployment

## Getting Started

```bash
npm ci
npm run dev         # development server
npm test            # unit tests (Vitest)
npm run build       # dist/ (installable PWA) and dist-standalone/ (single HTML file)
npm run test:e2e    # browser tests (Playwright), after a build
npm run preview     # serves dist/ on http://localhost:8080
```

Browsers only give GPS access on `https://` or `http://localhost`.
On an Android phone with Termux, from the `dist/` folder:

```bash
pkg install python
python -m http.server 8080
```

Then open `http://localhost:8080` in Chrome and choose "Add to Home screen".

### External telemetry (USB or Bluetooth serial)

NMEA 0183 receivers (RMC and GGA sentences) work as is. A flight computer
can send one JSON line per measurement, speeds in m/s and altitude in metres:

```json
{"v":812.5,"alt":20500,"vz":800,"lat":5.239,"lon":-52.768}
```

### Measurement limits

- Speed is relative to the ground, not airspeed.
- Consumer GPS receivers have a ceiling. Example: u-blox MAX-M10M, 500 m/s, 80,000 m, 4 g.
- Most PCs have no GPS and need an external receiver.
- The arrival point is reached in a straight line; there is no road routing.
- Browsers suspend measurement when the page is in the background.

## Safety and Privacy

Location data must remain private by default.

SPEEDOMETER is an informational and educational
application. It is not a certified navigation,
aviation or aerospace instrument.

## License

MIT License.

## Developer

J3DS Digital Solutions
