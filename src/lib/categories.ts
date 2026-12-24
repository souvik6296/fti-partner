import type { ListingCategory, ListingUom } from './types';

export interface CategoryMeta {
  id: ListingCategory;
  label: string;
  shortLabel: string;
  description: string;
  defaultUom: ListingUom;
  allowedUoms: ListingUom[];
  accentBg: string;
  accentColor: string;
}

export const LISTING_CATEGORIES: CategoryMeta[] = [
  {
    id: 'fastener',
    label: 'Fasteners',
    shortLabel: 'Fasteners',
    description: 'Bolts, nuts, screws, washers, studs & anchors',
    defaultUom: 'piece',
    allowedUoms: ['piece', 'kg', 'tonne', 'metre', 'box', 'set'],
    accentBg: '#EBF3FF',
    accentColor: '#1565D8',
  },
  {
    id: 'tractor_part',
    label: 'Tractor Parts',
    shortLabel: 'Tractor Parts',
    description: 'Engine, clutch, hydraulics, axle & OEM spares',
    defaultUom: 'piece',
    allowedUoms: ['piece', 'set', 'kit', 'pair', 'box'],
    accentBg: '#ECFDF5',
    accentColor: '#15803D',
  },
  {
    id: 'rotavator_part',
    label: 'Rotavator Parts',
    shortLabel: 'Rotavator',
    description: 'Blades, gearboxes, PTO shafts, flanges & seals',
    defaultUom: 'piece',
    allowedUoms: ['piece', 'set', 'kit', 'pair', 'box'],
    accentBg: '#FEF3C7',
    accentColor: '#B45309',
  },
  {
    id: 'roofing_sheet',
    label: 'Roofing Sheet',
    shortLabel: 'Roofing Sheet',
    description: 'Colour-coated, galvanized & trapezoidal sheets',
    defaultUom: 'sheet',
    allowedUoms: ['sheet', 'tonne', 'kg', 'metre', 'bundle'],
    accentBg: '#F3E8FF',
    accentColor: '#7E22CE',
  },
  {
    id: 'tmt_bar',
    label: 'TMT Bar',
    shortLabel: 'TMT Bar',
    description: 'Fe 500/500D/550D reinforcement steel bars',
    defaultUom: 'tonne',
    allowedUoms: ['tonne', 'kg', 'bundle', 'piece'],
    accentBg: '#FFEDD5',
    accentColor: '#C2410C',
  },
  {
    id: 'other',
    label: 'Other Industrial Parts',
    shortLabel: 'Other Parts',
    description: 'Bearings, tools, fittings, hardware & spares',
    defaultUom: 'piece',
    allowedUoms: ['piece', 'set', 'kit', 'pair', 'box', 'kg', 'tonne', 'metre', 'bundle'],
    accentBg: '#F1F5F9',
    accentColor: '#334155',
  },
];

export const UOM_LABELS: Record<ListingUom, string> = {
  piece: 'Piece',
  kg: 'Kg',
  tonne: 'Tonne',
  metre: 'Metre',
  set: 'Set',
  kit: 'Kit',
  pair: 'Pair',
  box: 'Box',
  sheet: 'Sheet',
  bundle: 'Bundle',
};

export function getCategoryMeta(id: string | null | undefined): CategoryMeta {
  return (
    LISTING_CATEGORIES.find((c) => c.id === id) ?? LISTING_CATEGORIES[0]
  );
}

export function normalizeCategoryInput(raw: string): ListingCategory | null {
  const norm = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!norm || norm.includes('fastener') || norm === 'bolt' || norm === 'nut') return 'fastener';
  if (norm.includes('tractor')) return 'tractor_part';
  if (norm.includes('rotavator')) return 'rotavator_part';
  if (norm.includes('roofing')) return 'roofing_sheet';
  if (norm.includes('tmt')) return 'tmt_bar';
  if (norm.includes('rawmaterial') || norm === 'steel' || norm.includes('roundbar') || norm.includes('brightbar')) {
    return null;
  }
  if (norm.includes('other') || norm.includes('hardware') || norm.includes('industrial')) return 'other';
  return 'other';
}
