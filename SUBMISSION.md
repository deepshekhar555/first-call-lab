# First Call Lab

## Project title
First Call Lab

## Tracks
Track 1: Test Something Real

## Repository
https://github.com/deepshekhar555/first-call-lab

## Live deployment
https://deepshekhar555.github.io/first-call-lab/

## Demo video
The final three-minute, narrated MP4 is available in the public GitHub release:
https://github.com/deepshekhar555/first-call-lab/releases/download/demo-v1/demo-video-3min.mp4

The hackathon asks for a video under three minutes. Use the 2:56 narrated version at [`docs/demo/video/demo-video-2m56s.mp4`](./docs/demo/video/demo-video-2m56s.mp4). Upload it to YouTube as **Unlisted** (or Loom) and paste that platform's share URL into the form. The GitHub release URL is a direct download and may not satisfy the form's video-host requirement.

## What was built
First Call Lab is a focused developer-onboarding experiment. It compares two experiences that help a new developer make their first successful API request:

- Variant A, **Quickstart**: A runnable JavaScript snippet with a Run button.
- Variant B, **Guided builder**: A one-step method-and-endpoint builder with a Send button.

The app uses a persistent browser identity and assigns exactly one visitor to one of the two values of the `first-call-lab-experience` multivariate Flagsmith flag.

## Problem and users
The first API request is a common activation barrier for developers. The app is for first-time users of an API, SDK, or developer platform who need to understand what to run and get immediate confirmation. It removes account and API-key setup from the tested first-step flow.

## Flagsmith usage
- Feature flag: `first-call-lab-experience`
- Control: `quickstart`
- Variation: `guided`
- Traffic split: 50% control and 50% variation
- Event: `first_request_succeeded`
- Metric type: binary occurrence metric
- Success condition: the same-origin demo endpoint returns HTTP 200
- Conversion deduplication: one success event per browser identity and environment
- Experiment status: running in the Development environment

## Experiment walk-through
**Hypothesis:** Developers assigned to the guided builder will complete their first successful API request faster than developers assigned to the quickstart.

**Versions behind the flag:** `quickstart` and `guided`.

**Traffic split:** Evenly split, 50/50.

**Primary metric:** `first_request_succeeded`, emitted after one successful HTTP 200 response.

**Source event:** The app sends the event through the Flagsmith JavaScript SDK's event pipeline once for a converted browser.

**Result status:** The live app displayed Flagsmith connected and received live assignments. Browser testing returned HTTP 200 for requests. A statistical winner has not been established; report the actual Flagsmith experiment results after sufficient traffic, rather than claiming a winner from a demo request.

The app's demo environment does not claim simulated local counts as real experiment results. Judges should use the live Flagsmith experiment page for upstream warehouse and Bayesian result verification.

## What Flagsmith worked with
The project used:
- A Flagsmith client-side SDK
- A multivariate feature flag
- Identity-based assignment
- A running Experimentation experiment
- An arbitrary success event
- Live 50/50 variant delivery
- Experiment exposure and conversion event support

## Feedback
The setup and live SDK integration were clear once the managed warehouse and the client-side environment key were connected. The most important improvement would be making the Experimentation setup and warehouse requirements more explicit in the SDK quick-start path, especially with a browser-ready event example and exact UI names for the control and variation.
