# SocialConnect Project Structure

## Overview
Complete Next.js-based social media platform with TypeScript, Supabase backend, and production-ready architecture.

## Directory Structure

```
project/
├── app/
│   ├── api/                          # API routes
│   │   ├── auth/                     # Authentication endpoints
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   ├── logout/
│   │   │   ├── verify-email/
│   │   │   └── token/refresh/
│   │   ├── users/                    # User management endpoints
│   │   │   ├── me/
│   │   │   ├── [id]/
│   │   │   ├── [id]/follow/
│   │   │   ├── [id]/followers/
│   │   │   └── [id]/following/
│   │   ├── posts/                    # Post management endpoints
│   │   │   ├── route.ts (list/create)
│   │   │   ├── [id]/route.ts (detail/update/delete)
│   │   │   ├── [id]/like/
│   │   │   └── [id]/comments/
│   │   ├── feed/                     # Personalized feed
│   │   ├── notifications/            # Notifications
│   │   ├── admin/                    # Admin-only endpoints
│   │   │   ├── users/
│   │   │   ├── posts/
│   │   │   └── stats/
│   │   └── setup/                    # Setup endpoints
│   │       └── init-admin/
│   ├── auth/                         # Authentication pages
│   │   ├── layout.tsx
│   │   ├── login/
│   │   ├── register/
│   │   └── verify-email/
│   ├── dashboard/                    # Main app pages (protected)
│   │   ├── layout.tsx
│   │   ├── page.tsx (feed)
│   │   ├── profile/
│   │   ├── notifications/
│   │   ├── posts/
│   │   ├── users/
│   │   └── admin/
│   │       ├── page.tsx (dashboard)
│   │       ├── users/
│   │       └── posts/
│   ├── globals.css
│   ├── layout.tsx (root layout)
│   └── page.tsx (landing page)
├── components/
│   └── ui/                          # shadcn/ui components
│       ├── button.tsx
│       ├── card.tsx
│       ├── input.tsx
│       ├── label.tsx
│       ├── textarea.tsx
│       └── [other components...]
├── lib/
│   ├── supabase.ts                  # Supabase client setup & types
│   ├── auth.ts                      # Authentication utilities
│   ├── middleware.ts                # API middleware (auth, responses)
│   ├── api-response.ts              # Response formatting utilities
│   ├── auth-context.tsx             # React context for auth state
│   └── utils.ts                     # General utilities
├── hooks/
│   └── use-toast.ts                 # Toast notifications hook
├── scripts/
│   └── init-db.ts                   # Database initialization script
├── DATABASE_INIT.sql                # SQL schema for manual setup
├── SETUP.md                         # Setup instructions
├── PROJECT_STRUCTURE.md             # This file
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.ts
├── postcss.config.js
├── components.json                  # shadcn/ui config
└── .env                            # Environment variables
```

## Key Files

### API Routes (23 total)

**Authentication (5 routes)**
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - User login
- `POST /api/auth/verify-email` - Verify email
- `POST /api/auth/logout` - User logout
- `POST /api/auth/token/refresh` - Refresh access token

**User Management (5 routes)**
- `GET /api/users/me` - Get current user
- `PATCH /api/users/me` - Update profile
- `GET /api/users/[id]` - Get user profile
- `GET /api/users/[id]/followers` - Get followers
- `GET /api/users/[id]/following` - Get following list
- `POST /api/users/[id]/follow` - Follow user
- `DELETE /api/users/[id]/follow` - Unfollow user

**Posts (5 routes)**
- `GET /api/posts` - List posts with pagination
- `POST /api/posts` - Create post
- `GET /api/posts/[id]` - Get post details
- `PATCH /api/posts/[id]` - Update post
- `DELETE /api/posts/[id]` - Delete post
- `POST /api/posts/[id]/like` - Like post
- `DELETE /api/posts/[id]/like` - Unlike post
- `GET /api/posts/[id]/comments` - Get comments
- `POST /api/posts/[id]/comments` - Add comment

**Social (3 routes)**
- `GET /api/feed` - Personalized feed
- `GET /api/notifications` - Get notifications
- `PATCH /api/notifications/[id]/mark-read` - Mark as read

**Admin (4 routes)**
- `GET /api/admin/users` - List users
- `GET /api/admin/users/[id]` - User details
- `POST /api/admin/users/[id]/deactivate` - Deactivate user
- `GET /api/admin/posts` - List posts
- `DELETE /api/admin/posts/[id]` - Delete post
- `GET /api/admin/stats` - Platform stats

**Setup (1 route)**
- `POST /api/setup/init-admin` - Initialize admin account

### Frontend Pages

**Public Pages**
- `/` - Landing page
- `/auth/login` - Login form
- `/auth/register` - Registration form
- `/auth/verify-email` - Email verification

**Protected Pages**
- `/dashboard` - Main feed
- `/dashboard/profile` - User profile editor
- `/dashboard/notifications` - Notifications list
- `/dashboard/posts` - User's posts
- `/dashboard/users` - User discovery
- `/dashboard/admin` - Admin dashboard
- `/dashboard/admin/users` - Manage users
- `/dashboard/admin/posts` - Manage posts

### Utility Files

**lib/supabase.ts**
- Supabase client initialization
- Type definitions for database
- Admin client for server-side operations

