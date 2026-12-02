import type {
  Cleaner,
  DashboardStats,
  ExceptionIncident,
  Shift,
  SubstituteCandidate,
} from '../types/cleaning';

/** Muuntaa "HH:MM"-kellonajan minuuteiksi keskiyöstä laskettuna. */
export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/** Palauttaa vuoron keston tunteina yhden desimaalin tarkkuudella. */
export function getShiftDurationHours(startTime: string, endTime: string): number {
  const diff = parseTimeToMinutes(endTime) - parseTimeToMinutes(startTime);
  if (diff <= 0) return 0;
  return Math.round((diff / 60) * 10) / 10;
}

/** Tarkistaa, menevätkö kaksi aikaväliä [startTime, endTime) päällekkäin. */
export function shiftsOverlap(
  a: Pick<Shift, 'startTime' | 'endTime'>,
  b: Pick<Shift, 'startTime' | 'endTime'>
): boolean {
  const aStart = parseTimeToMinutes(a.startTime);
  const aEnd = parseTimeToMinutes(a.endTime);
  const bStart = parseTimeToMinutes(b.startTime);
  const bEnd = parseTimeToMinutes(b.endTime);
  return aStart < bEnd && bStart < aEnd;
}

/** Palauttaa nykyisen kellonajan muodossa HH:MM tapahtumalokia varten. */
export function getCurrentTimeLabel(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Järjestää siivoojat sopivimmaksi sijaisehdokkaiksi annetulle vuorolle.
 * Pisteytys huomioi saatavuuden (tila + päällekkäiset vuorot), vaaditut pätevyydet,
 * kotialueen sekä jäljellä olevat viikkotunnit.
 */
export function rankSubstituteCandidates(
  targetShift: Shift,
  cleaners: Cleaner[],
  allShifts: Shift[]
): SubstituteCandidate[] {
  return cleaners
    .map((cleaner): SubstituteCandidate => {
      const reasons: string[] = [];
      const warnings: string[] = [];
      let score = 0;

      const conflictingShift = allShifts.find(
        (s) =>
          s.id !== targetShift.id &&
          s.assignedCleanerId === cleaner.id &&
          shiftsOverlap(s, targetShift)
      );

      const isStatusAvailable = cleaner.status === 'active';
      const isAvailable = isStatusAvailable && !conflictingShift;

      if (cleaner.status === 'sick') {
        warnings.push('Sairauspoissaoleva tänään');
        score -= 1000;
      } else if (cleaner.status === 'off') {
        warnings.push('Vapaapäivällä tänään');
        score -= 1000;
      } else if (conflictingShift) {
        warnings.push(
          `Päällekkäinen vuoro: ${conflictingShift.siteName} (${conflictingShift.startTime}–${conflictingShift.endTime})`
        );
        score -= 500;
      } else {
        reasons.push(`Vapaa klo ${targetShift.startTime}–${targetShift.endTime}`);
        score += 50;
      }

      const missingSkills = targetShift.requiredSkills.filter(
        (skill) => !cleaner.skills.includes(skill)
      );
      const hasAllSkills = missingSkills.length === 0;

      if (hasAllSkills) {
        if (targetShift.requiredSkills.length > 0) {
          reasons.push(`Kaikki vaaditut pätevyydet (${targetShift.requiredSkills.join(', ')})`);
        }
        score += 40;
      } else {
        warnings.push(`Puuttuva pätevyys: ${missingSkills.join(', ')}`);
        score -= missingSkills.length * 20;
      }

      const sameArea = cleaner.homeArea === targetShift.area;
      if (sameArea) {
        reasons.push(`Sama alue (${cleaner.homeArea})`);
        score += 20;
      } else {
        reasons.push(`Kotialue: ${cleaner.homeArea}`);
      }

      const remainingHours = Math.max(
        0,
        Math.round((cleaner.weeklyHoursTarget - cleaner.weeklyHoursAssigned) * 10) / 10
      );
      if (remainingHours >= getShiftDurationHours(targetShift.startTime, targetShift.endTime)) {
        reasons.push(`Viikkotunteja jäljellä ${remainingHours} h`);
        score += Math.min(15, remainingHours);
      } else if (isAvailable) {
        warnings.push(`Viikkotavoite lähes täynnä (${cleaner.weeklyHoursAssigned}/${cleaner.weeklyHoursTarget} h)`);
      }

      return {
        cleaner,
        score,
        isAvailable,
        hasAllSkills,
        missingSkills,
        sameArea,
        conflictingShift,
        reasons,
        warnings,
      };
    })
    .sort((a, b) => {
      if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
      if (a.hasAllSkills !== b.hasAllSkills) return a.hasAllSkills ? -1 : 1;
      return b.score - a.score;
    });
}

/** Laskee työnjohdon päänäkymän tunnusluvut. */
export function calculateDashboardStats(
  shifts: Shift[],
  cleaners: Cleaner[],
  incidents: ExceptionIncident[]
): DashboardStats {
  return {
    totalShifts: shifts.length,
    openShifts: shifts.filter((s) => s.status === 'open').length,
    inProgressShifts: shifts.filter((s) => s.status === 'in_progress').length,
    completedShifts: shifts.filter((s) => s.status === 'completed').length,
    plannedShifts: shifts.filter((s) => s.status === 'planned').length,
    openIncidents: incidents.filter((i) => i.status !== 'resolved').length,
    availableCleanersCount: cleaners.filter((c) => c.status === 'active').length,
  };
}
