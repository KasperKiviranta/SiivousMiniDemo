import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  History,
  KeyRound,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  UserMinus,
  Users,
  UserX,
} from 'lucide-react';
import {
  DEMO_DATE_LABEL,
  DEMO_SUPERVISOR_NAME,
  INITIAL_ACTIVITY_LOG,
  INITIAL_CLEANERS,
  INITIAL_INCIDENTS,
  INITIAL_SHIFTS,
  INITIAL_SITES,
} from './data/demoData';
import type {
  ActivityLogEntry,
  Area,
  Cleaner,
  ExceptionIncident,
  IncidentSeverity,
  IncidentType,
  Shift,
  ShiftStatus,
  Skill,
} from './types/cleaning';
import {
  calculateDashboardStats,
  getCurrentTimeLabel,
  getShiftDurationHours,
  parseTimeToMinutes,
} from './utils/shiftLogic';
import { SubstituteModal } from './components/SubstituteModal';
import { NewShiftModal } from './components/NewShiftModal';
import { IncidentModal } from './components/IncidentModal';

const STORAGE_KEY = 'siivousjohto-demo-v1';

interface PersistedState {
  cleaners: Cleaner[];
  shifts: Shift[];
  incidents: ExceptionIncident[];
  activityLog: ActivityLogEntry[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (Array.isArray(parsed.shifts) && Array.isArray(parsed.cleaners)) {
        return parsed;
      }
    }
  } catch {
    // Palataan oletusdemotilaan, jos selainmuisti ei ole käytettävissä tai tieto on virheellistä
  }
  return {
    cleaners: INITIAL_CLEANERS,
    shifts: INITIAL_SHIFTS,
    incidents: INITIAL_INCIDENTS,
    activityLog: INITIAL_ACTIVITY_LOG,
  };
}

const SHIFT_STATUS_LABEL: Record<ShiftStatus, string> = {
  open: 'Avoin — Sijainen puuttuu',
  planned: 'Suunniteltu',
  in_progress: 'Käynnissä',
  completed: 'Valmis',
};

const SHIFT_STATUS_BADGE: Record<ShiftStatus, string> = {
  open: 'badge-open',
  planned: 'badge-planned',
  in_progress: 'badge-in-progress',
  completed: 'badge-completed',
};

