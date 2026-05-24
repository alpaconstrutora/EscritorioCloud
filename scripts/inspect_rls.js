
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load env vars
const envPath = path.resolve(__dirname, '../.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) {
        env[key.trim()] = value.trim().replace(/^["']|["']$/g, '');
    }
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
    console.log('--- AUDITING RLS POLICIES ---');

    // We'll use a raw query to check pg_policies
    // Note: To run raw SQL via JS, we might need a specific RPC or just use the CLI if possible
    // Since CLI -query failed, let's try to query a system table if allowed via service key

    const { data: policies, error } = await supabase
        .from('pg_policies')
        .select('*')
        .eq('tablename', 'user_profiles');

    if (error) {
        // If pg_policies is not exposed (security), we try to verify by creating a test policy
        console.error('Cannot read pg_policies directly from SDK. Trying another way...');

        // Let's check the user profile one more time
        const { data: profile } = await supabase.from('user_profiles').select('*').eq('email', 'altair.rosa@alpaconstrutora.com.br').single();
        console.log('User profile in DB:', profile ? 'EXISTS' : 'NOT FOUND');
        if (profile) {
            console.log(`- ID: ${profile.id}`);
            console.log(`- Role: ${profile.role}`);
            console.log(`- Name: ${profile.full_name}`);
        }
    } else {
        console.log(`Found ${policies.length} policies for user_profiles:`);
        policies.forEach(p => console.log(`- ${p.policyname} (${p.cmd}): ${p.qual}`));
    }
}

main();
