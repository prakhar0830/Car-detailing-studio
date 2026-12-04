export type Segment = 'hatchback' | 'sedan' | 'suv' | 'premium';

export interface CatalogModel {
  model: string;
  segment: Segment;
}

export const SEGMENTS: { value: Segment; label: string }[] = [
  { value: 'hatchback', label: 'Hatchback' },
  { value: 'sedan', label: 'Sedan' },
  { value: 'suv', label: 'SUV / MPV' },
  { value: 'premium', label: 'Premium / Luxury' },
];

export const segmentLabel = (s: Segment): string => SEGMENTS.find((x) => x.value === s)?.label ?? s;

const h = (model: string): CatalogModel => ({ model, segment: 'hatchback' });
const s = (model: string): CatalogModel => ({ model, segment: 'sedan' });
const u = (model: string): CatalogModel => ({ model, segment: 'suv' });
const p = (model: string): CatalogModel => ({ model, segment: 'premium' });

/** Popular cars in India. Add or fix models here any time. */
export const CATALOG: Record<string, CatalogModel[]> = {
  'Maruti Suzuki': [h('Alto K10'), h('WagonR'), h('Swift'), h('Baleno'), s('Dzire'), s('Ciaz'), u('Brezza'), u('Fronx'), u('Grand Vitara'), u('Ertiga')],
  Hyundai: [h('Grand i10 Nios'), h('i20'), s('Aura'), s('Verna'), u('Exter'), u('Venue'), u('Creta'), u('Alcazar')],
  Tata: [h('Tiago'), h('Altroz'), s('Tigor'), u('Punch'), u('Nexon'), u('Harrier'), u('Safari')],
  Mahindra: [u('Bolero'), u('Thar'), u('XUV 3XO'), u('Scorpio Classic'), u('Scorpio-N'), u('XUV700')],
  Honda: [s('Amaze'), s('City'), u('Elevate')],
  Toyota: [h('Glanza'), u('Urban Cruiser Hyryder'), u('Innova Crysta'), u('Innova Hycross'), u('Fortuner')],
  Kia: [u('Sonet'), u('Seltos'), u('Carens')],
  Skoda: [s('Slavia'), u('Kushaq'), u('Kylaq')],
  Volkswagen: [s('Virtus'), u('Taigun')],
  MG: [u('Astor'), u('Hector')],
  Renault: [h('Kwid'), u('Kiger'), u('Triber')],
  Nissan: [u('Magnite')],
  BMW: [p('3 Series'), p('5 Series'), p('X1'), p('X3'), p('X5')],
  'Mercedes-Benz': [p('C-Class'), p('E-Class'), p('GLA'), p('GLC'), p('GLE')],
  Audi: [p('A4'), p('A6'), p('Q3'), p('Q5'), p('Q7')],
};