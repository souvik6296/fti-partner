export interface RazorpayOrderOptions {
  key_id: string;
  order_id: string;
  amount_paise: number;
  currency: string;
  plan_name: string;
  business_name?: string;
  prefill_name?: string;
  prefill_phone?: string;
}

export interface RazorpayOrderResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

type RazorpayInstance = { open: () => void };
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;

function getWindow() {
  return window as typeof window & { Razorpay?: RazorpayCtor };
}

let scriptPromise: Promise<void> | undefined;

function loadRazorpayScript(): Promise<void> {
  if (getWindow().Razorpay) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      const timer = setTimeout(() => {
        script.remove();
        reject(new Error('Payment checkout timed out. Please retry.'));
      }, 15000);
      script.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      script.onerror = () => {
        clearTimeout(timer);
        script.remove();
        reject(new Error('Could not load Razorpay checkout. Check your connection and retry.'));
      };
      document.head.appendChild(script);
    }).catch((err) => {
      scriptPromise = undefined;
      throw err;
    });
  }
  return scriptPromise;
}

export async function openRazorpayCheckout(
  options: RazorpayOrderOptions,
): Promise<RazorpayOrderResult> {
  await loadRazorpayScript();
  const Razorpay = getWindow().Razorpay;
  if (!Razorpay) {
    throw new Error('Razorpay checkout is unavailable.');
  }

  return new Promise((resolve, reject) => {
    const rzp = new Razorpay({
      key: options.key_id,
      amount: options.amount_paise,
      currency: options.currency,
      order_id: options.order_id,
      name: 'FTI Partner Portal',
      description: `${options.plan_name}${options.business_name ? ` — ${options.business_name}` : ''}`,
      prefill: {
        name: options.prefill_name || '',
        contact: options.prefill_phone || '',
      },
      theme: {
        color: '#1565D8',
      },
      handler: (response: RazorpayOrderResult) => {
        resolve({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        });
      },
      modal: {
        ondismiss: () => {
          reject(
            new Error(
              'Checkout closed. You can stay on Free Listing and upgrade anytime from your Profile.',
            ),
          );
        },
      },
    });
    rzp.open();
  });
}
