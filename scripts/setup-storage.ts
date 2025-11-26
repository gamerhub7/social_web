
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// Load environment variables manually
const loadEnv = (filePath: string) => {
    console.log(`Loading env from: ${filePath}`);
    if (fs.existsSync(filePath)) {
        const envConfig = fs.readFileSync(filePath, 'utf8');
        const lines = envConfig.split(/\r?\n/);
        console.log(`Found ${lines.length} lines in ${filePath}`);
        lines.forEach((line) => {
            const trimmedLine = line.trim();
            if (!trimmedLine || trimmedLine.startsWith('#')) return;

            const match = trimmedLine.match(/^([^=]+)=(.*)$/);
            if (match) {
                const key = match[1].trim();
                const value = match[2].trim().replace(/^["']|["']$/g, ''); // Remove quotes
                process.env[key] = value;
                console.log(`Loaded key: ${key}`);
            } else {
                console.log(`Skipped line: ${trimmedLine.substring(0, 10)}...`);
            }
        });
    } else {
        console.log(`File not found: ${filePath}`);
    }
};

loadEnv(path.resolve(process.cwd(), '.env'));
loadEnv(path.resolve(process.cwd(), '.env.local'));

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
    console.error('❌ Missing Supabase credentials in .env or .env.local');
    if (!supabaseUrl) console.error('   Missing: NEXT_PUBLIC_SUPABASE_URL');
    if (!serviceKey) console.error('   Missing: SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey);

async function setupStorage() {
    console.log('🔄 Checking Supabase storage buckets...');

    const bucketName = 'post-images';
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();

    if (listError) {
        console.error('❌ Failed to list buckets:', listError.message);
        process.exit(1);
    }

    const bucketExists = buckets?.find(b => b.name === bucketName);

    if (bucketExists) {
        console.log(`✅ Bucket '${bucketName}' already exists.`);
    } else {
        console.log(`Bucket '${bucketName}' not found. Creating...`);
        const { data, error: createError } = await supabase.storage.createBucket(bucketName, {
            public: true,
            fileSizeLimit: 2097152, // 2MB
            allowedMimeTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp']
        });

        if (createError) {
            console.error(`❌ Failed to create bucket: ${createError.message}`);
            process.exit(1);
        }
        console.log(`✅ Bucket '${bucketName}' created successfully.`);
    }

    console.log('\n✅ Storage setup complete! Note: You may still need to verify RLS policies in the Supabase Dashboard if uploads fail.');
}

setupStorage().catch((err) => {
    console.error('❌ Unexpected error:', err);
    process.exit(1);
});
