// Made-up records for the Vigil demo. Every name, note and number here is
// fictional; surnames like "Ejemplo" and "Prueba" make that plain on screen.
// Places are real towns so the map and filters behave as they would live.
// Times are relative to the moment the store is built, so the demo looks fresh.
import type { Row, Store } from './query'

const H = 3600_000
function ago(hours: number): string {
  return new Date(Date.now() - hours * H).toISOString()
}
function ahead(hours: number): string {
  return new Date(Date.now() + hours * H).toISOString()
}
function id(n: number, kind: number): string {
  return `00000000-0000-4000-${String(kind).padStart(4, '0')}-${String(n).padStart(12, '0')}`
}

type Place = { estado: string; municipio: string; label: string; lat: number; lng: number }
const P: Place[] = [
  { estado: 'Distrito Capital', municipio: 'Libertador', label: 'Caracas, El Paraíso', lat: 10.4806, lng: -66.9036 },
  { estado: 'Miranda', municipio: 'Sucre', label: 'Petare', lat: 10.484, lng: -66.81 },
  { estado: 'Miranda', municipio: 'Guaicaipuro', label: 'Los Teques', lat: 10.3442, lng: -67.0431 },
  { estado: 'La Guaira', municipio: 'Vargas', label: 'Catia La Mar', lat: 10.6, lng: -67.03 },
  { estado: 'Carabobo', municipio: 'Valencia', label: 'Valencia centro', lat: 10.162, lng: -68.0077 },
  { estado: 'Aragua', municipio: 'Girardot', label: 'Maracay', lat: 10.2469, lng: -67.5958 },
  { estado: 'Zulia', municipio: 'Maracaibo', label: 'Maracaibo', lat: 10.6427, lng: -71.6125 },
  { estado: 'Falcón', municipio: 'Miranda', label: 'Coro', lat: 11.4045, lng: -69.6734 },
]

function missingPersons(): Row[] {
  const people: [string, number | null, string, number, string, number][] = [
    ['María Ejemplo Rivas', 34, 'F', 0, 'missing', 6],
    ['José Prueba Medina', 52, 'M', 1, 'missing', 10],
    ['Ana Muestra Torres', 27, 'F', 2, 'found_alive', 30],
    ['Luis Ficticio Pérez', 61, 'M', 3, 'missing', 14],
    ['Carmen Ejemplo Díaz', 45, 'F', 4, 'missing', 20],
    ['Pedro Demo Salas', 38, 'M', 5, 'found_alive', 40],
    ['Rosa Prueba Gil', 70, 'F', 6, 'missing', 26],
    ['Andrés Muestra León', 29, 'M', 7, 'missing', 33],
    ['Elena Ficticia Mora', 15, 'F', 1, 'missing', 18],
    ['Diego Ejemplo Ruiz', null, 'M', 0, 'unverified', 4],
  ]
  return people.map(([name, age, gender, pi, status, h], i) => {
    const pl = P[pi]
    const minor = age != null && age < 18
    return {
      id: id(i + 1, 1),
      full_name: name,
      age,
      gender,
      photo_url: null,
      last_seen_location: minor ? null : `${pl.label} (ejemplo)`,
      estado: pl.estado,
      municipio: pl.municipio,
      parroquia: null,
      approx_last_seen_lat: minor ? null : pl.lat + (i % 3) * 0.004,
      approx_last_seen_lng: minor ? null : pl.lng - (i % 2) * 0.004,
      last_seen_lat: pl.lat,
      last_seen_lng: pl.lng,
      last_seen_at: ago(h + 2),
      status,
      notes: 'Registro de demostración. Datos ficticios. / Demo record, fictional data.',
      source: 'web',
      verified: status !== 'unverified',
      created_at: ago(h),
      updated_at: ago(Math.max(1, h - 2)),
      contact_name: 'Contacto de ejemplo',
      contact_phone: null,
      contact_whatsapp: null,
      flagged: false,
      flag_count: 0,
      duplicate_of: null,
      is_minor: minor,
    }
  })
}

