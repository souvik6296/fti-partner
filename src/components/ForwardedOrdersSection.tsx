import { useState } from 'react';
import { Bell, CheckCircle2, Package, Send, Truck, XCircle } from 'lucide-react';
import { partnerApi } from '../lib/api';
import type { ForwardedOrder, ForwardedOrderStatus } from '../lib/types';

interface ForwardedOrdersSectionProps {
  orders: ForwardedOrder[];
  loading: boolean;
  onUpdated: () => void;
}

const STATUS_STYLE: Record<
  ForwardedOrderStatus,
  { label: string; badgeClass: string }
> = {
  sent: { label: 'New Order / Enquiry', badgeClass: 'fti-badge fti-badge-red' },
  viewed: { label: 'Viewed', badgeClass: 'fti-badge fti-badge-blue' },
  accepted: { label: 'Accepted', badgeClass: 'fti-badge fti-badge-green' },
  quoted: { label: 'Quoted', badgeClass: 'fti-badge fti-badge-blue' },
  dispatched: { label: 'Dispatched', badgeClass: 'fti-badge fti-badge-green' },
  declined: { label: 'Declined', badgeClass: 'fti-badge fti-badge-amber' },
};

export function ForwardedOrdersSection({
  orders,
  loading,
  onUpdated,
}: ForwardedOrdersSectionProps) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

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
        Loading forwarded orders and notifications...
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="fti-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={20} color="var(--fti-red)" />
            Forwarded Fastener Orders &amp; Notifications
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--fti-muted)' }}>
            Orders and quotations forwarded to your business by FTI Admin based on your available fastener inventory.
          </p>
        </div>
        <span className="fti-badge fti-badge-blue">{orders.length} Total</span>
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

      {orders.length === 0 ? (
        <div className="fti-card" style={{ textAlign: 'center', padding: 48 }}>
          <Package size={36} color="var(--fti-subtle)" style={{ marginBottom: 10 }} />
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>No forwarded orders yet</div>
          <div style={{ fontSize: 13.5, color: 'var(--fti-muted)' }}>
            Keep your fastener inventory up to date. When FTI Admin forwards a matching order or quotation, it will appear here immediately.
          </div>
        </div>
      ) : (
        orders.map((order) => {
          const snap = order.order_snapshot || {};
          const lines = Array.isArray(snap.lines) ? snap.lines : [];
          const pkg = snap.packaging;
          const st = STATUS_STYLE[order.status] ?? STATUS_STYLE.sent;
          const noteValue = notes[order.id] ?? order.partner_response_note ?? '';

          return (
            <div
              key={order.id}
              className="fti-card"
              style={{
                borderLeft: order.status === 'sent' ? '4px solid var(--fti-red)' : '4px solid var(--fti-blue)',
                display: 'grid',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--fti-ink)' }}>
                      {order.reference_code}
                    </span>
                    <span className={st.badgeClass}>{st.label}</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--fti-muted)', marginTop: 4 }}>
                    Received {new Date(order.created_at).toLocaleString('en-IN')}
                    {snap.customer?.city || snap.customer?.state
                      ? ` · Destination: ${[snap.customer.city, snap.customer.state].filter(Boolean).join(', ')}`
                      : ''}
                  </div>
                </div>
                {pkg?.grandTotalInr != null && pkg.grandTotalInr > 0 && (
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fti-muted)', textTransform: 'uppercase' }}>
                      Estimated Sheet Value
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--fti-blue)' }}>
                      ₹{Number(pkg.grandTotalInr).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                )}
              </div>

              {order.admin_note && (
                <div
                  style={{
                    background: 'var(--fti-bg-subtle)',
                    border: '1px solid var(--fti-blue-border)',
                    borderRadius: 9,
                    padding: '10px 12px',
                    fontSize: 13.5,
                  }}
                >
                  <strong style={{ color: 'var(--fti-blue)' }}>Admin Note:</strong> {order.admin_note}
                </div>
              )}

              {snap.requirement_summary && (
                <div style={{ fontSize: 13.5, color: 'var(--fti-ink)', background: 'var(--fti-bg)', padding: '10px 12px', borderRadius: 9 }}>
                  <strong>Requirement Summary:</strong> {snap.requirement_summary}
                </div>
              )}

              {lines.length > 0 && (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: 'var(--fti-bg)', textAlign: 'left', borderBottom: '1px solid var(--fti-line)' }}>
                        <th style={{ padding: '8px 10px' }}>Item</th>
                        <th style={{ padding: '8px 10px' }}>Standard</th>
                        <th style={{ padding: '8px 10px' }}>Size</th>
                        <th style={{ padding: '8px 10px' }}>Grade / Finish</th>
                        <th style={{ padding: '8px 10px' }}>Qty (Pcs)</th>
                        <th style={{ padding: '8px 10px' }}>Weight (Kg)</th>
                        <th style={{ padding: '8px 10px' }}>Boxes (Mini/Master)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((line, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--fti-line)' }}>
                          <td style={{ padding: '8px 10px', fontWeight: 600 }}>{line.itemName || 'Fastener'}</td>
                          <td style={{ padding: '8px 10px' }}>{line.standard || '—'}</td>
                          <td style={{ padding: '8px 10px' }}>{line.size || '—'}</td>
                          <td style={{ padding: '8px 10px' }}>
                            {[line.grade, line.finish].filter(Boolean).join(' · ') || '—'}
                          </td>
                          <td style={{ padding: '8px 10px', fontWeight: 600 }}>{line.quantityPcs ?? '—'}</td>
                          <td style={{ padding: '8px 10px' }}>{line.totalWeightKg ?? '—'}</td>
                          <td style={{ padding: '8px 10px' }}>
                            {line.miniBoxesNeeded ?? 0} / {line.masterBoxesNeeded ?? 0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {pkg && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12.5, color: 'var(--fti-muted)' }}>
                  {pkg.totalPieces != null && <span><strong>Total Pieces:</strong> {pkg.totalPieces}</span>}
                  {pkg.totalWeightKg != null && <span><strong>Total Weight:</strong> {pkg.totalWeightKg} kg</span>}
                  {pkg.totalMiniBoxes != null && <span><strong>Mini Boxes:</strong> {pkg.totalMiniBoxes}</span>}
                  {pkg.totalMasterBoxes != null && <span><strong>Master Boxes:</strong> {pkg.totalMasterBoxes}</span>}
                </div>
              )}

              <div style={{ borderTop: '1px solid var(--fti-line)', paddingTop: 12, display: 'grid', gap: 10 }}>
                <input
                  className="fti-input"
                  placeholder="Add your response note (dispatch timeline, quote confirmation, stock readiness)..."
                  value={noteValue}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [order.id]: e.target.value }))}
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void respond(order, 'accepted')}
                    className="fti-btn fti-btn-primary"
                  >
                    <CheckCircle2 size={15} />
                    Accept Order
                  </button>
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void respond(order, 'quoted')}
                    className="fti-btn fti-btn-secondary"
                  >
                    <Send size={15} />
                    Send Quote Note
                  </button>
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void respond(order, 'dispatched')}
                    className="fti-btn fti-btn-secondary"
                  >
                    <Truck size={15} />
                    Mark Dispatched
                  </button>
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void respond(order, 'declined')}
                    className="fti-btn fti-btn-secondary"
                    style={{ color: 'var(--fti-red)' }}
                  >
                    <XCircle size={15} />
                    Decline
                  </button>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
