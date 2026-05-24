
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
// Use Service Role to guarantee full visibility
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) { console.error('Supabase URL or Key not found'); process.exit(1); }

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
    console.log('--- ALL USER PROFILES ---');

    const { data: users, error } = await supabase
        .from('user_profiles')
        .select(`
            email, 
            full_name, 
            role, 
            company:companies(name)
        `)
        .order('role', { ascending: true });

    if (error) {
        console.error('Error fetching users:', error);
    } else {
        // Simple log for reliability
        users.forEach(u => {
            console.log(`[${u.role.toUpperCase()}] ${u.email} (${u.full_name}) - Empresa: ${u.company?.name}`);
        });
    }
}
main();
