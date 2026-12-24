import { supabase } from './supabase';
import type { ListingCategory } from './types';

export const PARTNER_PHOTOS_BUCKET = 'partner-listing-photos';
export const FREE_MAX_PHOTOS = 3;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function extensionForFile(file: File): string {
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return 'jpg';
}

export function getListingPhotoUrl(path: string): string {
  const { data } = supabase.storage
    .from(PARTNER_PHOTOS_BUCKET)
    .getPublicUrl(path);
  return data.publicUrl;
}

export function getCategoryFallbackImage(
  category: ListingCategory | string | null | undefined,
): string {
  switch (category) {
    case 'tractor_part':
      return '/stock-categories/tractor_part.webp';
    case 'rotavator_part':
      return '/stock-categories/rotavator_part.webp';
    case 'roofing_sheet':
      return '/stock-categories/roofing_sheet.webp';
    case 'tmt_bar':
      return '/stock-categories/tmt_bar.webp';
    case 'other':
      return '/stock-categories/other.webp';
    case 'fastener':
    default:
      return '/stock-categories/fastener.webp';
  }
}

const FASTENER_IMAGE_BY_SLUG: Record<string, string> = {
  'hex-bolt': '/stock-products/fasteners/hex-bolt-black.jpg',
  'hex-screw': '/stock-products/fasteners/hex-screw.webp',
  'slotted-hex-screw': '/stock-products/fasteners/slotted-hex-screw.webp',
  'heavy-hex-bolt': '/stock-products/fasteners/heavy-hex-bolt.jpg',
  'hex-nut': '/stock-products/fasteners/hex-nut-black.jpg',
  'lock-nut': '/stock-products/fasteners/lock-nut.webp',
  'thin-lock-nut': '/stock-products/fastener-cutouts/thin-lock-nut.webp',
  'thin-nut': '/stock-products/fastener-cutouts/thin-lock-nut.webp',
  'heavy-hex-nut': '/stock-products/fasteners/heavy-hex-nut.jpg',
  'u-bolt': '/stock-products/fastener-cutouts/u-round.webp',
  'u-square-bolt': '/stock-products/fastener-cutouts/u-square.webp',
  'u-round': '/stock-products/fastener-cutouts/u-round.webp',
  'u-square': '/stock-products/fastener-cutouts/u-square.webp',
  'j-type-bolt': '/stock-products/fasteners/j-type-bolt.jpg',
  'j-bolt': '/stock-products/fasteners/j-type-bolt.jpg',
  'j-hook': '/stock-products/fasteners/j-hook.jpg',
  'square-j-bolt': '/stock-products/fasteners/square-j-bolt.jpg',
  'l-bolt': '/stock-products/fasteners/l-type-bolt.jpg',
  'l-type-bolt': '/stock-products/fasteners/l-type-bolt.jpg',
  'coach-screw': '/stock-products/fasteners/universal-coach-screw.jpg',
  'square-coach-screw': '/stock-products/fasteners/square-coach-screw.webp',
  'plain-washer': '/stock-products/fasteners/plain-washer.jpg',
  washer: '/stock-products/fasteners/plain-washer.jpg',
  'machined-washer': '/stock-products/fasteners/machined-washer.jpg',
  'spring-washer': '/stock-products/fasteners/spring-washer.jpg',
  'square-washer': '/stock-products/fasteners/square-washer.jpg',
  'channel-taper-washer': '/stock-products/fasteners/channel-taper-washer.webp',
  'dti-washer': '/stock-products/fasteners/dti-washer.jpg',
  'square-nut': '/stock-products/fasteners/square-nut.jpg',
  'square-plate': '/stock-products/fasteners/square-plate.jpg',
  'socket-head-cap-screw': '/stock-products/fasteners/socket-head-cap-screw.webp',
  'csk-socket-screw': '/stock-products/fasteners/csk-socket-screw.webp',
  'socket-set-screw': '/stock-products/fasteners/socket-set-screw.webp',
  'slotted-grub-screw': '/stock-products/fasteners/slotted-grub-screw.webp',
  'stud-bolt': '/stock-products/fasteners/stud-bolt.webp',
  'stud-bolt-type-b': '/stock-products/fasteners/stud-bolt-type-b.webp',
  'threaded-rod': '/stock-products/fasteners/threaded-rod.webp',
  'hex-fit-bolt': '/stock-products/fasteners/hex-fit-bolt.webp',
  'square-head-bolt': '/stock-products/fasteners/square-head-bolt.webp',
  'square-set-screw': '/stock-products/fasteners/square-set-screw.webp',
  'carriage-bolt': '/stock-products/fastener-cutouts/carriage-bolt.webp',
  't-bolt': '/stock-products/fasteners/t-bolt.webp',
  'eye-bolt': '/stock-products/fasteners/eye-bolt.webp',
  'eye-nut': '/stock-products/fasteners/eye-nut.webp',
  'foundation-bolt': '/stock-products/fastener-cutouts/foundation-bolt.webp',
  'rag-foundation-bolt': '/stock-products/fasteners/rag-foundation-bolt.webp',
  'fishtail-foundation-bolt': '/stock-products/fasteners/fishtail-foundation-bolt.webp',
  'step-bolt': '/stock-products/fastener-cutouts/step-bolt.webp',
  'fish-bolt': '/stock-products/fastener-cutouts/fish-bolt.webp',
  'square-fish-bolt': '/stock-products/fasteners/square-fish-bolt.webp',
  'csk-bolt': '/stock-products/fastener-cutouts/csk-bolt.webp',
  'csk-nib-bolt': '/stock-products/fasteners/csk-nib-bolt.webp',
  'machine-screw': '/stock-products/fastener-cutouts/machine-screw.webp',
  'cheese-head-screw': '/stock-products/fasteners/cheese-head-screw.webp',
  'pan-head-screw': '/stock-products/fasteners/pan-head-screw.webp',
  'phillips-machine-screw': '/stock-products/fasteners/phillips-machine-screw.webp',
  'phillips-csk-screw': '/stock-products/fasteners/phillips-csk-screw.webp',
  'tapping-screw': '/stock-products/fastener-cutouts/tapping-screw.webp',
  'hammer-drive-screw': '/stock-products/fasteners/hammer-drive-screw.webp',
  'wood-screw': '/stock-products/fastener-cutouts/wood-screw.webp',
  'chipboard-screw': '/stock-products/fasteners/chipboard-screw.webp',
  'round-wood-screw': '/stock-products/fasteners/round-wood-screw.webp',
  'raised-csk-wood-screw': '/stock-products/fasteners/raised-csk-wood-screw.webp',
  'wing-thumb-screw': '/stock-products/fastener-cutouts/wing-thumb-screw.webp',
  'knurled-thumb-screw': '/stock-products/fasteners/knurled-thumb-screw.webp',
  'capstan-screw': '/stock-products/fastener-cutouts/capstan-screw.webp',
  'threaded-plug': '/stock-products/fastener-cutouts/threaded-plug.webp',
  rivet: '/stock-products/fastener-cutouts/rivet.webp',
  'csk-rivet': '/stock-products/fasteners/csk-rivet.webp',
  'flat-head-rivet': '/stock-products/fasteners/flat-head-rivet.webp',
  'nyloc-nut': '/stock-products/fastener-cutouts/nyloc-nut.webp',
  'all-metal-lock-nut': '/stock-products/fasteners/all-metal-lock-nut.webp',
  'castle-nut': '/stock-products/fastener-cutouts/castle-nut.webp',
  'slotted-hex-nut': '/stock-products/fasteners/slotted-hex-nut.webp',
  'wing-nut': '/stock-products/fastener-cutouts/wing-nut.webp',
  'cap-nut': '/stock-products/fastener-cutouts/cap-nut.webp',
  'domed-cap-nut': '/stock-products/fasteners/domed-cap-nut.webp',
  'knurled-nut': '/stock-products/fastener-cutouts/knurled-nut.webp',
  'collar-nut': '/stock-products/fastener-cutouts/collar-nut.webp',
  'weld-nut': '/stock-products/fastener-cutouts/weld-nut.webp',
  'square-weld-nut': '/stock-products/fasteners/square-weld-nut.webp',
  't-nut': '/stock-products/fastener-cutouts/t-nut.webp',
  'pipe-nut': '/stock-products/fastener-cutouts/pipe-nut.webp',
  'octagonal-pipe-nut': '/stock-products/fasteners/octagonal-pipe-nut.webp',
  'bearing-locknut': '/stock-products/fastener-cutouts/bearing-locknut.webp',
  'double-coil-washer': '/stock-products/fastener-cutouts/double-coil-washer.webp',
  'square-spring-washer': '/stock-products/fastener-cutouts/square-section-spring-washer.webp',
  'tooth-lock-washer': '/stock-products/fastener-cutouts/tooth-lock-washer.webp',
  'fan-disc-washer': '/stock-products/fasteners/fan-disc-washer.webp',
  'tab-washer': '/stock-products/fastener-cutouts/tab-washer.webp',
  'lug-washer': '/stock-products/fasteners/lug-washer.webp',
};

