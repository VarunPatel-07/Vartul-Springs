# Vartul Springs website

A Hugo site for Vartul Springs, a (fictional) maker of industrial springs in Ahmedabad.
No theme, no CSS framework, no JavaScript framework. Every stock part is a few lines of
YAML; Hugo draws it, calculates it and gives it a page.

The design plan, and what was rejected, is in [DESIGN.md](DESIGN.md).

## Run it locally

You need Hugo 0.146 or newer (built and tested with 0.173.0) and, for the check script, Node 18 or newer.

```sh
hugo server            # http://localhost:1313
```

For a production build plus the calculation check:

```sh
hugo --gc --minify && node tools/check-calcs.mjs
```

`check-calcs.mjs` reads `public/index.json` (every part with its calculated values), repeats one
worked example per spring family with separately written formulas, checks the disc result against
the DIN 2093 table, and checks every part's load band. It exits with an error if anything is
off by more than 0.5%.

## How the project is laid out

```
data/
  materials.yaml        wire materials: A and m for Sut = A/d^m, E, G, allowable fractions
  load_bands.yaml       the four colours and the loads they mean
  families.yaml         the four spring families and which part sits on each rig
  parts/*.yaml          the stock parts, one file per family
content/
  stock/_content.gotmpl content adapter: one page per part, from data/parts
  *.md                  the other pages; text lives here
layouts/
  _partials/calc/       all the engineering, run at build time
  _partials/draw/       SVG drawings of parts from their dimensions
  _partials/chart/      force (or torque) against movement charts
  _partials/diag/       drawings for the failure guide
  home.html, family.html, calculator.html, materials.html, failures.html, enquiry.html
  stock/section.html    the shelf and table
  stock/page.html       one part
assets/css/site.css     the only stylesheet
assets/js/              small scripts, bundled per page by Hugo (esbuild)
static/fonts/           Anybody and Schibsted Grotesk, self-hosted, with their OFL licences
tools/check-calcs.mjs   independent check of the calculations
```

## Add a stock part

1. Open the file for its family in `data/parts/` and copy an entry.
2. Give it a new `id` and its dimensions. The comments at the top of each file say what each field means.
   A compression spring needs only this:

   ```yaml
   - id: VS-C-0636
     material: oil-tempered     # an id from data/materials.yaml
     d: 3.6                     # wire diameter, mm
     od: 36                     # outside diameter, mm
     free_length: 80
     total_coils: 8             # including both end coils
     note: Optional sentence shown on the part page.
   ```

3. Rebuild. The part gets its own page at `/stock/vs-c-0636/`, a place on the shelf and in the
   tables, a drawing, a chart, a load band and colour, and its hand calculation. Nothing else to edit.

The build stops with a clear error if the material id does not exist.

To add a material, copy a block in `data/materials.yaml`. Use published constants and say where they come from.

## The engineering

All in `layouts/_partials/calc/`, written out with their sources in the comments.

| Family | Rate | Stress and safe load |
|---|---|---|
| Compression | `k = G d⁴ / (8 D³ Na)` | Wahl-corrected shear; safe load is the lower of the stress limit and 85% of travel to solid. Buckling by Shigley eq. 10-10 |
| Extension | same, with `Na = Nb + G/E` | Body shear with Wahl factor; initial tension checked against the preferred range. Loop stress is not calculated, and the site says so |
| Torsion | `k' = d⁴ E / (10.8 D Na)` per turn | Bending with the inner-fibre factor `Ki`; arbor size from wind-up |
| Disc | Almen–László | Rated at 75% of cone height, as DIN 2093 tables are |

Wire strength is `Sut = A / d^m` with constants from Budynas and Nisbett, *Shigley's Mechanical
Engineering Design*, 10th ed., tables 10-4 to 10-6.

### Hand checks

Done on paper, then confirmed by `tools/check-calcs.mjs`.

**Compression, VS-C-0428** (oil-tempered, d 4, OD 28, L0 70, 8.5 coils, closed and ground)
D = 24, C = 6, Na = 6.5.
k = 77 200 × 4⁴ / (8 × 24³ × 6.5) = 19 763 200 / 718 848 = **27.49 N/mm**.
Sut = 1855 / 4^0.187 = 1855 / 1.2959 = 1431 MPa; allowed 50% = 715.7 MPa.
Kw = 23/20 + 0.615/6 = 1.2525.
F = 715.7 × π × 4³ / (8 × 24 × 1.2525) = 143 900 / 240.5 = **598 N**. Site: 598 N.

**Extension, VS-E-0324** (hard-drawn, d 3.2, OD 24, 16 body coils)
D = 20.8, Na = 16 + 79 300/197 200 = 16.40.
k = 79 300 × 3.2⁴ / (8 × 20.8³ × 16.40) = 8 315 400 / 1 180 800 = **7.04 N/mm**. Site: 7.04 N/mm.

**Torsion, VS-T-0424** (oil-tempered, d 4, OD 26, 4.5 coils, legs 60 and 60)
D = 22, Na = 4.5 + 120 / (3π × 22) = 5.079.
k' = 4⁴ × 196 500 / (10.8 × 22 × 5.079) = 50 304 000 / 1 206.8 = **41 690 N·mm per turn**. Site: 41 687.