function mapMarkers(): Row[] {
  const m: [string, string | null, string, number, boolean, string][] = [
    ['need', 'water', 'Se necesita agua potable (ejemplo)', 1, true, 'uncovered'],
    ['need', 'medical', 'Insumos médicos para ambulatorio (ejemplo)', 0, true, 'partial'],
    ['need', 'food', 'Alimentos para 40 familias (ejemplo)', 6, false, 'covered'],
    ['shelter', 'shelter', 'Refugio escolar de ejemplo', 2, false, 'covered'],
    ['shelter', 'shelter', 'Refugio en polideportivo (ejemplo)', 4, false, 'covered'],
    ['hospital', 'medical', 'Hospital de ejemplo, urgencias abiertas', 0, false, 'covered'],
    ['danger', 'other', 'Derrumbe en vía (ejemplo)', 3, true, 'uncovered'],
    ['rescue_zone', 'rescue', 'Zona de búsqueda activa (ejemplo)', 1, true, 'partial'],
    ['resource', 'power', 'Punto de carga de teléfonos (ejemplo)', 5, false, 'covered'],
    ['collection_point', 'food', 'Centro de acopio de ejemplo', 7, false, 'covered'],
    ['resource', 'comms', 'Wi-Fi comunitario (ejemplo)', 2, false, 'covered'],
  ]
  return m.map(([type, category, title, pi, urgent, coverage], i) => {
    const pl = P[pi]
    return {
      id: id(i + 1, 2),
      type,
      category,
      title,
      description: 'Marcador de demostración con datos ficticios. / Demo marker, fictional data.',
      lat: pl.lat + 0.006 * ((i % 4) - 1.5),
      lng: pl.lng + 0.006 * ((i % 3) - 1),
      estado: pl.estado,
      municipio: pl.municipio,
      contact: null,
      urgent,
      status: 'active',
      verified: true,
      source: 'demo',
      created_at: ago(3 + i * 4),
      hours_schedule: type === 'collection_point' ? '8:00–17:00' : null,
      accepts_categories: type === 'collection_point' ? ['food', 'water', 'clothing'] : [],
      organizer_name: type === 'collection_point' ? 'Organización de ejemplo' : null,
      region_scope: 'venezuela',
      coverage_state: type === 'need' ? coverage : null,
      coverage_updated_at: ago(2),
      resolved_at: null,
    }
  })
}

function organizations(): Row[] {
  const o: [string, string][] = [
    ['Brigada de Rescate Ejemplo', 'rescue'],
    ['Red Médica de Prueba', 'medical'],
    ['Banco de Alimentos Muestra', 'food'],
    ['Refugios Unidos (ejemplo)', 'shelter'],
    ['Diáspora Solidaria Demo', 'diaspora'],
  ]
  return o.map(([name, type], i) => ({
    id: id(i + 1, 3),
    name,
    type,
    country: i === 4 ? 'US' : 'VE',
    description_es: 'Organización ficticia para la demostración.',
    description_en: 'Fictional organization for the demo.',
    website: null,
    phone: null,
    email: null,
    whatsapp: null,
    donation_link: null,
    donation_instructions: null,
    lat: P[i].lat,
    lng: P[i].lng,
    location_label: P[i].label,
    verified: true,
    active: true,
    approved_by_admin: true,
    region_scope: i === 4 ? 'usa_diaspora' : 'venezuela',
    created_at: ago(200),
  }))
}

function wall(): Row[] {
  const w: [string, string, string][] = [
    ['Vecina de ejemplo', 'En la zona de ejemplo ya llegó el agua. Gracias a todos.', 'solidaridad'],
    ['Voluntario de prueba', 'Aviso de ejemplo: la vía principal está cerrada hasta nuevo aviso.', 'aviso'],
    ['Usuario demo', '¿Alguien sabe si el refugio de ejemplo acepta mascotas?', 'pregunta'],
    ['Equipo de ejemplo', 'Mensaje general de demostración para ver cómo se ve el muro.', 'general'],
  ]
  return w.map(([author_name, message, category], i) => ({
    id: id(i + 1, 4),
    author_name,
    message,
    category,
    location_label: P[i].label,
    created_at: ago(1 + i * 5),
    hidden: false,
    flagged: false,
  }))
}

