import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Info,
  Search,
  X,
} from 'lucide-react';
import { partnerApi } from '../lib/api';
import {
  getCategoryMeta,
  LISTING_CATEGORIES,
  UOM_LABELS,
} from '../lib/categories';
import type {
  ListingCategory,
  ListingUom,
  PartnerListing,
  ProductDetails,
  UpsertListingPayload,
} from '../lib/types';
import { ListingPhotoUploader } from './ListingPhotoUploader';

interface ListingFormSectionProps {
  businessId: string;
  isPaidPartner: boolean;
  defaultLocation?: string;
  editingItem: PartnerListing | null;
  onCancelEdit: () => void;
  onSaved: () => void;
  onOpenUpgrade?: () => void;
}

const FASTENER_PRESETS = [
  {
    family: 'Nuts',
    item_name: 'Hex Nut',
    material: 'MS (IS 1367)',
    grade: '8',
    size: 'M12 (1.75)',
    finish: 'Zinc Plated',
    standard: 'IS 1364',
  },
  {
    family: 'Bolts',
    item_name: 'Hex Bolt',
    material: 'Carbon Steel',
    grade: '8.8',
    size: 'M16 x 50',
    finish: 'Zinc Plated',
    standard: 'DIN 933',
  },
  {
    family: 'Screws',
    item_name: 'Allen Screw',
    material: 'Alloy Steel',
    grade: '10.9',
    size: 'M10 x 40',
    finish: 'Black Oxide',
    standard: 'DIN 912',
  },
  {
    family: 'Washers',
    item_name: 'Plain Washer',
    material: 'Mild Steel',
    grade: 'Standard',
    size: 'M10 (Plain)',
    finish: 'Plain',
    standard: 'IS 2016',
  },
  {
    family: 'Studs & Rods',
    item_name: 'Threaded Rod',
    material: 'MS / SS 304',
    grade: '4.8',
    size: 'M12 x 1 m',
    finish: 'Zinc Plated',
    standard: 'DIN 975',
  },
];

const PRODUCT_FAMILIES = ['Nuts', 'Bolts', 'Screws', 'Washers', 'Studs & Rods', 'Anchors'];
const FINISH_OPTIONS = [
  'Zinc Plated',
  'Hot Dip Galvanized',
  'Black Oxide',
  'Plain / Self Color',
  'SS Passivated',
  'PTFE Coated',
];
const TRACTOR_SUBCATEGORIES = [
  'Engine Parts',
  'Clutch & Transmission',
  'Hydraulics & Lift',
  'Axle & Steering',
  'Brakes & Wheel Hub',
  'Electrical & Lighting',
  'Filters & Belts',
  'Body & Cabin',
  'Other Tractor Part',
];
const ROTAVATOR_SUBCATEGORIES = [
  'L-Type / C-Type Blades',
  'Gearbox Assembly / Gears',
  'PTO Shaft & Cross',
  'Flange & Rotor Shaft',
  'Side Gear / Chain Drive',
  'Oil Seals & Bearings',
  'Skid Shoe & Cover',
  'Other Rotavator Part',
];
const LEAD_TIMES = ['Same Day', '1 - 2 Days', '2 - 3 Days', '3 - 5 Days', '5 - 7 Days'];

