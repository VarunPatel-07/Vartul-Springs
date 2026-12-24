# Design plan: Vartul Springs

## Who it is for and what it must do

Design engineers and purchase managers who arrive already knowing roughly what load
they need. They are not browsing. The site must get them from "about 600 N over 20 mm"
to an enquiry that carries those numbers, with as little reading as possible.

So the site behaves like a catalogue and a bench instrument, not a brochure.

## The one idea

The home page is a press. A steel plate sits on a real spring (stock part
VS-C-0745, built from its own dimensions). Pressing the plate compresses the spring
and flattens the headline under the same plate: Anybody gets wider and shorter as
the plate comes down, so the words visibly take the load. The force is
`k × travel` with `k` calculated at build time. Let go and it springs back with
a damped bounce, slowed so the eye can follow it. The bounce is animation; the force is not.

Colour is load. The page behind the press is white at 0 N and turns
green, blue, red, then yellow as the force crosses 500, 1000 and 1500 N: the same
four bands that colour every part on the site.

## Rules I set myself (and what I rejected)

| Default I would reach for on any site | What this company gets instead |
|---|---|
| Hero photo of a factory floor | A working press drawn from one stock spring's dimensions |
| A brand accent colour used for buttons and links | No accent. Links and buttons are ink. The four colours only ever mean a load band |
| Cards for product families | The four families drawn side by side at one scale, so their sizes and shapes do the comparing |
| Product photos | Every part drawn as SVG from its own YAML, at true relative scale on a shelf |
| "Trusted by" logos, counters, testimonials | None. The proof is the numbers, and the worked hand checks on each family page |
| Fade-in on scroll | Motion only where something physical moves: the press and the rigs |
| A contact form that always says "Thanks!" | A form that says plainly when it is not connected and sends nothing |
| Icon library for the failure guide | Drawings of the actual failure, made from the same spring drawing code |

## Load bands (one scale, everywhere)

| Band | Colour | Safe working load |
|---|---|---|
| Light | Green #45B862 | up to 500 N |
| Medium | Blue #5AA2FF | 500 to 1000 N |
| Heavy | Red #FF5F49 | 1000 to 1500 N |
| Extra heavy | Yellow #FFC91F | over 1500 N |

"Safe working load" means the smaller of the stress limit and the travel limit, as
defined per family on its page. Torsion springs are banded by the force at the end of
the loaded leg, so the same scale applies. Text on all four fields is ink (#1B2026);
the lowest contrast is ink on red, at about 5.4:1.

## Type

- Anybody, variable width 50–150 and weight 100–900, for display and figures. The width
  axis does real work: the press squashes the headline, and big numbers on part pages
  are set condensed so long values still fit on a phone.
- Schibsted Grotesk for running text, tables and forms.
- Sentence case everywhere. No eyebrow labels. Numbers in tabular figures.

## Layout language

- Thick ink rules (3 px) divide content the way a drawing border does. No shadows,
  no rounded cards.
- Drawings carry dimension lines with real values instead of decorative icons.
- Flat colour fields run full width. A colour field always says which band it is.

## Removed after review

See README, "Review pass".
