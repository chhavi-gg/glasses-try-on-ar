# Glasses Try-On AR

Try on glasses with your camera, a photo, or the display head. Five shapes, five frame colours and four lenses, and the arms disappear behind your ears as they should.

**[Open the live demo](https://chhavi-gg.github.io/glasses-try-on-ar/)**

![Round tortoiseshell glasses on a display head, next to the controls](docs/round.jpg)

| Before you start | |
| --- | --- |
| **Who it's for** | Anyone curious about try-on filters. Developers can read how it is built |
| **Know first** | Nothing to try it. JavaScript to change it |
| **Why it matters** | People want to know "does it suit me?" before they buy |
| **At the end** | You understand how something stays on a moving face, and hides behind it correctly |
| **Time and cost** | 2 minutes to try, a weekend to change. Free |

| Aviator, gold and brown | Cat eye, red | Square, black and grey |
|---|---|---|
| ![Gold aviators](docs/aviator.jpg) | ![Red cat eye frames](docs/cateye.jpg) | ![Black square sunglasses from the side](docs/square.jpg) |

## Privacy

Face tracking runs in your browser. Your camera picture and photos stay on your device and are never uploaded. The page downloads the tracking model, but sends nothing back.

## Three ideas to try

- **Easy:** Design a frame in a new colour.
- **Medium:** Add a hat or earrings using the same face points.
- **Harder:** Let two people compare the same frame side by side, and ask them what they would change.

## Where this is used at work

Eyewear and make-up brands use try-on tools, and AR creators make face effects for social apps.

## Next step

Track hands instead of faces in [Hand Tracking Playground](https://github.com/chhavi-gg/hand-tracking-playground), or see the whole route in [the AR/VR path](https://github.com/chhavi-gg/xr-developer-roadmap).

## How it works

![Camera, find the head, steady it, draw the glasses, repeat](docs/how.jpg)

1. **Find the head.** [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) finds the face and returns the head's position and rotation in centimetres. See [`tracker.js`](src/tracker.js).
2. **Match the camera.** MediaPipe assumes a 63° view, so the 3D camera uses exactly the same. With any other number the glasses slide off as you move.
3. **Steady the result.** Tracking always shakes a little. When you are still it is smoothed heavily, and when you turn it follows almost at once. See [`smooth.js`](src/smooth.js).
4. **Hide what should be hidden.** An invisible head is drawn first. It has no colour, but it blocks whatever is behind it, so the far arm vanishes when you turn. See [`head.js`](src/head.js).

The frames aren't model files. Each is drawn from a few numbers, then bent to follow the curve of a face. See [`glasses.js`](src/glasses.js).

## Run it on your computer

```
git clone https://github.com/chhavi-gg/glasses-try-on-ar.git
cd glasses-try-on-ar
npx serve .
```

Open the address it prints. There is no build step and nothing to install. The first visit needs the internet, because libraries load from a CDN.

Browsers allow the camera only on `https` or `localhost`.

## Design a new frame

Add a line to `SHAPES` in [`catalogue.js`](src/catalogue.js):

```js
owl: { name: 'Owl', w: 2.7, h: 2.6, power: 2.4, rim: 0.34, y: 2.3 }
```

| Number | Meaning |
|---|---|
| `w`, `h` | Half the lens width and height, in centimetres |
| `power` | 2 is an oval. Higher is squarer |
| `rim` | Thickness of the frame |
| `y` | Height on the face |
| `taper` | Narrower at the bottom |
| `lift` | Raises the outer corner |

Then run `node --test`. It checks that the rim stays outside the glass and that the lenses clear the nose.

## Good to know

- **It shows style, not fit.** It doesn't measure your face, so don't order a size from it.
- Real glasses that you're already wearing are not removed.
- Thick hair over the ears won't cover the arms.

**Tested:** the display head, and a portrait photo, in Chrome on a computer. Live camera tracking uses the same code but still needs checking with more faces, phones and lighting.

## Built with

[three.js](https://threejs.org) (MIT) and [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0). The file `assets/canonical_face_model.obj` comes from MediaPipe and keeps its Apache 2.0 licence. See [NOTICE](NOTICE).

## Licence

MIT, except for the face model above. See [LICENSE](LICENSE).
