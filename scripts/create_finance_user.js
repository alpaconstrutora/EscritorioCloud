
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
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY; // MUST be service role

if (!supabaseUrl || !supabaseKey) {
    console.error('Supabase URL or Service Role Key not found');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
    const email = 'financeiro@alpaconstrutora.com.br';
    const password = 'password123'; // Default password

    console.log(`Creating user: ${email}...`);

    // 1. Create Auth User
    const { data: { user }, error: createError } = await supabase.auth.admin.createUser({
        email: email,
        password: password,
        email_confirm: true
    });

    if (createError) {
        console.error('Error creating auth user:', createError);
        return;
    }

    console.log(`User created! ID: ${user.id}`);

    // 2. Get Alpa Construtora Company ID
    const { data: company } = await supabase
        .from('companies')
        .select('id')
        .eq('name', 'Alpa Construtora')
        .single();

    if (!company) {
        console.error('Alpa Construtora company not found!');
        return;
    }

    // 3. Create Profile
    const { error: profileError } = await supabase
        .from('user_profiles')
        .upsert({
            id: user.id,
            email: email,
            full_name: 'Financeiro Alpa',
            role: 'member',
            company_id: company.id
        });

    if (profileError) {
        console.error('Error creating profile:', profileError);
    } else {
        console.log('Profile created successfully linked to Alpa Construtora!');
    }
}

main();