export function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [cleaners, setCleaners] = useState<Cleaner[]>(initial.cleaners);
  const [shifts, setShifts] = useState<Shift[]>(initial.shifts);
  const [incidents, setIncidents] = useState<ExceptionIncident[]>(initial.incidents);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>(initial.activityLog);

  // Suodattimet ja käyttöliittymän tila
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ShiftStatus>('all');
  const [areaFilter, setAreaFilter] = useState<'all' | Area>('all');
  const [sidebarTab, setSidebarTab] = useState<'incidents' | 'team' | 'log'>('incidents');

  // Modaali-ikkunat ja ilmoitusbanneri
  const [substituteShiftId, setSubstituteShiftId] = useState<string | null>(null);
  const [showNewShiftModal, setShowNewShiftModal] = useState(false);
  const [incidentModalShiftId, setIncidentModalShiftId] = useState<string | null | undefined>(
    undefined
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = { cleaners, shifts, incidents, activityLog };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ohitetaan tallennusvirheet rajoitetuissa selainympäristöissä
    }
  }, [cleaners, shifts, incidents, activityLog]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const stats = useMemo(
    () => calculateDashboardStats(shifts, cleaners, incidents),
    [shifts, cleaners, incidents]
  );

  const cleanerMap = useMemo(() => {
    const map = new Map<string, Cleaner>();
    for (const c of cleaners) map.set(c.id, c);
    return map;
  }, [cleaners]);

  const filteredShifts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...shifts]
      .filter((shift) => {
        if (statusFilter !== 'all' && shift.status !== statusFilter) return false;
        if (areaFilter !== 'all' && shift.area !== areaFilter) return false;
        if (!q) return true;
        const cleanerName = shift.assignedCleanerId
          ? (cleanerMap.get(shift.assignedCleanerId)?.name ?? '').toLowerCase()
          : '';
        return (
          shift.siteName.toLowerCase().includes(q) ||
          shift.address.toLowerCase().includes(q) ||
          cleanerName.includes(q)
        );
      })
      .sort((a, b) => {
        // Avoimet vuorot näytetään aina listan kärjessä, jotta kiireelliset poikkeamat erottuvat heti
        if (a.status === 'open' && b.status !== 'open') return -1;
        if (a.status !== 'open' && b.status === 'open') return 1;
        return parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
      });
  }, [shifts, statusFilter, areaFilter, searchQuery, cleanerMap]);

  const openShiftsList = useMemo(
    () => shifts.filter((s) => s.status === 'open'),
    [shifts]
  );

  const addLog = (message: string, kind: ActivityLogEntry['kind'] = 'info', actor = 'Aino Virtanen') => {
    setActivityLog((prev) => [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: getCurrentTimeLabel(),
        actor,
        message,
        kind,
      },
      ...prev,
    ]);
  };

  const handleAssignSubstitute = (shiftId: string, cleanerId: string) => {
    const targetShift = shifts.find((s) => s.id === shiftId);
    const cleaner = cleanerMap.get(cleanerId);
    if (!targetShift || !cleaner) return;

    const hours = getShiftDurationHours(targetShift.startTime, targetShift.endTime);

    setShifts((prev) =>
      prev.map((s) =>
        s.id === shiftId
          ? {
              ...s,
              assignedCleanerId: cleanerId,
              status: 'planned',
              isUrgent: false,
            }
          : s
      )
    );

    setCleaners((prev) =>
      prev.map((c) => {
        if (c.id === cleanerId) {
          return {
            ...c,
            weeklyHoursAssigned: Math.round((c.weeklyHoursAssigned + hours) * 10) / 10,
          };
        }
        if (targetShift.assignedCleanerId && c.id === targetShift.assignedCleanerId) {
          return {
            ...c,
            weeklyHoursAssigned: Math.max(
              0,
              Math.round((c.weeklyHoursAssigned - hours) * 10) / 10
            ),
          };
        }
        return c;
      })
    );

    // Kuitataan alkuperäiseen sairauspoissaoloon liittyvä poikkeama ratkaistuksi, jos avoimia vuoroja ei enää ole
    const remainingOpenForOriginal = shifts.filter(
      (s) =>
        s.id !== shiftId &&
        s.status === 'open' &&
        targetShift.originalCleanerId &&
        s.originalCleanerId === targetShift.originalCleanerId
    );

    if (targetShift.originalCleanerId && remainingOpenForOriginal.length === 0) {
      setIncidents((prev) =>
        prev.map((inc) =>
          inc.type === 'sairauspoissaolo' &&
          inc.cleanerId === targetShift.originalCleanerId &&
          inc.status !== 'resolved'
            ? {
                ...inc,
                status: 'resolved',
                resolutionNote: `Kaikille vuoroille löydetty sijainen (viimeisin: ${cleaner.name}).`,
              }
            : inc
        )
      );
    }

    addLog(
      `Kiinnitti sijaisen ${cleaner.name} vuorolle ${targetShift.siteName} (${targetShift.startTime}–${targetShift.endTime}).`,
      'success'
    );
    setSubstituteShiftId(null);
    setToastMessage(`${cleaner.name} kiinnitetty kohteeseen ${targetShift.siteName}.`);
  };

  const handleAdvanceShiftStatus = (shiftId: string, nextStatus: ShiftStatus) => {
    const target = shifts.find((s) => s.id === shiftId);
    if (!target) return;
    setShifts((prev) =>
      prev.map((s) => (s.id === shiftId ? { ...s, status: nextStatus } : s))
    );
    const label = nextStatus === 'in_progress' ? 'käynnistetty' : 'merkitty valmiiksi';
    addLog(`Vuoro ${target.siteName} (${target.startTime}) ${label}.`, 'success');
    setToastMessage(`${target.siteName} ${label}.`);
  };

  const handleReportSickLeave = (cleanerId: string) => {
    const cleaner = cleanerMap.get(cleanerId);
    if (!cleaner || cleaner.status === 'sick') return;

    const affectedShifts = shifts.filter(
      (s) => s.assignedCleanerId === cleanerId && s.status !== 'completed'
    );

    setCleaners((prev) =>
      prev.map((c) => (c.id === cleanerId ? { ...c, status: 'sick' } : c))
    );

    if (affectedShifts.length > 0) {
      setShifts((prev) =>
        prev.map((s) =>
          s.assignedCleanerId === cleanerId && s.status !== 'completed'
            ? {
                ...s,
                assignedCleanerId: null,
                originalCleanerId: cleanerId,
                status: 'open',
                isUrgent: true,
              }
            : s
        )
      );
    }

    const shiftSummary =
      affectedShifts.length > 0
        ? `${affectedShifts.length} vuoroa vapautettu sijaisetsintään (${affectedShifts
            .map((s) => s.siteName)
            .join(', ')}).`
        : 'Ei avoimia vuoroja tälle päivälle.';

    setIncidents((prev) => [
      {
        id: `inc-${Date.now()}`,
        type: 'sairauspoissaolo',
        severity: affectedShifts.length > 0 ? 'high' : 'low',
        status: affectedShifts.length > 0 ? 'open' : 'resolved',
        title: `Sairauspoissaolo: ${cleaner.name}`,
        description: shiftSummary,
        cleanerId,
        shiftId: affectedShifts[0]?.id,
        createdAt: getCurrentTimeLabel(),
        resolutionNote: affectedShifts.length === 0 ? 'Ei vaikuttanut päivän vuoroihin.' : undefined,
      },
      ...prev,
    ]);

    addLog(
      `Kirjasi sairauspoissaolon (${cleaner.name}). ${shiftSummary}`,
      affectedShifts.length > 0 ? 'warning' : 'info'
    );
    setToastMessage(
      affectedShifts.length > 0
        ? `${cleaner.name} merkitty sairaaksi — ${affectedShifts.length} vuoroa odottaa sijaista.`
        : `${cleaner.name} merkitty sairaaksi.`
    );
  };

  const handleSetCleanerActive = (cleanerId: string) => {
    const cleaner = cleanerMap.get(cleanerId);
    if (!cleaner) return;
    setCleaners((prev) =>
      prev.map((c) => (c.id === cleanerId ? { ...c, status: 'active' } : c))
    );
    addLog(`Palautti työntekijän ${cleaner.name} aktiiviseksi.`, 'info');
    setToastMessage(`${cleaner.name} on jälleen käytettävissä vuoroihin.`);
  };

  const handleCreateShift = (payload: {
    siteId: string;
    startTime: string;
    endTime: string;
    requiredSkills: Skill[];
    notes: string;
    isUrgent: boolean;
  }) => {
    const site = INITIAL_SITES.find((s) => s.id === payload.siteId);
    if (!site) return;

    const newShift: Shift = {
      id: `sh-${Date.now()}`,
      siteId: site.id,
      siteName: site.name,
      address: site.address,
      area: site.area,
      accessNote: site.accessNote,
      startTime: payload.startTime,
      endTime: payload.endTime,
      requiredSkills: payload.requiredSkills,
      assignedCleanerId: null,
      status: 'open',
      isUrgent: payload.isUrgent,
      notes: payload.notes || undefined,
    };

    setShifts((prev) => [...prev, newShift]);
    addLog(
      `Loi uuden avoimen vuoron: ${site.name} (${payload.startTime}–${payload.endTime}).`,
      'info'
    );
    setShowNewShiftModal(false);
    setSubstituteShiftId(newShift.id);
    setToastMessage(`Lisätty avoin vuoro kohteeseen ${site.name}.`);
  };

  const handleCreateIncident = (payload: {
    type: IncidentType;
    severity: IncidentSeverity;
    shiftId?: string;
    title: string;
    description: string;
  }) => {
    const newIncident: ExceptionIncident = {
      id: `inc-${Date.now()}`,
      type: payload.type,
      severity: payload.severity,
      status: 'open',
      title: payload.title,
      description: payload.description,
      shiftId: payload.shiftId,
      createdAt: getCurrentTimeLabel(),
    };
    setIncidents((prev) => [newIncident, ...prev]);
    addLog(`Kirjasi poikkeaman: ${payload.title}.`, 'warning');
    setIncidentModalShiftId(undefined);
    setSidebarTab('incidents');
    setToastMessage('Poikkeama kirjattu työnjohdon listalle.');
  };

  const handleResolveIncident = (incidentId: string) => {
    const target = incidents.find((i) => i.id === incidentId);
    if (!target) return;
    setIncidents((prev) =>
      prev.map((i) =>
        i.id === incidentId
          ? {
              ...i,
              status: 'resolved',
              resolutionNote: 'Kuitattu ja käsitelty työnjohdon toimesta.',
            }
          : i
      )
    );
    addLog(`Kuittasi poikkeaman ratkaistuksi: ${target.title}.`, 'success');
    setToastMessage('Poikkeama merkitty ratkaistuksi.');
  };

  const handleResetDemo = () => {
    setCleaners(INITIAL_CLEANERS);
    setShifts(INITIAL_SHIFTS);
    setIncidents(INITIAL_INCIDENTS);
    setActivityLog(INITIAL_ACTIVITY_LOG);
    setSearchQuery('');
    setStatusFilter('all');
    setAreaFilter('all');
    localStorage.removeItem(STORAGE_KEY);
    setToastMessage('Demotiedot palautettu alkutilaan.');
  };

  const activeSubstituteShift = substituteShiftId
    ? shifts.find((s) => s.id === substituteShiftId) ?? null
    : null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              <Sparkles size={20} />
            </div>
            <div>
              <h1 className="brand-title">SiivousJohto — Päivän työnjohto</h1>
              <p className="brand-subtitle">
                {DEMO_DATE_LABEL} • Kuvitteellinen demoympäristö (tiedot tallentuvat selaimeen)
              </p>
            </div>
          </div>

          <div className="topbar-actions">
            <span className="demo-pill">
              <UserCheck size={14} /> {DEMO_SUPERVISOR_NAME}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setIncidentModalShiftId(null)}
            >
              <AlertTriangle size={15} />
              Kirjaa poikkeama
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowNewShiftModal(true)}
            >
              <Plus size={15} />
              Lisää vuoro
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleResetDemo}
              title="Palauta alkuperäiset demotiedot"
            >
              <RotateCcw size={15} />
              Palauta demo
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        {openShiftsList.length > 0 && (
          <section className="alert-banner" aria-live="polite">
            <div className="alert-banner-content">
              <AlertTriangle size={22} className="alert-banner-icon" />
              <div>
                <div className="alert-banner-title">
                  {openShiftsList.length} työvuoroa odottaa sijaista tänään
                </div>
                <div className="alert-banner-text">
                  Seuraava avoin vuoro: <strong>{openShiftsList[0].siteName}</strong> (klo{' '}
                  {openShiftsList[0].startTime}–{openShiftsList[0].endTime}).
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setSubstituteShiftId(openShiftsList[0].id)}
            >
              <UserCheck size={15} />
              Etsi sijainen nyt
            </button>
          </section>
        )}

        <section className="kpi-grid" aria-label="Päivän tunnusluvut">
          <div className="kpi-card">
            <div className="kpi-header">
              <span>Vuoroja tänään</span>
              <CalendarClock size={16} />
            </div>
            <div className="kpi-value">{stats.totalShifts}</div>
            <div className="kpi-sub">
              {stats.plannedShifts} suunniteltu • {stats.inProgressShifts} käynnissä
            </div>
          </div>

          <div className={`kpi-card ${stats.openShifts > 0 ? 'kpi-alert' : ''}`}>
            <div className="kpi-header">
              <span>Sijainen puuttuu</span>
              <AlertTriangle size={16} />
            </div>
            <div className="kpi-value">{stats.openShifts}</div>
            <div className="kpi-sub">
              {stats.openShifts > 0 ? 'Vaatii välitöntä vahvistusta' : 'Kaikki vuorot miehitetty'}
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-header">
              <span>Valmiit vuorot</span>
              <CheckCircle2 size={16} />
            </div>
            <div className="kpi-value">
              {stats.completedShifts}/{stats.totalShifts}
            </div>
            <div className="kpi-sub">
              {stats.availableCleanersCount} siivoojaa aktiivisena tänään
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-header">
              <span>Avoimet poikkeamat</span>
              <ClipboardList size={16} />
            </div>
            <div className="kpi-value">{stats.openIncidents}</div>
            <div className="kpi-sub">Sairauspoissaolot ja kohdehuomiot</div>
          </div>
        </section>

        <div className="workspace-grid">
          {/* Vasen sarake: Työvuorolista */}
          <section className="panel" aria-label="Päivän työvuorot">
            <div className="panel-header">
              <h2 className="panel-title">
                <CalendarClock size={18} />
                Päivän työvuorot ({filteredShifts.length})
              </h2>
            </div>

            <div className="filters-bar">
              <div className="search-input-wrap">
                <Search size={15} />
                <input
                  type="search"
                  className="input"
                  placeholder="Hae kohdetta, osoitetta tai siivoojaa..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <select
                aria-label="Suodata tilan mukaan"
                className="select select-inline"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | ShiftStatus)}
              >
                <option value="all">Kaikki tilat</option>
                <option value="open">Sijainen puuttuu</option>
                <option value="in_progress">Käynnissä</option>
                <option value="planned">Suunniteltu</option>
                <option value="completed">Valmis</option>
              </select>

              <select
                aria-label="Suodata alueen mukaan"
                className="select select-inline"
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value as 'all' | Area)}
              >
                <option value="all">Kaikki alueet</option>
                <option value="Keskusta">Keskusta</option>
                <option value="Pasila">Pasila</option>
                <option value="Espoo">Espoo</option>
                <option value="Vantaa">Vantaa</option>
              </select>
            </div>

            <div className="shift-list">
              {filteredShifts.length === 0 ? (
                <div className="empty-state">
                  Ei hakuehtoja vastaavia työvuoroja. Kokeile tyhjentää suodattimet.
                </div>
              ) : (
                filteredShifts.map((shift) => {
                  const assignedCleaner = shift.assignedCleanerId
                    ? cleanerMap.get(shift.assignedCleanerId)
                    : undefined;
                  const originalCleaner = shift.originalCleanerId
                    ? cleanerMap.get(shift.originalCleanerId)
                    : undefined;

                  return (
                    <article
                      key={shift.id}
                      className={`shift-card ${shift.status === 'open' ? 'shift-open' : ''}`}
                    >
                      <div className="shift-card-top">
                        <div>
                          <div className="shift-time">
                            {shift.startTime}–{shift.endTime} • {shift.area}
                          </div>
                          <h3 className="shift-title">{shift.siteName}</h3>
                        </div>
                        <span className={`badge ${SHIFT_STATUS_BADGE[shift.status]}`}>
                          {SHIFT_STATUS_LABEL[shift.status]}
                        </span>
                      </div>

                      <div className="shift-meta">
                        <span className="shift-meta-item">
                          <MapPin size={14} /> {shift.address}
                        </span>
                        <span className="shift-meta-item">
                          <KeyRound size={14} /> {shift.accessNote}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {shift.requiredSkills.map((skill) => (
                          <span key={skill} className="skill-chip">
                            {skill}
                          </span>
                        ))}
                      </div>

                      {shift.notes && <div className="shift-note">{shift.notes}</div>}

                      <div className="shift-bottom">
                        <div style={{ fontSize: '0.85rem' }}>
                          {assignedCleaner ? (
                            <span>
                              Tekijä: <strong>{assignedCleaner.name}</strong> ({assignedCleaner.phone})
                            </span>
                          ) : (
                            <span style={{ color: 'var(--danger-text)', fontWeight: 600 }}>
                              Ei tekijää
                              {originalCleaner ? ` (alkup. ${originalCleaner.name} sairauslomalla)` : ''}
                            </span>
                          )}
                        </div>

                        <div className="shift-actions">
                          {shift.status === 'open' && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => setSubstituteShiftId(shift.id)}
                            >
                              <UserCheck size={14} />
                              Etsi sijainen
                            </button>
                          )}

                          {shift.status === 'planned' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleAdvanceShiftStatus(shift.id, 'in_progress')}
                            >
                              Aloita vuoro
                            </button>
                          )}

                          {shift.status === 'in_progress' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleAdvanceShiftStatus(shift.id, 'completed')}
                            >
                              <CheckCircle2 size={14} />
                              Merkitse valmiiksi
                            </button>
                          )}

                          {shift.status !== 'open' && shift.status !== 'completed' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setSubstituteShiftId(shift.id)}
                              >
                                Vaihda tekijä
                              </button>
                              {assignedCleaner && (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  style={{ color: 'var(--danger-text)' }}
                                  onClick={() => handleReportSickLeave(assignedCleaner.id)}
                                  title="Merkitse tekijä sairauspoissaolevaksi ja vapauta hänen vuoronsa"
                                >
                                  <UserX size={14} />
                                  Sairauspoissaolo
                                </button>
                              )}
                            </>
                          )}

                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setIncidentModalShiftId(shift.id)}
                          >
                            Poikkeama
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>

          {/* Oikea sivupalkki: Poikkeamat, tiimi ja tapahtumaloki */}
          <aside className="panel" aria-label="Poikkeamat, tiimi ja loki">
            <div className="tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === 'incidents'}
                className={`tab-btn ${sidebarTab === 'incidents' ? 'active' : ''}`}
                onClick={() => setSidebarTab('incidents')}
              >
                <AlertTriangle size={15} />
                Poikkeamat ({stats.openIncidents})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === 'team'}
                className={`tab-btn ${sidebarTab === 'team' ? 'active' : ''}`}
                onClick={() => setSidebarTab('team')}
              >
                <Users size={15} />
                Tiimi ({cleaners.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === 'log'}
                className={`tab-btn ${sidebarTab === 'log' ? 'active' : ''}`}
                onClick={() => setSidebarTab('log')}
              >
                <History size={15} />
                Loki
              </button>
            </div>

            <div className="panel-body">
              {sidebarTab === 'incidents' && (
                <div className="sidebar-list">
                  {incidents.map((inc) => (
                    <div
                      key={inc.id}
                      className={`incident-card ${
                        inc.status === 'resolved'
                          ? ''
                          : inc.severity === 'high'
                            ? 'incident-high'
                            : 'incident-open'
                      }`}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span
                          className={`badge ${
                            inc.status === 'resolved'
                              ? 'badge-completed'
                              : inc.severity === 'high'
                                ? 'badge-open'
                                : 'badge-warning'
                          }`}
                        >
                          {inc.status === 'resolved' ? 'Ratkaistu' : 'Avoin'}
                        </span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
                          klo {inc.createdAt}
                        </span>
                      </div>
                      <strong style={{ fontSize: '0.9rem' }}>{inc.title}</strong>
                      <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {inc.description}
                      </p>
                      {inc.resolutionNote && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--success-text)' }}>
                          Ratkaisu: {inc.resolutionNote}
                        </div>
                      )}
                      {inc.status !== 'resolved' && (
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                          {inc.shiftId &&
                            shifts.find((s) => s.id === inc.shiftId)?.status === 'open' && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => setSubstituteShiftId(inc.shiftId!)}
                              >
                                Etsi sijainen
                              </button>
                            )}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleResolveIncident(inc.id)}
                          >
                            Kuittaa ratkaistuksi
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {sidebarTab === 'team' && (
                <div className="sidebar-list">
                  {cleaners.map((cleaner) => {
                    const assignedCount = shifts.filter(
                      (s) => s.assignedCleanerId === cleaner.id && s.status !== 'completed'
                    ).length;

                    return (
                      <div key={cleaner.id} className="cleaner-row">
                        <div className="cleaner-row-top">
                          <div>
                            <strong style={{ fontSize: '0.9rem' }}>{cleaner.name}</strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
                              {cleaner.homeArea} • {cleaner.phone}
                            </div>
                          </div>
                          <span
                            className={`badge ${
                              cleaner.status === 'active'
                                ? 'badge-completed'
                                : cleaner.status === 'sick'
                                  ? 'badge-open'
                                  : 'badge-planned'
                            }`}
                          >
                            {cleaner.status === 'active'
                              ? 'Aktiivinen'
                              : cleaner.status === 'sick'
                                ? 'Sairauspoissa'
                                : 'Vapaalla'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {cleaner.skills.map((skill) => (
                            <span key={skill} className="skill-chip">
                              {skill}
                            </span>
                          ))}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: '0.78rem',
                            color: 'var(--text-muted)',
                            marginTop: 2,
                          }}
                        >
                          <span className="shift-meta-item">
                            <Clock size={12} /> {cleaner.weeklyHoursAssigned}/
                            {cleaner.weeklyHoursTarget} h • {assignedCount} aktiivista vuoroa
                          </span>

                          {cleaner.status === 'active' ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ color: 'var(--danger-text)', padding: '3px 7px' }}
                              onClick={() => handleReportSickLeave(cleaner.id)}
                            >
                              <UserMinus size={13} />
                              Ilmoita sairaaksi
                            </button>
                          ) : cleaner.status === 'sick' ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '3px 7px' }}
                              onClick={() => handleSetCleanerActive(cleaner.id)}
                            >
                              Palauta töihin
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {sidebarTab === 'log' && (
                <div>
                  {activityLog.map((entry) => (
                    <div key={entry.id} className="log-item">
                      <span className="log-time">{entry.timestamp}</span>
                      <div>
                        <strong>{entry.actor}:</strong> {entry.message}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>

      {activeSubstituteShift && (
        <SubstituteModal
          shift={activeSubstituteShift}
          cleaners={cleaners}
          allShifts={shifts}
          onAssign={handleAssignSubstitute}
          onClose={() => setSubstituteShiftId(null)}
        />
      )}

      {showNewShiftModal && (
        <NewShiftModal
          sites={INITIAL_SITES}
          onCreate={handleCreateShift}
          onClose={() => setShowNewShiftModal(false)}
        />
      )}

      {incidentModalShiftId !== undefined && (
        <IncidentModal
          shifts={shifts}
          defaultShiftId={incidentModalShiftId ?? undefined}
          onCreate={handleCreateIncident}
          onClose={() => setIncidentModalShiftId(undefined)}
        />
      )}

      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} color="#4ade80" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default App;
