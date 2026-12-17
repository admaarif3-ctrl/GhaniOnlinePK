import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import Stripe from 'stripe';

interface FirebaseClientConfig {
  projectId: string;
  firestoreDatabaseId: string;
}

interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
  signInProvider: string;
}

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

const PORT = 3000;
const OWNER_ADMIN_EMAIL = 'admaarif3@gmail.com';
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let certCache: CertCache = { certs: {}, expiresAt: 0 };

function readFirebaseConfig(): FirebaseClientConfig {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf8');
  const parsed = JSON.parse(raw) as Partial<FirebaseClientConfig>;
  return {
    projectId: String(
      process.env.FIREBASE_PROJECT_ID ||
        process.env.VITE_FIREBASE_PROJECT_ID ||
        parsed.projectId ||
        'ghanionline-230d3'
    ),
    firestoreDatabaseId: String(
      process.env.FIREBASE_FIRESTORE_DB_ID ||
        process.env.VITE_FIREBASE_FIRESTORE_DB_ID ||
        parsed.firestoreDatabaseId ||
        '(default)'
    ),
  };
}

function getStripeClient(): Stripe | null {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!key || key.startsWith('MY_')) return null;
  return new Stripe(key);
}

function getStripeMode(): 'live' | 'test' | 'unconfigured' {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!key || key.startsWith('MY_')) return 'unconfigured';
  if (key.startsWith('sk_live_') || key.startsWith('rk_live_')) return 'live';
  return 'test';
}

function decodeBase64Url(segment: string): Buffer {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const mod = padded.length % 4;
  const fixed = mod === 0 ? padded : padded + '='.repeat(4 - mod);
  return Buffer.from(fixed, 'base64');
}

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  if (Date.now() < certCache.expiresAt && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }
  const resp = await fetch(GOOGLE_CERTS_URL);
  if (!resp.ok) {
    throw new Error('Unable to fetch Firebase token verification certificates.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSeconds = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;
  certCache = {
    certs,
    expiresAt: Date.now() + ttlSeconds * 1000,
  };
  return certs;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseToken> {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed authentication token.');
  }

  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(decodeBase64Url(headerB64).toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8')) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
    firebase?: { sign_in_provider?: string };
  };

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported authentication token algorithm.');
  }

  const certs = await fetchGooglePublicCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Authentication certificate mismatch.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signatureOk = verifier.verify(cert, decodeBase64Url(sigB64));
  if (!signatureOk) {
    throw new Error('Invalid Firebase authentication signature.');
  }

  const { projectId } = readFirebaseConfig();
  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) {
    throw new Error('Token audience does not match Firebase project.');
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Token issuer mismatch.');
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new Error('Token subject missing.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Authentication session expired. Please refresh sign-in.');
  }

  const signInProvider = payload.firebase?.sign_in_provider || '';
  const email = String(payload.email || '');
  const emailVerified = Boolean(payload.email_verified) || signInProvider === 'google.com';

  if (!emailVerified || !email) {
    throw new Error('Verified Google account email is required.');
  }

  return {
    uid: payload.sub,
    email,
    emailVerified,
    signInProvider,
  };
}

