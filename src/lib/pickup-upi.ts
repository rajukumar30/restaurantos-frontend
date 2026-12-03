export type UpiAppCode = "gpay" | "phonepe" | "paytm" | "navi" | "cred" | "bhim" | "any";

export type CustomUpiCheckout = {
  getSupportedUpiIntentApps(): Promise<unknown>;
  createPayment(data: {order_id: string; amount: number; currency: "INR"; method: "upi"}, options: {app: UpiAppCode}): void;
  on(event: "payment.success" | "payment.error" | "payment.failed" | "payment.cancel", callback: (result?: {razorpay_payment_id?: string}) => void): void;
  emit(event: "payment.cancel"): void;
};

const razorpayProducts = {"checkout.js": "checkout", "razorpay.js": "custom_checkout"} as const;

/** Razorpay registers both checkout products on its shared global. */
export function razorpayLoader<Constructor>(scriptName: "checkout.js" | "razorpay.js") {
  let pending: Promise<Constructor> | undefined;
  return () => {
    pending ??= new Promise<Constructor>((resolve, reject) => {
      const browser = window as Window & {Razorpay?: Constructor & {
        _modules?: Partial<Record<(typeof razorpayProducts)[keyof typeof razorpayProducts], Constructor>>;
      }};
      const product = razorpayProducts[scriptName];
      const registered = browser.Razorpay?._modules?.[product];
      if (typeof registered === "function") {
        resolve(registered);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/" + scriptName;
      script.async = true;
      const fail = () => {
        window.clearTimeout(timeout);
        script.remove();
        reject(new Error("Payment checkout could not load. Please try again."));
      };
      const timeout = window.setTimeout(fail, 12000);
      script.onload = () => {
        const checkout = browser.Razorpay?._modules?.[product];
        if (typeof checkout !== "function") {
          fail();
          return;
        }
        window.clearTimeout(timeout);
        resolve(checkout);
      };
      script.onerror = fail;
      document.head.appendChild(script);
    }).catch(error => {
      pending = undefined;
      throw error;
    });
    return pending;
  };
}

export async function supportedUpiApps(checkout: CustomUpiCheckout): Promise<readonly unknown[]> {
  let timeout: number | undefined;
  try {
    const response = await Promise.race([
      checkout.getSupportedUpiIntentApps(),
      new Promise<null>(resolve => { timeout = window.setTimeout(() => resolve(null), 8000); }),
    ]);
    return Array.isArray(response) ? response : [];
  } finally {
    window.clearTimeout(timeout);
  }
}
