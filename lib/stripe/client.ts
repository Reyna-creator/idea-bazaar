import Stripe from 'stripe';
import { loadStripe } from '@stripe/stripe-js';

// Server-side Stripe instance
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-12-18.acacia',
  typescript: true,
});

// Client-side Stripe promise
let stripePromise: Promise<Stripe.Stripe | null> | null = null;

export const getStripe = () => {
  if (!stripePromise) {
    stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);
  }
  return stripePromise;
};

// Platform fee percentage (10%)
export const PLATFORM_FEE_PERCENTAGE = 0.1;

// Calculate platform fee and seller amount
export function calculatePaymentSplit(amount: number): {
  totalAmount: number;
  platformFee: number;
  sellerAmount: number;
} {
  const platformFee = Math.round(amount * PLATFORM_FEE_PERCENTAGE * 100) / 100;
  const sellerAmount = amount - platformFee;
  
  return {
    totalAmount: amount,
    platformFee,
    sellerAmount,
  };
}

// Convert amount to cents for Stripe
export function toStripeAmount(amount: number): number {
  return Math.round(amount * 100);
}

// Convert amount from cents
export function fromStripeAmount(amount: number): number {
  return amount / 100;
}
