// User types
export interface User {
  id: string
  email: string
  name: string
  avatar_url?: string
  bio?: string
  reputation_score: number
  created_at: string
  updated_at: string
}

export interface UserProfile {
  id: string
  user_id: string
  display_name: string
  title?: string
  skills: string[]
  social_links?: {
    twitter?: string
    github?: string
    linkedin?: string
    website?: string
  }
  created_at: string
  updated_at: string
}

// Idea types
export type IdeaStatus = 'draft' | 'published' | 'sold' | 'archived'
export type IdeaCategory = 'technology' | 'business' | 'creative' | 'social' | 'other'

export interface Idea {
  id: string
  title: string
  description: string
  content: string
  category: IdeaCategory
  tags: string[]
  status: IdeaStatus
  price: number
  currency: string
  author_id: string
  view_count: number
  like_count: number
  created_at: string
  updated_at: string
  published_at?: string
}

export interface IdeaWithAuthor extends Idea {
  author: Pick<User, 'id' | 'name' | 'avatar_url'>
}

// Transaction types
export type TransactionStatus = 'pending' | 'completed' | 'refunded' | 'disputed'
export type TransactionType = 'purchase' | 'sale' | 'refund' | 'withdrawal'

export interface Transaction {
  id: string
  idea_id: string
  buyer_id: string
  seller_id: string
  amount: number
  currency: string
  platform_fee: number
  seller_amount: number
  status: TransactionStatus
  type: TransactionType
  payment_method?: string
  payment_id?: string
  created_at: string
  updated_at: string
  completed_at?: string
}

export interface TransactionWithDetails extends Transaction {
  idea: Pick<Idea, 'id' | 'title'>
  buyer: Pick<User, 'id' | 'name' | 'avatar_url'>
  seller: Pick<User, 'id' | 'name' | 'avatar_url'>
}

// Interaction types
export type InteractionType = 'view' | 'like' | 'comment' | 'share' | 'bookmark'

export interface Interaction {
  id: string
  user_id: string
  idea_id: string
  type: InteractionType
  metadata?: Record<string, unknown>
  created_at: string
}

export interface Comment {
  id: string
  user_id: string
  idea_id: string
  parent_id?: string
  content: string
  is_purchaser: boolean
  created_at: string
  updated_at: string
}

export interface CommentWithAuthor extends Comment {
  author: Pick<User, 'id' | 'name' | 'avatar_url'>
  replies?: CommentWithAuthor[]
}

// Notification types
export type NotificationType = 
  | 'idea_purchased' 
  | 'idea_sold' 
  | 'new_comment' 
  | 'new_like' 
  | 'price_drop' 
  | 'system'

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  message: string
  data?: Record<string, unknown>
  is_read: boolean
  created_at: string
}

// Wallet/Balance types
export interface Wallet {
  id: string
  user_id: string
  balance: number
  currency: string
  total_earned: number
  total_spent: number
  created_at: string
  updated_at: string
}

// Search and Filter types
export interface IdeaFilters {
  category?: IdeaCategory
  minPrice?: number
  maxPrice?: number
  tags?: string[]
  status?: IdeaStatus
  sortBy?: 'newest' | 'oldest' | 'price_asc' | 'price_desc' | 'popular'
}

export interface SearchResult {
  ideas: IdeaWithAuthor[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

// API Response types
export interface ApiResponse<T> {
  data?: T
  error?: {
    message: string
    code?: string
    details?: unknown
  }
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}
