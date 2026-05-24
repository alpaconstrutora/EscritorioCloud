const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Read .env.local manually
let supabaseUrl = '';
let supabaseKey = '';
let supabaseServiceKey = '';

try {
    const envPath = path.join(__dirname, '.env.local');
    const envContent = fs.readFileSync(envPath, 'utf8');

    envContent.split('\n').forEach(line => {
        const [key, ...values] = line.split('=');
        if (!key) return;
        const value = values.join('=').trim().replace(/^["']|["']$/g, '');

        if (key.trim() === 'NEXT_PUBLIC_SUPABASE_URL') supabaseUrl = value;
        if (key.trim() === 'NEXT_PUBLIC_SUPABASE_ANON_KEY') supabaseKey = value;
        if (key.trim() === 'SUPABASE_SERVICE_ROLE_KEY') supabaseServiceKey = value;
    });
} catch (err) {
    console.error('Error reading .env.local:', err.message);
}

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing env vars (URL or Service Key not found in .env.local)');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function run() {
    console.log('Connecting to Supabase...');

    // 1. List users
    const { data: { users }, error } = await supabase.auth.admin.listUsers();
    if (error) {
        console.error('Error listing users:', error);
        return;
    }

    if (!users || users.length === 0) {
        console.log('No users found.');
        return;
    }

    console.log(`Found ${users.length} users.`);

    // 2. Find target user
    // Prioritize typical dev emails or recently created
    const targetUser = users.find(u => u.email.includes('altair')) || users[0];
    console.log(`Resetting onboarding for user: ${targetUser.email} (ID: ${targetUser.id})`);

    // 3. Find company
    const { data: profile } = await supabase
        .from('user_profiles')
        .select('company_id')
        .eq('id', targetUser.id)
        .single();

    if (!profile || !profile.company_id) {
        console.log('No company found/linked for this user.');
        return;
    }

    // 4. Reset
    const { error: updateError } = await supabase
        .from('companies')
        .update({
            onboarding_step: 'start',
            status: 'draft',
            // Reset V2 fields too
            terms_accepted_at: null,
            payment_status: 'pending',
            payment_method: null
        })
        .eq('id', profile.company_id);

    if (updateError) {
        console.error('Error updating company:', updateError);
    } else {
        console.log('✅ RESTART SUCCESS: Onboarding reset to step "start".');
    }
}

run();
