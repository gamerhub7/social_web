import { NextRequest, NextResponse } from 'next/server';
import * as jwt from 'jsonwebtoken';

export async function GET(req: NextRequest) {
    const token = req.headers.get('authorization')?.split(' ')[1];
    const secret = process.env.SUPABASE_JWT_SECRET;
    const oldSecret = process.env.JWT_SECRET;

    let decoded = null;
    let verifyError = null;

    if (token && secret) {
        try {
            decoded = jwt.verify(token, secret);
        } catch (e: any) {
            verifyError = e.message;
        }
    }

    return NextResponse.json({
        env: {
            SUPABASE_JWT_SECRET_SET: !!secret,
            SUPABASE_JWT_SECRET_LENGTH: secret?.length,
            JWT_SECRET_SET: !!oldSecret,
            NEXT_PUBLIC_SUPABASE_URL_SET: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        },
        token: {
            provided: !!token,
            decoded_with_secret: !!decoded,
            claims: decoded,
            error: verifyError
        }
    });
}
