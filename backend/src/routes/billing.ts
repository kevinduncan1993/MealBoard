import { Router } from 'express';
import Stripe from 'stripe';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { query } from '../config/database';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const stripe = new (Stripe as any)(process.env.STRIPE_SECRET_KEY || '');
const router = Router();

// Create Stripe checkout session
router.post('/checkout', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const { rows } = await query<{ email: string; stripe_customer_id: string | null }>(
      'SELECT email, stripe_customer_id FROM users WHERE id = $1',
      [userId]
    );
    const user = rows[0];
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Create or retrieve Stripe customer
    let customerId = user.stripe_customer_id;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email, metadata: { userId } });
      customerId = customer.id;
      await query('UPDATE users SET stripe_customer_id = $1 WHERE id = $2', [customerId, userId]);
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
      mode: 'subscription',
      success_url: `${process.env.FRONTEND_URL}/billing?success=true`,
      cancel_url: `${process.env.FRONTEND_URL}/billing?canceled=true`,
      subscription_data: { trial_period_days: 7 },
    });

    return res.json({ url: session.url });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

// Customer portal (manage/cancel subscription)
router.post('/portal', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { rows } = await query<{ stripe_customer_id: string | null }>(
      'SELECT stripe_customer_id FROM users WHERE id = $1',
      [req.user!.id]
    );
    const customerId = rows[0]?.stripe_customer_id;
    if (!customerId) return res.status(400).json({ error: 'No active subscription' });

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${process.env.FRONTEND_URL}/billing`,
    });

    return res.json({ url: session.url });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to open billing portal' });
  }
});

// Get current subscription status
router.get('/status', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { rows } = await query<{ subscription_status: string; trial_ends_at: string | null }>(
      'SELECT subscription_status, trial_ends_at FROM users WHERE id = $1',
      [req.user!.id]
    );
    return res.json(rows[0] || { subscription_status: 'inactive', trial_ends_at: null });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Stripe webhook — keep this raw (no JSON parsing)
router.post('/webhook', async (req, res) => {
  const sig = req.headers['stripe-signature'] as string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let event: any;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET || '');
  } catch {
    return res.status(400).json({ error: 'Webhook signature invalid' });
  }

  const getCustomerId = (obj: unknown): string | null => {
    if (obj && typeof obj === 'object' && 'customer' in obj) {
      const c = (obj as { customer: unknown }).customer;
      return typeof c === 'string' ? c : null;
    }
    return null;
  };

  const setStatus = async (customerId: string, status: string, subId?: string) => {
    await query(
      'UPDATE users SET subscription_status = $1, subscription_id = COALESCE($2, subscription_id) WHERE stripe_customer_id = $3',
      [status, subId || null, customerId]
    );
  };

  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const sub = event.data.object;
      const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
      await setStatus(customerId, sub.status, sub.id);
      if (sub.trial_end) {
        await query(
          'UPDATE users SET trial_ends_at = to_timestamp($1) WHERE stripe_customer_id = $2',
          [sub.trial_end, customerId]
        );
      }
      break;
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object;
      const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
      await setStatus(customerId, 'canceled');
      break;
    }
    case 'invoice.payment_failed': {
      const invoice = event.data.object;
      const customerId = getCustomerId(invoice);
      if (customerId) await setStatus(customerId, 'past_due');
      break;
    }
  }

  return res.json({ received: true });
});

export default router;
