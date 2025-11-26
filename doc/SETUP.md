# SocialConnect - Setup Guide

## Overview
SocialConnect is a comprehensive social media platform built with Next.js, Supabase, and TypeScript. It includes user authentication, post creation, social interactions (follows, likes, comments), and real-time notifications.

## Prerequisites
- Node.js 16+ and npm
- Supabase account and project
- Environment variables set up

## Initial Setup

### 1. Environment Variables
Create a `.env` file in the project root with the following variables:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
JWT_SECRET=your-jwt-secret-key-change-in-production
JWT_REFRESH_SECRET=your-refresh-secret-key-change-in-production
SETUP_KEY=your-setup-key-for-admin-initialization
```

### 2. Database Setup
The database tables are created automatically via API endpoints. However, you need to execute the initial schema setup in Supabase SQL editor.

Run this SQL in your Supabase SQL editor to create all tables:

```sql
-- Execute the migration SQL from scripts/init-db.ts in your Supabase dashboard
```

Alternatively, you can call the setup endpoint after deployment:
```bash
curl -X POST http://localhost:3000/api/setup/init-admin \
  -H "Content-Type: application/json" \
  -d '{"setupKey": "your-setup-key"}'
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Create Admin Account
Make a POST request to initialize the admin user:

```bash
curl -X POST http://localhost:3000/api/setup/init-admin \
  -H "Content-Type: application/json" \
  -d '{"setupKey": "your-setup-key-from-env"}'
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "admin-user-id",
    "email": "admin@socialconnect.local",
    "username": "admin"
  }
}
```

Default admin credentials:
- Email: `admin@socialconnect.local`
- Username: `admin`
- Password: `AdminPass123!`

## Running the Application

### Development
```bash
npm run dev
```
The application will be available at `http://localhost:3000`

### Production Build
```bash
npm run build
npm run start
```

## Key API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/verify-email` - Verify email address
- `POST /api/auth/logout` - User logout
- `POST /api/auth/token/refresh` - Refresh access token

### User Management
- `GET /api/users/me` - Get current user profile
- `PATCH /api/users/me` - Update current user profile
- `GET /api/users/{id}` - Get user profile by ID
- `GET /api/users/{id}/followers` - Get user followers
- `GET /api/users/{id}/following` - Get user following list
- `POST /api/users/{id}/follow` - Follow a user
- `DELETE /api/users/{id}/follow` - Unfollow a user

### Posts
- `GET /api/posts` - Get all posts with pagination
- `POST /api/posts` - Create a new post
- `GET /api/posts/{id}` - Get post details
- `PATCH /api/posts/{id}` - Update post
- `DELETE /api/posts/{id}` - Delete post
- `POST /api/posts/{id}/like` - Like a post
- `DELETE /api/posts/{id}/like` - Unlike a post
- `GET /api/posts/{id}/comments` - Get post comments
- `POST /api/posts/{id}/comments` - Add comment to post

### Feed
- `GET /api/feed` - Get personalized feed (posts from followed users)

### Notifications
- `GET /api/notifications` - Get user notifications
- `PATCH /api/notifications/{id}/mark-read` - Mark notification as read

### Admin (requires admin role)
- `GET /api/admin/users` - List all users
- `GET /api/admin/users/{id}` - Get user details
- `POST /api/admin/users/{id}/deactivate` - Deactivate user
- `GET /api/admin/posts` - List all posts
- `DELETE /api/admin/posts/{id}` - Delete any post
- `GET /api/admin/stats` - Get platform statistics

## Authentication Flow

1. User registers with email, username, and password
2. System sends verification email with token
3. User verifies email via token
4. User can now login with email/username and password
5. System returns JWT access token and refresh token
6. Client stores tokens in localStorage
7. All subsequent requests include `Authorization: Bearer {token}` header

## Database Schema

### Users Table
- id (UUID, primary key)
- email, username (unique, indexed)
- encrypted_password, first_name, last_name
- bio (max 160 chars), avatar_url, website, location
- profile_visibility (public/private/followers_only)
- is_admin, is_active, email_verified
- Timestamps: created_at, updated_at, last_login

