import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Site, Skill } from '../types/cleaning';

const ALL_SKILLS: Skill[] = [
  'Perussiivous',
  'Sairaalasiivous',
  'Avainkohde',
  'Ikkunanpesu',
  'Ajokortti',
];

interface NewShiftModalProps {
  sites: Site[];
  onCreate: (payload: {
    siteId: string;
    startTime: string;
    endTime: string;
    requiredSkills: Skill[];
    notes: string;
    isUrgent: boolean;
  }) => void;
  onClose: () => void;
}

export function NewShiftModal({ sites, onCreate, onClose }: NewShiftModalProps) {
  const [siteId, setSiteId] = useState(sites[0]?.id ?? '');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('13:00');
  const [selectedSkills, setSelectedSkills] = useState<Skill[]>(['Perussiivous']);
  const [notes, setNotes] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [error, setError] = useState('');

  const toggleSkill = (skill: Skill) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!siteId) {
      setError('Valitse kohde.');
      return;
    }
    if (startTime >= endTime) {
      setError('Päättymisajan täytyy olla alkamisajan jälkeen.');
      return;
    }
    onCreate({
      siteId,
      startTime,
      endTime,
      requiredSkills: selectedSkills.length > 0 ? selectedSkills : ['Perussiivous'],
      notes: notes.trim(),
      isUrgent,
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="new-shift-title">
      <form className="modal" onSubmit={handleSubmit}>
        <div className="modal-header">
          <div>
            <h2 id="new-shift-title" className="modal-title">
              Lisää työvuoro tai lisätilaus
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Uusi vuoro lisätään avoimeksi, jotta voit heti etsiä sille sopivan tekijän.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Sulje">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-grid">
            <div className="form-field full">
              <label htmlFor="shift-site" className="form-label">
                Kohde
              </label>
              <select
                id="shift-site"
                className="select"
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
              >
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name} ({site.area})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="shift-start" className="form-label">
                Alkamisaika
              </label>
              <input
                id="shift-start"
                type="time"
                className="input"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setError('');
                }}
              />
            </div>

            <div className="form-field">
              <label htmlFor="shift-end" className="form-label">
                Päättymisaika
              </label>
              <input
                id="shift-end"
                type="time"
                className="input"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setError('');
                }}
              />
            </div>

            <div className="form-field full">
              <span className="form-label">Vaaditut pätevyydet</span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                {ALL_SKILLS.map((skill) => {
                  const active = selectedSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => toggleSkill(skill)}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-field full">
              <label htmlFor="shift-notes" className="form-label">
                Työohje / lisätieto (valinnainen)
              </label>
              <textarea
                id="shift-notes"
                rows={2}
                className="textarea"
                placeholder="Esim. Asiakkaan tilaama kiireellinen lisäsiivous ennen tilaisuutta..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="form-field full">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                />
                Merkitse kiireelliseksi vuoroksi
              </label>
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
            Luo avoin vuoro
          </button>
        </div>
      </form>
    </div>
  );
}