export function ListingFormSection({
  businessId,
  isPaidPartner,
  defaultLocation = '',
  editingItem,
  onCancelEdit,
  onSaved,
  onOpenUpgrade,
}: ListingFormSectionProps) {
  const [category, setCategory] = useState<ListingCategory>('fastener');
  const [inStock, setInStock] = useState(true);
  const [productSearch, setProductSearch] = useState('');
  const [itemName, setItemName] = useState('');
  const [uom, setUom] = useState<ListingUom>('piece');
  const [quantity, setQuantity] = useState('');
  const [moq, setMoq] = useState('10');
  const [rate, setRate] = useState('');
  const [leadTime, setLeadTime] = useState('2 - 3 Days');
  const [stockLocation, setStockLocation] = useState(defaultLocation);
  const [notes, setNotes] = useState('');
  const [photoPaths, setPhotoPaths] = useState<string[]>([]);

  // Fastener-specific
  const [family, setFamily] = useState('Nuts');
  const [material, setMaterial] = useState('MS (IS 1367)');
  const [grade, setGrade] = useState('8.8');
  const [size, setSize] = useState('');
  const [thread, setThread] = useState<'FT' | 'HT'>('FT');
  const [finish, setFinish] = useState('Zinc Plated');
  const [standard, setStandard] = useState('IS 1364');

  // Non-fastener structured fields
  const [subCategory, setSubCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [compatibleBrands, setCompatibleBrands] = useState('');
  const [compatibleModels, setCompatibleModels] = useState('');
  const [oemType, setOemType] = useState('OEM Grade');
  const [partNumber, setPartNumber] = useState('');
  const [warranty, setWarranty] = useState('');
  const [profile, setProfile] = useState('Trapezoidal');
  const [thickness, setThickness] = useState('');
  const [width, setWidth] = useState('');
  const [lengthSpec, setLengthSpec] = useState('');
  const [diameter, setDiameter] = useState('');
  const [coatingColor, setCoatingColor] = useState('');
  const [feGrade, setFeGrade] = useState('Fe 500D');
  const [isiCertified, setIsiCertified] = useState('Yes');
  const [technicalSpecs, setTechnicalSpecs] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const catMeta = getCategoryMeta(category);

  useEffect(() => {
    setError('');
    setSuccess('');
    if (!editingItem) {
      setCategory('fastener');
      setInStock(true);
      setItemName('');
      setUom('piece');
      setQuantity('');
      setMoq('10');
      setRate('');
      setLeadTime('2 - 3 Days');
      setStockLocation(defaultLocation);
      setNotes('');
      setPhotoPaths([]);
      setFamily('Nuts');
      setMaterial('MS (IS 1367)');
      setGrade('8.8');
      setSize('');
      setThread('FT');
      setFinish('Zinc Plated');
      setStandard('IS 1364');
      setSubCategory('');
      setBrand('');
      setCompatibleBrands('');
      setCompatibleModels('');
      setOemType('OEM Grade');
      setPartNumber('');
      setWarranty('');
      setProfile('Trapezoidal');
      setThickness('');
      setWidth('');
      setLengthSpec('');
      setDiameter('');
      setCoatingColor('');
      setFeGrade('Fe 500D');
      setIsiCertified('Yes');
      setTechnicalSpecs('');
      return;
    }

    const cat: ListingCategory = editingItem.category || 'fastener';
    const fd = editingItem.fastener_details;
    const pd = editingItem.product_details || {};
    setCategory(cat);
    setInStock(editingItem.in_stock !== false);
    setItemName(fd?.item_name ?? pd.item_name ?? editingItem.material ?? '');
    setUom(editingItem.uom ?? getCategoryMeta(cat).defaultUom);
    setQuantity(editingItem.quantity ?? '');
    setRate(editingItem.asking_price ?? '');
    setMoq(pd.moq ?? '10');
    setLeadTime(pd.lead_time ?? '2 - 3 Days');
    setNotes(editingItem.notes ?? '');
    setPhotoPaths(Array.isArray(editingItem.photo_paths) ? editingItem.photo_paths : []);
    setStockLocation(
      [editingItem.city, editingItem.state].filter(Boolean).join(', ') || defaultLocation,
    );

    if (cat === 'fastener') {
      setFamily(fd?.stamp ?? pd.stamp ?? 'Nuts');
      setMaterial(fd?.material ?? pd.material ?? 'MS (IS 1367)');
      setGrade(fd?.grade ?? editingItem.grade ?? '');
      setSize(fd?.size ?? pd.size ?? '');
      setThread(fd?.thread === 'HT' ? 'HT' : 'FT');
      setFinish(fd?.finish ?? pd.finish ?? 'Zinc Plated');
      setStandard(fd?.standard ?? pd.standard ?? 'IS 1364');
    } else {
      setSubCategory(pd.sub_category ?? '');
      setBrand(pd.brand ?? '');
      setCompatibleBrands(pd.compatible_brands ?? '');
      setCompatibleModels(pd.compatible_models ?? '');
      setOemType(pd.oem_type ?? 'OEM Grade');
      setPartNumber(pd.part_number ?? '');
      setWarranty(pd.warranty ?? '');
      setProfile(pd.profile ?? 'Trapezoidal');
      setThickness(pd.thickness ?? '');
      setWidth(pd.width ?? '');
      setLengthSpec(pd.length ?? '');
      setDiameter(pd.diameter ?? '');
      setCoatingColor(pd.coating_color ?? '');
      setFeGrade(pd.fe_grade ?? 'Fe 500D');
      setIsiCertified(pd.isi_certified ?? 'Yes');
      setMaterial(pd.material ?? '');
      setSize(pd.size ?? '');
      setGrade(pd.grade ?? editingItem.grade ?? '');
      setTechnicalSpecs(pd.technical_specs ?? '');
    }
  }, [editingItem, defaultLocation]);

  function handleCategoryChange(next: ListingCategory) {
    setCategory(next);
    const meta = getCategoryMeta(next);
    if (!meta.allowedUoms.includes(uom)) {
      setUom(meta.defaultUom);
    }
    setError('');
  }

  const matchingPresets =
    category === 'fastener' && productSearch.trim()
      ? FASTENER_PRESETS.filter(
          (p) =>
            p.item_name.toLowerCase().includes(productSearch.toLowerCase()) ||
            p.family.toLowerCase().includes(productSearch.toLowerCase()),
        )
      : [];

  function applyPreset(p: (typeof FASTENER_PRESETS)[number]) {
    setFamily(p.family);
    setItemName(p.item_name);
    setMaterial(p.material);
    setGrade(p.grade);
    setSize(p.size);
    setFinish(p.finish);
    setStandard(p.standard);
    setProductSearch('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (itemName.trim().length < 2) {
      setError('Enter an item name (at least 2 characters).');
      return;
    }
    if (!quantity.trim() || Number(quantity) <= 0) {
      setError('Enter a valid positive quantity.');
      return;
    }
    if (!rate.trim() || Number(rate) <= 0) {
      setError('Enter a valid positive selling rate in INR.');
      return;
    }
    if (category === 'fastener' && (!size.trim() || !material.trim() || !grade.trim() || !finish.trim() || !standard.trim())) {
      setError('Please complete Size, Material, Grade, Finish, and Standard for fasteners.');
      return;
    }

    const locationParts = stockLocation
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const productDetails: ProductDetails = {
      moq: moq.trim() || undefined,
      lead_time: leadTime,
      ...(category === 'tractor_part' && {
        sub_category: subCategory || undefined,
        brand: brand.trim() || undefined,
        compatible_brands: compatibleBrands.trim() || undefined,
        compatible_models: compatibleModels.trim() || undefined,
        oem_type: oemType || undefined,
        part_number: partNumber.trim() || undefined,
        warranty: warranty.trim() || undefined,
      }),
      ...(category === 'rotavator_part' && {
        sub_category: subCategory || undefined,
        brand: brand.trim() || undefined,
        compatible_brands: compatibleBrands.trim() || undefined,
        size: size.trim() || undefined,
        material: material.trim() || undefined,
        part_number: partNumber.trim() || undefined,
      }),
      ...(category === 'roofing_sheet' && {
        profile: profile.trim() || undefined,
        brand: brand.trim() || undefined,
        thickness: thickness.trim() || undefined,
        width: width.trim() || undefined,
        length: lengthSpec.trim() || undefined,
        coating_color: coatingColor.trim() || undefined,
      }),
      ...(category === 'tmt_bar' && {
        brand: brand.trim() || undefined,
        fe_grade: feGrade.trim() || undefined,
        diameter: diameter.trim() || undefined,
        length: lengthSpec.trim() || undefined,
        isi_certified: isiCertified || undefined,
      }),
      ...(category === 'other' && {
        sub_category: subCategory.trim() || undefined,
        brand: brand.trim() || undefined,
        size: size.trim() || undefined,
        material: material.trim() || undefined,
        grade: grade.trim() || undefined,
        technical_specs: technicalSpecs.trim() || undefined,
      }),
    };

    const payload: UpsertListingPayload = {
      category,
      item_name: itemName.trim(),
      in_stock: inStock,
      uom,
      quantity: quantity.trim(),
      rate: rate.trim(),
      notes: notes.trim(),
      ...(locationParts[0] ? { city: locationParts[0] } : {}),
      ...(locationParts[1] ? { state: locationParts[1] } : {}),
      ...(category === 'fastener'
        ? {
            thread,
            size: size.trim(),
            material: material.trim(),
            grade: grade.trim(),
            stamp: family,
            finish: finish.trim(),
            standard: standard.trim(),
          }
        : {}),
      product_details: productDetails,
      photo_paths: photoPaths,
    };

    setBusy(true);
    try {
      await partnerApi.upsertListing(editingItem?.id ?? null, businessId, payload);
      setSuccess(
        editingItem
          ? 'Product updated and live on FTI Partner Mart.'
          : 'Product published to FTI Partner Mart.',
      );
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="manage-listing-section"
      className="fti-card"
      style={{ maxWidth: 740, width: '100%', margin: '0 auto', padding: 0, overflow: 'hidden' }}
    >
      {/* Navy Sub-header */}
      <div
        style={{
          background: 'var(--fti-sidebar)',
          color: '#FFFFFF',
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={onCancelEdit}
            aria-label="Back to Inventory"
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              borderRadius: 8,
              width: 32,
              height: 32,
              display: 'grid',
              placeItems: 'center',
              color: '#FFFFFF',
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
              {editingItem ? `Edit Product: ${editingItem.material}` : 'Add Product to FTI Partner Mart'}
            </h2>
            <div style={{ fontSize: 11.5, color: '#CBD5E1', marginTop: 1 }}>
              Choose a category below (steel raw materials excluded)
            </div>
          </div>
        </div>
        {editingItem && (
          <button
            type="button"
            onClick={onCancelEdit}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.25)',
              color: '#FFFFFF',
              borderRadius: 8,
              padding: '4px 10px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <X size={13} /> Cancel
          </button>
        )}
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} style={{ padding: 20, display: 'grid', gap: 16 }}>
        {/* Category Selector */}
        <div style={{ display: 'grid', gap: 8 }}>
          <label className="fti-label" style={{ marginBottom: 0 }}>
            Product Category <span style={{ color: 'var(--fti-red)' }}>*</span>
          </label>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))',
              gap: 8,
            }}
          >
            {LISTING_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  style={{
                    border: `2px solid ${active ? 'var(--fti-blue)' : 'var(--fti-line)'}`,
                    background: active ? 'var(--fti-blue-light)' : '#FFFFFF',
                    borderRadius: 11,
                    padding: '10px 12px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      color: active ? 'var(--fti-blue)' : 'var(--fti-ink)',
                    }}
                  >
                    {cat.label}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--fti-muted)', marginTop: 2, lineHeight: 1.3 }}>
                    {cat.description}
                  </div>
                </button>
              );
            })}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11.5,
              color: 'var(--fti-muted)',
              background: '#F8FAFC',
              padding: '7px 10px',
              borderRadius: 8,
            }}
          >
            <Info size={13} color="#64748B" />
            <span>Steel raw materials (Round Bar, Bright Bar, Flat, Sheet, Square) are managed directly by FTI and are excluded from partner Mart listings.</span>
          </div>
        </div>

        {/* Quick Preset Search (Fasteners) */}
        {category === 'fastener' && (
          <div>
            <label className="fti-label">Quick Fastener Preset</label>
            <div style={{ position: 'relative' }}>
              <Search size={15} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
              <input
                className="fti-input fti-input-with-icon"
                placeholder="Search fastener preset (e.g. Hex Nut, Bolt, Screw...)"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
              />
            </div>
            {matchingPresets.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {matchingPresets.map((p) => (
                  <button
                    key={p.item_name}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="fti-btn fti-btn-secondary"
                    style={{ padding: '5px 10px', fontSize: 12 }}
                  >
                    {p.item_name} ({p.standard})
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Item Name + Stock Status */}
        <div className="fti-form-grid-2">
          <div>
            <label className="fti-label">
              Product / Item Name <span style={{ color: 'var(--fti-red)' }}>*</span>
            </label>
            <input
              className="fti-input"
              placeholder={
                category === 'fastener'
                  ? 'Hex Nut'
                  : category === 'tractor_part'
                    ? 'Clutch Plate Assembly'
                    : category === 'rotavator_part'
                      ? 'Boron Steel L-Blade'
                      : category === 'roofing_sheet'
                        ? 'Colour Coated Roofing Sheet'
                        : category === 'tmt_bar'
                          ? 'Primary TMT Bar 12mm'
                          : 'Industrial Ball Bearing'
              }
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="fti-label">Availability Status (Mart Priority)</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                onClick={() => setInStock(true)}
                className="fti-btn"
                style={{
                  padding: '9px 10px',
                  fontSize: 13,
                  background: inStock ? 'var(--fti-green-bg)' : '#F8FAFC',
                  color: inStock ? 'var(--fti-green)' : 'var(--fti-muted)',
                  borderColor: inStock ? 'rgba(21,128,61,0.35)' : 'var(--fti-line)',
                }}
              >
                In Stock
              </button>
              <button
                type="button"
                onClick={() => setInStock(false)}
                className="fti-btn"
                style={{
                  padding: '9px 10px',
                  fontSize: 13,
                  background: !inStock ? 'var(--fti-red-light)' : '#F8FAFC',
                  color: !inStock ? 'var(--fti-red)' : 'var(--fti-muted)',
                  borderColor: !inStock ? 'var(--fti-red-border)' : 'var(--fti-line)',
                }}
              >
                Out of Stock
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Category-Specific Specs */}
        {category === 'fastener' && (
          <div className="fti-form-grid-2">
            <div>
              <label className="fti-label">Product Family *</label>
              <select className="fti-input" value={family} onChange={(e) => setFamily(e.target.value)}>
                {PRODUCT_FAMILIES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fti-label">Material / Grade *</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px', gap: 6 }}>
                <input className="fti-input" placeholder="MS (IS 1367)" value={material} onChange={(e) => setMaterial(e.target.value)} required />
                <input className="fti-input" placeholder="8.8" value={grade} onChange={(e) => setGrade(e.target.value)} required />
              </div>
            </div>
            <div>
              <label className="fti-label">Size / Thread *</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 70px', gap: 6 }}>
                <input className="fti-input" placeholder="M12 (1.75)" value={size} onChange={(e) => setSize(e.target.value)} required />
                <select className="fti-input" value={thread} onChange={(e) => setThread(e.target.value as 'FT' | 'HT')}>
                  <option value="FT">FT</option>
                  <option value="HT">HT</option>
                </select>
              </div>
            </div>
            <div>
              <label className="fti-label">Finish / Coating *</label>
              <select className="fti-input" value={finish} onChange={(e) => setFinish(e.target.value)}>
                {FINISH_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fti-label">Standard *</label>
              <input className="fti-input" placeholder="IS 1364 / DIN 933" value={standard} onChange={(e) => setStandard(e.target.value)} required />
            </div>
          </div>
        )}

        {category === 'tractor_part' && (
          <div className="fti-form-grid-2">
            <div>
              <label className="fti-label">Sub-Category</label>
              <select className="fti-input" value={subCategory} onChange={(e) => setSubCategory(e.target.value)}>
                <option value="">Select sub-category</option>
                {TRACTOR_SUBCATEGORIES.map((sc) => (
                  <option key={sc} value={sc}>{sc}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fti-label">OEM / Aftermarket</label>
              <select className="fti-input" value={oemType} onChange={(e) => setOemType(e.target.value)}>
                <option value="OEM Grade">OEM Grade</option>
                <option value="Genuine OEM">Genuine OEM</option>
                <option value="Aftermarket">Aftermarket</option>
              </select>
            </div>
            <div>
              <label className="fti-label">Compatible Tractor Brand(s)</label>
              <input className="fti-input" placeholder="Mahindra, Swaraj, John Deere, Sonalika" value={compatibleBrands} onChange={(e) => setCompatibleBrands(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Compatible Model(s)</label>
              <input className="fti-input" placeholder="575 DI, 855 FE, 5310" value={compatibleModels} onChange={(e) => setCompatibleModels(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Make / Brand</label>
              <input className="fti-input" placeholder="e.g. Valeo, Bosch, Luk" value={brand} onChange={(e) => setBrand(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Part Number</label>
              <input className="fti-input" placeholder="e.g. 006002451B1" value={partNumber} onChange={(e) => setPartNumber(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Warranty</label>
              <input className="fti-input" placeholder="e.g. 6 Months / 1 Year" value={warranty} onChange={(e) => setWarranty(e.target.value)} />
            </div>
          </div>
        )}

        {category === 'rotavator_part' && (
          <div className="fti-form-grid-2">
            <div>
              <label className="fti-label">Sub-Category</label>
              <select className="fti-input" value={subCategory} onChange={(e) => setSubCategory(e.target.value)}>
                <option value="">Select sub-category</option>
                {ROTAVATOR_SUBCATEGORIES.map((sc) => (
                  <option key={sc} value={sc}>{sc}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fti-label">Compatible Rotavator Brand(s)</label>
              <input className="fti-input" placeholder="Shaktiman, Maschio, Fieldking, Garuda" value={compatibleBrands} onChange={(e) => setCompatibleBrands(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Size / Spec</label>
              <input className="fti-input" placeholder="e.g. 6 Feet / 42 Blades / 7mm" value={size} onChange={(e) => setSize(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Material</label>
              <input className="fti-input" placeholder="e.g. Boron Steel 28MnB5 / Forged Steel" value={material} onChange={(e) => setMaterial(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Brand / Make</label>
              <input className="fti-input" placeholder="e.g. Shaktiman Genuine" value={brand} onChange={(e) => setBrand(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Part Number</label>
              <input className="fti-input" placeholder="Optional SKU / Part Code" value={partNumber} onChange={(e) => setPartNumber(e.target.value)} />
            </div>
          </div>
        )}

        {category === 'roofing_sheet' && (
          <div className="fti-form-grid-2">
            <div>
              <label className="fti-label">Profile Type</label>
              <input className="fti-input" placeholder="Trapezoidal / Corrugated / Tile" value={profile} onChange={(e) => setProfile(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Brand</label>
              <input className="fti-input" placeholder="JSW Colouron+, Tata Bluescope, Essar" value={brand} onChange={(e) => setBrand(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Thickness (mm)</label>
              <input className="fti-input" placeholder="e.g. 0.45 mm / 0.50 mm" value={thickness} onChange={(e) => setThickness(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Width (mm / ft)</label>
              <input className="fti-input" placeholder="e.g. 1000 mm / 3.5 ft" value={width} onChange={(e) => setWidth(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Length (ft / m)</label>
              <input className="fti-input" placeholder="e.g. 12 ft / 16 ft / Custom" value={lengthSpec} onChange={(e) => setLengthSpec(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Coating / Color</label>
              <input className="fti-input" placeholder="e.g. Sky Blue / Brick Red / Bare Galvalume" value={coatingColor} onChange={(e) => setCoatingColor(e.target.value)} />
            </div>
          </div>
        )}

        {category === 'tmt_bar' && (
          <div className="fti-form-grid-2">
            <div>
              <label className="fti-label">Brand</label>
              <input className="fti-input" placeholder="Tata Tiscon, JSW Neosteel, Jindal, Kamdhenu" value={brand} onChange={(e) => setBrand(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Fe Grade</label>
              <select className="fti-input" value={feGrade} onChange={(e) => setFeGrade(e.target.value)}>
                <option value="Fe 500">Fe 500</option>
                <option value="Fe 500D">Fe 500D</option>
                <option value="Fe 550">Fe 550</option>
                <option value="Fe 550D">Fe 550D</option>
                <option value="Fe 600">Fe 600</option>
                <option value="CRS Fe 500D">CRS Fe 500D</option>
              </select>
            </div>
            <div>
              <label className="fti-label">Diameter (mm)</label>
              <input className="fti-input" placeholder="e.g. 8mm, 10mm, 12mm, 16mm, 20mm" value={diameter} onChange={(e) => setDiameter(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Bar Length (m)</label>
              <input className="fti-input" placeholder="e.g. 12 m Standard" value={lengthSpec} onChange={(e) => setLengthSpec(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">ISI Certified (IS 1786)</label>
              <select className="fti-input" value={isiCertified} onChange={(e) => setIsiCertified(e.target.value)}>
                <option value="Yes">Yes — ISI Certified</option>
                <option value="MTC Available">Yes — with MTC</option>
                <option value="Standard">Standard Commercial</option>
              </select>
            </div>
          </div>
        )}

        {category === 'other' && (
          <div className="fti-form-grid-2">
            <div>
              <label className="fti-label">Sub-Category</label>
              <input className="fti-input" placeholder="e.g. Bearings, Valves, Tools, Welding" value={subCategory} onChange={(e) => setSubCategory(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Brand / Make</label>
              <input className="fti-input" placeholder="e.g. SKF, NBC, Taparia" value={brand} onChange={(e) => setBrand(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Model / Size</label>
              <input className="fti-input" placeholder="e.g. 6205-2RS" value={size} onChange={(e) => setSize(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Material / Grade</label>
              <input className="fti-input" placeholder="e.g. Chrome Steel / Brass" value={material} onChange={(e) => setMaterial(e.target.value)} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="fti-label">Technical Specifications</label>
              <input className="fti-input" placeholder="Key dimensions, load rating, or compatibility details" value={technicalSpecs} onChange={(e) => setTechnicalSpecs(e.target.value)} />
            </div>
          </div>
        )}

        {/* Common Commercial Fields */}
        <div style={{ borderTop: '1px solid var(--fti-line)', paddingTop: 14, display: 'grid', gap: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--fti-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Stock &amp; Pricing
          </div>
          <div className="fti-form-grid-2">
            <div>
              <label className="fti-label">Unit *</label>
              <select className="fti-input" value={uom} onChange={(e) => setUom(e.target.value as ListingUom)}>
                {catMeta.allowedUoms.map((u) => (
                  <option key={u} value={u}>{UOM_LABELS[u]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fti-label">Available Quantity *</label>
              <input className="fti-input" type="number" min="0" step="any" placeholder="500" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
            </div>
            <div>
              <label className="fti-label">Selling Rate (₹ / {UOM_LABELS[uom]}) *</label>
              <input className="fti-input" type="number" min="0" step="any" placeholder="₹ 450" value={rate} onChange={(e) => setRate(e.target.value)} required />
            </div>
            <div>
              <label className="fti-label">MOQ (Minimum Order Qty)</label>
              <input className="fti-input" type="number" min="1" placeholder="10" value={moq} onChange={(e) => setMoq(e.target.value)} />
            </div>
            <div>
              <label className="fti-label">Dispatch Lead Time</label>
              <select className="fti-input" value={leadTime} onChange={(e) => setLeadTime(e.target.value)}>
                {LEAD_TIMES.map((lt) => (
                  <option key={lt} value={lt}>{lt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fti-label">Warehouse Location (City, State)</label>
              <input className="fti-input" placeholder="Ludhiana, Punjab" value={stockLocation} onChange={(e) => setStockLocation(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="fti-label">Additional Notes (Optional)</label>
            <textarea
              className="fti-input"
              rows={2}
              placeholder="Packaging details, bulk discount info, delivery terms..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <ListingPhotoUploader
            businessId={businessId}
            isPaidPartner={isPaidPartner}
            photoPaths={photoPaths}
            onChange={setPhotoPaths}
            onGoToUpgrade={onOpenUpgrade}
          />
        </div>

        {error && (
          <div
            style={{
              background: 'var(--fti-red-light)',
              border: '1px solid var(--fti-red-border)',
              color: 'var(--fti-red)',
              padding: '10px 12px',
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            style={{
              background: 'var(--fti-green-bg)',
              color: 'var(--fti-green)',
              padding: '10px 12px',
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {success}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button type="button" onClick={onCancelEdit} className="fti-btn fti-btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="fti-btn fti-btn-primary" style={{ padding: '11px 20px' }}>
            <Check size={16} />
            {busy ? 'Publishing...' : editingItem ? 'Save Changes' : 'Publish to FTI Partner Mart'}
          </button>
        </div>
      </form>
    </section>
  );
}
