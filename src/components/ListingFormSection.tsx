import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  FileText,
  ImagePlus,
  Search,
  X,
} from 'lucide-react';
import { partnerApi } from '../lib/api';
import type { FastenerDetails, PartnerListing } from '../lib/types';

interface ListingFormSectionProps {
  businessId: string;
  defaultLocation?: string;
  editingItem: PartnerListing | null;
  onCancelEdit: () => void;
  onSaved: () => void;
}

const PRODUCT_PRESETS: Array<{
  family: string;
  item_name: string;
  material: string;
  grade: string;
  size: string;
  finish: string;
  standard: string;
}> = [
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
const LEAD_TIMES = ['Same Day', '1 - 2 Days', '2 - 3 Days', '3 - 5 Days', '5 - 7 Days'];

export function ListingFormSection({
  businessId,
  defaultLocation = '',
  editingItem,
  onCancelEdit,
  onSaved,
}: ListingFormSectionProps) {
  const [productSearch, setProductSearch] = useState('');
  const [family, setFamily] = useState('Nuts');
  const [itemName, setItemName] = useState('');
  const [material, setMaterial] = useState('MS (IS 1367)');
  const [grade, setGrade] = useState('8.8');
  const [size, setSize] = useState('');
  const [thread, setThread] = useState<'FT' | 'HT'>('FT');
  const [finish, setFinish] = useState('Zinc Plated');
  const [standard, setStandard] = useState('IS 1364');
  const [uom, setUom] = useState<'piece' | 'kg' | 'tonne' | 'metre'>('piece');
  const [quantity, setQuantity] = useState('');
  const [reservedQty, setReservedQty] = useState('');
  const [moq, setMoq] = useState('100');
  const [rate, setRate] = useState('');
  const [leadTime, setLeadTime] = useState('2 - 3 Days');
  const [stockLocation, setStockLocation] = useState(defaultLocation);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const specInputRef = useRef<HTMLInputElement | null>(null);
  const [imageFileName, setImageFileName] = useState('');
  const [specFileName, setSpecFileName] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setError('');
    setSuccess('');
    if (!editingItem) {
      setFamily('Nuts');
      setItemName('');
      setMaterial('MS (IS 1367)');
      setGrade('8.8');
      setSize('');
      setThread('FT');
      setFinish('Zinc Plated');
      setStandard('IS 1364');
      setUom('piece');
      setQuantity('');
      setReservedQty('');
      setMoq('100');
      setRate('');
      setLeadTime('2 - 3 Days');
      setStockLocation(defaultLocation);
      return;
    }

    const fd = editingItem.fastener_details;
    setItemName(fd?.item_name ?? editingItem.material ?? '');
    setThread(fd?.thread === 'HT' ? 'HT' : 'FT');
    setSize(fd?.size ?? '');
    setMaterial(fd?.material ?? 'MS (IS 1367)');
    setGrade(fd?.grade ?? editingItem.grade ?? '');
    setFinish(fd?.finish ?? 'Zinc Plated');
    setStandard(fd?.standard ?? 'IS 1364');
    setUom(editingItem.uom ?? 'piece');
    setQuantity(editingItem.quantity ?? '');
    setRate(editingItem.asking_price ?? '');
    setStockLocation(
      [editingItem.city, editingItem.state].filter(Boolean).join(', ') || defaultLocation,
    );
  }, [editingItem, defaultLocation]);

  const matchingPresets = productSearch.trim()
    ? PRODUCT_PRESETS.filter(
        (p) =>
          p.item_name.toLowerCase().includes(productSearch.toLowerCase()) ||
          p.family.toLowerCase().includes(productSearch.toLowerCase()),
      )
    : [];

  function applyPreset(p: (typeof PRODUCT_PRESETS)[number]) {
    setFamily(p.family);
    setItemName(p.item_name);
    setMaterial(p.material);
    setGrade(p.grade);
    setSize(p.size);
    setFinish(p.finish);
    setStandard(p.standard);
    setProductSearch('');
  }

  async function submitListing(asDraft: boolean) {
    setError('');
    setSuccess('');

    if (!itemName.trim() || !size.trim() || !quantity.trim() || !rate.trim()) {
      setError('Please fill in Item Name, Size / Thread, Available Quantity, and Selling Rate.');
      return;
    }

    setBusy(true);
    try {
      const noteParts = [
        `Family: ${family}`,
        moq.trim() ? `MOQ: ${moq.trim()}` : '',
        reservedQty.trim() ? `Reserved: ${reservedQty.trim()}` : '',
        leadTime ? `Lead Time: ${leadTime}` : '',
        stockLocation.trim() ? `Location: ${stockLocation.trim()}` : '',
        asDraft ? '[Draft]' : '',
      ].filter(Boolean);

      const fields: FastenerDetails & { notes?: string } = {
        item_name: itemName.trim(),
        thread,
        size: size.trim(),
        material: material.trim(),
        grade: grade.trim(),
        stamp: family,
        finish: finish.trim(),
        standard: standard.trim(),
        uom,
        quantity: quantity.trim(),
        rate: rate.trim(),
        notes: noteParts.join(' | '),
      };

      await partnerApi.upsertListing(editingItem?.id ?? null, businessId, fields);
      setSuccess(
        asDraft
          ? 'Inventory saved as draft.'
          : editingItem
            ? 'Inventory updated and published.'
            : 'Stock published to FTI Partner Network.',
      );
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save inventory item.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="manage-listing-section"
      className="fti-card"
      style={{ maxWidth: 680, width: '100%', margin: '0 auto', padding: 0, overflow: 'hidden' }}
    >
      {/* Navy Sub-header */}
      <div
        style={{
          background: 'var(--fti-sidebar)',
          color: '#FFFFFF',
          padding: '14px 16px',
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
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
            {editingItem ? `Edit Inventory: ${editingItem.material}` : 'Add / Edit Inventory'}
          </h2>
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

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitListing(false);
        }}
        style={{ padding: 18, display: 'grid', gap: 14 }}
      >
        {/* Select Product Search */}
        <div>
          <label className="fti-label">Select Product</label>
          <div style={{ position: 'relative' }}>
            <Search size={15} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
            <input
              className="fti-input fti-input-with-icon"
              placeholder="Search fastener (e.g. Hex Nut, Screw...)"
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

        {/* 2-Column Spec Grid */}
        <div className="fti-form-grid-2">
          <div>
            <label className="fti-label">
              Product Family <span style={{ color: 'var(--fti-red)' }}>*</span>
            </label>
            <select
              className="fti-input"
              value={family}
              onChange={(e) => setFamily(e.target.value)}
            >
              {PRODUCT_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="fti-label">
              Item Name <span style={{ color: 'var(--fti-red)' }}>*</span>
            </label>
            <input
              className="fti-input"
              placeholder="Hex Nut"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="fti-label">
              Material / Grade <span style={{ color: 'var(--fti-red)' }}>*</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 78px', gap: 6 }}>
              <input
                className="fti-input"
                placeholder="MS (IS 1367)"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                required
              />
              <input
                className="fti-input"
                placeholder="8.8"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                title="Grade"
                required
              />
            </div>
          </div>

          <div>
            <label className="fti-label">
              Size / Thread <span style={{ color: 'var(--fti-red)' }}>*</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 68px', gap: 6 }}>
              <input
                className="fti-input"
                placeholder="M12 (1.75)"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                required
              />
              <select
                className="fti-input"
                value={thread}
                onChange={(e) => setThread(e.target.value as 'FT' | 'HT')}
                title="Thread Type"
              >
                <option value="FT">FT</option>
                <option value="HT">HT</option>
              </select>
            </div>
          </div>

          <div>
            <label className="fti-label">Finish / Coating</label>
            <select
              className="fti-input"
              value={finish}
              onChange={(e) => setFinish(e.target.value)}
            >
              {FINISH_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="fti-label">Standard</label>
            <input
              className="fti-input"
              placeholder="IS 1364"
              value={standard}
              onChange={(e) => setStandard(e.target.value)}
            />
          </div>

          <div>
            <label className="fti-label">
              Unit <span style={{ color: 'var(--fti-red)' }}>*</span>
            </label>
            <select
              className="fti-input"
              value={uom}
              onChange={(e) => setUom(e.target.value as 'piece' | 'kg' | 'tonne' | 'metre')}
            >
              <option value="piece">Piece</option>
              <option value="kg">Kg</option>
              <option value="tonne">Tonne</option>
              <option value="metre">Metre</option>
            </select>
          </div>

          <div>
            <label className="fti-label">
              Available Quantity <span style={{ color: 'var(--fti-red)' }}>*</span>
            </label>
            <input
              className="fti-input"
              type="number"
              min="0"
              step="any"
              placeholder="5000"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="fti-label">Reserved Qty</label>
            <input
              className="fti-input"
              type="number"
              min="0"
              placeholder="500"
              value={reservedQty}
              onChange={(e) => setReservedQty(e.target.value)}
            />
          </div>

          <div>
            <label className="fti-label">
              MOQ <span style={{ color: 'var(--fti-red)' }}>*</span>
            </label>
            <input
              className="fti-input"
              type="number"
              min="1"
              placeholder="1000"
              value={moq}
              onChange={(e) => setMoq(e.target.value)}
            />
          </div>

          <div>
            <label className="fti-label">
              Partner Selling Rate (₹/Unit) <span style={{ color: 'var(--fti-red)' }}>*</span>
            </label>
            <input
              className="fti-input"
              type="number"
              min="0"
              step="any"
              placeholder="₹ 2.40"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="fti-label">
              Dispatch Lead Time <span style={{ color: 'var(--fti-red)' }}>*</span>
            </label>
            <select
              className="fti-input"
              value={leadTime}
              onChange={(e) => setLeadTime(e.target.value)}
            >
              {LEAD_TIMES.map((lt) => (
                <option key={lt} value={lt}>
                  {lt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Stock Location */}
        <div>
          <label className="fti-label">Stock Location</label>
          <input
            className="fti-input"
            placeholder="Ludhiana Warehouse"
            value={stockLocation}
            onChange={(e) => setStockLocation(e.target.value)}
          />
        </div>

        {/* Product Image / Spec Sheet */}
        <div>
          <label className="fti-label">Product Image / Spec Sheet</label>
          <div className="fti-form-grid-2">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              style={{
                border: '1px dashed #CBD5E1',
                borderRadius: 10,
                padding: '14px 12px',
                background: '#F8FAFC',
                display: 'grid',
                placeItems: 'center',
                gap: 6,
                cursor: 'pointer',
                color: 'var(--fti-ink)',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <ImagePlus size={22} color="var(--fti-blue)" />
              <span>{imageFileName || 'Upload Image (JPG/PNG)'}</span>
            </button>

            <button
              type="button"
              onClick={() => specInputRef.current?.click()}
              style={{
                border: '1px dashed #CBD5E1',
                borderRadius: 10,
                padding: '14px 12px',
                background: '#F8FAFC',
                display: 'grid',
                placeItems: 'center',
                gap: 6,
                cursor: 'pointer',
                color: 'var(--fti-ink)',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <FileText size={22} color="var(--fti-red)" />
              <span>{specFileName || 'Upload Spec Sheet (PDF, max 5MB)'}</span>
            </button>
          </div>
          <input
            ref={imageInputRef}
            type="file"
            accept=".jpg,.jpeg,.png"
            onChange={(e) => setImageFileName(e.target.files?.[0]?.name ?? '')}
            style={{ display: 'none' }}
          />
          <input
            ref={specInputRef}
            type="file"
            accept=".pdf"
            onChange={(e) => setSpecFileName(e.target.files?.[0]?.name ?? '')}
            style={{ display: 'none' }}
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

        {/* Bottom Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
          <button
            type="button"
            disabled={busy}
            onClick={() => void submitListing(true)}
            className="fti-btn fti-btn-secondary"
            style={{ padding: '12px 14px' }}
          >
            Save as Draft
          </button>
          <button
            type="submit"
            disabled={busy}
            className="fti-btn fti-btn-primary"
            style={{ padding: '12px 14px' }}
          >
            <Check size={16} />
            {busy ? 'Saving...' : 'Publish Stock'}
          </button>
        </div>
      </form>
    </section>
  );
}