async function verifyOrderAdminPermission(
  idToken: string,
  user: VerifiedFirebaseToken
): Promise<boolean> {
  if (user.email.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }

  const { projectId, firestoreDatabaseId } = readFirebaseConfig();
  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents/admins/${encodeURIComponent(
    user.uid
  )}`;

  const res = await fetch(docUrl, {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  if (!res.ok) return false;

  const docJson = (await res.json()) as {
    fields?: {
      isActive?: { booleanValue?: boolean };
      role?: { stringValue?: string };
      permissions?: { arrayValue?: { values?: Array<{ stringValue?: string }> } };
    };
  };

  const fields = docJson.fields;
  if (!fields || fields.isActive?.booleanValue !== true) return false;
  const role = fields.role?.stringValue || '';
  if (role === 'super_admin' || role === 'manager') return true;
  if (role === 'staff') {
    const perms = (fields.permissions?.arrayValue?.values || []).map((v) => v.stringValue || '');
    return perms.includes('orders');
  }
  return false;
}

function extractBearerToken(req: Request): string {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return '';
  return authHeader.slice(7).trim();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  // Apple Pay domain association verification file
  app.get('/.well-known/apple-developer-merchantid-domain-association', (_req: Request, res: Response) => {
    const token = (process.env.APPLE_PAY_DOMAIN_ASSOCIATION || '').trim();
    if (!token || token.startsWith('MY_')) {
      res.status(404).type('text/plain').send('Apple Pay domain association file is not configured.');
      return;
    }
    res.status(200).type('text/plain').send(token);
  });

  // Safe non-secret payment gateway readiness status
  app.get('/api/payments/status', (req: Request, res: Response) => {
    const merchantId = (process.env.APPLE_PAY_MERCHANT_ID || '').trim();
    const domainAssoc = (process.env.APPLE_PAY_DOMAIN_ASSOCIATION || '').trim();
    const stripeMode = getStripeMode();
    const isHttps =
      req.secure ||
      req.headers['x-forwarded-proto'] === 'https' ||
      req.hostname === 'localhost';

    res.json({
      serverHealthy: true,
      stripeConfigured: stripeMode !== 'unconfigured',
      stripeMode,
      applePayMerchantIdConfigured: Boolean(merchantId && !merchantId.startsWith('MY_')),
      applePayDomainAssociationConfigured: Boolean(domainAssoc && !domainAssoc.startsWith('MY_')),
      httpsActive: isHttps,
      defaultCurrency: 'PKR',
    });
  });

  // Create Stripe PaymentIntent in PKR for Debit Card, Credit Card, or Apple Pay
  app.post('/api/payments/create-intent', async (req: Request, res: Response) => {
    try {
      const idToken = extractBearerToken(req);
      if (!idToken) {
        res.status(401).json({ error: 'Authentication required before starting payment.' });
        return;
      }
      const user = await verifyFirebaseIdToken(idToken);

      const stripe = getStripeClient();
      if (!stripe) {
        res.status(503).json({
          error:
            'Online payment gateway is not configured on the server yet. Add STRIPE_SECRET_KEY in Secrets to enable Debit Card, Credit Card, and Apple Pay.',
        });
        return;
      }

      const body = req.body as {
        amountPkr?: number;
        paymentMethod?: string;
        orderNumber?: string;
      };
      const amountPkr = Number(body.amountPkr || 0);
      const paymentMethod = String(body.paymentMethod || '');
      const orderNumber = String(body.orderNumber || '').slice(0, 40);

      if (!Number.isFinite(amountPkr) || amountPkr <= 0 || amountPkr > 100000000) {
        res.status(400).json({ error: 'Invalid PKR payment amount.' });
        return;
      }

      if (!['Debit Card', 'Credit Card', 'Apple Pay'].includes(paymentMethod)) {
        res.status(400).json({ error: 'Unsupported gateway payment method.' });
        return;
      }

      const amountMinor = Math.round(amountPkr * 100);
      const intent = await stripe.paymentIntents.create({
        amount: amountMinor,
        currency: 'pkr',
        allowed_payment_method_types: ['card'],
        description: orderNumber
          ? `GHANI-ONLINE STORE Order ${orderNumber}`
          : 'GHANI-ONLINE STORE Order',
        metadata: {
          firebaseUid: user.uid,
          orderNumber,
          requestedMethod: paymentMethod,
          currencyCode: 'PKR',
        },
      });

      res.json({
        clientSecret: intent.client_secret,
        paymentIntentId: intent.id,
        amountPkr,
        currencyCode: 'PKR',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Payment initialization failed.';
      res.status(400).json({ error: msg });
    }
  });

  // Verify confirmed PaymentIntent on server before order creation
  app.post('/api/payments/verify', async (req: Request, res: Response) => {
    try {
      const idToken = extractBearerToken(req);
      if (!idToken) {
        res.status(401).json({ error: 'Authentication required to verify payment.' });
        return;
      }
      const user = await verifyFirebaseIdToken(idToken);

      const stripe = getStripeClient();
      if (!stripe) {
        res.status(503).json({ error: 'Payment gateway is not configured on the server.' });
        return;
      }

      const body = req.body as {
        paymentIntentId?: string;
        expectedAmountPkr?: number;
        requestedMethod?: string;
      };
      const paymentIntentId = String(body.paymentIntentId || '').trim();
      const expectedAmountPkr = Number(body.expectedAmountPkr || 0);
      const requestedMethod = String(body.requestedMethod || '');

      if (!paymentIntentId) {
        res.status(400).json({ error: 'Missing paymentIntentId.' });
        return;
      }

      const intent = await stripe.paymentIntents.retrieve(paymentIntentId, {
        expand: ['latest_charge'],
      });

      if (intent.metadata?.firebaseUid !== user.uid) {
        res.status(403).json({ error: 'Payment session belongs to another account.' });
        return;
      }

      if (intent.status !== 'succeeded') {
        res.status(400).json({
          error: `Payment has not succeeded yet (status: ${intent.status}).`,
        });
        return;
      }

      if (intent.currency.toLowerCase() !== 'pkr') {
        res.status(400).json({ error: 'Payment currency mismatch (expected PKR).' });
        return;
      }

      const expectedMinor = Math.round(expectedAmountPkr * 100);
      if (Math.abs((intent.amount_received || 0) - expectedMinor) > 100) {
        res.status(400).json({ error: 'Captured payment amount does not match order total.' });
        return;
      }

      const latestCharge =
        typeof intent.latest_charge === 'object' && intent.latest_charge !== null
          ? intent.latest_charge
          : null;
      const cardDetails = latestCharge?.payment_method_details?.card;
      const walletType = cardDetails?.wallet?.type || '';

      if (requestedMethod === 'Apple Pay' && walletType !== 'apple_pay') {
        res.status(400).json({
          error: 'Transaction was not authorized with an Apple Pay wallet token.',
        });
        return;
      }

      res.json({
        verified: true,
        paymentIntentId: intent.id,
        transactionRef: intent.id,
        gatewayProvider: 'Stripe',
        paymentBrand: walletType === 'apple_pay' ? `Apple Pay (${cardDetails?.brand || 'Card'})` : (cardDetails?.brand || 'Card').toUpperCase(),
        cardLast4: cardDetails?.last4 || '',
        cardFunding: cardDetails?.funding || '',
        amountPaidPkr: (intent.amount_received || 0) / 100,
        paymentStatus: 'paid',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to verify payment.';
      res.status(400).json({ error: msg });
    }
  });

  // Execute real refund for a verified gateway payment (Admin with order permission required)
  app.post('/api/payments/refund', async (req: Request, res: Response) => {
    try {
      const idToken = extractBearerToken(req);
      if (!idToken) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      const user = await verifyFirebaseIdToken(idToken);
      const isAuthorized = await verifyOrderAdminPermission(idToken, user);
      if (!isAuthorized) {
        res.status(403).json({ error: 'Order administrator privileges are required to issue refunds.' });
        return;
      }

      const stripe = getStripeClient();
      if (!stripe) {
        res.status(503).json({ error: 'STRIPE_SECRET_KEY is not configured on the server.' });
        return;
      }

      const body = req.body as { transactionRef?: string; amountPkr?: number };
      const transactionRef = String(body.transactionRef || '').trim();
      const amountPkr = body.amountPkr ? Number(body.amountPkr) : undefined;

      if (!transactionRef) {
        res.status(400).json({ error: 'Transaction reference is required for refund.' });
        return;
      }

      const refund = await stripe.refunds.create({
        payment_intent: transactionRef,
        ...(amountPkr && Number.isFinite(amountPkr) && amountPkr > 0
          ? { amount: Math.round(amountPkr * 100) }
          : {}),
        reason: 'requested_by_customer',
      });

      res.json({
        refunded: true,
        refundId: refund.id,
        refundStatus: refund.status || 'succeeded',
        refundedAmountPkr: (refund.amount || 0) / 100,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Refund processing failed.';
      res.status(400).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ error: err.message || 'Internal server error' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
