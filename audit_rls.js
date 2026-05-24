const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

async function run() {
    let supabaseUrl = '';
    let supabaseServiceKey = '';

    try {
        const envPath = path.join(__dirname, '.env.local');
        const envContent = fs.readFileSync(envPath, 'utf8');
        envContent.split('\n').forEach(line => {
            const [key, ...values] = line.split('=');
            if (!key) return;
            const value = values.join('=').trim().replace(/^["']|["']$/g, '');
            if (key.trim() === 'NEXT_PUBLIC_SUPABASE_URL') supabaseUrl = value;
            if (key.trim() === 'SUPABASE_SERVICE_ROLE_KEY') supabaseServiceKey = value;
        });
    } catch (err) {
        console.error('Error reading env:', err.message);
    }

    if (!supabaseUrl || !supabaseServiceKey) {
        console.error('Missing env vars');
        return;
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('--- Policies (Querying pg_policies) ---');
    try {
        const { data: policies, error: polError } = await supabase
            .from('pg_policies')
            .select('*')
            .in('tablename', ['companies', 'user_profiles']);

        if (polError) {
            console.error('Policy Error:', polError);
        } else {
            console.log('Policies:');
            policies.forEach(p => {
                console.log(`Table: ${p.tablename}, Name: ${p.policyname}, Cmd: ${p.cmd}, Using: ${p.using}, Check: ${p.with_check}`);
            });
        }
    } catch (err) {
        console.error('Policy Query Exception:', err.message);
    }

    console.log('--- Altair Account State ---');
    try {
        const { data: userData, error: userError } = await supabase.auth.admin.listUsers();
        if (userError) {
            console.error('User List Error:', userError);
        } else {
            const altair = userData.users.find(u => u.email.includes('altair'));
            if (altair) {
                console.log('User ID:', altair.id);
                const { data: profile } = await supabase.from('user_profiles').select('*').eq('id', altair.id).single();
                console.log('Profile:', profile);
                if (profile?.company_id) {
                    const { data: company } = await supabase.from('companies').select('*').eq('id', profile.company_id).single();
                    console.log('Company:', company);
                } else {
                    console.log('No company_id in profile.');
                }
            } else {
                console.log('Altair user not found.');
            }
        }
    } catch (err) {
        console.error('State Check Exception:', err.message);
    }
}

run();
