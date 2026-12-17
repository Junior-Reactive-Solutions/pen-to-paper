# Challenges

Format: **Problem** · Context · Solutions tried · Solution chosen · Status.

---

### C-001 · Reading the colour dictionary PDF (2026-12-17)

- **Problem:** the PDF is a compressed scan (JPEG 2000 colour layer + JBIG2 text mask). The PDF page renderer was missing (`pdftoppm`), and `pypdf` could not decode the JBIG2 masks.
- **Tried:** standard page rendering (failed: no poppler); extracting the largest image per page (gave the masked foreground layer, unusable).
- **Chosen:** extracted only the low-resolution JPEG 2000 background layer per page (it holds the flat colour swatches), built contact sheets of all 356 pages, read colour names and CMYK values from the OCR text layer, and white-balanced sampled swatches against the scanned paper colour.
- **Status:** resolved. Hex values are screen translations and must be re-verified in OKLCH in Phase 1 (color-expert skill).
