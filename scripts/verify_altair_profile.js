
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
    const email = 'altair.rosa@alpaconstrutora.com.br';
    console.log(`Checking profile for: ${email}`);

    const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('email', email)
        .single();

    if (error) {
        console.error('Error fetching profile:', error);
    } else {
        console.log('Profile found:');
        console.log(`ID: ${profile.id}`);
        console.log(`Full Name: ${profile.full_name}`);
        console.log(`Role: ${profile.role}`);
        console.log(`Company ID: ${profile.company_id}`);
    }
}

main();
