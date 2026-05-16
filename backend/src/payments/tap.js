export function createTapIntent(order, tenant) {
  if (!tenant.tap_api_key) return { error: 'Tap API key not configured' };

  const amount = Math.round(order.total * 1000);
  const currency = tenant.currency || 'AED';

  return {
    gateway: 'tap',
    transaction_id: `tap_${order.id}_${Date.now()}`,
    payment_url: `https://api.tap.company/v2/charges?amount=${order.total}&currency=${currency}&threeDSecure=true`,
    amount: order.total,
    currency,
    publishable_key: tenant.tap_publishable_key,
    mode: 'api',
    instructions: 'Configure Tap API keys in Settings > Payments',
  };
}
