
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
    console.log('--- RESETTING PASSWORDS FOR CLIENTS ---');

    const users = [
        'alpaconstrutora@gmail.com',
        'financeiro@alpaconstrutora.com.br'
    ];

    for (const email of users) {
        console.log(`Resetting ${email}...`);

        // Find user by email
        const { data: { users: authUsers }, error: listError } = await supabase.auth.admin.listUsers();
        const user = authUsers.find(u => u.email === email);

        if (user) {
            const { error: resetError } = await supabase.auth.admin.updateUserById(
                user.id,
                { password: 'password123', email_confirm: true }
            );

            if (resetError) {
                console.error(`Error resetting ${email}:`, resetError);
            } else {
                console.log(`[SUCCESS] ${email} reset to 'password123' and confirmed.`);
            }
        } else {
            console.log(`[MISSING] User ${email} not found in Auth.`);
        }
    }
}

main();
