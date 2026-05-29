-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- ENUM TYPES
-- ============================================

CREATE TYPE idea_status AS ENUM ('draft', 'published', 'sold', 'archived');
CREATE TYPE idea_category AS ENUM ('technology', 'business', 'creative', 'social', 'other');
CREATE TYPE transaction_status AS ENUM ('pending', 'completed', 'refunded', 'disputed');
CREATE TYPE transaction_type AS ENUM ('purchase', 'sale', 'refund', 'withdrawal');
CREATE TYPE interaction_type AS ENUM ('view', 'like', 'share', 'bookmark');
CREATE TYPE notification_type AS ENUM ('idea_purchased', 'idea_sold', 'new_comment', 'new_like', 'price_drop', 'system');

-- ============================================
-- TABLES
-- ============================================

-- Users table (extends auth.users)
CREATE TABLE users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    avatar_url TEXT,
    bio TEXT,
    reputation_score INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User profiles table
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL,
    title TEXT,
    skills TEXT[] DEFAULT '{}',
    social_links JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Ideas table
CREATE TABLE ideas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    content TEXT NOT NULL,
    category idea_category NOT NULL DEFAULT 'other',
    tags TEXT[] DEFAULT '{}',
    status idea_status NOT NULL DEFAULT 'draft',
    price DECIMAL(10, 2) NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'USD',
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    view_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    published_at TIMESTAMPTZ
);

-- Transactions table
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    idea_id UUID NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
    buyer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    platform_fee DECIMAL(10, 2) NOT NULL DEFAULT 0,
    seller_amount DECIMAL(10, 2) NOT NULL,
    status transaction_status NOT NULL DEFAULT 'pending',
    type transaction_type NOT NULL DEFAULT 'purchase',
    payment_method TEXT,
    payment_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Interactions table (views, likes, shares, bookmarks)
CREATE TABLE interactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    idea_id UUID NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
    type interaction_type NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, idea_id, type)
);

-- Comments table
CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    idea_id UUID NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_purchaser BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications table
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Wallets table (user balances)
CREATE TABLE wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    balance DECIMAL(10, 2) NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'USD',
    total_earned DECIMAL(10, 2) NOT NULL DEFAULT 0,
    total_spent DECIMAL(10, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Purchased ideas table (to track which users bought which ideas)
CREATE TABLE purchased_ideas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    idea_id UUID NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
    transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    purchased_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, idea_id)
);

-- ============================================
-- INDEXES
-- ============================================

-- Users indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_reputation ON users(reputation_score DESC);

-- Ideas indexes
CREATE INDEX idx_ideas_author ON ideas(author_id);
CREATE INDEX idx_ideas_status ON ideas(status);
CREATE INDEX idx_ideas_category ON ideas(category);
CREATE INDEX idx_ideas_status_category ON ideas(status, category);
CREATE INDEX idx_ideas_created_at ON ideas(created_at DESC);
CREATE INDEX idx_ideas_published_at ON ideas(published_at DESC);
CREATE INDEX idx_ideas_price ON ideas(price);
CREATE INDEX idx_ideas_tags ON ideas USING GIN(tags);

-- Full-text search index for ideas
CREATE INDEX idx_ideas_search ON ideas USING gin(to_tsvector('english', title || ' ' || COALESCE(description, '')));

