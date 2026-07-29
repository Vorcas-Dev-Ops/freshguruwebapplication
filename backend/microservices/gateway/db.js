const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

const dotenvPath = path.join(__dirname, '.env');
console.log('Dotenv path:', dotenvPath);
console.log('Dotenv file exists:', fs.existsSync(dotenvPath));
if (fs.existsSync(dotenvPath)) {
  console.log('Dotenv contents:\n', fs.readFileSync(dotenvPath, 'utf8'));
}

require('dotenv').config({ path: dotenvPath, override: true });

console.log('Database config debug:', {
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  passwordType: typeof process.env.DB_PASSWORD,
  passwordVal: process.env.DB_PASSWORD ? `[length: ${process.env.DB_PASSWORD.length}]` : 'undefined',
  port: process.env.DB_PORT,
});

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

const initDb = async () => {
  const client = await pool.connect();
  try {
    

    // Create admins table
    await client.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'Main Admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create admin_logs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS admin_logs (
        id SERIAL PRIMARY KEY,
        admin_id INTEGER REFERENCES admins(id) ON DELETE CASCADE,
        login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        logout_time TIMESTAMP,
        session_token TEXT
      );
    `);

    // Create partners table
    await client.query(`
      CREATE TABLE IF NOT EXISTS partners (
        id SERIAL PRIMARY KEY,
        partner_id VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        email VARCHAR(255),
        shop_name VARCHAR(255),
        business_name VARCHAR(255),
        type VARCHAR(100),
        location VARCHAR(255),
        referral_code VARCHAR(50),
        status VARCHAR(50) DEFAULT 'pending',
        credit_balance DECIMAL(15,2) DEFAULT 0.00,
        loyalty_points INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create activity_logs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id SERIAL PRIMARY KEY,
        admin_id INTEGER REFERENCES admins(id) ON DELETE CASCADE,
        action VARCHAR(255) NOT NULL,
        entity_name VARCHAR(255),
        details TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create categories table
    await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create products table
    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        sku VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        hsn VARCHAR(50),
        category VARCHAR(100) NOT NULL,
        purchase_price DECIMAL(15,2) DEFAULT 0.00,
        retail_price DECIMAL(15,2) DEFAULT 0.00,
        discount DECIMAL(5,2) DEFAULT 0.00,
        unit VARCHAR(50) DEFAULT 'kg',
        quantity INTEGER DEFAULT 0,
        min_quantity INTEGER DEFAULT 1,
        tax_type VARCHAR(50) DEFAULT 'GST 5%',
        enabled BOOLEAN DEFAULT TRUE,
        image_url TEXT,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create drivers table
    await client.query(`
      CREATE TABLE IF NOT EXISTS drivers (
        id SERIAL PRIMARY KEY,
        driver_id VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'Active',
        vehicle VARCHAR(100),
        contact VARCHAR(255),
        username VARCHAR(100) UNIQUE,
        password VARCHAR(255) NOT NULL,
        total_orders INTEGER DEFAULT 0,
        rating DECIMAL(3,1) DEFAULT 5.0,
        image_url TEXT,
        email VARCHAR(255) UNIQUE,
        aadhaar TEXT,
        vehicle_rc TEXT,
        driving_licence TEXT,
        vehicle_type VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create expenses table
    await client.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id SERIAL PRIMARY KEY,
        date DATE NOT NULL,
        category VARCHAR(100) NOT NULL,
        description TEXT,
        quantity VARCHAR(50),
        unit_price DECIMAL(15,2),
        amount DECIMAL(15,2) NOT NULL,
        added_by VARCHAR(255),
        edited_by VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create orders table
    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        order_id VARCHAR(50) UNIQUE NOT NULL,
        customer_name VARCHAR(255) NOT NULL,
        delivery_location TEXT NOT NULL,
        total_amount DECIMAL(15,2) NOT NULL,
        loyalty_points INTEGER DEFAULT 0,
        status VARCHAR(50) DEFAULT 'Ready for Dispatch',
        driver_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
        delivery_slot VARCHAR(100),
        zone VARCHAR(100),
        payment_status VARCHAR(50),
        payment_method VARCHAR(50),
        dispatch_time TIMESTAMP,
        reward_processed BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create reward_slabs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS reward_slabs (
        id SERIAL PRIMARY KEY,
        min_order_amount DECIMAL(15,2) NOT NULL,
        reward_percent DECIMAL(5,2) NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create coin_transactions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS coin_transactions (
        id SERIAL PRIMARY KEY,
        customer_id INTEGER REFERENCES partners(id) ON DELETE CASCADE,
        order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
        transaction_type VARCHAR(50) NOT NULL, -- Earned, Redeemed, Referral, Referral Reversed, Loyalty Reversed, Expired, Manual Adjustment
        coins DECIMAL(15,2) NOT NULL,
        status VARCHAR(50) DEFAULT 'Completed', -- Pending, Completed, Reversed
        remarks TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create customer_referrals table
    await client.query(`
      CREATE TABLE IF NOT EXISTS customer_referrals (
        id SERIAL PRIMARY KEY,
        referrer_customer_id INTEGER REFERENCES partners(id) ON DELETE CASCADE,
        referred_customer_id INTEGER REFERENCES partners(id) ON DELETE CASCADE,
        referral_code VARCHAR(50) NOT NULL,
        reward_coins DECIMAL(15,2) DEFAULT 0,
        status VARCHAR(50) DEFAULT 'Pending', -- Pending, Rewarded, Cancelled
        qualifying_order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
        rewarded_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);


    // Ensure columns exist (Manual migration for existing tables)
    try {
      await client.query('ALTER TABLE partners ADD COLUMN IF NOT EXISTS image_url TEXT');
      await client.query('ALTER TABLE partners ADD COLUMN IF NOT EXISTS aadhaar_url TEXT');
      await client.query('ALTER TABLE expenses ADD COLUMN IF NOT EXISTS added_by VARCHAR(255)');
      await client.query('ALTER TABLE expenses ADD COLUMN IF NOT EXISTS edited_by VARCHAR(255)');
      await client.query('ALTER TABLE admins ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT \'Main Admin\'');

      // Product table migrations
      await client.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS hsn VARCHAR(50)');
      await client.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS tax_type VARCHAR(50) DEFAULT \'GST 5%\'');
      await client.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS description TEXT');
      await client.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS sales_count INTEGER DEFAULT 0');
      await client.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS min_order_qty DECIMAL(10,2) DEFAULT 1.0');

      await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS zone VARCHAR(100)');
      await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_slot VARCHAR(100)');
      await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS reward_processed BOOLEAN DEFAULT FALSE');
      
      // Loyalty and Referral columns for partners
      await client.query('ALTER TABLE partners ADD COLUMN IF NOT EXISTS pending_coins DECIMAL(15,2) DEFAULT 0');
      await client.query('ALTER TABLE partners ADD COLUMN IF NOT EXISTS total_earned_coins DECIMAL(15,2) DEFAULT 0');
      await client.query('ALTER TABLE partners ADD COLUMN IF NOT EXISTS total_redeemed_coins DECIMAL(15,2) DEFAULT 0');
      await client.query('ALTER TABLE partners ADD COLUMN IF NOT EXISTS total_referral_coins DECIMAL(15,2) DEFAULT 0');
      
      // Orders redeemed coins
      await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS redeemed_coins DECIMAL(15,2) DEFAULT 0');
      
      // Loyalty settings additional columns
      await client.query('ALTER TABLE loyalty_settings ADD COLUMN IF NOT EXISTS coin_value DECIMAL(10,2) DEFAULT 1');
      await client.query('ALTER TABLE loyalty_settings ADD COLUMN IF NOT EXISTS max_redeem_percent DECIMAL(5,2) DEFAULT 100');
      await client.query('ALTER TABLE loyalty_settings ADD COLUMN IF NOT EXISTS minimum_redemption_order_amount DECIMAL(10,2) DEFAULT 0');
      await client.query('ALTER TABLE loyalty_settings ADD COLUMN IF NOT EXISTS allow_coupon_with_coins BOOLEAN DEFAULT TRUE');
      await client.query('ALTER TABLE loyalty_settings ADD COLUMN IF NOT EXISTS referral_enabled BOOLEAN DEFAULT TRUE');
      await client.query('ALTER TABLE loyalty_settings ADD COLUMN IF NOT EXISTS referral_reward_coins DECIMAL(10,2) DEFAULT 100');

      // Create order_items table
      await client.query(`
        CREATE TABLE IF NOT EXISTS order_items (
          id SERIAL PRIMARY KEY,
          order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
          product_id INTEGER REFERENCES products(id),
          product_name VARCHAR(255),
          quantity DECIMAL(10,2) NOT NULL,
          unit VARCHAR(50),
          price_at_order DECIMAL(15,2) NOT NULL
        );
      `);

      // Create backups table
      await client.query(`
        CREATE TABLE IF NOT EXISTS backups (
          id SERIAL PRIMARY KEY,
          filename VARCHAR(255) NOT NULL,
          type VARCHAR(50) NOT NULL,
          size BIGINT,
          status VARCHAR(50) DEFAULT 'Success',
          storage_location VARCHAR(100) DEFAULT 'Local',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create notifications table
      await client.query(`
        CREATE TABLE IF NOT EXISTS notifications (
          id SERIAL PRIMARY KEY,
          type VARCHAR(100) NOT NULL,
          title VARCHAR(255) NOT NULL,
          message TEXT NOT NULL,
          read BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create otps table
      await client.query(`
        CREATE TABLE IF NOT EXISTS otps (
          id SERIAL PRIMARY KEY,
          phone VARCHAR(20) NOT NULL,
          code VARCHAR(10) NOT NULL,
          expires_at TIMESTAMP NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create farm_inventory table
      await client.query(`
        CREATE TABLE IF NOT EXISTS farm_inventory (
          id VARCHAR(50) PRIMARY KEY,
          date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          name VARCHAR(255) NOT NULL,
          category VARCHAR(100) NOT NULL,
          source VARCHAR(255),
          qty DECIMAL(15,2) DEFAULT 0.00,
          push_qty DECIMAL(15,2) DEFAULT 0.00,
          unit VARCHAR(50) DEFAULT 'kg',
          purchase_rate DECIMAL(15,2) DEFAULT 0.00,
          target_price DECIMAL(15,2) DEFAULT 0.00,
          status VARCHAR(50) DEFAULT 'Pending',
          image_url TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create promotions table
      await client.query(`
        CREATE TABLE IF NOT EXISTS promotions (
          id SERIAL PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          image_url TEXT,
          discount_type VARCHAR(50),
          discount_value DECIMAL(10,2),
          campaign_type VARCHAR(50),
          target_audience JSONB,
          start_date TIMESTAMP,
          end_date TIMESTAMP,
          priority VARCHAR(50),
          status VARCHAR(50) DEFAULT 'Draft',
          reach INTEGER DEFAULT 0,
          views INTEGER DEFAULT 0,
          conversions INTEGER DEFAULT 0,
          revenue_generated DECIMAL(15,2) DEFAULT 0.00,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create support_conversations table
      await client.query(`
        CREATE TABLE IF NOT EXISTS support_conversations (
          id SERIAL PRIMARY KEY,
          customer_id VARCHAR(50) NOT NULL,
          customer_name VARCHAR(255),
          customer_phone VARCHAR(20),
          customer_email VARCHAR(255),
          active_order_id VARCHAR(50),
          assigned_admin_id INTEGER,
          status VARCHAR(50) DEFAULT 'OPEN',
          last_message TEXT,
          last_message_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          unread_count INTEGER DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create support_messages table
      await client.query(`
        CREATE TABLE IF NOT EXISTS support_messages (
          id SERIAL PRIMARY KEY,
          conversation_id INTEGER REFERENCES support_conversations(id) ON DELETE CASCADE,
          sender_type VARCHAR(20) NOT NULL, -- 'CUSTOMER' or 'ADMIN'
          sender_id VARCHAR(50) NOT NULL,
          message TEXT NOT NULL,
          message_type VARCHAR(20) DEFAULT 'TEXT',
          is_read BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } catch (e) {
      console.log('Columns might already exist or error during migration:', e.message);
    }

    try {
      await client.query("ALTER TABLE invoice_templates ADD COLUMN IF NOT EXISTS is_default BOOLEAN DEFAULT FALSE");
      await client.query("ALTER TABLE invoice_templates ADD COLUMN IF NOT EXISTS template_config JSONB DEFAULT '{}'::jsonb");
      await client.query("ALTER TABLE invoice_templates ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
      await client.query("ALTER TABLE invoice_layout_settings ADD COLUMN IF NOT EXISTS margins JSONB DEFAULT '{}'::jsonb");
      await client.query("ALTER TABLE invoice_layout_settings ADD COLUMN IF NOT EXISTS table_columns JSONB DEFAULT '{}'::jsonb");
      await client.query("ALTER TABLE invoice_layout_settings ADD COLUMN IF NOT EXISTS spacing JSONB DEFAULT '{}'::jsonb");
      await client.query("ALTER TABLE invoice_layout_settings ADD COLUMN IF NOT EXISTS text_sizes JSONB DEFAULT '{}'::jsonb");
      await client.query("ALTER TABLE invoice_layout_settings ADD COLUMN IF NOT EXISTS header_visibility JSONB DEFAULT '{}'::jsonb");
      await client.query("ALTER TABLE invoice_layout_settings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
      await client.query("ALTER TABLE invoice_color_settings ADD COLUMN IF NOT EXISTS header_color VARCHAR(50)");
      await client.query("ALTER TABLE invoice_color_settings ADD COLUMN IF NOT EXISTS border_color VARCHAR(50)");
      await client.query("ALTER TABLE invoice_color_settings ADD COLUMN IF NOT EXISTS table_color VARCHAR(50)");
      await client.query("ALTER TABLE invoice_color_settings ADD COLUMN IF NOT EXISTS tax_color VARCHAR(50)");
      await client.query("ALTER TABLE invoice_color_settings ADD COLUMN IF NOT EXISTS accent_color VARCHAR(50)");
      await client.query("ALTER TABLE invoice_color_settings ADD COLUMN IF NOT EXISTS footer_color VARCHAR(50)");
      await client.query("ALTER TABLE invoice_color_settings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
    } catch (e) {
      console.log('Invoice template migrations failed:', e.message);
    }

    try {

      // ── Settings tables ──────────────────────────────────────────────────
      await client.query(`
        CREATE TABLE IF NOT EXISTS company_settings (
          id SERIAL PRIMARY KEY,
          business_name VARCHAR(255) DEFAULT 'Fresh Guru Wholesale PVT LTD',
          gstin VARCHAR(50) DEFAULT '29AAAAA0000A1Z5',
          phone VARCHAR(30) DEFAULT '+91 98765 43210',
          email VARCHAR(255) DEFAULT 'ops@freshguru.in',
          website VARCHAR(255) DEFAULT 'www.freshguru.in',
          address TEXT DEFAULT 'Plot 42, Logistics Park, Bangalore - 560001',
          city VARCHAR(100) DEFAULT 'Bangalore',
          state VARCHAR(100) DEFAULT 'Karnataka',
          pincode VARCHAR(20) DEFAULT '560001',
          logo_url TEXT,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS delivery_settings (
          id SERIAL PRIMARY KEY,
          auto_assign BOOLEAN DEFAULT TRUE,
          otp_verification BOOLEAN DEFAULT TRUE,
          group_routes BOOLEAN DEFAULT FALSE,
          live_tracking BOOLEAN DEFAULT TRUE,
          base_charge DECIMAL(10,2) DEFAULT 30,
          free_above DECIMAL(10,2) DEFAULT 500,
          per_km_charge DECIMAL(10,2) DEFAULT 5,
          max_radius INTEGER DEFAULT 15,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS inventory_settings (
          id SERIAL PRIMARY KEY,
          low_stock_alert BOOLEAN DEFAULT TRUE,
          auto_deduct BOOLEAN DEFAULT TRUE,
          damaged_stock_tracking BOOLEAN DEFAULT FALSE,
          threshold_vegetables INTEGER DEFAULT 10,
          threshold_fruits INTEGER DEFAULT 10,
          threshold_dairy INTEGER DEFAULT 10,
          threshold_grains INTEGER DEFAULT 10,
          threshold_herbs INTEGER DEFAULT 10,
          threshold_organic INTEGER DEFAULT 10,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS order_settings (
          id SERIAL PRIMARY KEY,
          cancel_after_pack BOOLEAN DEFAULT FALSE,
          partial_delivery BOOLEAN DEFAULT TRUE,
          moq_enforced BOOLEAN DEFAULT TRUE,
          lock_packed BOOLEAN DEFAULT TRUE,
          min_order_amount DECIMAL(10,2) DEFAULT 100,
          max_order_amount DECIMAL(10,2) DEFAULT 50000,
          default_moq DECIMAL(10,2) DEFAULT 1,
          cancellation_window INTEGER DEFAULT 2,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS payment_settings (
          id SERIAL PRIMARY KEY,
          cod_enabled BOOLEAN DEFAULT TRUE,
          credit_enabled BOOLEAN DEFAULT TRUE,
          upi_enabled BOOLEAN DEFAULT TRUE,
          card_enabled BOOLEAN DEFAULT FALSE,
          upi_id VARCHAR(100) DEFAULT 'freshguru@upi',
          account_holder VARCHAR(255) DEFAULT 'Fresh Guru Wholesale',
          bank_name VARCHAR(255) DEFAULT 'HDFC Bank',
          account_number VARCHAR(100),
          ifsc_code VARCHAR(50),
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS loyalty_settings (
          id SERIAL PRIMARY KEY,
          loyalty_enabled BOOLEAN DEFAULT TRUE,
          auto_apply BOOLEAN DEFAULT FALSE,
          overdue_alert BOOLEAN DEFAULT TRUE,
          reward_percent DECIMAL(5,2) DEFAULT 5,
          point_value DECIMAL(5,2) DEFAULT 1,
          min_redemption INTEGER DEFAULT 100,
          max_redeem_per_order INTEGER DEFAULT 500,
          credit_limit DECIMAL(10,2) DEFAULT 10000,
          credit_period INTEGER DEFAULT 30,
          late_fee_percent DECIMAL(5,2) DEFAULT 2,
          overdue_alert_days INTEGER DEFAULT 3,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS notification_settings (
          id SERIAL PRIMARY KEY,
          whatsapp_enabled BOOLEAN DEFAULT TRUE,
          sms_enabled BOOLEAN DEFAULT FALSE,
          email_enabled BOOLEAN DEFAULT TRUE,
          push_enabled BOOLEAN DEFAULT TRUE,
          order_alert BOOLEAN DEFAULT TRUE,
          delivery_alert BOOLEAN DEFAULT TRUE,
          payment_reminder BOOLEAN DEFAULT TRUE,
          low_stock_alert BOOLEAN DEFAULT TRUE,
          whatsapp_token TEXT,
          twilio_sid TEXT,
          firebase_key TEXT,
          smtp_email VARCHAR(255),
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS gst_settings (
          setting_id SERIAL PRIMARY KEY,
          gst_enabled BOOLEAN DEFAULT TRUE,
          inclusive_pricing BOOLEAN DEFAULT FALSE,
          cgst_sgst_split BOOLEAN DEFAULT TRUE,
          igst_enabled BOOLEAN DEFAULT FALSE,
          default_tax_rate DECIMAL(5,2) DEFAULT 5,
          default_hsn_code VARCHAR(50) DEFAULT '0702',
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS security_settings (
          setting_id SERIAL PRIMARY KEY,
          two_factor_enabled BOOLEAN DEFAULT FALSE,
          session_timeout_enabled BOOLEAN DEFAULT TRUE,
          login_history_enabled BOOLEAN DEFAULT TRUE,
          device_tracking_enabled BOOLEAN DEFAULT FALSE,
          session_timeout_minutes INTEGER DEFAULT 60,
          min_password_length INTEGER DEFAULT 8,
          max_login_attempts INTEGER DEFAULT 5,
          lockout_duration_minutes INTEGER DEFAULT 30,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS gst_slabs (
          slab_id SERIAL PRIMARY KEY,
          slab_name VARCHAR(100),
          tax_percentage DECIMAL(5,2),
          category_name VARCHAR(100),
          hsn_code VARCHAR(50),
          description TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS product_tax_mapping (
          mapping_id SERIAL PRIMARY KEY,
          product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
          slab_id INTEGER REFERENCES gst_slabs(slab_id) ON DELETE SET NULL,
          hsn_code VARCHAR(50),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS order_tax_snapshot (
          snapshot_id SERIAL PRIMARY KEY,
          order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
          product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
          tax_rate DECIMAL(5,2),
          cgst DECIMAL(10,2),
          sgst DECIMAL(10,2),
          igst DECIMAL(10,2),
          taxable_amount DECIMAL(10,2),
          total_tax DECIMAL(10,2),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS active_sessions (
          session_id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES admins(id) ON DELETE CASCADE,
          jwt_token TEXT,
          browser VARCHAR(100),
          operating_system VARCHAR(100),
          device_name VARCHAR(100),
          ip_address VARCHAR(50),
          city VARCHAR(100),
          login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          is_active BOOLEAN DEFAULT TRUE
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS login_history (
          history_id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES admins(id) ON DELETE CASCADE,
          login_status VARCHAR(50),
          browser VARCHAR(100),
          device_name VARCHAR(100),
          ip_address VARCHAR(50),
          city VARCHAR(100),
          login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS trusted_devices (
          device_id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES admins(id) ON DELETE CASCADE,
          device_fingerprint TEXT,
          browser VARCHAR(100),
          operating_system VARCHAR(100),
          trusted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS failed_login_attempts (
          failed_id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES admins(id) ON DELETE CASCADE,
          failed_attempts INTEGER DEFAULT 0,
          locked_until TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS banners (
          id SERIAL PRIMARY KEY,
          title VARCHAR(255),
          subtitle TEXT,
          image TEXT,
          click_action VARCHAR(50), -- CATEGORY, PRODUCT, BRAND, OFFER, EXTERNAL_LINK
          target_id VARCHAR(255),
          priority INTEGER DEFAULT 0,
          active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS notifications (
          id SERIAL PRIMARY KEY,
          customer_id INTEGER,
          title VARCHAR(255),
          message TEXT,
          type VARCHAR(50), -- Order, Loyalty, Referral, Price Drop, Offer, Coupon, Wallet, General
          image TEXT,
          reference_id VARCHAR(255),
          is_read BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Seed all settings tables with a default row if empty
      const settingsTables = [
        'company_settings',
        'delivery_settings',
        'inventory_settings',
        'order_settings',
        'payment_settings',
        'loyalty_settings',
        'notification_settings',
        'gst_settings',
        'security_settings'
      ];
      for (const table of settingsTables) {
        const countRes = await client.query(`SELECT COUNT(*) FROM ${table}`);
        if (parseInt(countRes.rows[0].count, 10) === 0) {
          await client.query(`INSERT INTO ${table} DEFAULT VALUES`);
          console.log(`Seeded default settings for ${table}`);
        }
      }
    } catch (e) {
      console.log('Invoice template migrations or settings seeding failed:', e.message);
    }

    
    console.log('Database tables initialized successfully');
  } catch (err) {
    
    console.error('Error initializing database tables:', err);
  } finally {
    client.release();
  }
};

module.exports = {
  query: (text, params) => pool.query(text, params),
  initDb,
  pool
};
