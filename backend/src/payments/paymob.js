export function createPaymobIntent(order, tenant) {
  if (!tenant.paymob_api_key) return { error: 'Paymob API key not configured' };

  const amount = Math.round(order.total * 100);
  const currency = tenant.currency || 'EGP';

  return {
    gateway: 'paymob',
    transaction_id: `paymob_${order.id}_${Date.now()}`,
    payment_url: `https://accept.paymob.com/api/acceptance/iframes/${tenant.paymob_iframe_id || 'YOUR_IFRAME_ID'}?payment_token=PLACEHOLDER`,
    amount: order.total,
    currency,
    mode: 'iframe',
    instructions: 'Configure Paymob API keys in Settings > Payments',
  };
}

export async function createPaymobToken(apiKey, orderData) {
  const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: apiKey }),
  });
  const auth = await authRes.json();
  if (!auth.token) throw new Error('Paymob auth failed');

  const orderRes = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_token: auth.token,
      delivery_needed: false,
      amount_cents: orderData.amount_cents,
      currency: orderData.currency,
      items: orderData.items || [],
    }),
  });
  const payOrder = await orderRes.json();

  const keyRes = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_token: auth.token,
      amount_cents: orderData.amount_cents,
      expiration: 3600,
      order_id: payOrder.id,
      billing_data: orderData.billing_data,
      currency: orderData.currency,
      integration_id: orderData.integration_id,
    }),
  });
  const paymentKey = await keyRes.json();

  return { token: paymentKey.token, orderId: payOrder.id };
}
