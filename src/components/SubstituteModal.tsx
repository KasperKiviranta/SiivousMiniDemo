import { AlertTriangle, CheckCircle2, Clock, MapPin, ShieldAlert, UserCheck, X } from 'lucide-react';
import type { Cleaner, Shift } from '../types/cleaning';
import { getShiftDurationHours, rankSubstituteCandidates } from '../utils/shiftLogic';

interface SubstituteModalProps {
  shift: Shift;
  cleaners: Cleaner[];
  allShifts: Shift[];
  onAssign: (shiftId: string, cleanerId: string) => void;
  onClose: () => void;
}

export function SubstituteModal({
  shift,
  cleaners,
  allShifts,
  onAssign,
  onClose,
}: SubstituteModalProps) {
  const candidates = rankSubstituteCandidates(shift, cleaners, allShifts);
  const duration = getShiftDurationHours(shift.startTime, shift.endTime);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sub-modal-title">
      <div className="modal">
        <div className="modal-header">
          <div>
            <h2 id="sub-modal-title" className="modal-title">
              Etsi sijainen vuorolle
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {shift.siteName} • {shift.startTime}–{shift.endTime} ({duration} h) • {shift.area}
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Sulje">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="shift-note" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 600 }}>Vaaditut pätevyydet:</span>
              {shift.requiredSkills.map((skill) => (
                <span key={skill} className="skill-chip">
                  {skill}
                </span>
              ))}
            </div>
            <div>
              <strong>Kulkuohje:</strong> {shift.accessNote}
            </div>
          </div>

          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Ehdokkaat on järjestetty saatavuuden, pätevyyksien, alueen ja viikkotuntien mukaan:
          </div>

          {candidates.map((candidate, index) => {
            const isTopMatch = index === 0 && candidate.isAvailable && candidate.hasAllSkills;
            return (
              <div
                key={candidate.cleaner.id}
                className={`candidate-card ${
                  isTopMatch
                    ? 'candidate-best'
                    : !candidate.isAvailable
                      ? 'candidate-unavailable'
                      : ''
                }`}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flex: '1 1 300px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong>{candidate.cleaner.name}</strong>
                    {isTopMatch && (
                      <span className="badge badge-completed">Paras suositus</span>
                    )}
                    {!candidate.hasAllSkills && candidate.isAvailable && (
                      <span className="badge badge-warning">Pätevyyspuute</span>
                    )}
                    {!candidate.isAvailable && (
                      <span className="badge badge-open">Ei saatavilla</span>
                    )}
                  </div>

                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <span className="shift-meta-item">
                      <MapPin size={13} /> {candidate.cleaner.homeArea}
                    </span>
                    <span className="shift-meta-item">
                      <Clock size={13} /> {candidate.cleaner.weeklyHoursAssigned}/{candidate.cleaner.weeklyHoursTarget} h/vk
                    </span>
                    <span>Puh: {candidate.cleaner.phone}</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.8rem' }}>
                    {candidate.reasons.map((reason) => (
                      <span key={reason} style={{ color: 'var(--success-text)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <CheckCircle2 size={13} /> {reason}
                      </span>
                    ))}
                    {candidate.warnings.map((warning) => (
                      <span key={warning} style={{ color: 'var(--danger-text)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        {candidate.isAvailable ? <AlertTriangle size={13} /> : <ShieldAlert size={13} />}
                        {warning}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    className={`btn btn-sm ${isTopMatch ? 'btn-primary' : 'btn-secondary'}`}
                    disabled={!candidate.isAvailable}
                    onClick={() => onAssign(shift.id, candidate.cleaner.id)}
                  >
                    <UserCheck size={15} />
                    Kiinnitä sijainen
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Peruuta
          </button>
        </div>
      </div>
    </div>
  );
}
