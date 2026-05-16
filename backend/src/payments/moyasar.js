export function createMoyasarIntent(order, tenant) {
  if (!tenant.moyasar_api_key) return { error: 'Moyasar API key not configured' };

  const amount = Math.round(order.total * 100);
  const currency = tenant.currency === 'SAR' ? 'SAR' : 'SAR';

  return {
    gateway: 'moyasar',
    transaction_id: `moyasar_${order.id}_${Date.now()}`,
    payment_url: `https://api.moyasar.com/v1/payments?amount=${amount}&currency=${currency}&description=${encodeURIComponent('Order ' + order.id)}`,
    amount: order.total,
    currency,
    publishable_key: tenant.moyasar_publishable_key,
    mode: 'api',
    instructions: 'Configure Moyasar API keys in Settings > Payments',
  };
}
