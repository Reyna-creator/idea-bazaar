import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe/client';
import { createClient } from '@/lib/supabase/server';
import Stripe from 'stripe';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(request: NextRequest) {
  const payload = await request.text();
  const signature = request.headers.get('stripe-signature')!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${err.message}` },
      { status: 400 }
    );
  }

  const supabase = createClient();

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutCompleted(session, supabase);
        break;
      }

      case 'checkout.session.expired': {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutExpired(session, supabase);
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentFailed(paymentIntent, supabase);
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;
        await handleRefund(charge, supabase);
        break;
      }

      default: {
        console.log(`Unhandled event type: ${event.type}`);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook handler error:', error);
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    );
  }
}

async function handleCheckoutCompleted(
  session: Stripe.Checkout.Session,
  supabase: any
) {
  const { transactionId, ideaId, buyerId, sellerId } = session.metadata || {};

  if (!transactionId) {
    console.error('No transaction ID in session metadata');
    return;
  }

  const now = new Date().toISOString();

  // Update transaction status to completed
  const { data: transaction, error: transactionError } = await supabase
    .from('transactions')
    .update({
      status: 'completed',
      completed_at: now,
      updated_at: now,
    })
    .eq('id', transactionId)
    .select()
    .single();

  if (transactionError) {
    console.error('Failed to update transaction:', transactionError);
    throw transactionError;
  }

  // Update seller's wallet balance
  const { data: wallet, error: walletError } = await supabase
    .from('wallets')
    .select('*')
    .eq('user_id', sellerId)
    .single();

  if (walletError && walletError.code !== 'PGRST116') {
    console.error('Failed to fetch wallet:', walletError);
    throw walletError;
  }

  if (wallet) {
    // Update existing wallet
    const { error: updateError } = await supabase
      .from('wallets')
      .update({
        balance: wallet.balance + transaction.seller_amount,
        total_earned: wallet.total_earned + transaction.seller_amount,
        updated_at: now,
      })
      .eq('id', wallet.id);

    if (updateError) {
      console.error('Failed to update wallet:', updateError);
      throw updateError;
    }
  } else {
    // Create new wallet for seller
    const { error: createError } = await supabase
      .from('wallets')
      .insert({
        user_id: sellerId,
        balance: transaction.seller_amount,
        currency: transaction.currency,
        total_earned: transaction.seller_amount,
        total_spent: 0,
      });

    if (createError) {
      console.error('Failed to create wallet:', createError);
      throw createError;
    }
  }

  // Update buyer's wallet total_spent
  const { data: buyerWallet } = await supabase
    .from('wallets')
    .select('*')
    .eq('user_id', buyerId)
    .single();

  if (buyerWallet) {
    await supabase
      .from('wallets')
      .update({
        total_spent: buyerWallet.total_spent + transaction.amount,
        updated_at: now,
      })
      .eq('id', buyerWallet.id);
  } else {
    await supabase
      .from('wallets')
      .insert({
        user_id: buyerId,
        balance: 0,
        currency: transaction.currency,
        total_earned: 0,
        total_spent: transaction.amount,
      });
  }

  // Create notification for seller
  await supabase
    .from('notifications')
    .insert({
      user_id: sellerId,
      type: 'idea_sold',
      title: '灵感已售出',
      message: `您的灵感已被购买，获得 ${transaction.seller_amount} ${transaction.currency}`,
      data: {
        ideaId: ideaId,
        transactionId: transactionId,
        amount: transaction.seller_amount,
      },
      is_read: false,
    });

  // Create notification for buyer
  await supabase
    .from('notifications')
    .insert({
      user_id: buyerId,
      type: 'idea_purchased',
      title: '购买成功',
      message: `您已成功购买灵感，可以查看完整内容了`,
      data: {
        ideaId: ideaId,
        transactionId: transactionId,
        amount: transaction.amount,
      },
      is_read: false,
    });

  // Update idea status if needed
  await supabase
    .from('ideas')
    .update({
      status: 'sold',
      updated_at: now,
    })
    .eq('id', ideaId);

  console.log(`Transaction ${transactionId} completed successfully`);
}

async function handleCheckoutExpired(
  session: Stripe.Checkout.Session,
  supabase: any
) {
  const { transactionId } = session.metadata || {};

  if (!transactionId) return;

  await supabase
    .from('transactions')
    .update({
      status: 'refunded',
      updated_at: new Date().toISOString(),
    })
    .eq('id', transactionId);

  console.log(`Transaction ${transactionId} marked as expired`);
}

async function handlePaymentFailed(
  paymentIntent: Stripe.PaymentIntent,
  supabase: any
) {
  // Find transaction by payment intent ID if stored
  const { data: transaction } = await supabase
    .from('transactions')
    .select('*')
    .eq('payment_id', paymentIntent.id)
    .single();

  if (transaction) {
    await supabase
      .from('transactions')
      .update({
        status: 'refunded',
        updated_at: new Date().toISOString(),
      })
      .eq('id', transaction.id);

    console.log(`Transaction ${transaction.id} marked as failed`);
  }
}

async function handleRefund(charge: Stripe.Charge, supabase: any) {
  const { data: transaction } = await supabase
    .from('transactions')
    .select('*')
    .eq('payment_id', charge.payment_intent)
    .single();

  if (transaction) {
    const now = new Date().toISOString();

    // Update transaction status
    await supabase
      .from('transactions')
      .update({
        status: 'refunded',
        updated_at: now,
      })
      .eq('id', transaction.id);

    // Deduct from seller's wallet
    const { data: wallet } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', transaction.seller_id)
      .single();

    if (wallet) {
      await supabase
        .from('wallets')
        .update({
          balance: Math.max(0, wallet.balance - transaction.seller_amount),
          total_earned: Math.max(0, wallet.total_earned - transaction.seller_amount),
          updated_at: now,
        })
        .eq('id', wallet.id);
    }

    // Create refund transaction record
    await supabase
      .from('transactions')
      .insert({
        idea_id: transaction.idea_id,
        buyer_id: transaction.buyer_id,
        seller_id: transaction.seller_id,
        amount: transaction.amount,
        currency: transaction.currency,
        platform_fee: 0,
        seller_amount: 0,
        status: 'completed',
        type: 'refund',
        payment_method: 'stripe',
      });

    console.log(`Refund processed for transaction ${transaction.id}`);
  }
}

// Use the native Request object which doesn't parse the body
// This is required for Stripe webhook signature verification
