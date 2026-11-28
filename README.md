# First Call Lab

A focused Flagsmith Experimentation project testing whether a guided API builder or a ready-to-run quickstart helps developers make their first successful API request faster.

Public GitHub Pages deployment: https://deepshekhar555.github.io/first-call-lab/

Three-minute narrated demo (MP4): https://github.com/deepshekhar555/first-call-lab/releases/download/demo-v1/demo-video-3min.mp4

## Project assets

- Hackathon-ready narrated video under three minutes: [`demo-video-2m56s.mp4`](./docs/demo/video/demo-video-2m56s.mp4)
- Full three-minute narrated video: [`demo-video-3min.mp4`](./docs/demo/video/demo-video-3min.mp4)
- Voiceover script: [`demo-script-3min.txt`](./docs/demo/video/demo-script-3min.txt)
- YouTube thumbnail: [`youtube-thumbnail.png`](./docs/demo/thumbnail/youtube-thumbnail.png)
- App screenshots: [`docs/screenshots/app`](./docs/screenshots/app)
- Demo slide screenshots: [`docs/screenshots/demo-slides`](./docs/screenshots/demo-slides)
- Editable slide source: [`slides.html`](./docs/demo/source/slides.html)

## Run locally

```sh
npm install
npm run dev
```

Without a Flagsmith environment ID, the app runs in **local demo mode**. It assigns a stable experience to this browser and stores demo success counts locally. Those counts are not sent to Flagsmith and are not experiment results. Both treatments make a real same-origin HTTP request to the deterministic `/api/v1/hello` endpoint provided by the Vite dev and preview servers.

## Connect Flagsmith

Experimentation is currently marked beta in Flagsmith. In the Flagsmith Cloud workspace:

1. Select the environment for this app. Under **Environment Settings → Warehouse**, enable the managed **Flagsmith** warehouse and confirm it. The connection may show **Pending Connection** until it receives events.
2. Under **Features → Create Feature**, create a feature named `first-call-lab-experience`. Set its control/default string value to `quickstart`, then use **Create A/B/n Test** (or **Add variant**) to add one string variation: `guided`. Save the feature.
3. Under **Metrics → Create Metric**, create a metric named `First successful request`. Choose **Occurrence**, set the direction to higher-is-better, and use the exact event name `first_request_succeeded`.
4. Under **Experiments → Create Experiment**, set:
   - **Experiment name:** `First Call Lab onboarding`
   - **Hypothesis:** `A guided builder helps developers make their first successful API call faster than a quickstart.`
   - **Feature flag:** `first-call-lab-experience`
   - **Rollout:** 100% (or a smaller percentage if you want to limit exposure)
   - **Variation split:** split evenly between the `quickstart` control and `guided` variation
   - **Primary metric:** `First successful request`
   - **Expected direction:** Increase
5. Review the setup and click **Create Experiment** to start it. The experiment starts immediately; do not launch it until you're ready to collect real traffic.
6. In the environment sidebar, open **SDK Keys** and copy the **Client-side Environment Key**. Do not use the server-side key in a browser app.
7. Copy [.env.example](./.env.example) to `.env.local` and put the client-side key in it:

   ```dotenv
   VITE_FLAGSMITH_ENVIRONMENT_ID=your_client_side_environment_key
   ```

8. Restart the dev server. The header should show **Flagsmith connected** after Flagsmith returns an enrolled experiment assignment.

The app identifies a browser with a random ID stored in local storage, uses the Flagsmith experiment assignment as the treatment, records experiment exposure, and sends `first_request_succeeded` once per browser and environment after the first successful HTTP response. The flag's control is `quickstart`; its experiment variation is `guided`. Previewing the other treatment is only available in local demo mode and does not emit the event.

Never put a server-side or administrative Flagsmith key in a `VITE_` variable. The environment ID used by client SDKs is intended for client-side use.

## Experiment design

- **Hypothesis:** Developers using a guided builder will make their first successful API call faster than developers using a quickstart snippet.
- **Treatment A:** A JavaScript quickstart with a run button.
- **Treatment B:** A one-step guided request builder.
- **Primary metric:** `first_request_succeeded`, fired once per browser on the first successful request.
- **Traffic split:** 50/50 between the flag’s two variations.
- **Outcome:** Use the Flagsmith experiment results to select a winner, then roll it out using the same flag.

The endpoint is a deterministic local demo API, not a production API. Both treatments call the same endpoint; the tested difference is how the request is presented.

## Scripts

- `npm run dev` — start the development server.
- `npm run build` — type-check and create a production build.
- `npm run lint` — run Oxlint.
