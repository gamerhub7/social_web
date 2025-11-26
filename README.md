# SocialConnect - Social Media Platform

A full-featured social media platform built with **Next.js 13**, **TypeScript**, **Supabase**, and **Tailwind CSS**. Features real-time notifications, social interactions, and a complete admin panel.

![Next.js](https://img.shields.io/badge/Next.js-13.5-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue) ![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green) ![Tailwind](https://img.shields.io/badge/Tailwind-3.3-cyan)

## ✨ Features

### Core Functionality
- 🔐 **JWT Authentication** - Secure email/password auth with refresh tokens
- 👤 **User Profiles** - Customizable profiles with bio, location, website
- 📝 **Posts** - Create, edit, delete posts (280 char limit)
- ❤️ **Social Interactions** - Follow users, like posts, comment with nesting
- 🔔 **Real-time Notifications** - Instant updates for likes, follows, comments
- 📰 **Personalized Feed** - See posts from users you follow
- 🖼️ **Image Upload** - Upload images to posts via Supabase Storage
- 🛡️ **Admin Panel** - User/post management and platform statistics

### Technical Highlights
- ⚡ **Optimized Performance** - Batched queries, database indexes
- 🔒 **Row Level Security** - Supabase RLS for data protection
- 🎨 **Modern UI** - shadcn/ui components with Tailwind CSS
- 📱 **Responsive Design** - Works on all devices
- 🚀 **Production Ready** - Environment-based configuration

---

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm
- Supabase account ([create one](https://supabase.com))
- Git

### 1. Clone & Install
```bash
git clone <your-repo-url>
cd project
npm install
```

### 2. Environment Setup

Create `.env.local` in the project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_JWT_SECRET=your-jwt-secret-from-supabase

# JWT Secrets (change in production!)
JWT_SECRET=dev-jwt-secret-change-this
JWT_REFRESH_SECRET=dev-refresh-secret-change-this

# Setup Key (for admin initialization)
SETUP_KEY=dev-setup-key-change-this
```

**Where to find Supabase keys:**
1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to **Settings** → **API**
4. Copy `URL`, `anon/public key`, and `service_role key`
5. For `SUPABASE_JWT_SECRET`: Go to **Settings** → **API** → **JWT Settings** → Copy **JWT Secret**

### 3. Database Setup

Run the SQL schema in your Supabase SQL Editor:

1. Go to **SQL Editor** in Supabase Dashboard
2. Copy the contents of `DATABASE_INIT.sql`
3. Paste and run it

This creates all tables, indexes, and RLS policies.

### 4. Enable Realtime (Important!)

For real-time notifications and live updates, run this in the **SQL Editor**:

```sql
begin;
  -- Enable Realtime for notifications, likes, and comments
  alter publication supabase_realtime add table notifications;
  alter publication supabase_realtime add table likes;
  alter publication supabase_realtime add table comments;
commit;
```

### 5. Setup Storage Bucket

For image uploads:

1. Go to **Storage** in Supabase Dashboard
2. Click **New bucket**
3. Name: `post-images`
4. Make it **Public**
5. Click **Create**

Then run this SQL to set policies:

```sql
-- Allow public read access
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'post-images');

-- Allow authenticated users to upload
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'post-images');

-- Allow users to delete their uploads
CREATE POLICY "Users can delete their uploads"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'post-images');
```

### 6. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 7. Create Admin Account

After the server starts, initialize the admin:

```bash
curl -X POST http://localhost:3000/api/setup/init-admin \
  -H "Content-Type: application/json" \
  -d '{"setupKey": "dev-setup-key-change-this"}'
