# Supabase Storage Setup Guide

## Problem
The image upload is failing because the `post-images` storage bucket doesn't exist in your Supabase project yet.

## Solution: Create the Storage Bucket

### Step 1: Go to Supabase Dashboard
1. Open your browser and go to [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Select your project

### Step 2: Create Storage Bucket
1. In the left sidebar, click on **Storage**
2. Click the **"New bucket"** button
3. Fill in the details:
   - **Name**: `post-images` (must match exactly what's in the code)
   - **Public bucket**: ✅ **Check this box** (so images can be viewed publicly)
   - **File size limit**: 2MB (optional, but recommended)
   - **Allowed MIME types**: `image/*` (optional, but recommended)
4. Click **"Create bucket"**

### Step 3: Set Bucket Policies (Important!)
After creating the bucket, you need to set up policies so users can upload and view images:

1. Click on the `post-images` bucket
2. Go to the **"Policies"** tab
3. Click **"New Policy"**

#### Policy 1: Allow Public Read Access
- **Policy name**: `Public read access`
- **Allowed operation**: `SELECT`
- **Target roles**: `public`
- **Policy definition**: 
  ```sql
  true
  ```
- Click **"Review"** then **"Save policy"**

#### Policy 2: Allow Authenticated Users to Upload
- **Policy name**: `Authenticated users can upload`
- **Allowed operation**: `INSERT`
- **Target roles**: `authenticated`
- **Policy definition**:
  ```sql
  true
  ```
- Click **"Review"** then **"Save policy"**

#### Policy 3: Allow Users to Delete Their Own Images (Optional)
- **Policy name**: `Users can delete their uploads`
- **Allowed operation**: `DELETE`
- **Target roles**: `authenticated`
- **Policy definition**:
  ```sql
  true
  ```
- Click **"Review"** then **"Save policy"**

### Step 4: Test the Upload
1. Go back to your application
2. Try uploading an image again
3. It should now work! ✅

## Alternative: Quick Setup via SQL

If you prefer, you can run this SQL in the Supabase SQL Editor:

\`\`\`sql
-- Create the storage bucket (if using SQL Editor, you still need to create bucket via UI)
-- Then run these policies:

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

-- Allow users to delete their own uploads
CREATE POLICY "Users can delete their uploads"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'post-images');
\`\`\`

## Troubleshooting

### Still getting errors?
1. **Check your .env.local file** - Make sure you have:
   - `NEXT_PUBLIC_SUPABASE_URL=your-project-url`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key`

2. **Check browser console** - Look for specific error messages

3. **Verify bucket name** - Must be exactly `post-images` (lowercase, with hyphen)

4. **Check file size** - Images must be under 2MB

5. **Check file type** - Only image files are allowed