function events(): Row[] {
  const e: [string, string, number][] = [
    ['Jornada de donación (ejemplo)', 'donation_drive', 20],
    ['Encuentro de voluntarios (ejemplo)', 'volunteer_meetup', 44],
    ['Reparto de kits de higiene (ejemplo)', 'distribution', 70],
  ]
  return e.map(([title, category, h], i) => ({
    id: id(i + 1, 5),
    title,
    description: 'Evento ficticio de la demostración.',
    category,
    starts_at: ahead(h),
    ends_at: ahead(h + 3),
    location_label: P[i].label,
    lat: P[i].lat,
    lng: P[i].lng,
    organizer_name: 'Organización de ejemplo',
    verified: true,
    status: 'approved',
    region_scope: 'venezuela',
    created_at: ago(30 + i),
  }))
}

function volunteers(): Row[] {
  const v: [string, string[], string][] = [
    ['Voluntaria E.', ['medical', 'psych'], 'Caracas'],
    ['Voluntario P.', ['rescue', 'logistics'], 'Valencia'],
    ['Voluntaria M.', ['translation', 'communications'], 'Miami'],
    ['Voluntario D.', ['structural_engineer'], 'Maracay'],
  ]
  return v.map(([display_name, skills, city], i) => ({
    id: id(i + 1, 6),
    display_name,
    full_name: display_name,
    skills,
    languages: ['es', 'en'],
    location_city: city,
    location: city,
    availability: i % 2 ? 'this_week' : 'immediate',
    specialization: null,
    equipment: i === 1 ? ['vehicle', 'tools'] : [],
    remote_available: i === 2,
    verification_url: null,
    credential_note: null,
    public_display: true,
    created_at: ago(50 + i * 6),
  }))
}

function exchange(): Row[] {
  const x: [string, string, string][] = [
    ['offering', 'transport', 'Ofrezco camioneta para traslados (ejemplo)'],
    ['requesting', 'goods', 'Se buscan colchones para refugio (ejemplo)'],
    ['offering', 'skills', 'Electricista disponible (ejemplo)'],
  ]
  return x.map(([entry_type, category, title], i) => ({
    id: id(i + 1, 7),
    entry_type,
    category,
    title,
    description: 'Publicación ficticia de la demostración.',
    quantity: null,
    location: P[i].label,
    languages: ['es'],
    available_until: ahead(96),
    urgent: i === 1,
    status: 'active',
    verified: true,
    created_at: ago(8 + i * 9),
    updated_at: ago(4),
    lat: P[i].lat,
    lng: P[i].lng,
    region_scope: 'venezuela',
    contact_method: 'vigil',
    contact_value: null,
    flagged: false,
    flag_count: 0,
    matched_with: null,
  }))
}

function assessments(): Row[] {
  const tags = ['red', 'yellow', 'green', 'unassessed']
  return tags.map((tag_status, i) => ({
    id: id(i + 1, 8),
    estado: P[i].estado,
    municipio: P[i].municipio,
    approx_location_lat: P[i].lat,
    approx_location_lng: P[i].lng,
    request_type: 'inspection',
    tag_status,
    status: tag_status === 'unassessed' ? 'open' : 'completed',
    created_at: ago(12 + i * 7),
  }))
}

function rescuers(): Row[] {
  return [0, 1, 3].map((pi, i) => ({
    id: id(i + 1, 9),
    display_name: `Equipo de ejemplo ${i + 1}`,
    team_or_org: 'Brigada de Rescate Ejemplo',
    presence_type: i === 2 ? 'medical' : 'rescue_team',
    lat: P[pi].lat + 0.01,
    lng: P[pi].lng - 0.01,
    status: i === 1 ? 'needs_assistance' : 'active',
    last_checkin: ago(0.5 + i),
    notes: null,
    auto_expire_at: ahead(12),
    created_at: ago(6),
  }))
}

