import { describe, expect, it } from 'vitest';
import { INITIAL_CLEANERS, INITIAL_INCIDENTS, INITIAL_SHIFTS } from '../data/demoData';
import {
  calculateDashboardStats,
  getShiftDurationHours,
  parseTimeToMinutes,
  rankSubstituteCandidates,
  shiftsOverlap,
} from './shiftLogic';

describe('shiftLogic', () => {
  it('parses HH:MM times and calculates durations accurately', () => {
    expect(parseTimeToMinutes('08:30')).toBe(510);
    expect(getShiftDurationHours('08:30', '12:00')).toBe(3.5);
    expect(getShiftDurationHours('14:00', '13:00')).toBe(0);
  });

  it('detects overlapping and non-overlapping shifts correctly', () => {
    expect(
      shiftsOverlap(
        { startTime: '08:00', endTime: '11:30' },
        { startTime: '10:00', endTime: '13:00' }
      )
    ).toBe(true);

    // Peräkkäiset vuorot (loppuaika === alkuaika) eivät ole päällekkäisiä
    expect(
      shiftsOverlap(
        { startTime: '06:30', endTime: '09:30' },
        { startTime: '09:30', endTime: '12:00' }
      )
    ).toBe(false);
  });

  it('ranks available, qualified, same-area cleaners highest for open medical shift', () => {
    const medicalShift = INITIAL_SHIFTS.find((s) => s.id === 'sh-3')!;
    const candidates = rankSubstituteCandidates(medicalShift, INITIAL_CLEANERS, INITIAL_SHIFTS);

    // Sari Salonen (cl-2) on aktiivinen, vapaa klo 08:30-12:00, omaa Sairaalasiivous + Avainkohde -pätevyydet ja asuu Pasilassa
    expect(candidates[0].cleaner.id).toBe('cl-2');
    expect(candidates[0].isAvailable).toBe(true);
    expect(candidates[0].hasAllSkills).toBe(true);
    expect(candidates[0].sameArea).toBe(true);

    // Kalle Korhonen (cl-1, sairas) ja Ville Lahti (cl-8, vapaalla) eivät ole saatavilla
    const kalle = candidates.find((c) => c.cleaner.id === 'cl-1')!;
    const ville = candidates.find((c) => c.cleaner.id === 'cl-8')!;
    expect(kalle.isAvailable).toBe(false);
    expect(ville.isAvailable).toBe(false);

    // Olli Koskisella (cl-4) on päällekkäinen vuoro (08:00-11:30)
    const olli = candidates.find((c) => c.cleaner.id === 'cl-4')!;
    expect(olli.isAvailable).toBe(false);
    expect(olli.conflictingShift?.id).toBe('sh-4');
  });

  it('computes dashboard KPI stats accurately from demo data', () => {
    const stats = calculateDashboardStats(INITIAL_SHIFTS, INITIAL_CLEANERS, INITIAL_INCIDENTS);
    expect(stats.totalShifts).toBe(10);
    expect(stats.openShifts).toBe(2);
    expect(stats.inProgressShifts).toBe(2);
    expect(stats.completedShifts).toBe(2);
    expect(stats.plannedShifts).toBe(4);
    expect(stats.openIncidents).toBe(2);
    expect(stats.availableCleanersCount).toBe(6);
  });
});