**lib/auth.ts**
- Password hashing/verification
- JWT token generation and verification
- Token blacklisting
- Validation functions (email, username, password)
- Token generation helpers

**lib/middleware.ts**
- Authentication verification middleware
- Request/response helpers
- Token validation

**lib/auth-context.tsx**
- React context for auth state
- User data storage
- Logout functionality

## Database Schema

### 7 Main Tables

1. **users** - User accounts and profiles
2. **posts** - User posts with metadata
3. **follows** - Follow relationships
4. **likes** - Post likes
5. **comments** - Post comments with nesting
6. **notifications** - Real-time notifications
7. **token_blacklist** - Blacklisted JWT tokens

All tables have:
- RLS (Row Level Security) enabled
- Proper indexes for performance
- Foreign key constraints
- Audit timestamps

## Technology Stack

### Frontend
- **Framework**: Next.js 13.5.1
- **Language**: TypeScript 5.2
- **UI Components**: shadcn/ui (Radix UI)
- **Styling**: Tailwind CSS 3.3.3
- **Icons**: Lucide React
- **Toast Notifications**: Sonner 1.5.0
- **Forms**: React Hook Form 7.53.0

### Backend
- **Runtime**: Next.js API Routes
- **Database**: PostgreSQL (via Supabase)
- **Authentication**: JWT (jsonwebtoken 9.0.2)
- **Password Hashing**: bcryptjs 2.4.3
- **Client**: @supabase/supabase-js 2.58.0

### Development
- **Build Tool**: Next.js Built-in
- **Package Manager**: npm
- **Linting**: ESLint 8.49.0
- **Version Control**: Git

## Key Features Implementation

### Authentication
- Email/password registration with verification
- JWT token-based login
- Refresh token mechanism
- Token blacklisting on logout
- Password validation (8+ chars, uppercase, number)

### User Profiles
- Bio (max 160 chars)
- Website and location
- Privacy settings (public/private/followers_only)
- Profile stats (followers, following, posts)

### Posts
- Text content (max 280 chars)
- Categories (general, announcement, question)
- Edit/delete by author
- Admin can delete any post
- Like/unlike functionality

### Social Interactions
- Follow/unfollow users
- Like/unlike posts
- Comment with nested replies
- Follower/following lists

### Notifications
- New follower alerts
- Post liked alerts
- Comment alerts
- Mention alerts (infrastructure ready)
- Mark as read functionality

### Feed
- Chronological display
- Posts from followed users and own
- Pagination (10 items/page)
- Like status indicator

### Admin Panel
- User management and deactivation
- Post oversight and deletion
- Platform statistics
- Access control (admin-only)

## API Response Format

All API endpoints return standardized JSON:

```json
{
  "success": true/false,
  "data": { /* response data */ },
  "error": "error message if applicable",
  "message": "success message",
  "statusCode": 200/201/400/401/403/404/500
}
```

## Security Measures

1. **Authentication**
   - JWT with expiration
   - Refresh tokens
   - Token blacklisting
   - Password hashing with bcryptjs

2. **Database**
   - Row Level Security (RLS)
   - Foreign key constraints
   - Input validation
   - Prepared statements (via Supabase)

3. **Validation**
   - Email format validation
   - Username format (alphanumeric, 3-30 chars)
   - Password strength requirements
   - Character limits on text fields
   - Category whitelisting

4. **Access Control**
   - JWT verification on all protected routes
   - Admin-only endpoint checks
   - User ownership verification
   - RLS policies enforcement

## Performance Optimizations

1. **Database**
   - Indexes on frequently queried columns
   - Pagination (default 10 items)
   - Column selection (avoid SELECT *)
   - RLS for automatic filtering

2. **Frontend**
   - Next.js automatic code splitting
   - Image optimization
   - CSS-in-JS with Tailwind
   - Client-side state management

3. **API**
   - Efficient queries
   - Proper HTTP caching headers
   - Minimized response payloads
   - Error handling

## Deployment Checklist

- [ ] Set all environment variables
- [ ] Run database initialization SQL
- [ ] Create admin user via setup endpoint
- [ ] Test authentication flow
- [ ] Test CRUD operations
- [ ] Verify RLS policies
- [ ] Test admin features
- [ ] Configure custom domain
- [ ] Set up SSL certificate
- [ ] Enable monitoring/logging
- [ ] Back up database regularly

## Development Workflow

1. Make changes to code
2. Test locally with `npm run dev`
3. Build with `npm run build`
4. Run tests (if added)
5. Commit changes
6. Push to repository
7. Deploy to Vercel/hosting

## Future Enhancement Opportunities

- [ ] Image upload for posts and avatars
- [ ] Message/DM system
- [ ] Search functionality
- [ ] Trending topics/hashtags
- [ ] Advanced notifications (websocket)
- [ ] Media galleries
- [ ] Repost/share functionality
- [ ] User blocking/reporting
- [ ] Advanced analytics
- [ ] Two-factor authentication

## File Organization Principles

1. **Modularity** - Each file has single responsibility
2. **Separation of Concerns** - API routes, UI, utilities separated
3. **Type Safety** - Full TypeScript coverage
4. **DRY** - Reusable utilities and components
5. **Scalability** - Easy to add new features
6. **Maintainability** - Clear structure and naming
