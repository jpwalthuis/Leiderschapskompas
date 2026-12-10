/**
 * Version of the scoring rules. Raise it with every change that can alter an outcome;
 * old sessions stay recalculable from the raw answers (hard rule 10).
 *
 * 1.0.0: classical scoring (mean per scale, rank order for forced choice). Thurstonian IRT follows after the pilot.
 * 1.1.0: item bank v2: thinking-style scales (rational, experiential) and perceiving (openness); conflict under pressure
 *        also records the least likely response. Scoring rules per scale unchanged.
 * 1.2.0: card exercise (phase 4) passed through as interpretation; measurements unchanged.
 * 1.3.0: item bank v3: four parts Ratio, Feeling, Intuition and Realism; the openness scale is split into intuition and realism.
 * 2.0.0: English field names and values in the profile and in stored answers (schema 3). Same rules: every score is identical to 1.3.0.
 * 2.1.0: judgment module: three statement scales (trust in AI tools, learning orientation, empowering leadership) and judgment
 *        tasks (counts correct, confidence against accuracy). Earlier scores unchanged.
 */
export const SCORING_VERSION = "2.1.0";
