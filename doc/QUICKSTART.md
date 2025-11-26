# SocialConnect - Quick Start Guide

## 1. Prerequisites
- Node.js 16+
- npm or yarn
- Supabase account
- Git

## 2. Clone & Install
```bash
git clone <your-repo-url>
cd project
npm install
```

## 3. Environment Setup
Create `.env` file:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
JWT_SECRET=dev-jwt-secret
JWT_REFRESH_SECRET=dev-refresh-secret
SETUP_KEY=dev-setup-key
```

Get these from your Supabase project settings.

## 4. Database Setup
Go to your Supabase SQL Editor and run the SQL from `DATABASE_INIT.sql`.

This creates all tables with proper indexes and RLS policies.

## 5. Initialize Admin
After database setup, create the admin account:
```bash
curl -X POST http://localhost:3000/api/setup/init-admin \
  -H "Content-Type: application/json" \
  -d '{"setupKey": "dev-setup-key"}'
```

Or wait until the app starts and make the request then.

Admin Credentials:
- Email: `admin@socialconnect.local`
- Username: `admin`
- Password: `AdminPass123!`

## 6. Start Development Server
```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## 7. First Steps in the App

### Create a User Account
1. Go to `/auth/register`
2. Fill in email, username, password
3. Verify email with token
4. Login with credentials

### Verify Email
1. Check application logs or database for verification token
2. Go to `/auth/verify-email`
3. Enter token and submit

### Access Dashboard
1. Login successfully
2. Redirected to `/dashboard` (feed)
3. Create your first post!

### Try Admin Features
1. Login with admin credentials
2. Click "Admin" in sidebar
3. View user/post management

## 8. Test the APIs

### Register User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "username": "testuser",
    "password": "TestPass123!",
    "first_name": "Test",
    "last_name": "User"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPass123!"
  }'
```

Copy the `accessToken` from response.

### Create Post
```bash
curl -X POST http://localhost:3000/api/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "content": "Hello SocialConnect!",
    "category": "general"
  }'
```

### Get Feed
```bash
curl -X GET http://localhost:3000/api/feed \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 9. Build for Production
```bash
npm run build
npm start
```

## 10. Deploy to Vercel

### Via GitHub
1. Push to GitHub
2. Import repo in Vercel
3. Set environment variables
4. Deploy!

### Manual
```bash
npm install -g vercel
vercel --prod
```

Set env vars when prompted.

## Common Issues

### "Email already exists"
Use a different email address

### "Invalid token"
Re-login to get new token

### "Database connection error"
Check Supabase URL and keys in .env

### "Unauthorized"
Include `Authorization: Bearer {token}` header

### Build errors
Run `npm run build` to see detailed errors

## Project Structure
- `/app/api` - API endpoints
- `/app/dashboard` - Protected app pages
- `/app/auth` - Auth pages
- `/lib` - Utilities and Supabase setup
- `/components` - UI components

## Key Files
- `SETUP.md` - Detailed setup instructions
- `DATABASE_INIT.sql` - Database schema
- `PROJECT_STRUCTURE.md` - Full project documentation

## Next Steps
1. Customize branding/colors
2. Add image upload for posts/avatars
3. Implement more notification types
4. Add search functionality
5. Set up analytics
6. Configure email service for verification

## Support Resources
- [Next.js Docs](https://nextjs.org)
- [Supabase Docs](https://supabase.com/docs)
- [Tailwind CSS Docs](https://tailwindcss.com)
- [shadcn/ui Docs](https://ui.shadcn.com)

## Production Checklist
- [ ] Change JWT_SECRET to strong random value
- [ ] Change SETUP_KEY to strong random value
- [ ] Set strong database passwords
- [ ] Enable HTTPS/SSL
- [ ] Set up backups
- [ ] Configure error logging
- [ ] Set up monitoring
- [ ] Test all features
- [ ] Update privacy policy
- [ ] Set up support email

You're ready to go! Happy coding! 🚀
