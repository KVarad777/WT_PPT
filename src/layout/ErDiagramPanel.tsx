import { useState } from 'react';

interface EntityDef {
  name: string;
  x: number;
  y: number;
  w: number;
  pk: string;
  columns: string[];
}

const ENTITIES: EntityDef[] = [
  {
    name: 'Patient',
    x: 20,
    y: 20,
    w: 165,
    pk: 'id',
    columns: ['id (PK)', 'name', 'phone'],
  },
  {
    name: 'Specialization',
    x: 420,
    y: 20,
    w: 170,
    pk: 'id',
    columns: ['id (PK)', 'name'],
  },
  {
    name: 'Doctor',
    x: 220,
    y: 20,
    w: 170,
    pk: 'id',
    columns: ['id (PK)', 'name', 'specialization_id (FK)', 'fee_inr'],
  },
  {
    name: 'Availability(slot)',
    x: 220,
    y: 160,
    w: 170,
    pk: 'id',
    columns: ['id (PK)', 'doctor_id (FK)', 'slot_time', "status ('free'|'booked')"],
  },
  {
    name: 'Appointment',
    x: 20,
    y: 160,
    w: 165,
    pk: 'id',
    columns: ['id (PK)', 'patient_id (FK)', 'slot_id (FK UNIQUE)', 'status'],
  },
  {
    name: 'Payment',
    x: 20,
    y: 300,
    w: 165,
    pk: 'id',
    columns: ['id (PK)', 'appointment_id (FK)', 'amount_inr', 'status'],
  },
  {
    name: 'Review',
    x: 420,
    y: 160,
    w: 170,
    pk: 'id',
    columns: ['id (PK)', 'doctor_id (FK)', 'patient_id (FK)', 'rating (1..5)'],
  },
];

const RELATIONS: Array<{ from: string; to: string; label: string; d: string }> = [
  { from: 'Specialization', to: 'Doctor', label: '1:N', d: 'M 420 55 L 390 55' },
  { from: 'Doctor', to: 'Availability(slot)', label: '1:N', d: 'M 305 118 L 305 160' },
  { from: 'Patient', to: 'Appointment', label: '1:N', d: 'M 102 106 L 102 160' },
  { from: 'Availability(slot)', to: 'Appointment', label: '1:1', d: 'M 220 206 L 185 206' },
  { from: 'Appointment', to: 'Payment', label: '1:1', d: 'M 102 258 L 102 300' },
  { from: 'Doctor', to: 'Review', label: '1:N', d: 'M 390 85 L 420 190' },
];

export function ErDiagramPanel() {
  const [selectedEntity, setSelectedEntity] = useState<string>('Availability(slot)');
  const current = ENTITIES.find((e) => e.name === selectedEntity) ?? ENTITIES[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg
        className="er-svg"
        viewBox="0 0 610 390"
        role="img"
        aria-label="Entity-Relationship diagram of the 7 booking tables"
      >
        {RELATIONS.map((rel) => (
          <g key={`${rel.from}-${rel.to}`}>
            <path d={rel.d} fill="none" stroke="#323944" strokeWidth={1.5} strokeDasharray="3 3" />
          </g>
        ))}

        {ENTITIES.map((ent) => {
          const active = ent.name === selectedEntity;
          const height = 28 + ent.columns.length * 17;
          return (
            <g
              key={ent.name}
              transform={`translate(${ent.x}, ${ent.y})`}
              style={{ cursor: 'pointer' }}
              tabIndex={0}
              role="button"
              aria-label={`Inspect ${ent.name} entity`}
              onClick={() => setSelectedEntity(ent.name)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedEntity(ent.name);
                }
              }}
            >
              <rect
                x={0}
                y={0}
                width={ent.w}
                height={height}
                rx={3}
                fill="#12151A"
                stroke={active ? '#F5C542' : '#232830'}
                strokeWidth={active ? 1.5 : 1}
              />
              <rect
                x={0}
                y={0}
                width={ent.w}
                height={22}
                rx={2}
                fill={active ? '#F5C542' : '#171B21'}
              />
              <text
                x={8}
                y={14}
                fill={active ? '#0B0D10' : '#E8E6E1'}
                fontFamily="var(--font-mono)"
                fontSize={10}
                fontWeight={500}
              >
                {ent.name}
              </text>
              {ent.columns.map((col, idx) => (
                <text
                  key={col}
                  x={8}
                  y={36 + idx * 17}
                  fill={col.includes('PK') ? '#F5C542' : '#8A8F98'}
                  fontFamily="var(--font-mono)"
                  fontSize={9}
                >
                  {col}
                </text>
              ))}
            </g>
          );
        })}
      </svg>

      <div className="mini-row mini-row--accent">
        <span className="mono" style={{ color: 'var(--accent)' }}>
          {current.name}
        </span>
        <span className="mono" style={{ color: 'var(--muted)' }}>
          {current.columns.join(' · ')}
        </span>
      </div>
    </div>
  );
}
