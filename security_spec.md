# Ghani Online Shop — Security Specification & Threat Model

## 1. Data Invariants
1. **Admin Authority**: Only verified users whose email is `admaarif3@gmail.com` or who have a trusted document in `/admins/{uid}` may create/edit/delete products, categories, coupons, storefront settings, or advance order fulfillment statuses.
2. **No Self-Assigned Roles**: Customer documents in `/users/{uid}` must have `role == 'customer'` on creation and cannot alter `role` or `uid` on update.
3. **Order Ownership & Status Integrity**: Customers can only create orders with `userId == request.auth.uid`, `status == 'New Order'`, and server-enforced timestamps (`request.time`). Customers can only read their own orders and can only transition their own order from `'New Order'` to `'Cancelled'`.
4. **PII Isolation**: `/users/{uid}`, `/orders/{orderId}`, and `/subscribers/{subscriberId}` contain PII (emails, phones, street addresses) and are strictly blocked from cross-user reads (`get` and `list`).
5. **Coupon Anti-Scraping**: `/coupons/{couponId}` blocks `list` queries for non-admins while allowing single-document `get` lookups for active coupons by exact code.
6. **Strict Size & Key Bounds**: Every string has explicit `.size()` bounds, every array has `.size() <= MAX` plus element type validation, and every write enforces `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Role Escalation on Registration**: Customer creates `/users/uid1` with `role: 'admin'`. -> `PERMISSION_DENIED`
2. **Shadow Ghost Field Injection**: Customer updates `/users/uid1` adding `isVip: true`. -> `PERMISSION_DENIED`
3. **Unverified Email Spoofing**: Request with `email: 'admaarif3@gmail.com'` and `email_verified: false` writes to `/products/p1`. -> `PERMISSION_DENIED`
4. **Cross-User Order Read (PII Leak)**: User A calls `get` or `list` on `/orders` belonging to User B. -> `PERMISSION_DENIED`
5. **Order Status Shortcutting**: Customer creates `/orders/o1` directly with `status: 'Delivered'`. -> `PERMISSION_DENIED`
6. **Customer Post-Confirmation Tampering**: Customer attempts to change `/orders/o1` `totalAmount` or `status` after it became `'Confirmed'`. -> `PERMISSION_DENIED`
7. **ID Poisoning**: Attacker writes document with 1KB junk ID `/orders/aaaa...`. -> `PERMISSION_DENIED`
8. **Product Price Tampering**: Non-admin customer updates `/products/p1` `discountedPrice: 1`. -> `PERMISSION_DENIED`
9. **Client Timestamp Forgery**: Customer creates `/orders/o1` with backdated `createdAt`. -> `PERMISSION_DENIED`
10. **Coupon List Scraping**: Non-admin runs `list` on `/coupons`. -> `PERMISSION_DENIED`
11. **Unbounded Array Exhaustion**: Admin or user submits 500 image URLs or 500 favorites in an array. -> `PERMISSION_DENIED`
12. **Blanket User Directory Scrape**: Customer runs `list` on `/users`. -> `PERMISSION_DENIED`
