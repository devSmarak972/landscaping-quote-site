# Tamp and Fall, driveways and patios (landscaping quote site)

A one page site for a fictional driveway, patio and garden builder in Bristol, UK. It is a portfolio project. The firm, its prices and its working terms are made up. Every picture is drawn in code (Three.js, canvas, SVG). There are no photos. `img/finished-drive.webp` is a render of the site's own 3D model, shown when WebGL or the CDN is not available.

![Desktop opening](docs/desktop.png)

| Mid scroll: blocks going down | Mobile, 390 px |
| --- | --- |
| ![Blocks being laid](docs/scroll.png) | ![Mobile opening](docs/mobile.png) |

## Run it

No build step.

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Test the prices, the paving rule, the outline geometry and the bonds:

```sh
npm test    # same as: node tests/estimate.test.js
```

## The estimator

Drag the corners of a plan (or use the arrow keys), add or remove corners, pick surface, bond, what is there now and where the rain goes. Blocks drop into the outline as it changes. You get a price range with VAT, days on site, the number of blocks, and the front garden paving rule for houses in England, worded as guidance. The enquiry is kept in `localStorage` and the page says nothing has been sent. Logic is in `js/estimate.js` and `js/bonds.js`, with no DOM.

Rule checked against the Planning Portal page on paving a front garden. Rates sit inside published 2026 UK price ranges and are not any firm's rates.

## Motion

- Opening: the house assembles piece by piece on load. Then the pinned scroll builds the drive: slabs fly to the skip, a digger works back to the road, stone pours in and is compacted, sand is screeded, string lines pull tight, about 1,100 blocks are laid one at a time in herringbone, kerbs stand up, plants grow, and rain seeps through the cut face.
- Bonds (pinned): the same blocks walk from stretcher to basketweave to both herringbones.
- Estimator: the sheet unrolls, blocks drop in, swatches are set down turned, the price counts.
- Underneath: a core is drilled out of the ground with a true depth reading.
- Rain: two live sections, one fills the gully, the other soaks away. Rain speeds up with your scroll.
- Week: every day starts out of level and settles with the spirit level bubble. Each tool moves with scroll.
- Planting: four species grow from stems and sway with scroll speed.
- Rates: tape measures pull out to each price.
- Questions: a broom sweeps across and leaves the text.
- Footer: the name is laid in herringbone.
- All the way down: a plumb line that swings with scroll speed, sliding kerb courses, logo blocks turning, headings laid letter by letter.

With `prefers-reduced-motion`, without JavaScript or with the CDN blocked, nothing is pinned and all content shows.