**Disc, VS-D-0040** (40 × 20.4 × 2.25, h0 0.9)
δ = 1.961, ln δ = 0.6733, K1 = 0.6861.
F at s = 0.675 mm = **6 500 N**. DIN 2093 lists 6.5 kN for this disc.
The series C disc VS-D-0040C gives 1 016 N against the table's 1.02 kN.

All results on the site are for first sizing. The site says so on every page that shows a number.

## The enquiry form and Zoho CRM

As delivered the form is **not connected**. It says so above the fields, the button reads
"Put my enquiry together", and pressing it sends nothing: it assembles the enquiry as text to copy
or open in an email. It never claims a message was sent.

To connect it to Zoho CRM Web-to-Lead:

1. In Zoho CRM, create these custom fields on Leads: Part number, Spring type, Quantity
   (number) and Specification (multi-line text).
2. Go to Setup → Channels → Webforms → Leads, and create a form that includes Last Name,
   First Name, Company, Email, Description, Lead Source and the four custom fields.
3. Open the generated embed code. Copy the values of the hidden inputs `xnQsjsdp` and
   `xmIwtLD`, the form's `action` URL, and the `name` of each custom field (they look like
   `LEADCF1`).
4. Put them in `hugo.toml`:

   ```toml
   [params.zoho]
     enabled = true
     action = "https://crm.zoho.in/crm/WebToLeadForm"   # your data centre
     xnQsjsdp = "…"
     xmIwtLD = "…"
     returnPath = "/enquiry/?sent=1"
     [params.zoho.fields]
       part = "LEADCF1"
       spring_type = "LEADCF2"
       quantity = "LEADCF3"
       specification = "LEADCF4"
   ```

5. In the webform settings, set the redirect URL to `https://your-domain/enquiry/?sent=1`.
   Only then does the page show "Zoho accepted your enquiry", and only when `enabled = true`.
6. Rebuild, send yourself a test enquiry and check that the lead appears with the numbers in
   Specification.

When connected, the script packs every number field into Specification before posting, so nothing
is lost even if Zoho ignores unknown fields. Without JavaScript the standard fields and the notes
still post.

Also replace the placeholder email `enquiries@vartul-springs.example` in `hugo.toml`.

## Deploy to Cloudflare Pages

1. Push the project to a GitHub or GitLab repository.
2. In Cloudflare: Workers & Pages → Create → Pages → Connect to Git, and pick the repository.
3. Build settings:
   - Framework preset: Hugo
   - Build command: `hugo --gc --minify && node tools/check-calcs.mjs`
   - Build output directory: `public`
   - Environment variable: `HUGO_VERSION` = `0.173.0` (or any version from 0.146 up)
4. Deploy. If a calculation check fails, the build fails and nothing is published.
5. Set `baseURL` in `hugo.toml` to the final domain, so canonical URLs and the sitemap are right.

`public/` and `resources/_gen/` are build output and are listed in `.gitignore`.

## Quality checks done

- Every page screenshotted at 1440 px and 390 px, reviewed and fixed.
- No sideways scroll on any of the 35 pages at 360 px or 1920 px (checked with a script).
- Every interactive part is a real form control: the press and rigs are range inputs, with
  `aria-valuetext` giving the travel, force and load band. On the press, arrow keys hold their
  position and Escape lets go.
- With reduced motion on, the press returns at once with no bounce, and colour changes have no transition.
- Text contrast: ink on green 6.5:1, blue 6.3:1, red 5.4:1, yellow 10.6:1. Secondary grey on white 5.5:1.
- Each page has its own title, description and canonical URL. Hugo writes `sitemap.xml`, and `robots.txt` points to it.

## Review pass

After the screenshot review, one thing was removed from each page:

| Page | Removed | Why |
|---|---|---|
| Home | Second button, "Browse stock springs" | The navigation already says it; one clear next step is better |
| Stock springs | Repeated first-sizing note under the table | The footer carries it on every page |
| Part page | "Key points" heading over the chart's table | The table's own headings say what it is |
| Family pages | The shelf of parts | The table below lists the same parts with their numbers |
| Calculator | Half the introduction | The form explains itself |
| Materials | End labels under the slider | The large readout above already shows the value |
| Why springs break | Centre line in the buckling drawing | Decoration; the bow is plain without it |
| Enquiry | Phone field | Engineers reply by email; one less field to fill |
| 404 | "Home" button | The wordmark already goes home |

Other fixes from the review: navigation wrapped at 1280 px (breakpoint moved), headline letters
closing up at the narrowest width (starts at 56 instead of 50), the disc rig curve barely bent
(a series C disc now sits on the rig), labels clipped at chart edges, numbers spaced oddly by
tabular figures, tables and drawings overflowing at 360 px, chart text too small on phones.

## Licences

Anybody and Schibsted Grotesk are under the SIL Open Font License 1.1; the licence texts are in
`static/fonts/`. Material constants are from published tables (cited above). Everything else was
written for this project.
