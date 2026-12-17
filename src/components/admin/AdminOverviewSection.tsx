import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Package,
  Plus,
  ShoppingCart,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useStore, type AdminModuleKey } from '../../context/StoreContext';
import { formatSafeEmail, formatSafeIdentityName } from '../../lib/firebase';
import type { OrderStatus } from '../../types';

const ORDER_STATUSES: OrderStatus[] = [
  'New Order',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

interface AdminOverviewSectionProps {
  onNavigateTab: (tab: AdminModuleKey) => void;
  onQuickAddProduct: () => void;
}

export function AdminOverviewSection({
  onNavigateTab,
  onQuickAddProduct,
}: AdminOverviewSectionProps) {
  const {
    allProductsForAdmin,
    orders,
    customers,
    coupons,
    canAccessModule,
    formatPrice,
  } = useStore();

  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalSales = validOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const pendingOrders = orders.filter((o) =>
      ['New Order', 'Confirmed', 'Processing', 'Shipped'].includes(o.status)
    ).length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;
    const cancelledOrders = orders.filter((o) => o.status === 'Cancelled').length;
    const codRevenue = validOrders
      .filter((o) => o.paymentMethod === 'Cash on Delivery')
      .reduce((s, o) => s + o.totalAmount, 0);
    const bankRevenue = validOrders
      .filter((o) => o.paymentMethod === 'Bank Transfer')
      .reduce((s, o) => s + o.totalAmount, 0);
    const cardRevenue = validOrders
      .filter((o) =>
        ['Online Card Payment', 'Debit Card', 'Credit Card', 'Apple Pay'].includes(o.paymentMethod)
      )
      .reduce((s, o) => s + o.totalAmount, 0);
    const lowStockProducts = allProductsForAdmin.filter((p) => p.stock <= 5);
    return {
      totalSales,
      totalOrders: orders.length,
      totalCustomers: customers.length,
      totalProducts: allProductsForAdmin.length,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      codRevenue,
      bankRevenue,
      cardRevenue,
      lowStockProducts,
    };
  }, [orders, customers, allProductsForAdmin]);

  // 7-day sales volume chart data from actual orders
  const dailyChart = useMemo(() => {
    const days: { label: string; key: string; total: number; count: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      days.push({ label, key, total: 0, count: 0 });
    }
    for (const order of orders) {
      if (order.status === 'Cancelled') continue;
      const secs = (order.createdAt as { seconds?: number } | undefined)?.seconds;
      if (!secs) continue;
      const d = new Date(secs * 1000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const bucket = days.find((b) => b.key === key);
      if (bucket) {
        bucket.total += order.totalAmount || 0;
        bucket.count += 1;
      }
    }
    const maxVal = Math.max(100, ...days.map((d) => d.total));
    return { days, maxVal };
  }, [orders]);

  return (
    <div className="space-y-6">
      {/* Quick Actions Bar */}
      <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
            Quick Control Actions
          </p>
          <p className="text-xs text-[#71717A] mt-0.5">
            Jump directly to daily fulfillment, inventory, or storefront customization.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAccessModule('add_mobile') && (
            <button
              type="button"
              onClick={onQuickAddProduct}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#27272A] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#EF4444]" />
              Add New Mobile
            </button>
          )}
          {canAccessModule('orders') && (
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-xs font-semibold text-[#09090B] hover:border-[#DC2626] cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-[#DC2626]" />
              Manage Orders ({metrics.pendingOrders} active)
            </button>
          )}
          {canAccessModule('coupons') && (
            <button
              type="button"
              onClick={() => onNavigateTab('coupons')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-xs font-semibold text-[#09090B] hover:border-[#DC2626] cursor-pointer"
            >
              <Tag className="w-3.5 h-3.5 text-[#DC2626]" />
              Coupons ({coupons.length})
            </button>
          )}
          {canAccessModule('customization') && (
            <button
              type="button"
              onClick={() => onNavigateTab('customization')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-xs font-semibold text-[#09090B] hover:border-[#DC2626] cursor-pointer"
            >
              Edit Website &amp; Theme
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* KPI Statistics Grid */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-[#71717A]">Total Revenue</p>
            <TrendingUp className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-[#09090B] mt-2 tabular-nums">
            {formatPrice(metrics.totalSales)}
          </p>
          <p className="text-xs text-[#DC2626] mt-1">
            Avg order{' '}
            <span className="tabular-nums">
              {formatPrice(
                metrics.totalOrders - metrics.cancelledOrders > 0
                  ? metrics.totalSales / (metrics.totalOrders - metrics.cancelledOrders)
                  : 0
              )}
            </span>
          </p>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-[#71717A]">Total Orders</p>
            <ShoppingCart className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-[#09090B] mt-2 tabular-nums">
            {metrics.totalOrders}
          </p>
          <p className="text-xs text-[#52525B] mt-1 tabular-nums">
            {metrics.pendingOrders} pending · {metrics.completedOrders} delivered
          </p>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-[#71717A]">Customers</p>
            <Users className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-[#09090B] mt-2 tabular-nums">
            {metrics.totalCustomers}
          </p>
          <p className="text-xs text-[#52525B] mt-1 tabular-nums">
            {customers.filter((c) => c.isBlocked).length} blocked accounts
          </p>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-[#71717A]">Catalog Stock</p>
            <Package className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-[#09090B] mt-2 tabular-nums">
            {metrics.totalProducts}
          </p>
          <p
            className={`text-xs mt-1 tabular-nums ${
              metrics.lowStockProducts.length > 0 ? 'text-amber-700 font-medium' : 'text-[#52525B]'
            }`}
          >
            {metrics.lowStockProducts.length} low-stock items (&le; 5)
          </p>
        </div>
      </div>

      {/* 7-Day Sales Chart + Fulfillment Breakdown */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E4E4E7] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#09090B]">
                7-Day Sales Trend
              </h2>
              <p className="text-xs text-[#71717A]">Non-cancelled order volume by day</p>
            </div>
            <span className="text-xs font-semibold text-[#DC2626] tabular-nums">
              {formatPrice(dailyChart.days.reduce((s, d) => s + d.total, 0))} (7d)
            </span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
            {dailyChart.days.map((day) => {
              const heightPct = Math.max(6, Math.round((day.total / dailyChart.maxVal) * 100));
              return (
                <div key={day.key} className="flex flex-col items-center h-full justify-end gap-2">
                  <span className="text-[10px] text-[#71717A] tabular-nums">
                    {day.total > 0 ? formatPrice(day.total) : '—'}
                  </span>
                  <div className="w-full max-w-[36px] bg-[#F4F4F5] rounded-t-lg h-28 flex items-end overflow-hidden">
                    <div
                      className="w-full bg-[#09090B] hover:bg-[#DC2626] transition-colors rounded-t-lg"
                      style={{ height: `${heightPct}%` }}
                      title={`${day.key}: ${day.count} orders`}
                    />
                  </div>
                  <span className="text-xs font-medium text-[#52525B]">{day.label}</span>
                </div>
              );
            })}
          </div>

          <div className="grid sm:grid-cols-3 gap-3 mt-6 pt-5 border-t border-[#E4E4E7]">
            <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
              <p className="text-[11px] uppercase tracking-wider text-[#71717A]">Cash on Delivery</p>
              <p className="text-sm font-semibold text-[#09090B] tabular-nums ltr-price mt-0.5">
                {formatPrice(metrics.codRevenue)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
              <p className="text-[11px] uppercase tracking-wider text-[#71717A]">Bank Transfer</p>
              <p className="text-sm font-semibold text-[#09090B] tabular-nums ltr-price mt-0.5">
                {formatPrice(metrics.bankRevenue)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
              <p className="text-[11px] uppercase tracking-wider text-[#71717A]">Cards &amp; Apple Pay</p>
              <p className="text-sm font-semibold text-[#09090B] tabular-nums ltr-price mt-0.5">
                {formatPrice(metrics.cardRevenue)}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-2xl p-6">
          <h2 className="font-display text-lg font-semibold text-[#09090B] mb-4">
            Order Pipeline Breakdown
          </h2>
          <div className="space-y-3">
            {ORDER_STATUSES.map((st) => {
              const count = orders.filter((o) => o.status === st).length;
              const pct = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
              return (
                <div key={st}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-[#09090B]">{st}</span>
                    <span className="text-[#71717A] tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F4F4F5] overflow-hidden">
                    <div
                      className="h-full bg-[#DC2626] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Low Stock Alerts + Recent Orders + Recent Customers */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#E4E4E7] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#09090B] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Low Stock Alerts
            </h2>
            {canAccessModule('inventory') && (
              <button
                type="button"
                onClick={() => onNavigateTab('inventory')}
                className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
              >
                Inventory
              </button>
            )}
          </div>
          {metrics.lowStockProducts.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#71717A] flex flex-col items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              All products have healthy inventory levels.
            </div>
          ) : (
            <div className="divide-y divide-[#F4F4F5]">
              {metrics.lowStockProducts.slice(0, 6).map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-[#09090B] truncate">{p.name}</p>
                    <p className="text-[#71717A]">{p.category}</p>
                  </div>
                  <span
                    className={`font-semibold tabular-nums shrink-0 ${
                      p.stock === 0 ? 'text-red-600' : 'text-amber-700'
                    }`}
                  >
                    {p.stock === 0 ? 'Out of stock' : `${p.stock} left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E4E4E7] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#09090B]">
              Recent Orders
            </h2>
            {canAccessModule('orders') && (
              <button
                type="button"
                onClick={() => onNavigateTab('orders')}
                className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
              >
                View All
              </button>
            )}
          </div>
          {orders.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#71717A]">No orders placed yet.</p>
          ) : (
            <div className="divide-y divide-[#F4F4F5]">
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-mono font-semibold text-[#09090B]">{o.orderNumber}</p>
                    <p className="text-[#71717A] truncate">
                      {o.customerName} · {o.status}
                    </p>
                  </div>
                  <span className="font-semibold text-[#09090B] tabular-nums shrink-0">
                    {formatPrice(o.totalAmount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E4E4E7] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#09090B]">
              Recent Customers
            </h2>
            {canAccessModule('customers') && (
              <button
                type="button"
                onClick={() => onNavigateTab('customers')}
                className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
              >
                Directory
              </button>
            )}
          </div>
          {customers.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#71717A]">No registered customers yet.</p>
          ) : (
            <div className="divide-y divide-[#F4F4F5]">
              {customers.slice(0, 5).map((c) => (
                <div key={c.uid} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-[#09090B] truncate">
                      {formatSafeIdentityName(c.displayName, c.email, 'Ghani Owner')}
                    </p>
                    <p className="text-[#71717A] truncate">
                      {formatSafeEmail(c.email, 'Protected Owner')}
                    </p>
                  </div>
                  <span className="text-[#71717A] tabular-nums shrink-0">
                    {orders.filter((o) => o.userId === c.uid).length} orders
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
