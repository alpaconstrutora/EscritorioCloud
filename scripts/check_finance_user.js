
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
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
    console.log('--- CHECKING FINANCEIRO USER ---');
    const email = 'financeiro@alpaconstrutora.com.br';

    // 1. Check Auth
    const { data: { users }, error: authError } = await supabase.auth.admin.listUsers();
    const financeiroAuth = users.find(u => u.email === email);

    if (financeiroAuth) {
        console.log(`[OK] Auth User found: ${financeiroAuth.id}`);

        // 2. Check Profile
        const { data: profile, error: profError } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('id', financeiroAuth.id)
            .single();

        if (profile) {
            console.log(`[OK] Profile found: Role=${profile.role}, Company=${profile.company_id}`);
        } else {
            console.log(`[MISSING] Profile NOT found for ID ${financeiroAuth.id}`);
            console.error(profError);
        }
    } else {
        console.log(`[MISSING] Auth User NOT found for ${email}`);
    }
}

main();
