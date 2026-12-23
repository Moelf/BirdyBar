# BirdyBar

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

BirdyBar requires BUSY Bar API 27.12.0 or later. In the local BUSY Bar interface, open **Apps → BirdyBar** and enter your eBird API key and a search center as latitude and longitude. Save, then press **OK** to refresh. [BUSY Bar local interface](http://10.0.4.20) · [Get an eBird API key](https://ebird.org/api/keygen)

## Settings

![BirdyBar settings with example inputs](screenshots/setup.png)

- **Bird keyword** defaults to `Owl`. Matching ignores case. Clear it to show only notable reports.
- **Radius** defaults to 10 miles. Set it anywhere from 1 to 31 miles.
- **Days back** defaults to 7 days. Choose a window of 1 to 30 days.
- **Refresh interval** defaults to 15 minutes. Choose 5 to 60 minutes.

The display cycles through sightings. Turn the wheel to browse, press **OK** to refresh, and press **Back** to exit. **RARE** marks an eBird notable report, **MATCH** marks a keyword match, and **RARE+** marks both.

Your search center and API key are stored in app settings on your bar and sent to eBird when it checks for sightings. The keyword is applied on the bar.

Run `npm test` to build and test with sample sightings.

## License

[MIT](LICENSE)