### Posts Table
- id (UUID, primary key)
- author_id (FK to users)
- content (max 280 chars)
- image_url, category (general/announcement/question)
- Counts: like_count, comment_count
- Timestamps: created_at, updated_at

### Follows Table
- follower_id, following_id (both FK to users)
- Unique constraint on (follower_id, following_id)

### Likes Table
- user_id, post_id (both FK)
- Unique constraint on (user_id, post_id)

### Comments Table
- id, post_id, author_id (FK to users)
- parent_comment_id (for nested replies)
- content (max 280 chars)
- Timestamps: created_at, updated_at

### Notifications Table
- id, user_id, triggered_by_user_id (FK to users)
- notification_type (new_follower/post_liked/new_comment/mention)
- post_id, comment_id (optional FK)
- is_read, content
- Timestamps: created_at

### Token Blacklist Table
- token_jti (unique)
- user_id (FK)
- expires_at (for cleanup)

## Features

### User Authentication
- Email-based registration with verification
- JWT token-based authentication
- Refresh token mechanism
- Token blacklisting on logout
- Password validation (min 8 chars, uppercase, number)

### Profile Management
- User profiles with bio, location, website
- Privacy settings (public, private, followers_only)
- Profile statistics (followers, following, posts)
- Profile updates (name, bio, location, visibility)

### Posts
- Create posts with text (max 280 chars) and category
- Edit and delete own posts
- Admins can delete any post
- Post categories: general, announcement, question

### Social Interactions
- Follow/unfollow users
- Like/unlike posts
- Comment on posts with nested replies
- View followers and following lists

### Notifications
- New follower notifications
- Post liked notifications
- Comment notifications
- Mention notifications
- Mark as read functionality

### Feed
- Chronological personalized feed
- Shows posts from followed users and own posts
- Pagination support

### Admin Features
- User management (view, deactivate)
- Post oversight (view all, delete)
- Platform statistics dashboard
- Admin-only access control

## Security

### Row Level Security (RLS)
All tables have RLS enabled:
- Users can only view public profiles or their own
- Users can only edit their own profile
- Users can only create/delete their own posts
- Users can only manage their own follows and likes
- Users can only read their own notifications

### Authentication
- Passwords hashed with bcryptjs
- JWT tokens with expiration
- Refresh tokens for session extension
- Token blacklisting for logout

### Validation
- Email format validation
- Username validation (alphanumeric + underscore, 3-30 chars)
- Password strength requirements
- Input sanitization

## Deployment

### Vercel Deployment
```bash
# Push to GitHub
# Connect repository to Vercel
# Set environment variables in Vercel dashboard
# Deploy!
```

### Environment Variables for Production
```env
NEXT_PUBLIC_SUPABASE_URL=production-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=production-key
SUPABASE_SERVICE_ROLE_KEY=production-service-key
JWT_SECRET=strong-random-secret
JWT_REFRESH_SECRET=strong-random-refresh-secret
SETUP_KEY=unique-setup-key
```

## Troubleshooting

### "Invalid setup key"
- Check that SETUP_KEY environment variable matches the one you're using

### "Email already exists"
- The email is already registered, use a different email

### "Invalid token"
- Token may have expired, request a new one using refresh endpoint
- Token may have been blacklisted (user logged out)

### "Unauthorized"
- Missing or invalid Authorization header
- Include: `Authorization: Bearer {accessToken}`

### Database connection errors
- Check Supabase URL and keys are correct
- Verify RLS policies are set up correctly
- Check network connectivity

## API Request Examples

### Register
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "username": "johndoe",
    "password": "SecurePass123!",
    "first_name": "John",
    "last_name": "Doe"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'
```

### Create Post
```bash
curl -X POST http://localhost:3000/api/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {accessToken}" \
  -d '{
    "content": "Hello, SocialConnect!",
    "category": "general"
  }'
```

### Like Post
```bash
curl -X POST http://localhost:3000/api/posts/{postId}/like \
  -H "Authorization: Bearer {accessToken}"
```

## Performance Considerations

- All tables have proper indexes on frequently queried columns
- Pagination is implemented for list endpoints (default 10 items/page)
- Select specific columns instead of SELECT * to reduce bandwidth
- Use RLS for automatic access control without additional queries

## Support
For issues or questions, check the error response which contains helpful error messages.