function serviceReports(): Row[] {
  // /api/servicios needs at least 3 reports per zone and service within 6 h
  // before it shows a status, so each pair gets three recent reports.
  const zones = ['La Guaira', 'Distrito Capital', 'Miranda', 'Carabobo', 'Aragua', 'Zulia']
  const services = ['electricidad', 'agua', 'gasolina', 'gas', 'senal']
  const statuses = ['disponible', 'intermitente', 'sin_servicio']
  const rows: Row[] = []
  let n = 0
  zones.forEach((zone_id, zi) =>
    services.forEach((service_type, si) => {
      const status = statuses[(zi + si) % 3]
      for (let k = 0; k < 3; k++) {
        n += 1
        rows.push({
          id: id(n, 10),
          zone_id,
          service_type,
          status,
          reported_at: ago(0.5 + k + ((zi + si) % 2)),
          reporter_hash: 'demo',
        })
      }
    })
  )
  return rows
}

function figures(): Row[] {
  const f: [string, string, string, string][] = [
    ['shelters', 'Refugios activos (ejemplo)', 'Active shelters (example)', '24'],
    ['volunteers', 'Voluntarios registrados (ejemplo)', 'Registered volunteers (example)', '310'],
    ['aid_points', 'Puntos de ayuda (ejemplo)', 'Aid points (example)', '57'],
  ]
  return f.map(([key, label_es, label_en, value], i) => ({
    id: id(i + 1, 11),
    key,
    label_es,
    label_en,
    value,
    source: 'Cifra ficticia de la demo / Fictional demo figure',
    source_url: null,
    verified_at: ago(3),
    is_official: false,
    category: 'operational',
    sort_order: i,
    active: true,
    is_contested: false,
    disputes: [],
  }))
}

function infrastructure(): Row[] {
  const m: [string, string, number][] = [
    ['Distrito Capital', 'electricity', 82],
    ['Distrito Capital', 'water', 64],
    ['Miranda', 'telecom', 71],
    ['Carabobo', 'roads', 90],
  ]
  return m.map(([region, metric, pct], i) => ({
    id: id(i + 1, 12),
    region,
    metric,
    status_percent: pct,
    status_label: null,
    notes: 'Valor ficticio de la demo.',
    updated_by: 'demo',
    updated_at: ago(5),
    source: 'Demo',
    source_url: null,
    verified_at: ago(5),
  }))
}

export function buildDemoStore(): Store {
  const mp = missingPersons()
  const markers = mapMarkers()
  const ev = events()
  const vol = volunteers()
  const ex = exchange()
  const pa = assessments()
  const rp = rescuers()
  const strip = (rows: Row[], keys: string[]) =>
    rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !keys.includes(k))))
  return {
    missing_persons: mp,
    public_missing_persons: strip(mp, ['last_seen_lat', 'last_seen_lng', 'contact_name', 'contact_phone', 'contact_whatsapp', 'flagged', 'flag_count', 'duplicate_of']),
    map_markers: markers,
    public_map_markers: strip(markers, ['contact']),
    organizations: organizations(),
    community_wall: wall(),
    events: ev,
    public_events: ev,
    volunteers: vol,
    public_volunteers: strip(vol, ['full_name', 'location', 'verification_url', 'credential_note']),
    resource_exchange: ex,
    public_resource_exchange: strip(ex, ['lat', 'lng', 'contact_method', 'contact_value', 'flagged', 'flag_count', 'matched_with']),
    property_assessments: pa,
    public_property_assessments: pa,
    rescuer_presence: rp,
    public_rescuer_presence: rp,
    service_reports: serviceReports(),
    sourced_figures: figures(),
    infrastructure_status: infrastructure(),
    missing_person_notes: [
      { id: id(1, 13), missing_person_id: id(1, 1), author_name: 'Vecino de ejemplo', note_type: 'sighting', message: 'Nota de ejemplo: la vieron cerca del refugio.', created_at: ago(3), hidden: false },
    ],
    platform_settings: [
      { key: 'amenazas_public_enabled', value: true },
      { key: 'servicios_public_enabled', value: true },
    ],
    directory_report_config: [{ id: 1, bad_number_threshold: 3 }],
  }
}