```

**Default Admin Credentials:**
- Email: `admin@socialconnect.local`
- Username: `admin`
- Password: `AdminPass123!`

---

## 📖 Usage Guide

### Creating Your First Post

1. Register a new account at `/auth/register`
2. Verify email (token shown in server console during development)
3. Login at `/auth/login`
4. Click "Create Post" in the dashboard
5. Write your post (max 280 characters)
6. Optionally add an image
7. Click "Post"

### Following Users

1. Go to a user's profile by clicking their name/avatar
2. Click the "Follow" button
3. Their posts will now appear in your feed

### Interacting with Posts

- **Like**: Click the heart icon
- **Comment**: Click the comment icon to view post details, then add a comment
- **Edit/Delete**: Click the three dots menu (only on your own posts)

### Admin Features

Login with admin credentials to access:
- **User Management**: View all users, deactivate accounts
- **Post Management**: View all posts, delete any post
- **Statistics**: Platform metrics and analytics

---

## 🏗️ Project Structure

```
project/
├── app/
│   ├── api/                    # API routes
│   │   ├── auth/              # Authentication endpoints
│   │   ├── users/             # User management
│   │   ├── posts/             # Post CRUD
│   │   ├── feed/              # Personalized feed
│   │   ├── notifications/     # Notifications
│   │   └── admin/             # Admin endpoints
│   ├── auth/                  # Auth pages (login, register)
│   ├── dashboard/             # Protected app pages
│   └── layout.tsx             # Root layout
├── components/
│   ├── ui/                    # shadcn/ui components
│   ├── post-card.tsx          # Post display component
│   ├── comment-list.tsx       # Comments component
│   └── notification-bell.tsx  # Real-time notifications
├── lib/
│   ├── supabase.ts            # Supabase client
│   ├── auth.ts                # Auth utilities
│   ├── middleware.ts          # API middleware
│   └── auth-context.tsx       # Auth state management
├── DATABASE_INIT.sql          # Database schema
└── .env.local                 # Environment variables
```

---

## 🔌 API Reference

### Authentication

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register` | POST | Register new user |
| `/api/auth/login` | POST | User login |
| `/api/auth/verify-email` | POST | Verify email with token |
| `/api/auth/logout` | POST | Logout user |
| `/api/auth/token/refresh` | POST | Refresh access token |
| `/api/auth/password-reset` | POST | Request password reset |
| `/api/auth/password-reset/confirm` | POST | Confirm password reset |
| `/api/auth/password-change` | POST | Change password |

### Users

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/users/me` | GET | Get current user |
| `/api/users/me` | PATCH | Update profile |
| `/api/users/[id]` | GET | Get user profile |
| `/api/users/[id]/follow` | POST | Follow user |
| `/api/users/[id]/follow` | DELETE | Unfollow user |
| `/api/users/[id]/followers` | GET | Get followers |
| `/api/users/[id]/following` | GET | Get following |

### Posts

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/posts` | GET | List posts (paginated) |
| `/api/posts` | POST | Create post |
| `/api/posts/[id]` | GET | Get post details |
| `/api/posts/[id]` | PATCH | Update post |
| `/api/posts/[id]` | DELETE | Delete post |
| `/api/posts/[id]/like` | POST | Like post |
| `/api/posts/[id]/like` | DELETE | Unlike post |
| `/api/posts/[id]/comments` | GET | Get comments |
| `/api/posts/[id]/comments` | POST | Add comment |

### Feed & Notifications

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/feed` | GET | Get personalized feed |
| `/api/notifications` | GET | Get notifications |
| `/api/notifications/[id]/mark-read` | PATCH | Mark as read |

### Admin (Requires Admin Role)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/admin/users` | GET | List all users |
| `/api/admin/users/[id]/deactivate` | POST | Toggle user active status |
| `/api/admin/posts` | GET | List all posts |
| `/api/admin/stats` | GET | Platform statistics |

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: Next.js 13.5.1 (App Router)
- **Language**: TypeScript 5.2
- **Styling**: Tailwind CSS 3.3.3
- **UI Components**: shadcn/ui (Radix UI)
- **Icons**: Lucide React
- **Forms**: React Hook Form
- **Notifications**: Sonner

### Backend
- **Runtime**: Next.js API Routes
- **Database**: PostgreSQL (Supabase)
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcryptjs
- **Storage**: Supabase Storage
- **Real-time**: Supabase Realtime

### Development
- **Package Manager**: npm
- **Linting**: ESLint
- **Type Checking**: TypeScript

---

## 🔒 Security Features