-- Transactions indexes
CREATE INDEX idx_transactions_idea ON transactions(idea_id);
CREATE INDEX idx_transactions_buyer ON transactions(buyer_id);
CREATE INDEX idx_transactions_seller ON transactions(seller_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_created_at ON transactions(created_at DESC);

-- Interactions indexes
CREATE INDEX idx_interactions_user ON interactions(user_id);
CREATE INDEX idx_interactions_idea ON interactions(idea_id);
CREATE INDEX idx_interactions_type ON interactions(type);
CREATE INDEX idx_interactions_user_idea_type ON interactions(user_id, idea_id, type);

-- Comments indexes
CREATE INDEX idx_comments_idea ON comments(idea_id);
CREATE INDEX idx_comments_user ON comments(user_id);
CREATE INDEX idx_comments_parent ON comments(parent_id);
CREATE INDEX idx_comments_created_at ON comments(created_at DESC);

-- Notifications indexes
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- Wallets indexes
CREATE INDEX idx_wallets_user ON wallets(user_id);

-- Purchased ideas indexes
CREATE INDEX idx_purchased_ideas_user ON purchased_ideas(user_id);
CREATE INDEX idx_purchased_ideas_idea ON purchased_ideas(idea_id);

-- ============================================
-- TRIGGERS
-- ============================================

-- Update updated_at timestamp function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers to all tables with updated_at column
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ideas_updated_at BEFORE UPDATE ON ideas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON wallets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update idea like_count when interactions change
CREATE OR REPLACE FUNCTION update_idea_like_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.type = 'like' THEN
        UPDATE ideas SET like_count = like_count + 1 WHERE id = NEW.idea_id;
    ELSIF TG_OP = 'DELETE' AND OLD.type = 'like' THEN
        UPDATE ideas SET like_count = like_count - 1 WHERE id = OLD.idea_id;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_idea_like_count_trigger
    AFTER INSERT OR DELETE ON interactions
    FOR EACH ROW EXECUTE FUNCTION update_idea_like_count();

-- Function to create wallet for new user
CREATE OR REPLACE FUNCTION create_wallet_for_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO wallets (user_id) VALUES (NEW.id);
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER create_wallet_after_user_insert
    AFTER INSERT ON users
    FOR EACH ROW EXECUTE FUNCTION create_wallet_for_new_user();

-- Function to handle idea purchase completion
CREATE OR REPLACE FUNCTION handle_purchase_completion()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        -- Add to purchased_ideas
        INSERT INTO purchased_ideas (user_id, idea_id, transaction_id)
        VALUES (NEW.buyer_id, NEW.idea_id, NEW.id)
        ON CONFLICT (user_id, idea_id) DO NOTHING;
        
        -- Update wallet balances
        UPDATE wallets 
        SET balance = balance - NEW.amount,
            total_spent = total_spent + NEW.amount
        WHERE user_id = NEW.buyer_id;
        
        UPDATE wallets 
        SET balance = balance + NEW.seller_amount,
            total_earned = total_earned + NEW.seller_amount
        WHERE user_id = NEW.seller_id;
        
        -- Update idea status to sold
        UPDATE ideas SET status = 'sold' WHERE id = NEW.idea_id;
        
        -- Create notifications
        INSERT INTO notifications (user_id, type, title, message, data)
        VALUES (
            NEW.seller_id, 
            'idea_sold', 
            'Idea Sold!', 
            'Your idea has been purchased.',
            jsonb_build_object('idea_id', NEW.idea_id, 'amount', NEW.seller_amount)
        );
        
        INSERT INTO notifications (user_id, type, title, message, data)
        VALUES (
            NEW.buyer_id, 
            'idea_purchased', 
            'Purchase Successful', 
            'You have successfully purchased an idea.',
            jsonb_build_object('idea_id', NEW.idea_id, 'amount', NEW.amount)
        );
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER handle_purchase_completion_trigger
    AFTER UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION handle_purchase_completion();

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchased_ideas ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view all users" ON users
    FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

-- User profiles policies
CREATE POLICY "User profiles are viewable by everyone" ON user_profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can insert own profile" ON user_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON user_profiles
    FOR UPDATE USING (auth.uid() = user_id);

-- Ideas policies
CREATE POLICY "Published ideas are viewable by everyone" ON ideas
    FOR SELECT USING (status = 'published' OR status = 'sold');

CREATE POLICY "Users can view own drafts" ON ideas
    FOR SELECT USING (auth.uid() = author_id);

CREATE POLICY "Purchasers can view purchased idea content" ON ideas
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM purchased_ideas 
            WHERE user_id = auth.uid() AND idea_id = ideas.id
        )
    );

