import { useEffect, useState } from 'react';
import { PlusCircle, Save, X } from 'lucide-react';
import { partnerApi } from '../lib/api';
import type { FastenerDetails, PartnerListing } from '../lib/types';

interface ListingFormSectionProps {
  businessId: string;
  editingItem: PartnerListing | null;
  onCancelEdit: () => void;
  onSaved: () => void;
}

const EMPTY_FORM: FastenerDetails & { notes: string } = {
  item_name: '',
  thread: 'FT',
  size: '',
  material: 'Mild Steel / Carbon Steel',
  grade: '8.8',
  stamp: 'FTI / Standard',
  finish: 'Zinc Plated',
  standard: 'DIN 933 / IS 1364',
  uom: 'kg',
  quantity: '',
  rate: '',
  notes: '',
};

export function ListingFormSection({
  businessId,
  editingItem,
  onCancelEdit,
  onSaved,
}: ListingFormSectionProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setError('');
    setSuccess('');
    if (!editingItem) {
      setForm(EMPTY_FORM);
      return;
    }
    const fd = editingItem.fastener_details;
    setForm({
      item_name: fd?.item_name ?? editingItem.material ?? '',
      thread: fd?.thread === 'HT' ? 'HT' : 'FT',
      size: fd?.size ?? '',
      material: fd?.material ?? 'Mild Steel',
      grade: fd?.grade ?? editingItem.grade ?? '',
      stamp: fd?.stamp ?? 'Standard',
      finish: fd?.finish ?? '',
      standard: fd?.standard ?? '',
      uom: editingItem.uom ?? 'kg',
      quantity: editingItem.quantity ?? '',
      rate: editingItem.asking_price ?? '',
      notes: editingItem.notes ?? '',
    });
  }, [editingItem]);

  function update<K extends keyof typeof EMPTY_FORM>(
    key: K,
    value: (typeof EMPTY_FORM)[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      await partnerApi.upsertListing(editingItem?.id ?? null, businessId, form);
      setSuccess(
        editingItem
          ? 'Listing updated and synced with FTI Admin.'
          : 'New fastener listing added to your inventory.',
      );
      if (!editingItem) {
        setForm(EMPTY_FORM);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save listing.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="manage-listing-section" className="fti-card" style={{ borderTop: '4px solid var(--fti-blue)' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <PlusCircle size={20} color="var(--fti-blue)" />
            {editingItem ? `Edit Listing: ${editingItem.material}` : 'Add / Change Fastener Listing'}
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--fti-muted)' }}>
            {editingItem
              ? 'Update specifications, stock quantity, or rate. Changes appear immediately in the FTI Admin portal.'
              : 'Add a new fastener SKU to your active inventory so FTI Admin can forward matching orders to you.'}
          </p>
        </div>
        {editingItem && (
          <button type="button" onClick={onCancelEdit} className="fti-btn fti-btn-secondary">
            <X size={16} />
            Cancel Edit
          </button>
        )}
      </div>

      {error && (
        <div
          style={{
            background: 'var(--fti-red-light)',
            border: '1px solid var(--fti-red-border)',
            color: 'var(--fti-red)',
            padding: '10px 12px',
            borderRadius: 9,
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 14,
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          style={{
            background: 'var(--fti-green-bg)',
            border: '1px solid rgba(21,128,61,0.2)',
            color: 'var(--fti-green)',
            padding: '10px 12px',
            borderRadius: 9,
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 14,
          }}
        >
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div>
            <label className="fti-label">Fastener Name *</label>
            <input
              className="fti-input"
              required
              placeholder="e.g. Hex Head Bolt"
              value={form.item_name}
              onChange={(e) => update('item_name', e.target.value)}
            />
          </div>
          <div>
            <label className="fti-label">Thread Type *</label>
            <select
              className="fti-input"
              value={form.thread}
              onChange={(e) => update('thread', e.target.value as 'FT' | 'HT')}
            >
              <option value="FT">FT (Full Thread)</option>
              <option value="HT">HT (Half Thread)</option>
            </select>
          </div>
          <div>
            <label className="fti-label">Size / Dimension *</label>
            <input
              className="fti-input"
              required
              placeholder="e.g. M12 x 50 mm"
              value={form.size}
              onChange={(e) => update('size', e.target.value)}
            />
          </div>
          <div>
            <label className="fti-label">Material *</label>
            <input
              className="fti-input"
              required
              placeholder="e.g. Carbon Steel / SS 304"
              value={form.material}
              onChange={(e) => update('material', e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div>
            <label className="fti-label">Grade *</label>
            <input
              className="fti-input"
              required
              placeholder="e.g. 8.8 / 10.9 / A2-70"
              value={form.grade}
              onChange={(e) => update('grade', e.target.value)}
            />
          </div>
          <div>
            <label className="fti-label">Head Stamp / Brand *</label>
            <input
              className="fti-input"
              required
              placeholder="e.g. FTI / Unbrako / Standard"
              value={form.stamp}
              onChange={(e) => update('stamp', e.target.value)}
            />
          </div>
          <div>
            <label className="fti-label">Surface Finish *</label>
            <input
              className="fti-input"
              required
              placeholder="e.g. Zinc Plated / HDG / Black"
              value={form.finish}
              onChange={(e) => update('finish', e.target.value)}
            />
          </div>
          <div>
            <label className="fti-label">Standard *</label>
            <input
              className="fti-input"
              required
              placeholder="e.g. DIN 933 / IS 1364"
              value={form.standard}
              onChange={(e) => update('standard', e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          <div>
            <label className="fti-label">Available Quantity *</label>
            <input
              className="fti-input"
              type="number"
              step="0.001"
              min="0.001"
              required
              placeholder="e.g. 1500"
              value={form.quantity}
              onChange={(e) => update('quantity', e.target.value)}
            />
          </div>
          <div>
            <label className="fti-label">Unit (UOM) *</label>
            <select
              className="fti-input"
              value={form.uom}
              onChange={(e) =>
                update('uom', e.target.value as 'kg' | 'tonne' | 'piece' | 'metre')
              }
            >
              <option value="kg">kg</option>
              <option value="tonne">tonne</option>
              <option value="piece">piece</option>
              <option value="metre">metre</option>
            </select>
          </div>
          <div>
            <label className="fti-label">Rate (INR per unit) *</label>
            <input
              className="fti-input"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="e.g. 92.50"
              value={form.rate}
              onChange={(e) => update('rate', e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="fti-label">Additional Notes (Optional)</label>
          <input
            className="fti-input"
            placeholder="Packing details, minimum order quantity, test certificate availability..."
            value={form.notes}
            onChange={(e) => update('notes', e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          {editingItem && (
            <button type="button" onClick={onCancelEdit} className="fti-btn fti-btn-secondary">
              Cancel
            </button>
          )}
          <button type="submit" disabled={busy} className="fti-btn fti-btn-primary">
            <Save size={16} />
            {busy ? 'Saving...' : editingItem ? 'Update Listing' : 'Add Product Listing'}
          </button>
        </div>
      </form>
    </section>
  );
}