1. **Authentication**
   - JWT tokens with expiration
   - Refresh token mechanism
   - Token blacklisting on logout
   - Password hashing with bcryptjs

2. **Database Security**
   - Row Level Security (RLS) on all tables
   - Foreign key constraints
   - Input validation
   - SQL injection protection

3. **Access Control**
   - JWT verification on protected routes
   - Admin-only endpoint checks
   - User ownership verification
   - Privacy settings (public/private/followers-only)

4. **Validation**
   - Email format validation
   - Username validation (3-30 chars, alphanumeric + underscore)
   - Password strength (8+ chars, uppercase, number)
   - Content length limits

---

## ⚡ Performance Optimizations

- **Database Indexes**: All frequently queried columns indexed
- **Query Optimization**: Batched queries to avoid N+1 problems
- **Pagination**: Default 10 items per page
- **Real-time Updates**: Supabase Realtime for instant UI updates
- **Optimistic UI**: Immediate feedback on user actions
- **Code Splitting**: Next.js automatic code splitting

---

## 🚢 Deployment

### Deploy to Vercel (Recommended)

1. Push your code to GitHub
2. Go to [Vercel](https://vercel.com)
3. Click "New Project"
4. Import your repository
5. Add environment variables (same as `.env.local`)
6. Click "Deploy"

### Environment Variables for Production

Make sure to set these in Vercel:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_JWT_SECRET`
- `JWT_SECRET` (use a strong random value!)
- `JWT_REFRESH_SECRET` (use a strong random value!)
- `SETUP_KEY` (use a strong random value!)

### Post-Deployment Checklist

- [ ] Run database initialization SQL
- [ ] Enable Realtime for tables
- [ ] Create storage bucket and policies
- [ ] Initialize admin account
- [ ] Test authentication flow
- [ ] Test all features
- [ ] Set up monitoring/logging
- [ ] Configure custom domain
- [ ] Enable SSL/HTTPS

---

## 🐛 Troubleshooting

### "Failed to fetch comments" or 500 errors
- Make sure `SUPABASE_JWT_SECRET` is set in `.env.local`
- Restart your development server after adding it
- Log out and log back in to get a new token

### "No suitable key or wrong key type"
- This means the JWT secret is missing or incorrect
- Verify you copied the correct JWT Secret from Supabase Dashboard → API → JWT Settings

### Image upload fails
- Ensure the `post-images` bucket exists in Supabase Storage
- Verify the bucket is set to Public
- Check that storage policies are created (see Setup Storage Bucket section)

### Real-time notifications not working
- Enable Realtime replication for `notifications` table
- Make sure `SUPABASE_JWT_SECRET` is set
- Check browser console for errors

### "Unauthorized" errors
- Include `Authorization: Bearer {token}` header in requests
- Token may have expired - try logging in again
- Check that the token is valid and not blacklisted

---

## 📚 Additional Documentation

- **[SETUP.md](./SETUP.md)** - Detailed setup instructions
- **[PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md)** - Complete project documentation
- **[SUPABASE_STORAGE_SETUP.md](./SUPABASE_STORAGE_SETUP.md)** - Storage configuration guide
- **[DATABASE_INIT.sql](./DATABASE_INIT.sql)** - Database schema

---

## 🎯 Future Enhancements

- [ ] Direct messaging system
- [ ] Search functionality (users, posts, hashtags)
- [ ] Trending topics
- [ ] User blocking/reporting
- [ ] Two-factor authentication
- [ ] Advanced analytics
- [ ] Media galleries
- [ ] Repost/share functionality
- [ ] Mobile app (React Native)

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 💬 Support

For issues or questions:
1. Check the [Troubleshooting](#-troubleshooting) section
2. Review the error message in the API response
3. Check browser console for client-side errors
4. Review server logs for backend errors

---

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org) - The React Framework
- [Supabase](https://supabase.com) - Open Source Firebase Alternative
- [shadcn/ui](https://ui.shadcn.com) - Beautiful UI Components
- [Tailwind CSS](https://tailwindcss.com) - Utility-First CSS Framework

---

**Built with ❤️ using Next.js and Supabase**