CREATE POLICY "Users can insert own ideas" ON ideas
    FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can update own ideas" ON ideas
    FOR UPDATE USING (auth.uid() = author_id AND status != 'sold');

CREATE POLICY "Users can delete own draft ideas" ON ideas
    FOR DELETE USING (auth.uid() = author_id AND status = 'draft');

-- Transactions policies
CREATE POLICY "Users can view own transactions" ON transactions
    FOR SELECT USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

CREATE POLICY "Users can insert transactions as buyer" ON transactions
    FOR INSERT WITH CHECK (auth.uid() = buyer_id);

-- Interactions policies
CREATE POLICY "Interactions are viewable by everyone" ON interactions
    FOR SELECT USING (true);

CREATE POLICY "Users can insert own interactions" ON interactions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own interactions" ON interactions
    FOR DELETE USING (auth.uid() = user_id);

-- Comments policies
CREATE POLICY "Comments are viewable by everyone" ON comments
    FOR SELECT USING (true);

CREATE POLICY "Users can insert own comments" ON comments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own comments" ON comments
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own comments" ON comments
    FOR DELETE USING (auth.uid() = user_id);

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON notifications
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON notifications
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own notifications" ON notifications
    FOR DELETE USING (auth.uid() = user_id);

-- Wallets policies
CREATE POLICY "Users can view own wallet" ON wallets
    FOR SELECT USING (auth.uid() = user_id);

-- Purchased ideas policies
CREATE POLICY "Users can view own purchased ideas" ON purchased_ideas
    FOR SELECT USING (auth.uid() = user_id);

-- ============================================
-- FUNCTIONS FOR API
-- ============================================

-- Function to search ideas
CREATE OR REPLACE FUNCTION search_ideas(search_query TEXT, category_filter idea_category DEFAULT NULL)
RETURNS SETOF ideas AS $$
BEGIN
    RETURN QUERY
    SELECT * FROM ideas
    WHERE 
        status = 'published'
        AND (
            search_query IS NULL 
            OR to_tsvector('english', title || ' ' || COALESCE(description, '')) @@ plainto_tsquery('english', search_query)
        )
        AND (category_filter IS NULL OR category = category_filter)
    ORDER BY 
        ts_rank(to_tsvector('english', title || ' ' || COALESCE(description, '')), plainto_tsquery('english', search_query)) DESC,
        created_at DESC;
END;
$$ language 'plpgsql';

-- Function to get trending ideas
CREATE OR REPLACE FUNCTION get_trending_ideas(limit_count INTEGER DEFAULT 10)
RETURNS SETOF ideas AS $$
BEGIN
    RETURN QUERY
    SELECT * FROM ideas
    WHERE status = 'published'
    ORDER BY (view_count + like_count * 10) DESC, created_at DESC
    LIMIT limit_count;
END;
$$ language 'plpgsql';

-- Function to get user stats
CREATE OR REPLACE FUNCTION get_user_stats(user_uuid UUID)
RETURNS TABLE (
    total_ideas BIGINT,
    published_ideas BIGINT,
    sold_ideas BIGINT,
    total_sales DECIMAL,
    total_purchases DECIMAL,
    reputation_score INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM ideas WHERE author_id = user_uuid) as total_ideas,
        (SELECT COUNT(*) FROM ideas WHERE author_id = user_uuid AND status = 'published') as published_ideas,
        (SELECT COUNT(*) FROM ideas WHERE author_id = user_uuid AND status = 'sold') as sold_ideas,
        (SELECT COALESCE(SUM(seller_amount), 0) FROM transactions WHERE seller_id = user_uuid AND status = 'completed') as total_sales,
        (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE buyer_id = user_uuid AND status = 'completed') as total_purchases,
        (SELECT reputation_score FROM users WHERE id = user_uuid) as reputation_score;
END;
$$ language 'plpgsql';
