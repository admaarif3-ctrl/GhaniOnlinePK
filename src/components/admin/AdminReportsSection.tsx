import React, { useMemo } from 'react';
import {
  BarChart3,
  Download,
  Package,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';

function csvEscape(val: unknown): string {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export function AdminReportsSection() {
  const { orders, allProductsForAdmin, formatPrice, tPaymentMethod, notify } = useStore();

  const analytics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const cancelledOrders = orders.filter((o) => o.status === 'Cancelled');
    const deliveredOrders = orders.filter((o) => o.status === 'Delivered');

    const grossRevenue = validOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const totalDiscounts = validOrders.reduce((sum, o) => sum + (o.discountAmount || 0), 0);
    const totalShipping = validOrders.reduce((sum, o) => sum + (o.deliveryCharge || 0), 0);
    const avgOrderValue = validOrders.length > 0 ? grossRevenue / validOrders.length : 0;

    const productMap = new Map(allProductsForAdmin.map((p) => [p.id, p]));

    let totalUnitsSold = 0;
    let totalCostKnown = 0;
    let itemsWithCost = 0;
    const categoryStats = new Map<string, { revenue: number; units: number }>();
    const brandStats = new Map<string, { revenue: number; units: number }>();
    const productStats = new Map<
      string,
      { id: string; name: string; brand: string; units: number; revenue: number; stock: number }
    >();

    for (const order of validOrders) {
      for (const item of order.items) {
        totalUnitsSold += item.quantity;
        const lineRev = item.price * item.quantity;
        const catalogProd = productMap.get(item.productId);
        const category = catalogProd?.category || 'Devices & Electronics';
        const brand = item.brand || catalogProd?.brand || 'Other';

        if (catalogProd && typeof catalogProd.purchasePrice === 'number' && catalogProd.purchasePrice > 0) {
          totalCostKnown += catalogProd.purchasePrice * item.quantity;
          itemsWithCost += item.quantity;
        }

        const cEntry = categoryStats.get(category) || { revenue: 0, units: 0 };
        cEntry.revenue += lineRev;
        cEntry.units += item.quantity;
        categoryStats.set(category, cEntry);

        const bEntry = brandStats.get(brand) || { revenue: 0, units: 0 };
        bEntry.revenue += lineRev;
        bEntry.units += item.quantity;
        brandStats.set(brand, bEntry);

        const pEntry = productStats.get(item.productId) || {
          id: item.productId,
          name: item.name,
          brand,
          units: 0,
          revenue: 0,
          stock: catalogProd?.stock ?? 0,
        };
        pEntry.units += item.quantity;
        pEntry.revenue += lineRev;
        productStats.set(item.productId, pEntry);
      }
    }

    const codRevenue = validOrders
      .filter((o) => o.paymentMethod === 'Cash on Delivery')
      .reduce((s, o) => s + o.totalAmount, 0);
    const bankRevenue = validOrders
      .filter((o) => o.paymentMethod === 'Bank Transfer')
      .reduce((s, o) => s + o.totalAmount, 0);
    const debitRevenue = validOrders
      .filter((o) => o.paymentMethod === 'Debit Card')
      .reduce((s, o) => s + o.totalAmount, 0);
    const creditRevenue = validOrders
      .filter((o) => o.paymentMethod === 'Credit Card' || o.paymentMethod === 'Online Card Payment')
      .reduce((s, o) => s + o.totalAmount, 0);
    const applePayRevenue = validOrders
      .filter((o) => o.paymentMethod === 'Apple Pay')
      .reduce((s, o) => s + o.totalAmount, 0);

    const byCategory = Array.from(categoryStats.entries())
      .map(([name, val]) => ({ name, ...val }))
      .sort((a, b) => b.revenue - a.revenue);

    const byBrand = Array.from(brandStats.entries())
      .map(([name, val]) => ({ name, ...val }))
      .sort((a, b) => b.revenue - a.revenue);

    const topProducts = Array.from(productStats.values()).sort((a, b) => b.revenue - a.revenue);

    const estimatedProfit = grossRevenue - totalShipping - totalCostKnown;

    return {
      validOrdersCount: validOrders.length,
      deliveredCount: deliveredOrders.length,
      cancelledCount: cancelledOrders.length,
      grossRevenue,
      totalDiscounts,
      totalShipping,
      avgOrderValue,
      totalUnitsSold,
      totalCostKnown,
      itemsWithCost,
      estimatedProfit,
      codRevenue,
      bankRevenue,
      debitRevenue,
      creditRevenue,
      applePayRevenue,
      byCategory,
      byBrand,
      topProducts,
    };
  }, [orders, allProductsForAdmin]);

  const exportReportCsv = () => {
    const headers = ['Product / Metric', 'Brand', 'Units Sold', 'Revenue', 'Current Stock'];
    const rows = analytics.topProducts.map((p) => [
      p.name,
      p.brand,
      p.units,
      p.revenue,
      p.stock,
    ]);
    const csv = [headers.map(csvEscape).join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join(
      '\n'
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ghani-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Sales & revenue report exported to CSV.', 'success');
  };

  const maxCatRevenue = Math.max(1, ...analytics.byCategory.map((c) => c.revenue));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#71717A]">
            Live financial summary computed from non-cancelled Firestore orders and catalog cost pricing.
          </p>
        </div>
        <button
          type="button"
          onClick={exportReportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#27272A] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#EF4444]" />
          Export Sales Report (CSV)
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-[#71717A]">Gross Revenue</p>
            <TrendingUp className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-display text-2xl font-semibold text-[#09090B] mt-2 tabular-nums">
            {formatPrice(analytics.grossRevenue)}
          </p>
          <p className="text-xs text-[#52525B] mt-1 tabular-nums">
            {analytics.validOrdersCount} active orders · {analytics.deliveredCount} delivered
          </p>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-[#71717A]">Net Margin (Est.)</p>
            <Wallet className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-display text-2xl font-semibold text-[#09090B] mt-2 tabular-nums">
            {formatPrice(analytics.estimatedProfit)}
          </p>
          <p className="text-xs text-[#71717A] mt-1 tabular-nums">
            {analytics.itemsWithCost > 0
              ? `Tracked cost: ${formatPrice(analytics.totalCostKnown)}`
              : 'Add purchase prices for exact COGS'}
          </p>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-[#71717A]">Avg Order Value</p>
            <ShoppingCart className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-display text-2xl font-semibold text-[#09090B] mt-2 tabular-nums">
            {formatPrice(analytics.avgOrderValue)}
          </p>
          <p className="text-xs text-[#52525B] mt-1 tabular-nums">
            Discounts given: {formatPrice(analytics.totalDiscounts)}
          </p>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-[#71717A]">Units Sold</p>
            <Package className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-display text-2xl font-semibold text-[#09090B] mt-2 tabular-nums">
            {analytics.totalUnitsSold}
          </p>
          <p className="text-xs text-[#52525B] mt-1 tabular-nums">
            {analytics.cancelledCount} cancelled orders excluded
          </p>
        </div>
      </div>

      {/* Payment Breakdown + Category Revenue */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#09090B] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#DC2626]" />
            Revenue by Payment Method
          </h2>
          <div className="space-y-3">
            {[
              { label: tPaymentMethod('Cash on Delivery'), amount: analytics.codRevenue },
              { label: tPaymentMethod('Bank Transfer'), amount: analytics.bankRevenue },
              { label: tPaymentMethod('Debit Card'), amount: analytics.debitRevenue },
              { label: tPaymentMethod('Credit Card'), amount: analytics.creditRevenue },
              { label: tPaymentMethod('Apple Pay'), amount: analytics.applePayRevenue },
            ].map((ch) => {
              const pct =
                analytics.grossRevenue > 0
                  ? Math.round((ch.amount / analytics.grossRevenue) * 100)
                  : 0;
              return (
                <div key={ch.label} className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#09090B]">{ch.label}</span>
                    <span className="font-semibold text-[#09090B] tabular-nums ltr-price">
                      {formatPrice(ch.amount)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E4E4E7] overflow-hidden">
                    <div
                      className="h-full bg-[#DC2626] rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {analytics.byBrand.length > 0 && (
            <div className="pt-4 border-t border-[#E4E4E7]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] mb-3">
                Top Brands by Revenue
              </h3>
              <div className="space-y-2">
                {analytics.byBrand.slice(0, 6).map((br) => (
                  <div key={br.name} className="flex justify-between text-xs">
                    <span className="font-medium text-[#09090B]">
                      {br.name} ({br.units} units)
                    </span>
                    <span className="font-semibold tabular-nums">{formatPrice(br.revenue)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#09090B]">
            Revenue by Category
          </h2>
          {analytics.byCategory.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#71717A]">
              No completed product sales recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {analytics.byCategory.map((cat) => {
                const pct = Math.max(4, Math.round((cat.revenue / maxCatRevenue) * 100));
                return (
                  <div key={cat.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-[#09090B]">
                        {cat.name}{' '}
                        <span className="text-[#71717A]">({cat.units} sold)</span>
                      </span>
                      <span className="font-semibold text-[#09090B] tabular-nums">
                        {formatPrice(cat.revenue)}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#F4F4F5] overflow-hidden">
                      <div
                        className="h-full bg-[#09090B] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Top Selling Products Table */}
      <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-x-auto">
        <div className="p-5 border-b border-[#E4E4E7]">
          <h2 className="font-display text-lg font-semibold text-[#09090B]">
            Top-Selling Products
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-xs uppercase text-[#71717A]">
            <tr>
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Brand</th>
              <th className="py-3 px-4 text-right">Units Sold</th>
              <th className="py-3 px-4 text-right">Revenue</th>
              <th className="py-3 px-4 text-right">Remaining Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F4F5]">
            {analytics.topProducts.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-[#71717A]">
                  Place a test order on the storefront to populate product sales rankings.
                </td>
              </tr>
            ) : (
              analytics.topProducts.slice(0, 15).map((p) => (
                <tr key={p.id} className="hover:bg-[#FAFAFA]">
                  <td className="py-3 px-4 font-medium text-[#09090B]">{p.name}</td>
                  <td className="py-3 px-4 text-xs text-[#52525B]">{p.brand}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{p.units}</td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums">
                    {formatPrice(p.revenue)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-xs">
                    <span className={p.stock <= 5 ? 'text-amber-700 font-semibold' : 'text-[#52525B]'}>
                      {p.stock}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
