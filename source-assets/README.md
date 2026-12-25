# Source assets

Original homepage media files live here after the lighter derivatives were generated for `public/`.

These originals are kept for future edits and are not served by the site. The optimization script is `scripts/optimize-homepage-media.py`.

## Procore hero photos

Originals live in `source-assets/procore/hero-1.jpg`, `hero-2.jpg`, and `hero-3.jpg`. The served copies are `public/procore/hero-1.jpg`, `hero-2.jpg`, and `hero-3.jpg`. Replace those three public files to swap photographs; the page applies a shared grain and tone in CSS, and `next/image` serves WebP/AVIF.
