# Tamp and Fall, driveways and patios (landscaping quote site)

A one page site for a fictional driveway, patio and garden builder in Bristol, UK. It is a portfolio project. The firm, its prices and its working terms are made up. Every picture is drawn in code (Three.js, canvas, SVG). There are no photos. `img/day-*.webp` are renders of the site's own 3D model.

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

Reading text never animates. Motion belongs to the drawings, and large headings finish within 400 ms.

- Opening: the house assembles piece by piece. The pinned scroll then builds the drive: slabs fly to the skip, a digger works back to the road, stone is compacted, sand is screeded, string lines pull tight, about 1,100 blocks are laid one at a time, kerbs stand up, plants grow and rain seeps through the cut face. A timber site board names each step and a course of eight labelled blocks is laid as you go. Press a block to jump to its step.
- Page index: a levelling staff whose pointer moves to the section you are reading.
- Estimator: blocks drop into the outline as you drag, the price counts.
- Bonds (pinned on wide screens): the same blocks walk from stretcher to basketweave to both herringbones.
- Under the drive: the whole section is the soil, with water working down through the joints.
- Planning rule: two live sections, one fills the gully, the other soaks away.
- Week: one 3D drive under one camera. Scroll or the day buttons pick a day, and the work runs to the end of that day and stops.
- Rates: tape measures pull out beside fixed prices. Planting is a 3D bed (`js/planting.js`) that sways with scroll speed. The footer name is laid in blocks.

With `prefers-reduced-motion`, without JavaScript or with the CDN blocked, nothing is pinned and all content shows.