const TRACTOR_FILES = [
  'air-cleaner-element',
  'alternator',
  'bonnet-hood-panel',
  'brake-disc-plate',
  'brake-master-actuator-assembly',
  'brake-shoe-brake-lining-set',
  'clutch-assembly-set',
  'clutch-disc-driven-plate',
  'clutch-pressure-plate-cover',
  'clutch-release-bearing',
  'complete-cylinder-head',
  'connecting-rod-assembly',
  'cylinder-head-gasket',
  'cylinder-liner',
  'differential-crown-wheel-pinion',
  'drawbar-hitch-components',
  'engine-oil-filter',
  'engine-overhaul-kit',
  'fan-belt',
  'fender-mudguard',
  'front-wheel-bearing',
  'front-wheel-hub',
  'fuel-filter-element',
  'fuel-injection-pump',
  'fuel-lift-feed-pump',
  'gearbox-gear-set',
  'head-lamp-assembly',
  'hydraulic-control-valve',
  'hydraulic-filter',
  'hydraulic-lift-cylinder-ram',
  'hydraulic-lift-pump',
  'injector-nozzle',
  'king-pin-bush-kit',
  'lift-arm-lower-link',
  'main-connecting-rod-bearing-set',
  'piston-ring-set',
  'piston-with-rings-pin',
  'pricebook-big-end-bearing-set',
  'pricebook-counter-shaft',
  'pricebook-crankshaft',
  'pricebook-cultivator-shovel',
  'pricebook-front-axle-bush',
  'pricebook-gearbox-main-shaft',
  'pricebook-ignition-switch',
  'pricebook-main-bearing-set',
  'pricebook-oil-pump',
  'pricebook-pto-clutch-plate',
  'pricebook-rear-axle-shaft',
  'pricebook-rotavator-c-blade',
  'pricebook-rotavator-gearbox',
  'pricebook-steering-gearbox',
  'pricebook-three-point-linkage-pin',
  'pto-shaft',
  'radiator',
  'seat-assembly',
  'silencer-exhaust-assembly',
  'starter-motor',
  'steering-pump',
  'thermostat',
  'tie-rod-end-ball-joint',
  'transmission-input-shaft',
  'voltage-regulator',
  'water-pump',
  'wheel-hub-seal-oil-seal',
  'wheel-rim',
];

