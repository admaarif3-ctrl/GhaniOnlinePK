import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Eye,
  Printer,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Order, OrderStatus } from '../../types';

const ORDER_STATUSES: OrderStatus[] = [
  'New Order',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function csvEscape(val: unknown): string {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export function AdminOrdersSection({
  onRequestConfirm,
}: {
  onRequestConfirm: (title: string, message: string, onConfirm: () => Promise<void>) => void;
}) {
  const {
    orders,
    isSuperAdmin,
    updateOrderStatus,
    editOrderDetails,
    deleteOrder,
    settings,
    formatPrice,
    notify,
  } = useStore();

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [inspectOrder, setInspectOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  // Edit Order Form State
  const [eName, setEName] = useState('');
  const [ePhone, setEPhone] = useState('');
  const [eEmail, setEEmail] = useState('');
  const [eCountry, setECountry] = useState('');
  const [eCity, setECity] = useState('');
  const [eAddress, setEAddress] = useState('');
  const [eNotes, setENotes] = useState('');
  const [eDelivery, setEDelivery] = useState('0');
  const [eDiscount, setEDiscount] = useState('0');
  const [eStatus, setEStatus] = useState<OrderStatus>('New Order');
  const [savingOrder, setSavingOrder] = useState(false);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) return false;
      if (q) {
        const hay = `${o.orderNumber} ${o.customerName} ${o.customerPhone} ${o.customerEmail} ${o.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const openEditOrderModal = (order: Order) => {
    setEditingOrder(order);
    setEName(order.customerName);
    setEPhone(order.customerPhone);
    setEEmail(order.customerEmail);
    setECountry(order.country);
    setECity(order.city);
    setEAddress(order.address);
    setENotes(order.orderNotes || '');
    setEDelivery(String(order.deliveryCharge || 0));
    setEDiscount(String(order.discountAmount || 0));
    setEStatus(order.status);
  };

  const handleSaveOrderEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    setSavingOrder(true);
    await editOrderDetails(editingOrder.id, {
      customerName: eName,
      customerPhone: ePhone,
      customerEmail: eEmail,
      country: eCountry,
      city: eCity,
      address: eAddress,
      orderNotes: eNotes,
      deliveryCharge: Number(eDelivery) || 0,
      discountAmount: Number(eDiscount) || 0,
      status: eStatus,
    });
    setSavingOrder(false);
    setEditingOrder(null);
  };

  const exportOrdersCsv = () => {
    const headers = [
      'Order Number',
      'Status',
      'Customer Name',
      'Phone',
      'Email',
      'Country',
      'City',
      'Address',
      'Payment Method',
      'Items',
      'Subtotal',
      'Discount',
      'Coupon',
      'Delivery Fee',
      'Total Payable',
      'Notes',
    ];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      o.status,
      o.customerName,
      o.customerPhone,
      o.customerEmail,
      o.country,
      o.city,
      o.address,
      o.paymentMethod,
      o.items.map((i) => `${i.name} (${i.color}/${i.storage}) x${i.quantity}`).join(' | '),
      o.subtotal,
      o.discountAmount,
      o.couponCode,
      o.deliveryCharge,
      o.totalAmount,
      o.orderNotes,
    ]);
    const csv = [headers.map(csvEscape).join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join(
      '\n'
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ghani-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredOrders.length} orders to Excel CSV.`, 'success');
  };

  const handlePrintInvoice = (order: Order) => {
    setInspectOrder(order);
    window.setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
            placeholder="Search order #, customer, phone, or city..."
            className="w-full sm:w-72 px-4 py-2.5 rounded-lg bg-white border border-[#E7E5DF] text-sm"
          />
          <select
            value={orderStatusFilter}
            onChange={(e) => setOrderStatusFilter(e.target.value)}
            className="px-4 py-2.5 rounded-lg bg-white border border-[#E7E5DF] text-sm cursor-pointer"
          >
            <option value="All">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={exportOrdersCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#111113] text-white text-xs font-semibold hover:bg-[#27272A] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#DFBE6F]" />
          Export to Excel (CSV)
        </button>
      </div>

      <div className="bg-white border border-[#E7E5DF] rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FAFAFA] border-b border-[#E7E5DF] text-xs uppercase text-[#71717A]">
            <tr>
              <th className="py-3.5 px-4">Order #</th>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Destination</th>
              <th className="py-3.5 px-4">Payment</th>
              <th className="py-3.5 px-4">Total</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F3EF]">
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#71717A]">
                  No orders match the current filter.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-[#FAFAFA]">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#111113] whitespace-nowrap">
                    {order.orderNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-[#111113]">{order.customerName}</p>
                    <p className="text-xs text-[#71717A]">{order.customerPhone}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#52525B]">
                    {order.city}, {order.country}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#52525B]">{order.paymentMethod}</td>
                  <td className="py-3.5 px-4 font-semibold tabular-nums whitespace-nowrap">
                    {formatPrice(order.totalAmount)}
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      aria-label={`Change status for ${order.orderNumber}`}
                      value={order.status}
                      onChange={(e) =>
                        void updateOrderStatus(order.id, e.target.value as OrderStatus)
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-[#E7E5DF] bg-white text-xs font-medium cursor-pointer"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      {order.status === 'New Order' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void updateOrderStatus(order.id, 'Confirmed')}
                            title="Confirm Order"
                            className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onRequestConfirm(
                                'Reject & Cancel Order',
                                `Cancel order ${order.orderNumber} for ${order.customerName}?`,
                                () => updateOrderStatus(order.id, 'Cancelled')
                              )
                            }
                            title="Reject / Cancel Order"
                            className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-50 cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setInspectOrder(order)}
                        title="View Invoice"
                        className="p-1.5 rounded-lg text-[#111113] hover:bg-[#F4F3EF] cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintInvoice(order)}
                        title="Print Invoice"
                        className="p-1.5 rounded-lg text-[#9E7D38] hover:bg-[#F4F3EF] cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditOrderModal(order)}
                        title="Edit Order Details"
                        className="p-1.5 rounded-lg text-[#111113] hover:bg-[#F4F3EF] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            onRequestConfirm(
                              'Delete Order Permanently',
                              `Permanently delete ${order.orderNumber}? This action cannot be undone.`,
                              () => deleteOrder(order.id)
                            )
                          }
                          title="Delete Order"
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Printable Invoice & Inspection Modal */}
      {inspectOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInspectOrder(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E7E5DF] max-w-2xl w-full p-6 sm:p-8 max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-4 border-b border-[#E7E5DF] mb-5">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#9E7D38] font-semibold">
                  {settings.storeName || 'Ghani Online Shop'} · Official Invoice
                </p>
                <h3 className="font-mono text-xl font-semibold text-[#111113] mt-1">
                  {inspectOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#71717A] mt-0.5">
                  Status: <span className="font-semibold text-[#111113]">{inspectOrder.status}</span> ·{' '}
                  {inspectOrder.paymentMethod}
                </p>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#111113] text-white text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#DFBE6F]" />
                  Print Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setInspectOrder(null)}
                  className="p-2 rounded-lg hover:bg-[#F4F3EF] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs mb-6 bg-[#FAFAFA] border border-[#E7E5DF] rounded-xl p-4">
              <div>
                <p className="text-[#71717A] uppercase font-semibold mb-1">Billed &amp; Shipped To</p>
                <p className="font-semibold text-sm text-[#111113]">{inspectOrder.customerName}</p>
                <p className="text-[#52525B]">{inspectOrder.customerPhone}</p>
                <p className="text-[#52525B]">{inspectOrder.customerEmail}</p>
              </div>
              <div>
                <p className="text-[#71717A] uppercase font-semibold mb-1">Delivery Address</p>
                <p className="text-[#111113]">{inspectOrder.address}</p>
                <p className="text-[#52525B]">
                  {inspectOrder.city}, {inspectOrder.country}
                </p>
                {inspectOrder.orderNotes && (
                  <p className="text-[#9E7D38] mt-1">Note: {inspectOrder.orderNotes}</p>
                )}
              </div>
            </div>

            <div className="border border-[#E7E5DF] rounded-xl overflow-hidden mb-5">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAFAFA] border-b border-[#E7E5DF] text-[#71717A] uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Item</th>
                    <th className="py-2.5 px-3">Variant</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F3EF]">
                  {inspectOrder.items.map((item, i) => (
                    <tr key={`${item.productId}-${i}`}>
                      <td className="py-2.5 px-3 font-medium text-[#111113]">{item.name}</td>
                      <td className="py-2.5 px-3 text-[#71717A]">
                        {item.color} · {item.storage}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{item.quantity}</td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {formatPrice(item.price * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 text-sm border-t border-[#E7E5DF] pt-4">
              <div className="flex justify-between text-[#52525B]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPrice(inspectOrder.subtotal)}</span>
              </div>
              {inspectOrder.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount {inspectOrder.couponCode ? `(${inspectOrder.couponCode})` : ''}</span>
                  <span className="tabular-nums">-{formatPrice(inspectOrder.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#52525B]">
                <span>Delivery Fee</span>
                <span className="tabular-nums">{formatPrice(inspectOrder.deliveryCharge)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#111113] pt-2 border-t border-[#E7E5DF]">
                <span>Total Payable</span>
                <span className="tabular-nums">{formatPrice(inspectOrder.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Order Details Modal */}
      {editingOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingOrder(null)}
        >
          <form
            onSubmit={handleSaveOrderEdit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E7E5DF] max-w-xl w-full p-6 sm:p-8 max-h-[92vh] overflow-y-auto space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E7E5DF]">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#9E7D38] font-semibold">
                  Edit Order Details
                </p>
                <h3 className="font-mono text-lg font-semibold text-[#111113]">
                  {editingOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-2 rounded-lg hover:bg-[#F4F3EF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Customer Name</label>
                <input
                  type="text"
                  required
                  value={eName}
                  onChange={(e) => setEName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5DF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone</label>
                <input
                  type="text"
                  required
                  value={ePhone}
                  onChange={(e) => setEPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5DF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={eEmail}
                  onChange={(e) => setEEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5DF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select
                  value={eStatus}
                  onChange={(e) => setEStatus(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5DF]"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Country</label>
                <input
                  type="text"
                  required
                  value={eCountry}
                  onChange={(e) => setECountry(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5DF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">City</label>
                <input
                  type="text"
                  required
                  value={eCity}
                  onChange={(e) => setECity(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5DF]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Delivery Address</label>
                <textarea
                  rows={2}
                  required
                  value={eAddress}
                  onChange={(e) => setEAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5DF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Delivery Charge</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={eDelivery}
                  onChange={(e) => setEDelivery(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5DF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Discount Override</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={eDiscount}
                  onChange={(e) => setEDiscount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5DF]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Order Notes</label>
                <input
                  type="text"
                  value={eNotes}
                  onChange={(e) => setENotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5DF]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[#E7E5DF]">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingOrder}
                className="px-5 py-2.5 rounded-lg bg-[#111113] text-white text-xs font-semibold cursor-pointer"
              >
                {savingOrder ? 'Saving...' : 'Save Order Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
