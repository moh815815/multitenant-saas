import { createPaymobIntent } from './paymob.js';
import { createMoyasarIntent } from './moyasar.js';
import { createTapIntent } from './tap.js';

const gatewayMap = {
  paymob: createPaymobIntent,
  moyasar: createMoyasarIntent,
  tap: createTapIntent,
};

export function createPaymentIntent(gateway, order, tenant) {
  const handler = gatewayMap[gateway];
  if (!handler) return { error: `Unsupported gateway: ${gateway}. Supported: ${Object.keys(gatewayMap).join(', ')}` };
  try {
    return handler(order, tenant);
  } catch (err) {
    console.error(`Payment gateway error (${gateway}):`, err.message);
    return { error: `Payment gateway error: ${err.message}` };
  }
}
