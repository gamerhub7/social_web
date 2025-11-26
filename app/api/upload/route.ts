import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse } from '@/lib/api-response';

export async function POST(req: NextRequest) {
    try {
        // 1. Authenticate the user
        const auth = await authenticateToken(req);
        if (auth.error || !auth.userId) {
            return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
        }

        // 2. Get the file from the request
        const formData = await req.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return jsonResponse(errorResponse('No file provided'), 400);
        }

        // 3. Validate file type and size
        if (!file.type.startsWith('image/')) {
            return jsonResponse(errorResponse('File must be an image'), 400);
        }

        if (file.size > 2 * 1024 * 1024) {
            return jsonResponse(errorResponse('Image must be less than 2MB'), 400);
        }

        // 4. Generate a unique filename
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        // 5. Upload to Supabase Storage using Admin client (bypasses RLS)
        // Convert File to ArrayBuffer for upload
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        console.log('Uploading to Supabase Storage:', {
            bucket: 'post-images',
            filePath,
            contentType: file.type,
            size: buffer.length,
            hasServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY
        });

        const { error: uploadError } = await supabaseAdmin.storage
            .from('post-images')
            .upload(filePath, buffer, {
                contentType: file.type,
                upsert: false,
                duplex: 'half'
            } as any); // Cast to any to avoid type errors if duplex isn't in the definition yet

        if (uploadError) {
            console.error('Supabase storage upload error:', uploadError);
            return jsonResponse(errorResponse(`Failed to upload image to storage: ${uploadError.message}`), 500);
        }

        // 6. Get Public URL
        const { data } = supabaseAdmin.storage
            .from('post-images')
            .getPublicUrl(filePath);

        return jsonResponse(
            successResponse({
                url: data.publicUrl
            }, 'Image uploaded successfully'),
            200
        );

    } catch (error: any) {
        console.error('Upload API error:', error);
        return jsonResponse(
            errorResponse(error.message || 'Internal server error'),
            500
        );
    }
}
