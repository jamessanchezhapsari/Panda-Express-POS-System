// Script to create test customer accounts
import pkg from 'pg';
const { Pool } = pkg;
import bcrypt from 'bcrypt';

const pool = new Pool({
  connectionString: 'postgresql://team_33:heavytoe33@csce-315-db.engr.tamu.edu:5432/team_33_db',
  ssl: { rejectUnauthorized: false }
});

async function createTestCustomer() {
  console.log('Creating test customer account...\n');
  
  try {
    // Hash the password "password123"
    const passwordHash = await bcrypt.hash('password123', 10);
    console.log('Password hashed successfully');
    
    // Check if user already exists
    const checkResult = await pool.query(
      `SELECT user_id, email FROM app_user2 WHERE email = $1`,
      ['test@test.com']
    );
    
    if (checkResult.rows.length > 0) {
      console.log('\n⚠️  Customer already exists!');
      console.log('Email: test@test.com');
      console.log('User ID:', checkResult.rows[0].user_id);
      console.log('\nUpdating password...');
      
      await pool.query(
        `UPDATE app_user2 
         SET password_hash = $1, is_active = true, role = 'customer'
         WHERE email = $2`,
        [passwordHash, 'test@test.com']
      );
      console.log('✅ Password updated!\n');
    } else {
      console.log('Creating new customer...');
      const result = await pool.query(
        `INSERT INTO app_user2 (email, full_name, password_hash, role, is_active, points)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING user_id, email, full_name, points`,
        ['test@test.com', 'Test Customer', passwordHash, 'customer', true, 0]
      );
      
      console.log('\n✅ Customer created successfully!\n');
      console.log('User ID:', result.rows[0].user_id);
    }
    
    console.log('═══════════════════════════════════════');
    console.log('Test Customer Credentials:');
    console.log('═══════════════════════════════════════');
    console.log('Email:    test@test.com');
    console.log('Password: password123');
    console.log('═══════════════════════════════════════\n');
    
    // Verify the account can be used
    const verify = await pool.query(
      `SELECT user_id, email, full_name, role, is_active, points 
       FROM app_user2 
       WHERE email = $1 AND role = 'customer'`,
      ['test@test.com']
    );
    
    if (verify.rows.length > 0) {
      const user = verify.rows[0];
      console.log('✅ Verification successful!');
      console.log('Account details:');
      console.log('  - User ID:', user.user_id);
      console.log('  - Name:', user.full_name);
      console.log('  - Role:', user.role);
      console.log('  - Active:', user.is_active);
      console.log('  - Points:', user.points);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

createTestCustomer();
