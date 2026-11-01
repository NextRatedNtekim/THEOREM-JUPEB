import type { AcademicCategory } from '../lib/database.types';

/**
 * Which academic category each of the 19 official JUPEB subjects belongs
 * to, keyed by the subject's COURSE CODE (the code an admin sets on the
 * subject in the CMS — AGR, BIO, CHE, …).
 *
 * This is configuration, not content: the CMS has no "category" concept,
 * and the combination-setup flow (Track → University → 3 subjects) needs
 * one. The classification follows standard JUPEB/WAEC convention (it was
 * an assumption in the original app — confirm it). A subject whose code
 * isn't listed here is shown under EVERY category rather than hidden, so
 * a new CMS subject is never invisible.
 */
export const SUBJECT_TRACK_BY_CODE: Record<string, AcademicCategory> = {
  AGR: 'science',
  BIO: 'science',
  CHE: 'science',
  MAT: 'science',
  PHY: 'science',
  ACC: 'management-social',
  BUS: 'management-social',
  ECO: 'management-social',
  GOV: 'management-social',
  CRS: 'arts-humanities',
  FRE: 'arts-humanities',
  GEO: 'arts-humanities',
  HIS: 'arts-humanities',
  IGB: 'arts-humanities',
  ISS: 'arts-humanities',
  LIT: 'arts-humanities',
  MUS: 'arts-humanities',
  VSA: 'arts-humanities',
  YOR: 'arts-humanities',
};

export const TRACK_LABELS: Record<AcademicCategory, string> = {
  science: 'Science',
  'management-social': 'Management & Social Sciences',
  'arts-humanities': 'Arts & Humanities',
};
