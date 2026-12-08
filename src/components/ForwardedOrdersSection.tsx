import { useState } from 'react';
import {
  Check,
  ChevronRight,
  Package,
  Truck,
} from 'lucide-react';
import { partnerApi } from '../lib/api';
import type { ForwardedOrder, ForwardedOrderStatus } from '../lib/types';

interface ForwardedOrdersSectionProps {
  orders: ForwardedOrder[];
  loading: boolean;
  isVerified: boolean;
  onUpdated: () => void;
}

type OrderTab = 'new' | 'accepted' | 'completed';

const STATUS_BADGE: Record<
  ForwardedOrderStatus,
  { label: string; badgeClass: string }
> = {
  sent: { label: 'New', badgeClass: 'fti-badge fti-badge-orange' },
  viewed: { label: 'New', badgeClass: 'fti-badge fti-badge-orange' },
  accepted: { label: 'In Progress', badgeClass: 'fti-badge fti-badge-blue' },
  quoted: { label: 'Partial Accept', badgeClass: 'fti-badge fti-badge-blue' },
  dispatched: { label: 'Dispatched', badgeClass: 'fti-badge fti-badge-green' },
  declined: { label: 'Rejected', badgeClass: 'fti-badge fti-badge-red' },
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function ForwardedOrdersSection({
  orders,
  loading,
  isVerified,
  onUpdated,
}: ForwardedOrdersSectionProps) {
  const [tab, setTab] = useState<OrderTab>('new');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const newOrders = orders.filter((o) => o.status === 'sent' || o.status === 'viewed');
  const acceptedOrders = orders.filter((o) => o.status === 'accepted' || o.status === 'quoted');
  const completedOrders = orders.filter((o) => o.status === 'dispatched' || o.status === 'declined');

  const visibleOrders =
    tab === 'new' ? newOrders : tab === 'accepted' ? acceptedOrders : completedOrders;

  async function respond(
    order: ForwardedOrder,
    status: Exclude<ForwardedOrderStatus, 'sent'>,
  ) {
    setError('');
    setBusyId(order.id);
    try {
      const note = notes[order.id] ?? order.partner_response_note ?? '';
      await partnerApi.respondForwardedOrder(order.id, status, note);
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order status.');
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="fti-card" style={{ textAlign: 'center', padding: 36, color: 'var(--fti-muted)' }}>
        Loading order requests from FTI...
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {/* Header + Tabs */}
      <div className="fti-card" style={{ padding: '16px 16px 12px', display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--fti-ink)' }}>
              Order Requests from FTI
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--fti-muted)' }}>
              Accept, partially accept, or reject incoming fastener order requests.
            </p>
          </div>
          <span className="fti-badge fti-badge-blue">{orders.length} Total</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <button
            type="button"
            onClick={() => setTab('new')}
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              border: '1px solid',
              borderColor: tab === 'new' ? 'var(--fti-blue)' : 'var(--fti-line)',
              background: tab === 'new' ? 'var(--fti-blue)' : '#F8FAFC',
              color: tab === 'new' ? '#FFFFFF' : 'var(--fti-ink)',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            New ({newOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('accepted')}
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              border: '1px solid',
              borderColor: tab === 'accepted' ? 'var(--fti-blue)' : 'var(--fti-line)',
              background: tab === 'accepted' ? 'var(--fti-blue)' : '#F8FAFC',
              color: tab === 'accepted' ? '#FFFFFF' : 'var(--fti-ink)',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Accepted ({acceptedOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('completed')}
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              border: '1px solid',
              borderColor: tab === 'completed' ? 'var(--fti-blue)' : 'var(--fti-line)',
              background: tab === 'completed' ? 'var(--fti-blue)' : '#F8FAFC',
              color: tab === 'completed' ? '#FFFFFF' : 'var(--fti-ink)',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Completed ({completedOrders.length})
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            background: 'var(--fti-red-light)',
            border: '1px solid var(--fti-red-border)',
            color: 'var(--fti-red)',
            padding: '10px 14px',
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {visibleOrders.length === 0 ? (
        <div className="fti-card" style={{ textAlign: 'center', padding: 44 }}>
          <Package size={34} color="var(--fti-subtle)" style={{ marginBottom: 10 }} />
          <div style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 4 }}>
            No {tab} orders
          </div>
          <div style={{ fontSize: 13, color: 'var(--fti-muted)' }}>
            {tab === 'new'
              ? 'New fastener order requests from FTI will appear here.'
              : tab === 'accepted'
                ? 'Orders you accept or partially accept will show here.'
                : 'Dispatched and completed orders will appear here.'}
          </div>
        </div>
      ) : (
        visibleOrders.map((order) => {
          const snap = order.order_snapshot || {};
          const lines = Array.isArray(snap.lines) ? snap.lines : [];
          const primaryLine = lines[0];
          const pkg = snap.packaging;
          const st = STATUS_BADGE[order.status] ?? STATUS_BADGE.sent;
          const noteValue = notes[order.id] ?? order.partner_response_note ?? '';
          const isExpanded = expandedId === order.id;

          return (
            <div
              key={order.id}
              className="fti-card"
              style={{ display: 'grid', gap: 12, padding: 16 }}
            >
              {/* Top Row: Reference + Status */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--fti-ink)' }}>
                    #{order.reference_code}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--fti-muted)', marginTop: 2 }}>
                    Requested on: {formatDate(order.created_at)}
                  </div>
                </div>
                <span className={st.badgeClass}>{st.label}</span>
              </div>

              {/* Primary Item Row */}
              <div
                onClick={() => setExpandedId(isExpanded ? null : order.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '10px 12px',
                  background: '#F8FAFC',
                  borderRadius: 12,
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: '#E2E8F0',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Package size={18} color="var(--fti-sidebar)" />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fti-ink)' }}>
                      {primaryLine?.itemName || snap.requirement_summary || 'Fastener Order Request'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--fti-muted)', marginTop: 2 }}>
                      {[primaryLine?.size, primaryLine?.standard, primaryLine?.grade]
                        .filter(Boolean)
                        .join(' · ') || 'Tap to view details'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fti-ink)' }}>
                      {primaryLine?.quantityPcs
                        ? `Qty: ${primaryLine.quantityPcs.toLocaleString('en-IN')} Pcs`
                        : pkg?.totalPieces
                          ? `Qty: ${pkg.totalPieces.toLocaleString('en-IN')} Pcs`
                          : `${lines.length} line(s)`}
                    </div>
                    {pkg?.grandTotalInr != null && (
                      <div style={{ fontSize: 11.5, color: 'var(--fti-muted)' }}>
                        Est. ₹{pkg.grandTotalInr.toLocaleString('en-IN')}
                      </div>
                    )}
                  </div>
                  <ChevronRight
                    size={16}
                    color="var(--fti-muted)"
                    style={{
                      transform: isExpanded ? 'rotate(90deg)' : 'none',
                      transition: 'transform 0.15s ease',
                    }}
                  />
                </div>
              </div>

              {/* Expanded Details & Response Note */}
              {isExpanded && (
                <div
                  style={{
                    background: '#F8FAFC',
                    borderRadius: 10,
                    padding: 12,
                    display: 'grid',
                    gap: 8,
                    fontSize: 12.5,
                  }}
                >
                  {lines.length > 0 && (
                    <div style={{ display: 'grid', gap: 6 }}>
                      {lines.map((line, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: 8,
                            borderBottom: idx < lines.length - 1 ? '1px solid var(--fti-line)' : 'none',
                            paddingBottom: idx < lines.length - 1 ? 6 : 0,
                          }}
                        >
                          <span>
                            <strong>{line.itemName || 'Item'}</strong>{' '}
                            {[line.size, line.grade, line.finish].filter(Boolean).join(' · ')}
                          </span>
                          <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                            {line.quantityPcs ? `${line.quantityPcs.toLocaleString('en-IN')} Pcs` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {order.admin_note && (
                    <div style={{ color: 'var(--fti-ink)' }}>
                      <strong>FTI Note:</strong> {order.admin_note}
                    </div>
                  )}

                  {isVerified && (order.status === 'sent' || order.status === 'viewed' || order.status === 'accepted' || order.status === 'quoted') && (
                    <input
                      className="fti-input"
                      style={{ fontSize: 12.5, padding: '8px 10px' }}
                      placeholder="Add response note, dispatch timeline, or partial qty..."
                      value={noteValue}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                    />
                  )}
                </div>
              )}

              {/* Action Buttons */}
              {isVerified && (order.status === 'sent' || order.status === 'viewed') && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void respond(order, 'accepted')}
                    className="fti-btn"
                    style={{
                      background: 'var(--fti-green)',
                      color: '#FFFFFF',
                      padding: '8px 10px',
                      fontSize: 12.5,
                    }}
                  >
                    <Check size={14} />
                    Accept
                  </button>
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void respond(order, 'quoted')}
                    className="fti-btn fti-btn-secondary"
                    style={{ padding: '8px 8px', fontSize: 12.5 }}
                  >
                    Partial Accept
                  </button>
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void respond(order, 'declined')}
                    className="fti-btn fti-btn-secondary"
                    style={{
                      padding: '8px 10px',
                      fontSize: 12.5,
                      color: 'var(--fti-red)',
                      borderColor: 'var(--fti-red-border)',
                    }}
                  >
                    Reject
                  </button>
                </div>
              )}

              {isVerified && (order.status === 'accepted' || order.status === 'quoted') && (
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void respond(order, 'dispatched')}
                    className="fti-btn fti-btn-primary"
                    style={{ padding: '8px 14px', fontSize: 12.5 }}
                  >
                    <Truck size={14} />
                    Mark Dispatched
                  </button>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
