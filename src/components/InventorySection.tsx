import { useState } from 'react';
import {
  AlertTriangle,
  Box,
  Clock,
  Edit3,
  FileSpreadsheet,
  LayoutGrid,
  Layers,
  List,
  MoreVertical,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { PartnerListing } from '../lib/types';
import { BulkExcelUploadSection } from './BulkExcelUploadSection';

type InventoryFilter = 'all' | 'in_stock' | 'low_stock';
type ViewMode = 'grid' | 'list';

interface InventorySectionProps {
  businessId: string;
  listings: PartnerListing[];
  loading: boolean;
  isVerified: boolean;
  initialFilter?: InventoryFilter;
  initialShowBulk?: boolean;
  onAddNew: () => void;
  onEditItem: (item: PartnerListing) => void;
  onWithdrawItem: (item: PartnerListing) => Promise<void>;
  onBulkUploaded: () => void;
}

const LOW_STOCK_THRESHOLD = 1000;

function getStockPercent(qty: number): number {
  if (qty <= 0) return 0;
  // Scale bar cleanly against a 5,000 unit healthy benchmark
  return Math.min(100, Math.max(8, Math.round((qty / 5000) * 100)));
}

export function InventorySection({
  businessId,
  listings,
  loading,
  isVerified,
  initialFilter = 'all',
  initialShowBulk = false,
  onAddNew,
  onEditItem,
  onWithdrawItem,
  onBulkUploaded,
}: InventorySectionProps) {
  const [filter, setFilter] = useState<InventoryFilter>(initialFilter);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [search, setSearch] = useState('');
  const [showBulk, setShowBulk] = useState(initialShowBulk);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<PartnerListing | null>(null);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const inStockCount = listings.filter((l) => Number(l.quantity) >= LOW_STOCK_THRESHOLD).length;
  const lowStockCount = listings.filter((l) => Number(l.quantity) < LOW_STOCK_THRESHOLD).length;
  const totalUnits = listings.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);

  const filtered = listings
    .filter((item) => {
      if (filter === 'in_stock') return Number(item.quantity) >= LOW_STOCK_THRESHOLD;
      if (filter === 'low_stock') return Number(item.quantity) < LOW_STOCK_THRESHOLD;
      return true;
    })
    .filter((item) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return [
        item.material,
        item.grade,
        item.specification,
        item.fastener_details?.item_name,
        item.fastener_details?.standard,
        item.fastener_details?.finish,
        item.fastener_details?.size,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

  async function handleRemove(item: PartnerListing) {
    setActionError('');
    setBusyId(item.id);
    setOpenMenuId(null);
    try {
      await onWithdrawItem(item);
      if (selectedItem?.id === item.id) {
        setSelectedItem(null);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to remove listing.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Top Header Card */}
      <section
        className="fti-card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: 'var(--fti-ink)' }}>
            Fastener Inventory
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--fti-muted)' }}>
            Live SKU catalog, stock health &amp; partner pricing
          </p>
        </div>

        {isVerified && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowBulk((v) => !v)}
              className="fti-btn fti-btn-secondary"
              style={{ padding: '9px 13px', fontSize: 13 }}
            >
              <FileSpreadsheet size={15} />
              {showBulk ? 'Close Bulk Import' : 'Bulk Import'}
            </button>
            <button
              type="button"
              onClick={onAddNew}
              className="fti-btn fti-btn-primary"
              style={{ padding: '9px 15px', fontSize: 13 }}
            >
              <Plus size={15} />
              Add Fastener
            </button>
          </div>
        )}
      </section>

      {!isVerified && (
        <section
          className="fti-card"
          style={{
            background: 'var(--fti-amber-bg)',
            borderColor: 'rgba(180, 83, 9, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '14px 16px',
          }}
        >
          <Clock size={18} color="var(--fti-amber)" style={{ flexShrink: 0 }} />
          <div style={{ fontSize: 13, color: '#78350F', lineHeight: 1.45 }}>
            Your partner verification is <strong>Under Process</strong>. Options to add, edit, or bulk-upload inventory will open up once your account is verified.
          </div>
        </section>
      )}

      {/* 3-Card Summary Strip */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 12,
        }}
      >
        <div className="fti-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'var(--fti-blue-light)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <Box size={18} color="var(--fti-blue)" />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--fti-muted)' }}>Total SKUs</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--fti-ink)' }}>{listings.length}</div>
          </div>
        </div>

        <div className="fti-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'var(--fti-green-bg)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <Layers size={18} color="var(--fti-green)" />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--fti-muted)' }}>Total Stock Units</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--fti-ink)' }}>
              {totalUnits.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        <div className="fti-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'var(--fti-orange-bg)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <AlertTriangle size={18} color="var(--fti-orange)" />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--fti-muted)' }}>Low Stock SKUs</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: lowStockCount > 0 ? 'var(--fti-orange)' : 'var(--fti-ink)' }}>
              {lowStockCount}
            </div>
          </div>
        </div>
      </section>

      {/* Bulk Excel Import Panel (Only when Verified & toggled) */}
      {isVerified && showBulk && (
        <BulkExcelUploadSection
          businessId={businessId}
          onUploaded={() => {
            onBulkUploaded();
          }}
        />
      )}

      {/* Filter, Search & View Toggle Toolbar */}
      <section
        className="fti-card"
        style={{
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            background: '#EEF2F7',
            borderRadius: 10,
            padding: 3,
            gap: 3,
          }}
        >
          {(
            [
              { id: 'all', label: `All (${listings.length})` },
              { id: 'in_stock', label: `In Stock (${inStockCount})` },
              { id: 'low_stock', label: `Low Stock (${lowStockCount})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                style={{
                  border: 'none',
                  borderRadius: 8,
                  padding: '6px 12px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: active ? '#FFFFFF' : 'transparent',
                  color: active ? 'var(--fti-blue)' : 'var(--fti-muted)',
                  boxShadow: active ? '0 1px 3px rgba(15, 35, 66, 0.08)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 240px', justifyContent: 'flex-end' }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 280 }}>
            <Search size={15} color="#64748B" style={{ position: 'absolute', left: 11, top: 10 }} />
            <input
              className="fti-input"
              style={{ paddingLeft: 34, paddingRight: search ? 30 : 12, paddingTop: 7, paddingBottom: 7, fontSize: 13 }}
              placeholder="Search SKU, size, grade..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                style={{
                  position: 'absolute',
                  right: 8,
                  top: 8,
                  background: 'transparent',
                  border: 'none',
                  padding: 2,
                  cursor: 'pointer',
                  color: 'var(--fti-muted)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Grid / List Toggle */}
          <div
            style={{
              display: 'inline-flex',
              background: '#EEF2F7',
              borderRadius: 9,
              padding: 3,
              gap: 2,
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Card grid view"
              style={{
                border: 'none',
                borderRadius: 7,
                width: 30,
                height: 28,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                background: viewMode === 'grid' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'grid' ? 'var(--fti-blue)' : 'var(--fti-muted)',
                boxShadow: viewMode === 'grid' ? '0 1px 2px rgba(15, 35, 66, 0.08)' : 'none',
              }}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Compact list view"
              style={{
                border: 'none',
                borderRadius: 7,
                width: 30,
                height: 28,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                background: viewMode === 'list' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'list' ? 'var(--fti-blue)' : 'var(--fti-muted)',
                boxShadow: viewMode === 'list' ? '0 1px 2px rgba(15, 35, 66, 0.08)' : 'none',
              }}
            >
              <List size={15} />
            </button>
          </div>
        </div>
      </section>

      {actionError && (
        <div
          style={{
            background: 'var(--fti-red-light)',
            color: 'var(--fti-red)',
            padding: '10px 14px',
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {actionError}
        </div>
      )}

      {/* Catalog Content */}
      {loading ? (
        <div className="fti-card" style={{ padding: 40, textAlign: 'center', color: 'var(--fti-muted)', fontSize: 13.5 }}>
          Loading your fastener inventory...
        </div>
      ) : filtered.length === 0 ? (
        <div className="fti-card" style={{ padding: '48px 20px', textAlign: 'center' }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: '#F1F5F9',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto 12px',
            }}
          >
            <Package size={22} color="var(--fti-subtle)" />
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--fti-ink)', marginBottom: 4 }}>
            No fastener items found
          </div>
          <div style={{ fontSize: 13, color: 'var(--fti-muted)', maxWidth: 340, margin: '0 auto' }}>
            {search
              ? 'Try clearing your search or switching filter tabs.'
              : isVerified
                ? 'Click "Add Fastener" above to publish your first SKU.'
                : 'Inventory items will appear here once your account is verified.'}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* Modern SKU Card Grid */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: 14,
          }}
        >
          {filtered.map((item) => {
            const qtyNum = Number(item.quantity) || 0;
            const isLow = qtyNum < LOW_STOCK_THRESHOLD;
            const fd = item.fastener_details;
            const stockPct = getStockPercent(qtyNum);

            return (
              <div
                key={item.id}
                onClick={() => {
                  setOpenMenuId(null);
                  setSelectedItem(item);
                }}
                className="fti-card"
                style={{
                  padding: 0,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--fti-blue-border)';
                  e.currentTarget.style.boxShadow = '0 8px 20px rgba(11, 34, 65, 0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--fti-line)';
                  e.currentTarget.style.boxShadow = '0 2px 10px rgba(11, 34, 65, 0.04)';
                }}
              >
                <div style={{ padding: '16px 16px 12px', display: 'grid', gap: 10 }}>
                  {/* Card Top: Family/Thread Tag + Status + Kebab */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        color: 'var(--fti-blue)',
                        background: 'var(--fti-blue-light)',
                        padding: '3px 8px',
                        borderRadius: 6,
                      }}
                    >
                      {fd?.stamp || 'FASTENER'} {fd?.thread ? `· ${fd.thread}` : ''}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span className={isLow ? 'fti-badge fti-badge-orange' : 'fti-badge fti-badge-green'} style={{ fontSize: 11, padding: '3px 8px' }}>
                        {isLow ? 'Low Stock' : 'In Stock'}
                      </span>

                      {isVerified && (
                        <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            aria-label="Item actions"
                            disabled={busyId === item.id}
                            onClick={() => setOpenMenuId((cur) => (cur === item.id ? null : item.id))}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              borderRadius: 6,
                              width: 26,
                              height: 26,
                              display: 'grid',
                              placeItems: 'center',
                              cursor: 'pointer',
                              color: 'var(--fti-muted)',
                            }}
                          >
                            <MoreVertical size={15} />
                          </button>

                          {openMenuId === item.id && (
                            <div
                              style={{
                                position: 'absolute',
                                right: 0,
                                top: 30,
                                zIndex: 25,
                                background: '#FFFFFF',
                                border: '1px solid var(--fti-line)',
                                borderRadius: 10,
                                boxShadow: '0 8px 24px rgba(15, 35, 66, 0.14)',
                                minWidth: 136,
                                padding: 4,
                                display: 'grid',
                                gap: 2,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onEditItem(item);
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  padding: '8px 10px',
                                  border: 'none',
                                  borderRadius: 7,
                                  background: 'transparent',
                                  color: 'var(--fti-ink)',
                                  fontSize: 12.5,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                }}
                              >
                                <Edit3 size={13} color="var(--fti-blue)" />
                                Edit Stock
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleRemove(item)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  padding: '8px 10px',
                                  border: 'none',
                                  borderRadius: 7,
                                  background: 'transparent',
                                  color: 'var(--fti-red)',
                                  fontSize: 12.5,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                }}
                              >
                                <Trash2 size={13} />
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Product Name & Size */}
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--fti-ink)' }}>
                      {fd?.item_name || item.material}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--fti-muted)', marginTop: 2 }}>
                      {[fd?.size || item.specification, fd?.standard].filter(Boolean).join(' · ') || 'Standard Spec'}
                    </div>
                  </div>

                  {/* Spec Chips */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {item.grade && (
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: '#475569',
                          background: '#F1F5F9',
                          padding: '3px 8px',
                          borderRadius: 6,
                        }}
                      >
                        Grade {item.grade}
                      </span>
                    )}
                    {fd?.finish && (
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: '#475569',
                          background: '#F1F5F9',
                          padding: '3px 8px',
                          borderRadius: 6,
                        }}
                      >
                        {fd.finish}
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Bottom Metrics Footer */}
                <div
                  style={{
                    background: '#F8FAFC',
                    borderTop: '1px solid #F1F5F9',
                    padding: '12px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--fti-muted)', fontWeight: 600 }}>
                      Available Stock
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--fti-ink)', marginTop: 1 }}>
                      {qtyNum.toLocaleString('en-IN')} {item.uom}
                    </div>
                    <div
                      style={{
                        height: 4,
                        width: '100%',
                        maxWidth: 110,
                        background: '#E2E8F0',
                        borderRadius: 999,
                        overflow: 'hidden',
                        marginTop: 5,
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${stockPct}%`,
                          background: isLow ? '#F97316' : '#16A34A',
                          borderRadius: 999,
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 11, color: 'var(--fti-muted)', fontWeight: 600 }}>
                      Selling Rate
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--fti-blue)', marginTop: 1 }}>
                      ₹{item.asking_price}
                      <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--fti-muted)' }}>
                        /{item.price_unit || item.uom}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Compact List View */
        <section className="fti-card" style={{ padding: 0, overflow: 'hidden' }}>
          {filtered.map((item, idx) => {
            const qtyNum = Number(item.quantity) || 0;
            const isLow = qtyNum < LOW_STOCK_THRESHOLD;
            const fd = item.fastener_details;

            return (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '13px 16px',
                  borderBottom: idx < filtered.length - 1 ? '1px solid #F1F5F9' : 'none',
                  cursor: 'pointer',
                  background: '#FFFFFF',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: isLow ? 'var(--fti-orange-bg)' : 'var(--fti-blue-light)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Box size={16} color={isLow ? 'var(--fti-orange)' : 'var(--fti-blue)'} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fti-ink)' }}>
                      {fd?.item_name || item.material}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--fti-muted)' }}>
                      {[fd?.size || item.specification, fd?.standard, item.grade ? `Gr ${item.grade}` : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--fti-ink)' }}>
                      {qtyNum.toLocaleString('en-IN')} {item.uom}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--fti-blue)', fontWeight: 700 }}>
                      ₹{item.asking_price}/{item.price_unit || item.uom}
                    </div>
                  </div>
                  <span className={isLow ? 'fti-badge fti-badge-orange' : 'fti-badge fti-badge-green'}>
                    {isLow ? 'Low Stock' : 'In Stock'}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Read-Only Item Specification Modal */}
      {selectedItem && (
        <div
          onClick={() => setSelectedItem(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 34, 65, 0.45)',
            zIndex: 50,
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fti-card"
            style={{
              width: '100%',
              maxWidth: 460,
              padding: 0,
              overflow: 'hidden',
              boxShadow: '0 20px 50px rgba(11, 34, 65, 0.25)',
            }}
          >
            <div
              style={{
                background: 'var(--fti-sidebar)',
                color: '#FFFFFF',
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 16, fontWeight: 800 }}>
                  {selectedItem.fastener_details?.item_name || selectedItem.material}
                </div>
                <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 2 }}>
                  {selectedItem.fastener_details?.standard || selectedItem.specification}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close"
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  border: 'none',
                  borderRadius: 8,
                  width: 30,
                  height: 30,
                  display: 'grid',
                  placeItems: 'center',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'grid', gap: 8, fontSize: 13 }}>
              {[
                ['Material', selectedItem.fastener_details?.material || selectedItem.material],
                ['Grade', selectedItem.grade],
                ['Size & Thread', `${selectedItem.fastener_details?.size || selectedItem.specification} (${selectedItem.fastener_details?.thread || 'FT'})`],
                ['Finish / Coating', selectedItem.fastener_details?.finish || 'Standard'],
                ['Available Quantity', `${Number(selectedItem.quantity).toLocaleString('en-IN')} ${selectedItem.uom}`],
                ['Selling Rate', `₹${selectedItem.asking_price} / ${selectedItem.price_unit || selectedItem.uom}`],
                ['Location', [selectedItem.city, selectedItem.state].filter(Boolean).join(', ') || 'Partner Warehouse'],
              ].map(([k, v]) => (
                <div
                  key={k}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '7px 0',
                    borderBottom: '1px solid #F1F5F9',
                  }}
                >
                  <span style={{ color: 'var(--fti-muted)', fontWeight: 500 }}>{k}</span>
                  <span style={{ color: 'var(--fti-ink)', fontWeight: 700, textAlign: 'right' }}>{v}</span>
                </div>
              ))}

              {selectedItem.notes && (
                <div style={{ background: '#F8FAFC', borderRadius: 10, padding: '10px 12px', marginTop: 4 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--fti-muted)', marginBottom: 3 }}>
                    Notes
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--fti-ink)' }}>{selectedItem.notes}</div>
                </div>
              )}

              {isVerified && (
                <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                  <button
                    type="button"
                    onClick={() => void handleRemove(selectedItem)}
                    className="fti-btn fti-btn-secondary"
                    style={{ flex: 1, color: 'var(--fti-red)', borderColor: 'var(--fti-red-border)' }}
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const item = selectedItem;
                      setSelectedItem(null);
                      onEditItem(item);
                    }}
                    className="fti-btn fti-btn-primary"
                    style={{ flex: 1 }}
                  >
                    <Edit3 size={14} />
                    Edit Stock
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