const STOP_WORDS = new Set([
  'with',
  'and',
  'for',
  'the',
  'set',
  'kit',
  'type',
  'part',
  'parts',
  'assly',
  'assembly',
  'complete',
  'standard',
  'heavy',
  'grade',
  'size',
  'mm',
  'ft',
  'ht',
]);

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\bhax\b/g, 'hex')
    .replace(/\bnylock\b/g, 'nyloc')
    .replace(/\bwashar\b/g, 'washer')
    .replace(/\balun\b|\balen\b/g, 'allen')
    .replace(/\bchannel\s*spring\s*nut\b|\bchannel\s*nut\b|\bspring\s*nut\b/g, 't-nut')
    .replace(/\bhex\s*head\s*bolt\b/g, 'hex-bolt')
    .replace(/\bhex\s*bolt\b/g, 'hex-bolt')
    .replace(/\bhex\s*nut\b/g, 'hex-nut')
    .replace(/[^a-z0-9-]+/g, ' ')
    .trim();
}

function tokenize(raw: string): string[] {
  return normalizeText(raw)
    .split(/[\s-]+/)
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
}

function normalizeFastenerSlug(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const s = normalizeText(raw);
  const hyphen = s.replace(/\s+/g, '-');
  if (FASTENER_IMAGE_BY_SLUG[hyphen]) return hyphen;
  if (s.includes('heavy') && (s.includes('bolt') || s.includes('screw'))) return 'heavy-hex-bolt';
  if (s.includes('heavy') && s.includes('nut')) return 'heavy-hex-nut';
  if (s.includes('socket') && s.includes('csk')) return 'csk-socket-screw';
  if (s.includes('socket') && s.includes('set')) return 'socket-set-screw';
  if (s.includes('socket') || s.includes('allen')) return 'socket-head-cap-screw';
  if (s.includes('grub')) return 'slotted-grub-screw';
  if (s.includes('stud')) return 'stud-bolt';
  if (s.includes('threaded') && s.includes('rod')) return 'threaded-rod';
  if (s.includes('carriage')) return 'carriage-bolt';
  if (s.includes('eye') && s.includes('bolt')) return 'eye-bolt';
  if (s.includes('eye') && s.includes('nut')) return 'eye-nut';
  if (s.includes('rag') && s.includes('foundation')) return 'rag-foundation-bolt';
  if (s.includes('fishtail')) return 'fishtail-foundation-bolt';
  if (s.includes('foundation')) return 'foundation-bolt';
  if (s.includes('step') && s.includes('bolt')) return 'step-bolt';
  if (s.includes('fish') && s.includes('bolt')) return 'fish-bolt';
  if (s.includes('t-bolt') || s.includes('t bolt')) return 't-bolt';
  if (s.includes('t-nut') || s.includes('t nut')) return 't-nut';
  if (s.includes('nyloc')) return 'nyloc-nut';
  if (s.includes('castle') || s.includes('slotted')) return 'castle-nut';
  if (s.includes('wing') && s.includes('nut')) return 'wing-nut';
  if (s.includes('cap') && s.includes('nut')) return 'cap-nut';
  if (s.includes('knurled')) return 'knurled-nut';
  if (s.includes('collar') || s.includes('flange')) return 'collar-nut';
  if (s.includes('weld') && s.includes('nut')) return 'weld-nut';
  if (s.includes('pipe') && s.includes('nut')) return 'pipe-nut';
  if (s.includes('bearing')) return 'bearing-locknut';
  if (s.includes('double-coil') || s.includes('double coil')) return 'double-coil-washer';
  if (s.includes('tooth') || s.includes('fan')) return 'tooth-lock-washer';
  if (s.includes('tab') || s.includes('lug')) return 'tab-washer';
  if (s.includes('spring') && s.includes('washer')) return 'spring-washer';
  if (s.includes('machined') && s.includes('washer')) return 'machined-washer';
  if (s.includes('square') && s.includes('washer')) return 'square-washer';
  if (s.includes('dti')) return 'dti-washer';
  if (s.includes('washer')) return 'plain-washer';
  if (s.includes('square') && s.includes('nut')) return 'square-nut';
  if (s.includes('plate')) return 'square-plate';
  if (s.includes('j-hook') || s.includes('hook')) return 'j-hook';
  if (s.includes('j-type') || s.includes('j-bolt') || s.includes('j bolt')) return 'j-type-bolt';
  if (s.includes('l-bolt') || s.includes('l-type') || s.includes('l bolt')) return 'l-bolt';
  if (s.includes('coach')) return 'coach-screw';
  if (s.includes('u-square')) return 'u-square-bolt';
  if (s.includes('u-bolt') || s.includes('u bolt')) return 'u-bolt';
  if (s.includes('rivet')) return 'rivet';
  if (s.includes('lock-nut') || s.includes('lock nut') || s.includes('thin')) return 'lock-nut';
  if (s.includes('tapping')) return 'tapping-screw';
  if (s.includes('wood') && s.includes('screw')) return 'wood-screw';
  if (s.includes('machine') && s.includes('screw')) return 'machine-screw';
  if (s.includes('nut')) return 'hex-nut';
  if (s.includes('screw') || s.includes('bolt')) return 'hex-bolt';
  return undefined;
}

