/**
 * Approximate IELTS raw-score → band conversion tables (Listening, Academic Reading, General Training Reading).
 * The ONE place to edit them: the calculator, Cambridge book tracking and practice attempts all read from here.
 *
 * Sources (checked 2026-12-16):
 * - ielts.org «IELTS scoring in detail» — average marks: Listening 16→5, 23→6, 30→7, 35→8;
 *   Academic Reading 15→5, 23→6, 30→7, 35→8; General Training Reading 15→4, 23→5, 30→6, 35→7.
 * - takeielts.britishcouncil.org «Assessment» — ranges for bands 5–9 (e.g. Listening 30–31 → 7, GT Reading 34–35 → 7).
 * - Ranges between and below those anchors follow the widely published tables; below band 2.5 they are an extrapolation.
 * Official thresholds vary slightly between test versions, so every result built on these tables is approximate.
 *
 * Each row is [minRaw, maxRaw, band]. Rows must cover 0–40 without gaps or overlaps (checked by tests).
 */
export type BandRow = readonly [min: number, max: number, band: number];
export type BandTableId = 'listening' | 'academicReading' | 'generalReading';

export const BAND_TABLES: Record<BandTableId, readonly BandRow[]> = {
  listening: [
    [39, 40, 9], [37, 38, 8.5], [35, 36, 8], [32, 34, 7.5], [30, 31, 7], [26, 29, 6.5], [23, 25, 6],
    [18, 22, 5.5], [16, 17, 5], [13, 15, 4.5], [10, 12, 4], [8, 9, 3.5], [6, 7, 3], [4, 5, 2.5],
    [3, 3, 2], [2, 2, 1.5], [1, 1, 1], [0, 0, 0],
  ],
  academicReading: [
    [39, 40, 9], [37, 38, 8.5], [35, 36, 8], [33, 34, 7.5], [30, 32, 7], [27, 29, 6.5], [23, 26, 6],
    [19, 22, 5.5], [15, 18, 5], [13, 14, 4.5], [10, 12, 4], [8, 9, 3.5], [6, 7, 3], [4, 5, 2.5],
    [3, 3, 2], [2, 2, 1.5], [1, 1, 1], [0, 0, 0],
  ],
  generalReading: [
    [40, 40, 9], [39, 39, 8.5], [37, 38, 8], [36, 36, 7.5], [34, 35, 7], [32, 33, 6.5], [30, 31, 6],
    [27, 29, 5.5], [23, 26, 5], [19, 22, 4.5], [15, 18, 4], [12, 14, 3.5], [9, 11, 3], [6, 8, 2.5],
    [4, 5, 2], [2, 3, 1.5], [1, 1, 1], [0, 0, 0],
  ],
};

export const RAW_MAX = 40;
export const DISCLAIMER = 'Таблицы пересчёта примерные; официальный балл выставляет только IELTS.';
