import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { IncidentSeverity, IncidentType, Shift } from '../types/cleaning';

interface IncidentModalProps {
  shifts: Shift[];
  defaultShiftId?: string;
  onCreate: (payload: {
    type: IncidentType;
    severity: IncidentSeverity;
    shiftId?: string;
    title: string;
    description: string;
  }) => void;
  onClose: () => void;
}

const INCIDENT_TYPE_LABELS: Record<IncidentType, string> = {
  avainongelma: 'Avain- tai kulkuongelma',
  lisatyotarve: 'Lisätyötarve kohteessa',
  myohastyminen: 'Myöhästyminen',
  laatuhuomio: 'Laatuhuomio / asiakaspalaute',
  sairauspoissaolo: 'Sairauspoissaolo',
};

export function IncidentModal({
  shifts,
  defaultShiftId,
  onCreate,
  onClose,
}: IncidentModalProps) {
  const [type, setType] = useState<IncidentType>('avainongelma');
  const [severity, setSeverity] = useState<IncidentSeverity>('medium');
  const [shiftId, setShiftId] = useState(defaultShiftId ?? shifts[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Anna poikkeamalle lyhyt otsikko.');
      return;
    }
    onCreate({
      type,
      severity,
      shiftId: shiftId || undefined,
      title: title.trim(),
      description: description.trim() || 'Kirjattu työnjohdon päivystysnäkymästä.',
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="incident-modal-title">
      <form className="modal" onSubmit={handleSubmit}>
        <div className="modal-header">
          <div>
            <h2 id="incident-modal-title" className="modal-title">
              Kirjaa poikkeama
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Poikkeama näkyy välittömästi työnjohdon listalla ja tapahtumalokissa.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Sulje">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="inc-type" className="form-label">
                Poikkeaman tyyppi
              </label>
              <select
                id="inc-type"
                className="select"
                value={type}
                onChange={(e) => setType(e.target.value as IncidentType)}
              >
                {Object.entries(INCIDENT_TYPE_LABELS)
                  .filter(([key]) => key !== 'sairauspoissaolo')
                  .map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="inc-severity" className="form-label">
                Kiireellisyys
              </label>
              <select
                id="inc-severity"
                className="select"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
              >
                <option value="high">Korkea (vaatii välittömän toimen)</option>
                <option value="medium">Keskitaso</option>
                <option value="low">Matala (tiedoksi)</option>
              </select>
            </div>

            <div className="form-field full">
              <label htmlFor="inc-shift" className="form-label">
                Liittyvä työvuoro
              </label>
              <select
                id="inc-shift"
                className="select"
                value={shiftId}
                onChange={(e) => setShiftId(e.target.value)}
              >
                <option value="">Ei sidottu yksittäiseen vuoroon</option>
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.startTime}–{s.endTime} • {s.siteName}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field full">
              <label htmlFor="inc-title" className="form-label">
                Otsikko
              </label>
              <input
                id="inc-title"
                type="text"
                className="input"
                placeholder="Esim. Hälytyskoodi ei toimi takaovella"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError('');
                }}
              />
            </div>

            <div className="form-field full">
              <label htmlFor="inc-desc" className="form-label">
                Kuvaus ja sovittu toimenpide
              </label>
              <textarea
                id="inc-desc"
                rows={3}
                className="textarea"
                placeholder="Kuvaa tilanne lyhyesti..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <div style={{ color: 'var(--danger-text)', fontSize: '0.85rem', fontWeight: 500 }}>
              {error}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Peruuta
          </button>
          <button type="submit" className="btn btn-primary">
            Tallenna poikkeama
          </button>
        </div>
      </form>
    </div>
  );
}
