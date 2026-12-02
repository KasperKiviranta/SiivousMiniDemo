export type Area = 'Keskusta' | 'Pasila' | 'Espoo' | 'Vantaa';

export type Skill =
  | 'Perussiivous'
  | 'Sairaalasiivous'
  | 'Avainkohde'
  | 'Ikkunanpesu'
  | 'Ajokortti';

export type CleanerStatus = 'active' | 'sick' | 'off';

export interface Cleaner {
  id: string;
  name: string;
  phone: string;
  homeArea: Area;
  skills: Skill[];
  status: CleanerStatus;
  weeklyHoursTarget: number;
  weeklyHoursAssigned: number;
}

export type ShiftStatus =
  | 'open'        // Sijainen puuttuu / vahvistamaton
  | 'planned'     // Suunniteltu, odottaa alkamista
  | 'in_progress' // Käynnissä
  | 'completed';  // Valmis

export interface Site {
  id: string;
  name: string;
  address: string;
  area: Area;
  accessNote: string;
  contactPerson: string;
}

export interface Shift {
  id: string;
  siteId: string;
  siteName: string;
  address: string;
  area: Area;
  accessNote: string;
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  requiredSkills: Skill[];
  assignedCleanerId: string | null;
  originalCleanerId?: string | null; // Jos alkuperäinen tekijä sairastui
  status: ShiftStatus;
  isUrgent?: boolean;
  notes?: string;
}

export type IncidentType =
  | 'sairauspoissaolo'
  | 'avainongelma'
  | 'lisatyotarve'
  | 'myohastyminen'
  | 'laatuhuomio';

export type IncidentSeverity = 'high' | 'medium' | 'low';
export type IncidentStatus = 'open' | 'in_progress' | 'resolved';

export interface ExceptionIncident {
  id: string;
  type: IncidentType;
  severity: IncidentSeverity;
  status: IncidentStatus;
  title: string;
  description: string;
  shiftId?: string;
  cleanerId?: string;
  createdAt: string; // "HH:MM"
  resolutionNote?: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  message: string;
  kind: 'info' | 'warning' | 'success';
}

export interface SubstituteCandidate {
  cleaner: Cleaner;
  score: number;
  isAvailable: boolean;
  hasAllSkills: boolean;
  missingSkills: Skill[];
  sameArea: boolean;
  conflictingShift?: Shift;
  reasons: string[];
  warnings: string[];
}

export interface DashboardStats {
  totalShifts: number;
  openShifts: number;
  inProgressShifts: number;
  completedShifts: number;
  plannedShifts: number;
  openIncidents: number;
  availableCleanersCount: number;
}
