# BirdyBar

<img src="screenshots/birdybar-icon.png" width="88" height="88" alt="BirdyBar pixel bird icon">

See nearby notable birds and keyword matches on your BUSY Bar. BirdyBar checks recent eBird reports while the app is open.

| Keyword match | Notable report |
| --- | --- |
| ![Barred Owl keyword alert](screenshots/front-1@8x.png) | ![Merlin notable alert](screenshots/front-2@8x.png) |

*Demo sightings on a BUSY Bar display.*

## Install

Connect your Wi-Fi-enabled BUSY Bar over USB. With Node.js 24, run these commands in this repository.

```sh
npm ci
npm run build
npm run app:install
npm run app:run
```

BirdyBar requires BUSY Bar API 27.12.0 or later. In the local BUSY Bar interface, open **Apps → BirdyBar** and enter your eBird API key. Location defaults to Auto. Save, then press **OK** to refresh. [BUSY Bar local interface](http://10.0.4.20) · [Get an eBird API key](https://ebird.org/api/keygen)

## Settings

![BirdyBar settings with example inputs](screenshots/setup.png)

*Setup screenshot from the first release. The current version adds the Location picker.*

- **Location** defaults to Auto. GeoJS estimates the area from the bar's public IP. Disable Auto and choose a city if the estimate is off.
- **Coordinates override** accepts a latitude and longitude for a precise search center. It takes priority over the city picker and Auto.
- **Bird keyword** defaults to `Owl`. Matching ignores case. Clear it to show only notable reports.
- **Radius** defaults to 10 miles. Set it anywhere from 1 to 31 miles.
- **Days back** defaults to 7 days. Choose a window of 1 to 30 days.
- **Refresh interval** defaults to 15 minutes. Choose 5 to 60 minutes.

The display cycles through sightings. Turn the wheel to browse, press **OK** to refresh, and press **Back** to exit. **RARE** marks an eBird notable report, **MATCH** marks a keyword match, and **RARE+** marks both.

Auto location is approximate and can be wrong on a VPN or with some internet providers. Use a city or coordinates if results are too far away. For details about data sent to GeoJS and eBird, see the [privacy policy](PRIVACY.md).

Run `npm test` to build and test with sample sightings.

## License

[MIT](LICENSE)
