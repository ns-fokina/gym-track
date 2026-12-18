# Gym Track design codebook

All values live as CSS variables at the top of `styles.css`. Use the token, never a raw value.

## Colour
| Token | Light | Dark | Use |
|---|---|---|---|
| --bg | #ffffff | #1d1d1d | Page and sheet background |
| --card | #ffffff | #363131 | Cards, inputs, tiles |
| --card2 | #ffd6e4 | #2a2525 | Soft fills: search, secondary buttons, striped rows |
| --ink | #1d1d1d | #ffffff | Main text |
| --mute | #856873 | #aaaaaa | Secondary text, labels |
| --line | #eabec2 | #4a4242 | Borders and dividers (1px) |
| --acc | #560e0e | #ffc8d2 | Accent: links, main button, selected state |
| --onacc | #ffffff | #1d1d1d | Text on the accent |
| --upper / --glutes / --legs | #f0b2ad / #e27589 / #a8a7c8 | same | Workout type; text on them is #1d1d1d |
| --good / --warn / --bad | #4f8f68 / #9a7b22 / #b5524c | #a8d5ba / #f3dc9b / #f4a7a3 | Trend up / stalled / down |
| --same | #aaaaaa | #aaaaaa | Comparison with last workout |
| --pic | #ffffff | #ffffff | Pictures always sit on white |

## Spacing (4-point scale)
--s1 4 · --s2 8 · --s3 12 · --s4 16 · --s5 24 · --s6 32 · --section 28

- Page sides: 16. Space above a section title: 28; title to content: 12.
- Subtitle under a title: 4 below the title, 12 above the content.
- Between cards and blocks: 12. Between tiles and buttons in a row: 8.
- Inside a card: 12 top/bottom, 16 left/right. List rows: 10 top/bottom with a 1px divider.
- Before a group of action buttons: 24; between stacked buttons: 8.
- Home: start buttons 8 apart, calendar 24 below them.

## Radius
--r-sm 8 (thumbnails, small tags) · --r-md 12 (buttons, inputs, tiles) · --r-lg 16 (cards) · --r-xl 20 (sheet top) · --r-pill (chips, filters)

## Type
--fs-xs 12 (captions, column headers, tags) · --fs-sm 13 (secondary text) · --fs-md 15 (list text) · --fs-base 16 (body; every input is at least 16 so iPhone does not zoom) · --fs-lg 17 (card titles, top bar title) · --fs-xl 22 (section titles)
Weights: 400 body, 600 labels and buttons, 700 titles.

## Sizes
Tap targets at least 44. Thumbnails 44. Muscle and equipment tiles: square picture on white, 2px border, accent border when selected.
