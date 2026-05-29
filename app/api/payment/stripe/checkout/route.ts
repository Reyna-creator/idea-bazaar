import { NextRequest, NextResponse } from 'next/server';
import { stripe, calculatePaymentSplit, toStripeAmount } from '@/lib/stripe/client';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ideaId, successUrl, cancelUrl } = body;

    if (!ideaId) {
      return NextResponse.json(
        { error: 'Idea ID is required' },
        { status: 400 }
      );
    }

    // Get current user
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Fetch idea details with author info
    const { data: idea, error: ideaError } = await supabase
      .from('ideas')
      .select(`
        *,
        author:author_id (
          id,
          email,
          name
        )
      `)
      .eq('id', ideaId)
      .single();

    if (ideaError || !idea) {
      return NextResponse.json(
        { error: 'Idea not found' },
        { status: 404 }
      );
    }

    // Check if user is the author
    if (idea.author_id === user.id) {
      return NextResponse.json(
        { error: 'Cannot purchase your own idea' },
        { status: 400 }
      );
    }

    // Check if already purchased
    const { data: existingTransaction } = await supabase
      .from('transactions')
      .select('id')
      .eq('idea_id', ideaId)
      .eq('buyer_id', user.id)
      .eq('status', 'completed')
      .single();

    if (existingTransaction) {
      return NextResponse.json(
        { error: 'Already purchased this idea' },
        { status: 400 }
      );
    }

    // Calculate payment split
    const { platformFee, sellerAmount } = calculatePaymentSplit(idea.price);

    // Create pending transaction record
    const { data: transaction, error: transactionError } = await supabase
      .from('transactions')
      .insert({
        idea_id: ideaId,
        buyer_id: user.id,
        seller_id: idea.author_id,
        amount: idea.price,
        currency: idea.currency || 'CNY',
        platform_fee: platformFee,
        seller_amount: sellerAmount,
        status: 'pending',
        type: 'purchase',
        payment_method: 'stripe',
      })
      .select()
      .single();

    if (transactionError) {
      console.error('Failed to create transaction:', transactionError);
      return NextResponse.json(
        { error: 'Failed to create transaction' },
        { status: 500 }
      );
    }

    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: idea.currency?.toLowerCase() || 'cny',
            product_data: {
              name: idea.title,
              description: idea.description,
            },
            unit_amount: toStripeAmount(idea.price),
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: successUrl || `${process.env.NEXT_PUBLIC_APP_URL}/idea/${ideaId}?payment=success`,
      cancel_url: cancelUrl || `${process.env.NEXT_PUBLIC_APP_URL}/idea/${ideaId}?payment=cancelled`,
      metadata: {
        transactionId: transaction.id,
        ideaId: ideaId,
        buyerId: user.id,
        sellerId: idea.author_id,
      },
      customer_email: user.email,
    });

    // Update transaction with Stripe session ID
    await supabase
      .from('transactions')
      .update({
        payment_id: session.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', transaction.id);

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
    });
  } catch (error) {
    console.error('Checkout error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
