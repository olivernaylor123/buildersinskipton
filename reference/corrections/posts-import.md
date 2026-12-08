# Posts import: mechanical changes

Script: scripts/import-posts.js (166 posts, 11 images). Replacements in text nodes (title, description, body):

| Rule | Replacements |
| --- | --- |
| "Skipton Builders Ltd" -> "Skipton Builders" | 12 |
| "01756 532363" -> "01756 532024" | 2 |
| "info@BuildersinSkipton.com" -> "info@buildersinskipton.com" | 0 (only in the site footer, which is not imported) |
| "&#x27;" artefact -> "'" | 0 |

Other automatic changes: spans, divs, styles, classes, zero-width characters and empty paragraphs removed; non-breaking spaces become normal spaces; h1/h2 -> h2, h3-h6 -> h3; short all-bold paragraphs -> h3; `<br>` splits a paragraph; links to `/home` become `/`; links without a href are written as plain text; description built from the body text for 165 posts (the page meta description was usable for 1).

Not changed (needs a decision): 12 posts still say "R&N Construction" (2016 posts).
