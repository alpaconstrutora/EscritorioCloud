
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
    console.log('--- DEBUGGING USERS (SIMPLE LOG) ---');

    // List ALL users in AUTH (not profiles)
    const { data: { users: authUsers }, error: authError } = await supabase.auth.admin.listUsers();

    if (authError) {
        console.error('Error fetching auth users:', authError);
    } else {
        console.log(`Found ${authUsers.length} AUTH users:`);
        authUsers.forEach(u => console.log(`- [AUTH] ${u.email} | ID: ${u.id}`));
    }

    // List ALL users in profiles
    const { data: users, error } = await supabase
        .from('user_profiles')
        .select('*');

    if (error) {
        console.error('Error fetching users:', error);
    } else {
        console.log(`Found ${users.length} users:`);
        users.forEach(u => console.log(`- ${u.email} | CID: ${u.company_id} | Role: ${u.role}`));
    }

    // List ALL Correspondences
    const { data: corrs } = await supabase
        .from('correspondences')
        .select('id, company_id, subject, status');

    console.log(`\nFound ${corrs?.length} correspondences:`);
    corrs.forEach(c => console.log(`- [${c.status}] ${c.subject} | CID: ${c.company_id}`));
}

main();
