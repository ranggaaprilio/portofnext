/** First full-time role (PT. Aseanindo, 2019). Experience is counted from here. */
export const CAREER_START_YEAR = 2019;

/**
 * Whole years since CAREER_START_YEAR. Evaluated at build/render time, so the
 * number moves forward on the next deploy after New Year without a copy edit.
 */
export const YEARS_OF_EXPERIENCE = new Date().getFullYear() - CAREER_START_YEAR;