const TRACTOR_INDEX = TRACTOR_FILES.map((name) => {
  const clean = name.replace(/^pricebook-/, '');
  return {
    src: `/stock-products/tractor/${name}.webp`,
    tokens: new Set(tokenize(clean)),
  };
});

function matchTractorImage(query: string): string | null {
  const qTokens = tokenize(query);
  if (qTokens.length === 0) return null;

  let bestScore = 0;
  let bestRatio = 0;
  let bestSrc: string | null = null;

  for (const entry of TRACTOR_INDEX) {
    let matches = 0;
    for (const tok of qTokens) {
      if (entry.tokens.has(tok)) matches += 1;
    }
    if (matches === 0) continue;
    const ratio = matches / Math.max(1, entry.tokens.size);
    if (matches > bestScore || (matches === bestScore && ratio > bestRatio)) {
      bestScore = matches;
      bestRatio = ratio;
      bestSrc = entry.src;
    }
  }
  return bestScore >= 1 ? bestSrc : null;
}

export function getListingFallbackImage(item: {
  category?: ListingCategory | string | null;
  material?: string | null;
  specification?: string | null;
  fastener_details?: { item_name?: string; stamp?: string; standard?: string } | null;
  product_details?: { sub_category?: string } | null;
}): { src: string; fit: 'contain' | 'cover' } {
  const category = item.category || 'fastener';
  const name = item.fastener_details?.item_name || item.material || '';
  const sub = item.product_details?.sub_category || '';

  if (category === 'fastener') {
    const slug =
      normalizeFastenerSlug(name) ??
      normalizeFastenerSlug(item.fastener_details?.stamp);
    if (slug && FASTENER_IMAGE_BY_SLUG[slug]) {
      return { src: FASTENER_IMAGE_BY_SLUG[slug], fit: 'contain' };
    }
    return { src: getCategoryFallbackImage('fastener'), fit: 'cover' };
  }

  if (category === 'tractor_part') {
    const matched = matchTractorImage(`${name} ${sub}`);
    if (matched) return { src: matched, fit: 'contain' };
    return { src: getCategoryFallbackImage('tractor_part'), fit: 'cover' };
  }

  if (category === 'rotavator_part') {
    const text = `${name} ${sub} ${item.specification ?? ''}`.toLowerCase();
    if (text.includes('c-blade') || text.includes('c blade')) {
      return {
        src: '/stock-products/tractor/pricebook-rotavator-c-blade.webp',
        fit: 'contain',
      };
    }
    if (text.includes('blade')) {
      return { src: '/stock-products/rotavator/rotavator-parts-blades.webp', fit: 'cover' };
    }
    if (text.includes('pto')) {
      return { src: '/stock-products/rotavator/rotavator-parts-pto.webp', fit: 'cover' };
    }
    if (text.includes('rotor') || text.includes('flange')) {
      return { src: '/stock-products/rotavator/rotavator-parts-rotor.webp', fit: 'cover' };
    }
    if (text.includes('side') || text.includes('chain')) {
      return { src: '/stock-products/rotavator/rotavator-parts-side-drive.webp', fit: 'cover' };
    }
    if (text.includes('frame') || text.includes('skid')) {
      return { src: '/stock-products/rotavator/rotavator-parts-frame.webp', fit: 'cover' };
    }
    if (text.includes('seal') || text.includes('bearing') || text.includes('hardware') || text.includes('bolt')) {
      return { src: '/stock-products/rotavator/rotavator-parts-hardware.webp', fit: 'cover' };
    }
    if (text.includes('gearbox')) {
      return {
        src: '/stock-products/tractor/pricebook-rotavator-gearbox.webp',
        fit: 'contain',
      };
    }
    return { src: getCategoryFallbackImage('rotavator_part'), fit: 'cover' };
  }

  if (category === 'roofing_sheet' || category === 'tmt_bar') {
    return { src: getCategoryFallbackImage(category), fit: 'cover' };
  }

  // 'other': attempt specific tractor/fastener match before generic image
  const otherTractor = matchTractorImage(`${name} ${sub}`);
  if (otherTractor) return { src: otherTractor, fit: 'contain' };
  const otherSlug = normalizeFastenerSlug(name);
  if (otherSlug && FASTENER_IMAGE_BY_SLUG[otherSlug]) {
    return { src: FASTENER_IMAGE_BY_SLUG[otherSlug], fit: 'contain' };
  }

  return { src: getCategoryFallbackImage('other'), fit: 'cover' };
}

export async function uploadListingPhoto(businessId: string, file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error(`"${file.name}" must be a JPG, PNG, or WebP image.`);
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`"${file.name}" exceeds the 5 MB image limit.`);
  }
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const path = `${businessId}/${uniqueId}.${extensionForFile(file)}`;

  const { error } = await supabase.storage
    .from(PARTNER_PHOTOS_BUCKET)
    .upload(path, file, {
      contentType: file.type,
      cacheControl: '31536000',
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || `Failed to upload "${file.name}".`);
  }
  return path;
}

export async function deleteListingPhoto(path: string): Promise<void> {
  try {
    await supabase.storage.from(PARTNER_PHOTOS_BUCKET).remove([path]);
  } catch {
    // Best-effort cleanup; ignore storage removal errors in UI
  }
}
