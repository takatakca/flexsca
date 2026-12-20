// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const db = new PGlite();
const buyer = '11111111-1111-4111-8111-111111111111';
const pro = '22222222-2222-4222-8222-222222222222';
const other = '33333333-3333-4333-8333-333333333333';
let lead: string;
async function asRole(role: string, uid = '') {
  await db.exec(`RESET ROLE; SET ROLE ${role}; SELECT set_config('request.jwt.claim.sub', '${uid}', false);`);
}
async function scalar(sql: string) {
  const result = await db.query(sql);
  return Object.values(result.rows[0] ?? {})[0];
}

beforeAll(async () => {
  // Reproduce Supabase's platform schemas/grants; apply EVERY real migration.
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth; CREATE SCHEMA storage;
    CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb DEFAULT '{}',email_confirmed_at timestamptz);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    CREATE TABLE storage.objects(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),bucket_id text,name text,owner_id text);
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
    CREATE FUNCTION storage.foldername(text) RETURNS text[] LANGUAGE sql AS $$ SELECT string_to_array($1,'/') $$;
    CREATE PUBLICATION supabase_realtime;
    GRANT USAGE ON SCHEMA public,auth,storage TO anon,authenticated,service_role;
    GRANT SELECT ON storage.buckets TO service_role;
    GRANT SELECT,INSERT,DELETE ON storage.objects TO authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon,authenticated,service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon,authenticated,service_role;
  `);
  for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort()) {
    try { await db.exec(readFileSync(`supabase/migrations/${file}`, 'utf8')); }
    catch (e) { throw new Error(`Migration ${file}: ${e instanceof Error ? e.message : e}`); }
  }
  await db.exec(`INSERT INTO auth.users(id,email,email_confirmed_at) VALUES
    ('${buyer}','buyer@example.test',now()),('${pro}','pro@example.test',now()),('${other}','other@example.test',now());`);
  await asRole('anon');
  const category = await scalar('SELECT name FROM service_categories WHERE is_active LIMIT 1');
  const result = await db.query<{ id: string }>(`SELECT submit_lead($1,'Toronto, M1A1A1','Toronto','M1A1A1','Buyer','buyer@example.test','4165550123','Private details','{}',false,'44444444-4444-4444-8444-444444444444') AS id`, [category]);
  lead = result.rows[0].id;
}, 60_000);
afterAll(async () => { await db.close(); });

describe('marketplace database release integrity', () => {
  it('public views are read-only: no visitor or member can write through them', async () => {
    const views = ['provider_profiles_public', 'provider_reviews_public', 'leads_safe', 'lead_last_message'];
    for (const role of ['anon', 'authenticated']) {
      await asRole(role, role === 'authenticated' ? other : '');
      for (const view of views) {
        await expect(db.query(`DELETE FROM ${view}`), `${role} delete ${view}`).rejects.toThrow();
      }
      await expect(db.query(`UPDATE provider_profiles_public SET company_name='x'`)).rejects.toThrow();
      await expect(db.query(`INSERT INTO provider_reviews_public(user_id,rating,verified,reviewer_name,review_text,source) VALUES ('${pro}',5,true,'Fake','Fake','flexs')`)).rejects.toThrow();
    }
    await db.exec('RESET ROLE');
    const writable = await db.query(`SELECT c.relname, g.grantee, g.privilege_type FROM pg_class c JOIN information_schema.role_table_grants g ON g.table_schema='public' AND g.table_name=c.relname
      WHERE c.relnamespace='public'::regnamespace AND c.relkind='v' AND g.grantee IN ('anon','authenticated','PUBLIC') AND g.privilege_type IN ('INSERT','UPDATE','DELETE','TRUNCATE')`);
    expect(writable.rows, 'every view in public must be read-only for visitors and members').toEqual([]);
  });

  it('requires authentication for marketplace browsing', async () => {
    await asRole('anon');
    await expect(db.query('SELECT * FROM leads_safe')).rejects.toThrow();
  });
  it('lists new leads without leaking contacts, free text or exact address', async () => {
    await asRole('authenticated', pro);
    const { rows } = await db.query(`SELECT * FROM leads_safe WHERE id='${lead}'`);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customer_email: null, customer_phone: null, details: null, answers: {}, postal_code: null, location_text: 'Toronto' });
    expect(await scalar(`SELECT count(*) FROM leads WHERE id='${lead}'`)).toBe(0);
  });
  it('cannot bypass payment by setting contacted or fabricating a purchase', async () => {
    await asRole('authenticated', pro);
    await db.exec(`INSERT INTO lead_agent_state(lead_id,agent_id) VALUES('${lead}','${pro}');`);
    await expect(db.exec(`UPDATE lead_agent_state SET contacted=true WHERE lead_id='${lead}'`)).rejects.toThrow();
    await expect(db.exec(`INSERT INTO lead_purchases(user_id,lead_id,cost) VALUES('${pro}','${lead}',1)`)).rejects.toThrow();
    expect(await scalar(`SELECT count(*) FROM leads WHERE id='${lead}'`)).toBe(0);
    expect(await scalar(`SELECT count(*) FROM lead_messages WHERE lead_id='${lead}'`)).toBe(0);
  });
  it('unlocks once, records purchase and transaction, and returns contacts', async () => {
    await asRole('authenticated', pro);
    const before = Number(await scalar(`SELECT balance FROM credit_wallets WHERE user_id='${pro}'`));
    const result = await scalar(`SELECT contact_lead('${lead}')`) as { credits_spent: number; customer_email: string };
    expect(result.customer_email).toBe('buyer@example.test');
    expect(Number(await scalar(`SELECT balance FROM credit_wallets WHERE user_id='${pro}'`))).toBe(before-result.credits_spent);
    const repeat = await scalar(`SELECT contact_lead('${lead}')`);
    expect(repeat).toMatchObject({ already_contacted: true, credits_spent: 0 });
    expect(await scalar(`SELECT count(*) FROM lead_purchases WHERE lead_id='${lead}'`)).toBe(1);
    expect(await scalar(`SELECT customer_email FROM leads_safe WHERE id='${lead}'`)).toBe('buyer@example.test');
  });
  it('isolates professional threads and disallows forged sender IDs', async () => {
    await asRole('authenticated', pro);
    await db.exec(`INSERT INTO lead_messages(lead_id,agent_id,sender_type,message) VALUES('${lead}','${pro}','pro','Private quote');`);
    await expect(db.exec(`INSERT INTO lead_messages(lead_id,agent_id,sender_type,message) VALUES('${lead}','${other}','pro','Forged quote')`)).rejects.toThrow();
    await asRole('authenticated', other);
    await db.query(`SELECT contact_lead('${lead}')`);
    expect(await scalar(`SELECT count(*) FROM lead_messages WHERE message='Private quote'`)).toBe(0);
    expect(await scalar(`SELECT first_to_respond FROM lead_agent_state WHERE lead_id='${lead}'`)).toBe(false);
  });
  it('claims only verified-email customer requests and queues attribution once', async () => {
    await asRole('authenticated', other);
    await db.query('SELECT claim_customer_leads()');
    expect(await scalar(`SELECT count(*) FROM leads WHERE customer_user_id='${other}'`)).toBe(0);
    await asRole('authenticated', buyer);
    expect(await scalar('SELECT claim_customer_leads()')).toBe(1);
    expect(await scalar('SELECT claim_customer_leads()')).toBe(0);
    expect(await scalar(`SELECT count(*) FROM leads WHERE customer_user_id='${buyer}'`)).toBe(1);
    await asRole('service_role');
    expect(await scalar('SELECT count(*) FROM takatak_attribution_outbox')).toBe(1);
  });
  it('does not allow browser access to payment fulfillment or attribution delivery', async () => {
    await asRole('authenticated', pro);
    await expect(db.query(`SELECT fulfill_credit_purchase('${pro}','invented',null,120,7900,'cad')`)).rejects.toThrow();
    await expect(db.query('SELECT claim_attribution_batch()')).rejects.toThrow();
  });
  it('checks recorded checkout values and fulfills a payment exactly once', async () => {
    await asRole('service_role');
    await db.exec(`INSERT INTO credit_purchases(user_id,stripe_checkout_session_id,credits,amount_cents) VALUES('${pro}','cs_test',20,1900);`);
    await expect(db.query(`SELECT fulfill_credit_purchase('${pro}','cs_test','pi_test',120,1900,'cad')`)).rejects.toThrow('Checkout does not match purchase');
    const before = Number(await scalar(`SELECT balance FROM credit_wallets WHERE user_id='${pro}'`));
    expect(await scalar(`SELECT fulfill_credit_purchase('${pro}','cs_test','pi_test',20,1900,'cad')`)).toBe(true);
    expect(await scalar(`SELECT fulfill_credit_purchase('${pro}','cs_test','pi_test',20,1900,'cad')`)).toBe(false);
    expect(Number(await scalar(`SELECT balance FROM credit_wallets WHERE user_id='${pro}'`))).toBe(before+20);
  });
  it.each(['refunded', 'disputed'])('preserves a %s purchase on late payment confirmation', async (kind) => {
    await asRole('service_role');
    await db.exec('BEGIN');
    try {
      const session = 'receipt_' + kind;
      const intent = 'intent_' + kind;
      const { rows: [purchase] } = await db.query<{id: string}>(
        'INSERT INTO credit_purchases(user_id,stripe_checkout_session_id,credits,amount_cents) VALUES($1,$2,20,1900) RETURNING id',
        [pro, session]
      );
      const balance = () => scalar(`SELECT balance FROM credit_wallets WHERE user_id='${pro}'`);
      const before = await balance();
      const pay = () => db.query<{ok: boolean}>("SELECT fulfill_credit_purchase($1,$2,$3,20,1900,'cad') AS ok", [pro, session, intent]);
      const reverse = () => db.query<{ok: boolean}>('SELECT reverse_credit_purchase($1,$2) AS ok', [intent, kind]);
      expect((await pay()).rows[0].ok).toBe(true);
      const receiptQuery = readFileSync('scripts/first-credit-receipt.sql', 'utf8')
        .replace(/:'checkout_session'/g, '$1').replace(/:'payment_intent'/g, '$2').replace(/:'amount_cents'/g, '$3')
        .replace(/:'currency'/g, '$4').replace(/:'credits'/g, '$5');
      const receipt = () => db.query<{ledger_ok: boolean}>(receiptQuery, [session, intent, 1900, 'cad', 20]);
      expect((await receipt()).rows[0].ledger_ok).toBe(true);
      expect((await reverse()).rows[0].ok).toBe(true);
      expect((await receipt()).rows[0].ledger_ok).toBe(false);
      expect((await pay()).rows[0].ok).toBe(false);
      expect((await reverse()).rows[0].ok).toBe(false);
      expect(await balance()).toBe(before);
      expect(await scalar(`SELECT status FROM credit_purchases WHERE id='${purchase.id}'`)).toBe(kind);
      expect((await db.query('SELECT reason, delta FROM credit_transactions WHERE credit_purchase_id=$1 ORDER BY reason', [purchase.id])).rows)
        .toEqual([{reason: 'purchase', delta: 20}, {reason: 'purchase_reversal', delta: -20}]);
    } finally {
      await db.exec('ROLLBACK');
    }
  });
  it.each(['refunded', 'disputed'])('reconciles an early %s without touching previously earned credits', async (kind) => {
    await asRole('service_role');
    await db.exec('BEGIN');
    try {
      const intent = 'fixture_intent_early';
      const session = 'fixture_session_early';
      const { rows: [purchase] } = await db.query<{id: string}>(
        'INSERT INTO credit_purchases(user_id,stripe_checkout_session_id,credits,amount_cents) VALUES($1,$2,20,1900) RETURNING id',
        [other, session]
      );
      const wallet = async () => (await db.query<{balance:number; frozen:boolean}>(
        'SELECT balance, frozen_at IS NOT NULL AS frozen FROM credit_wallets WHERE user_id=$1', [other])).rows[0];
      const reconcile = async (source: string | null, reason: string) => (await db.query<{owned:boolean}>(
        'SELECT reconcile_credit_reversal($1,$2,$3) AS owned',[intent, reason, source])).rows[0].owned;
      const before = await wallet();
      expect(await reconcile(null, kind)).toBe(false);
      expect(await reconcile('unknown_session', kind)).toBe(false);
      expect(await reconcile(session, kind)).toBe(true);
      expect(await reconcile(null, kind)).toBe(true);
      expect(await scalar(`SELECT fulfill_credit_purchase('${other}','${session}','${intent}',20,1900,'cad')`)).toBe(false);
      expect(await wallet()).toEqual({ balance:before.balance, frozen:kind === 'disputed' || before.frozen });
      expect(await scalar(`SELECT status FROM credit_purchases WHERE id='${purchase.id}'`)).toBe(kind);
      expect(await scalar(`SELECT count(*) FROM credit_transactions WHERE credit_purchase_id='${purchase.id}'`)).toBe(0);
      expect(await reconcile(null, 'disputed')).toBe(true);
      expect((await wallet()).frozen).toBe(true);
      await expect(db.query('SELECT reconcile_credit_reversal($1,$2,$3)', ['different_intent', kind, session]))
        .rejects.toThrow('Checkout payment reference mismatch');
    } finally {
      await db.exec('ROLLBACK');
    }
  });
  it('restricts reconciliation to the service and reverses a settled checkout once', async () => {
    for (const role of ['anon', 'authenticated']) {
      await asRole(role, other);
      await expect(db.query("SELECT reconcile_credit_reversal('fixture_settled','refunded',NULL)")).rejects.toThrow('permission denied');
    }
    await asRole('service_role');
    await db.exec('BEGIN');
    try {
      await db.query('INSERT INTO credit_purchases(user_id,stripe_checkout_session_id,credits,amount_cents) VALUES($1,$2,20,1900)', [other, 'fixture_settled_cs']);
      const before = Number(await scalar(`SELECT balance FROM credit_wallets WHERE user_id='${other}'`));
      expect(await scalar(`SELECT fulfill_credit_purchase('${other}','fixture_settled_cs','fixture_settled',20,1900,'cad')`)).toBe(true);
      expect(await scalar("SELECT reconcile_credit_reversal('fixture_settled','refunded',NULL)")).toBe(true);
      expect(await scalar("SELECT reconcile_credit_reversal('fixture_settled','refunded',NULL)")).toBe(true);
      expect(await scalar(`SELECT balance FROM credit_wallets WHERE user_id='${other}'`)).toBe(before);
      const entries = await db.query(`SELECT t.delta FROM credit_transactions t JOIN credit_purchases p ON p.id=t.credit_purchase_id
        WHERE p.stripe_checkout_session_id='fixture_settled_cs' ORDER BY t.delta`);
      expect(entries.rows).toEqual([{delta:-20}, {delta:20}]);
    } finally {
      await db.exec('ROLLBACK');
    }
  });
  it('leases jobs and rejects stale completion attempts', async () => {
    await asRole('service_role');
    const { rows } = await db.query<{ id: string; lease_id: string }>('SELECT * FROM claim_attribution_batch(5)');
    expect(rows).toHaveLength(1);
    expect((await db.query('SELECT * FROM claim_attribution_batch(5)')).rows).toHaveLength(0);
    expect(await scalar(`SELECT complete_attribution('${rows[0].id}','55555555-5555-4555-8555-555555555555',200,true)`)).toBe(false);
    expect(await scalar(`SELECT complete_attribution('${rows[0].id}','${rows[0].lease_id}',200,true)`)).toBe(true);
  });
  it('creates a structured quote, notifies the buyer, and restricts acceptance', async () => {
    await asRole('authenticated', pro);
    await expect(db.query(`SELECT send_quote('${lead}','Invalid',100,50,'today')`)).rejects.toThrow('Invalid quote');
    const quote = await scalar(`SELECT send_quote('${lead}','Detailed proposal',100,150,'this_week')`);
    await asRole('authenticated', other);
    await expect(db.query(`SELECT decide_quote('${quote}','accepted')`)).rejects.toThrow('Request not found');
    await asRole('authenticated', buyer);
    expect(await scalar(`SELECT count(*) FROM responses WHERE lead_id='${lead}'`)).toBe(1);
    expect(await scalar(`SELECT count(*) FROM notifications WHERE user_id='${buyer}'`)).toBe(1);
    expect(await scalar(`SELECT decide_quote('${quote}','accepted')`)).toBe(true);
    expect(await scalar(`SELECT decide_quote('${quote}','accepted')`)).toBe(false);
    expect(await scalar(`SELECT archived FROM leads WHERE id='${lead}'`)).toBe(true);
    await asRole('authenticated', pro);
    expect(await scalar(`SELECT count(*) FROM notifications WHERE user_id='${pro}'`)).toBe(1);
    await expect(db.query(`SELECT send_quote('${lead}','Too late',100,150,'today')`)).rejects.toThrow('Quote not available');
  });
  it('requires server-managed administrator membership and refunds exactly once', async () => {
    await asRole('authenticated', pro);
    await expect(db.query('SELECT admin_lead_queue()')).rejects.toThrow('Forbidden');
    await expect(db.exec(`INSERT INTO platform_admins(user_id) VALUES('${pro}')`)).rejects.toThrow();
    const refundId = await scalar(`SELECT request_lead_refund('${lead}','The supplied contact information is invalid')`);
    const before = Number(await scalar(`SELECT balance FROM credit_wallets WHERE user_id='${pro}'`));
    await expect(db.query(`SELECT admin_decide_refund('${refundId}',true)`)).rejects.toThrow('Forbidden');
    await asRole('service_role');
    await db.exec(`INSERT INTO platform_admins(user_id) VALUES('${other}')`);
    const cost = Number(await scalar(`SELECT cost FROM lead_purchases WHERE lead_id='${lead}' AND user_id='${pro}'`));
    await asRole('authenticated', other);
    expect(await scalar(`SELECT admin_decide_refund('${refundId}',true)`)).toBe(true);
    expect(await scalar(`SELECT admin_decide_refund('${refundId}',true)`)).toBe(false);
    await asRole('authenticated', pro);
    expect(Number(await scalar(`SELECT balance FROM credit_wallets WHERE user_id='${pro}'`))).toBe(before+cost);
  });
  it('protects reputation and verification fields from merchant edits', async () => {
    await asRole('authenticated', pro);
    await db.exec(`INSERT INTO merchant_profiles(user_id) VALUES('${pro}')`);
    await db.exec(`UPDATE merchant_profiles SET business_name='Example business' WHERE user_id='${pro}'`);
    await expect(db.exec(`UPDATE merchant_profiles SET verified=true,rating=5 WHERE user_id='${pro}'`)).rejects.toThrow();
  });
  it('respects the provider private-location setting at the API boundary', async () => {
    await asRole('authenticated', pro);
    await db.exec(`INSERT INTO provider_profiles(user_id,company_name,city,province,location_private) VALUES('${pro}','Business','Private city','ON',true)`);
    await asRole('anon');
    expect(await scalar('SELECT count(*) FROM provider_profiles')).toBe(0);
    expect(await scalar(`SELECT city FROM provider_profiles_public WHERE user_id='${pro}'`)).toBeNull();
    expect(await scalar(`SELECT company_name FROM provider_profiles_public WHERE user_id='${pro}'`)).toBe('Business');
  });
  it('rolls back an unlock when credits are insufficient', async () => {
    await asRole('service_role');
    await db.exec(`UPDATE credit_wallets SET balance=0 WHERE user_id='${buyer}'; UPDATE leads SET archived=false,status='new' WHERE id='${lead}';`);
    await asRole('authenticated', buyer);
    await expect(db.query(`SELECT contact_lead('${lead}')`)).rejects.toThrow('INSUFFICIENT_CREDITS');
    expect(await scalar(`SELECT count(*) FROM lead_purchases WHERE user_id='${buyer}'`)).toBe(0);
    expect(await scalar(`SELECT balance FROM credit_wallets WHERE user_id='${buyer}'`)).toBe(0);
  });
  it('limits intake abuse by mailbox and rejects oversized personal data', async () => {
    await asRole('anon');
    const category = await scalar('SELECT name FROM service_categories WHERE is_active LIMIT 1');
    for (let n=0;n<3;n++) await db.query(`SELECT submit_lead($1,$2,null,null,'Customer','limited@example.test')`,[category,`Toronto ${n}`]);
    await expect(db.query(`SELECT submit_lead($1,'Toronto',null,null,'Customer','LIMITED@example.test')`,[category])).rejects.toThrow('Too many requests');
    await expect(db.query(`SELECT submit_lead($1,'Toronto',null,null,$2,'another@example.test')`,[category,'x'.repeat(101)])).rejects.toThrow('Invalid request details');
  });
  it('rejects identical anonymous intake retries without revealing the prior request ID', async () => {
    await asRole('anon');
    const category = await scalar('SELECT name FROM service_categories WHERE is_active LIMIT 1');
    const sql = `SELECT submit_lead($1,'Montréal',null,null,'Client','duplicate@example.test',null,$2,'{}'::jsonb,false) AS id`;
    const first = await db.query<{ id: string }>(sql,[category,'Kitchen renovation']);
    expect(first.rows[0].id).toMatch(/^[0-9a-f-]{36}$/i);
    await expect(db.query(sql,[category,'Kitchen renovation'])).rejects.toThrow('DUPLICATE_REQUEST');
    // A genuine change of scope is a new request, still subject to the mailbox limit.
    const revised = await db.query<{ id: string }>(sql,[category,'Bathroom renovation']);
    expect(revised.rows[0].id).not.toBe(first.rows[0].id);
    await asRole('service_role');
    expect(Number(await scalar("SELECT count(*) FROM leads WHERE customer_email='duplicate@example.test'"))).toBe(2);
  });

  it('validates intake on the server and protects public review email', async () => {
    await asRole('anon');
    await expect(db.query(`SELECT submit_lead('Invented','Toronto',null,null,'Buyer','invalid')`)).rejects.toThrow();
    await asRole('service_role');
    await db.exec(`INSERT INTO provider_reviews(user_id,reviewer_name,reviewer_email,rating) VALUES('${pro}','Customer','private@example.test',5)`);
    await asRole('anon');
    expect(await scalar('SELECT count(*) FROM provider_reviews')).toBe(0);
    const { rows } = await db.query('SELECT * FROM provider_reviews_public');
    expect(rows).toHaveLength(1);
    expect(rows[0]).not.toHaveProperty('reviewer_email');
  });
});


describe('private customer request attachments', () => {
  const fileLead = '45454545-4545-4454-8454-454545454545';
  const fileKey = '56565656-5656-4565-8565-565656565656';
  const path = fileLead + '/' + fileKey + '.pdf';
  beforeAll(async () => {
    await asRole('service_role');
    await db.exec(`INSERT INTO leads(id,category,location_text,customer_name,customer_email,customer_user_id)
      VALUES ('${fileLead}','Attachments Fixture','Toronto','Buyer','buyer@example.test','${buyer}')`);
  });
  it('keeps the bucket private and rejects anonymous or unrelated uploads', async () => {
    await asRole('service_role');
    const {rows}=await db.query<{public:boolean;file_size_limit:string}>(`SELECT public,file_size_limit
      FROM storage.buckets WHERE id='request-attachments'`);
    expect(rows[0]).toMatchObject({public:false});
    expect(Number(rows[0].file_size_limit)).toBe(8388608);
    await asRole('anon');
    await expect(db.query(`INSERT INTO storage.objects(bucket_id,name)
      VALUES('request-attachments','${path}')`)).rejects.toThrow();
    await asRole('authenticated',other);
    await expect(db.query(`INSERT INTO storage.objects(bucket_id,name)
      VALUES('request-attachments','${path}')`)).rejects.toThrow();
    await expect(db.query(`INSERT INTO request_attachments(lead_id,path,uploaded_by,original_name,mime_type,size_bytes)
      VALUES('${fileLead}','${path}','${other}','sensitive.pdf','application/pdf',512)`)).rejects.toThrow();
  });
  it('allows only the owning customer to register a real private object', async () => {
    await asRole('authenticated',buyer);
    const badPath=fileLead+'/../../secrets.pdf';
    await expect(db.query(`INSERT INTO storage.objects(bucket_id,name)
      VALUES('request-attachments',$1)`,[badPath])).rejects.toThrow();
    await expect(db.query(`INSERT INTO request_attachments(lead_id,path,uploaded_by,original_name,mime_type,size_bytes)
      VALUES('${fileLead}','${path}','${buyer}','sensitive.pdf','application/pdf',512)`)).rejects.toThrow();
    const matching=await db.query<{path_ok:boolean;lead_ok:boolean;mime_ok:boolean}>(`SELECT
      char_length($1::text)=77 AND split_part($1::text,'/',2)=
        split_part(split_part($1::text,'/',2),'.',1)::uuid::text || '.' || split_part($1::text,'.',2) AS path_ok,
      split_part($1::text,'/',1)=$2::uuid::text AS lead_ok,
      right($1::text,4)='.pdf' AS mime_ok`,[path,fileLead]);
    expect(matching.rows[0]).toEqual({path_ok:true,lead_ok:true,mime_ok:true});
    await db.query(`INSERT INTO storage.objects(bucket_id,name,owner_id)
      VALUES('request-attachments',$1,$2)`,[path,buyer]);
    await db.query(`INSERT INTO request_attachments(lead_id,path,uploaded_by,original_name,mime_type,size_bytes)
      VALUES('${fileLead}','${path}','${buyer}','sensitive.pdf','application/pdf',512)`);
    expect(Number(await scalar(`SELECT count(*) FROM request_attachments WHERE lead_id='${fileLead}'`))).toBe(1);
  });
  it('never discloses attachments before paid contact and never allows professional edits', async () => {
    await asRole('authenticated',pro);
    expect(Number(await scalar(`SELECT count(*) FROM request_attachments WHERE lead_id='${fileLead}'`))).toBe(0);
    expect(Number(await scalar(`SELECT count(*) FROM storage.objects WHERE bucket_id='request-attachments'`))).toBe(0);
    await expect(db.query(`DELETE FROM storage.objects WHERE name=$1`,[path])).resolves.toMatchObject({rows:[]});
    await asRole('service_role');
    await db.exec(`INSERT INTO lead_agent_state(lead_id,agent_id,contacted)
      VALUES('${fileLead}','${pro}',true)`);
    await asRole('authenticated',pro);
    expect(Number(await scalar(`SELECT count(*) FROM request_attachments WHERE lead_id='${fileLead}'`))).toBe(1);
    expect(Number(await scalar(`SELECT count(*) FROM storage.objects WHERE bucket_id='request-attachments'`))).toBe(1);
    await db.query(`DELETE FROM request_attachments WHERE path=$1`,[path]);
    expect(Number(await scalar(`SELECT count(*) FROM request_attachments WHERE lead_id='${fileLead}'`))).toBe(1);
    await asRole('authenticated',other);
    expect(Number(await scalar(`SELECT count(*) FROM request_attachments WHERE lead_id='${fileLead}'`))).toBe(0);
  });
  it('lets the owner remove a file without leaking it to other users', async () => {
    await asRole('authenticated',buyer);
    await db.query(`DELETE FROM request_attachments WHERE path=$1`,[path]);
    await db.query(`DELETE FROM storage.objects WHERE name=$1`,[path]);
    expect(Number(await scalar(`SELECT count(*) FROM request_attachments WHERE lead_id='${fileLead}'`))).toBe(0);
  });
});

describe('paginated marketplace search', () => {
  let searchLead: string;
  let secondLead: string;
  beforeAll(async () => {
    await asRole('service_role');
    const { rows } = await db.query<{id:string}>(`INSERT INTO leads(category,location_text,city,customer_name,customer_email,details,created_at,is_urgent)
      VALUES ('Search Fixture','Secret street','Ottawa','Privatecustomer','secretsearch@example.test','Secretphrase hidden description',now(),true),
      ('Search Fixture','Another secret street','Ottawa','Anotherprivate','othersearch@example.test','Other confidential description',now(),false)
      RETURNING id`);
    [searchLead,secondLead]=rows.map(r=>r.id);
  });
  it('requires authenticated access and bounds page sizes', async () => {
    await asRole('anon');
    await expect(db.query('SELECT search_marketplace_leads()')).rejects.toThrow();
    await asRole('authenticated',pro);
    await expect(db.query(`SELECT search_marketplace_leads('{}',0,51)`)).rejects.toThrow('Invalid search parameters');
    await expect(db.query(`SELECT search_marketplace_leads('{}',-1,20)`)).rejects.toThrow('Invalid search parameters');
  });
  it('returns stable nonoverlapping pages and a complete result count', async () => {
    await asRole('authenticated',pro);
    const first=await scalar(`SELECT search_marketplace_leads('{"services":["Search Fixture"]}',0,1)`) as {total:number;leads:{id:string}[];services:string[]};
    const second=await scalar(`SELECT search_marketplace_leads('{"services":["Search Fixture"]}',1,1)`) as typeof first;
    expect(first.total).toBe(2); expect(first.leads).toHaveLength(1); expect(second.leads).toHaveLength(1);
    expect(first.leads[0].id).not.toBe(second.leads[0].id);
    expect(first.services).toContain('Search Fixture');
  });
  it('does not disclose private details through search results or counts', async () => {
    await asRole('authenticated',pro);
    for(const keyword of ['Secretphrase','Privatecustomer','secretsearch']) {
      const {rows}=await db.query<{result:{total:number}}>('SELECT search_marketplace_leads($1::jsonb) AS result',[JSON.stringify({keyword})]);
      expect(rows[0].result.total).toBe(0);
    }
  });
  it('applies urgent and yesterday filters before pagination', async () => {
    await asRole('authenticated',pro);
    const urgent=await scalar(`SELECT search_marketplace_leads('{"services":["Search Fixture"],"urgentOnly":true}')`) as {total:number;leads:{id:string}[]};
    expect(urgent.total).toBe(1); expect(urgent.leads[0].id).toBe(searchLead);
    const yesterday=await scalar(`SELECT search_marketplace_leads('{"services":["Search Fixture"],"timeRange":"yesterday"}')`) as {total:number};
    expect(yesterday.total).toBe(0);
  });
  it('filters only new leads by authenticated professional private service city', async () => {
    await asRole('authenticated',pro);
    const saved=await db.query(`UPDATE provider_profiles SET service_area_city=' oTtAwA ',
      service_area_province=NULL,match_service_area_only=true
      WHERE user_id='${pro}' RETURNING user_id`);
    expect(saved.rows).toHaveLength(1);
    const local=await scalar(`SELECT search_marketplace_leads('{"services":["Search Fixture"]}')`) as {total:number;leads:{id:string;details:string|null;customer_email:string|null}[]};
    expect(local.total).toBe(2);
    expect(local.leads.map(l=>l.id)).toContain(searchLead);
    expect(local.leads[0].details).toBeNull();
    expect(local.leads[0].customer_email).toBeNull();
    // An explicitly configured province must also match; unknown province is not guessed.
    await db.exec(`UPDATE provider_profiles SET service_area_province='ON' WHERE user_id='${pro}'`);
    const provinceRestricted=await scalar(`SELECT search_marketplace_leads('{"services":["Search Fixture"]}')`) as {total:number};
    expect(provinceRestricted.total).toBe(0);
    await db.exec(`UPDATE provider_profiles SET service_area_province=NULL WHERE user_id='${pro}'`);
    await db.exec(`UPDATE provider_profiles SET service_area_city='Montréal' WHERE user_id='${pro}'`);
    const elsewhere=await scalar(`SELECT search_marketplace_leads('{"services":["Search Fixture"]}')`) as {total:number};
    expect(elsewhere.total).toBe(0);
    await asRole('authenticated',other);
    const independent=await scalar(`SELECT search_marketplace_leads('{"services":["Search Fixture"]}')`) as {total:number};
    expect(independent.total).toBe(2);
    const forbidden=await db.query(`UPDATE provider_profiles SET match_service_area_only=false
      WHERE user_id='${pro}' RETURNING user_id`);
    expect(forbidden.rows).toHaveLength(0);
    await asRole('anon');
    await expect(db.query('SELECT service_area_city FROM provider_profiles_public')).rejects.toThrow();
    await asRole('authenticated',pro);
    await expect(db.query(`UPDATE provider_profiles SET service_area_city=NULL WHERE user_id='${pro}'`)).rejects.toThrow();
    await db.exec(`UPDATE provider_profiles SET match_service_area_only=false,
      service_area_city=NULL,service_area_province=NULL WHERE user_id='${pro}'`);
  });
  it('isolates archive filters to the current professional', async () => {
    await asRole('authenticated',pro);
    await db.exec(`INSERT INTO lead_agent_state(lead_id,agent_id) VALUES('${secondLead}','${pro}'); UPDATE lead_agent_state SET is_archived=true WHERE lead_id='${secondLead}'`);
    const archived=await scalar(`SELECT search_marketplace_leads('{"services":["Search Fixture"],"archived":true}')`) as {total:number;leads:{id:string}[]};
    expect(archived.total).toBe(1); expect(archived.leads[0].id).toBe(secondLead);
    await asRole('authenticated',other);
    const otherArchive=await scalar(`SELECT search_marketplace_leads('{"services":["Search Fixture"],"archived":true}')`) as {total:number};
    expect(otherArchive.total).toBe(0);
  });
});

describe('verified customer reviews', () => {
  let request: string;
  let review: string;
  beforeAll(async () => {
    await asRole('service_role');
    request=String(await scalar(`INSERT INTO leads(category,location_text,customer_name,customer_user_id) VALUES('Review Fixture','Toronto','Customer PrivateSurname','${buyer}') RETURNING id`));
  });
  it('rejects anonymous, unrelated, and premature reviews', async () => {
    await asRole('anon');
    await expect(db.query(`SELECT submit_customer_review('${request}',5,'Great professional experience')`)).rejects.toThrow();
    await asRole('authenticated',other);
    await expect(db.query(`SELECT customer_review_status('${request}')`)).rejects.toThrow('Request not found');
    await expect(db.query(`SELECT submit_customer_review('${request}',5,'Great professional experience')`)).rejects.toThrow('Request not found');
    await asRole('authenticated',buyer);
    expect(await scalar(`SELECT customer_review_status('${request}')`)).toBeNull();
    await expect(db.query(`SELECT submit_customer_review('${request}',5,'Great professional experience')`)).rejects.toThrow('Accept a professional quote');
  });
  it('records one immutable review for a confirmed customer and accepted quote', async () => {
    await asRole('service_role');
    await db.exec(`INSERT INTO responses(lead_id,pro_id,message,status) VALUES('${request}','${pro}','Accepted quote','accepted')`);
    await asRole('authenticated',buyer);
    await expect(db.query(`SELECT submit_customer_review('${request}',6,'Great professional experience')`)).rejects.toThrow('Invalid review');
    await expect(db.query(`SELECT submit_customer_review('${request}',5,'Short')`)).rejects.toThrow('Invalid review');
    review=String(await scalar(`SELECT submit_customer_review('${request}',4,'A thoughtful professional experience')`));
    expect(await scalar(`SELECT submit_customer_review('${request}',1,'Duplicate submission with different text')`)).toBe(review);
    const status=await scalar(`SELECT customer_review_status('${request}')`) as {providerId:string;review:{rating:number}};
    expect(status.providerId).toBe(pro); expect(status.review.rating).toBe(4);
    await asRole('authenticated',pro);
    expect(await scalar(`SELECT count(*) FROM notifications WHERE lead_id='${request}'`)).toBe(1);
  });
  it('requires a currently confirmed email even for a request owner', async () => {
    await asRole('service_role');
    await db.exec(`RESET ROLE; UPDATE auth.users SET email_confirmed_at=NULL WHERE id='${buyer}'`);
    await asRole('authenticated',buyer);
    await expect(db.query(`SELECT submit_customer_review('${request}',4,'A thoughtful professional experience')`)).rejects.toThrow('Request not found');
    await expect(db.query(`SELECT customer_review_status('${request}')`)).rejects.toThrow('Request not found');
    await asRole('service_role');
    await db.exec(`RESET ROLE; UPDATE auth.users SET email_confirmed_at=now() WHERE id='${buyer}'`);
  });
  it('prevents the professional deleting verified reviews and hides customer identifiers publicly', async () => {
    await asRole('authenticated',pro);
    await db.exec(`DELETE FROM provider_reviews WHERE id='${review}'`);
    expect(await scalar(`SELECT count(*) FROM provider_reviews WHERE id='${review}'`)).toBe(1);
    await asRole('anon');
    const {rows}=await db.query(`SELECT * FROM provider_reviews_public WHERE id='${review}'`);
    expect(rows[0]).toMatchObject({verified:true,source:'flexs',reviewer_name:'Customer'});
    expect(rows[0]).not.toHaveProperty('lead_id'); expect(rows[0]).not.toHaveProperty('reviewer_email');
  });
});

describe('follow-up workflow and due notifications', () => {
  let reminder: string;
  const requestKey='99999999-9999-4999-8999-999999999999';
  let when: string;
  it('validates dates and notes, and disallows raw browser inserts', async () => {
    await asRole('anon');
    await expect(db.query('SELECT collect_due_follow_ups()')).rejects.toThrow();
    await asRole('authenticated',pro);
    await expect(db.query(`SELECT create_follow_up('${lead}',now()-interval '1 hour')`)).rejects.toThrow('Invalid reminder');
    await expect(db.query(`SELECT create_follow_up('${lead}',now()+interval '400 days')`)).rejects.toThrow('Invalid reminder');
    await expect(db.query(`SELECT create_follow_up('${lead}',now()+interval '1 hour',repeat('x',2001))`)).rejects.toThrow('Invalid reminder');
    await expect(db.exec(`INSERT INTO reminders(user_id,lead_id,remind_at) VALUES('${pro}','${lead}',now())`)).rejects.toThrow();
  });
  it('creates a reminder for an unlocked, unassigned request exactly once', async () => {
    await asRole('authenticated',pro);
    when=new Date(Date.now()+3600000).toISOString();
    const args=[lead,when,'Follow up privately',requestKey];
    const first=await db.query<{id:string}>('SELECT create_follow_up($1,$2,$3,$4) AS id',args);
    reminder=first.rows[0].id;
    const repeated=await db.query<{id:string}>('SELECT create_follow_up($1,$2,$3,$4) AS id',args);
    expect(repeated.rows[0].id).toBe(reminder);
    expect(await scalar(`SELECT count(*) FROM reminders WHERE request_id='${requestKey}'`)).toBe(1);
    await expect(db.query('SELECT create_follow_up($1,$2,$3,$4)',[lead,when,'Changed request',requestKey])).rejects.toThrow('Reminder request already used');
    await expect(db.exec(`UPDATE reminders SET user_id='${other}' WHERE id='${reminder}'`)).rejects.toThrow();
  });
  it('collects only owned due reminders and never duplicates a notification', async () => {
    await asRole('service_role');
    await db.exec(`UPDATE reminders SET remind_at=now()-interval '1 minute' WHERE id='${reminder}';
      INSERT INTO reminders(user_id,lead_id,remind_at,note) VALUES('${other}','${lead}',now()-interval '1 minute','Other private note');`);
    await asRole('authenticated',pro);
    expect(await scalar('SELECT collect_due_follow_ups()')).toBe(1);
    expect(await scalar('SELECT collect_due_follow_ups()')).toBe(0);
    expect(await scalar(`SELECT count(*) FROM notifications WHERE title='A follow-up reminder is due'`)).toBe(1);
    expect(await scalar(`SELECT count(*) FROM reminders WHERE user_id='${other}'`)).toBe(0);
    await asRole('authenticated',other);
    expect(await scalar('SELECT collect_due_follow_ups()')).toBe(1);
  });
  it('skips completed reminders and protects notification delivery fields', async () => {
    await asRole('service_role');
    const id=String(await scalar(`INSERT INTO reminders(user_id,lead_id,remind_at,status) VALUES('${pro}','${lead}',now()-interval '1 hour','done') RETURNING id`));
    await asRole('authenticated',pro);
    expect(await scalar('SELECT collect_due_follow_ups()')).toBe(0);
    await expect(db.exec(`UPDATE reminders SET notified_at=now() WHERE id='${id}'`)).rejects.toThrow();
    await db.exec(`UPDATE reminders SET status='done' WHERE id='${reminder}'`);
    expect(await scalar(`SELECT status FROM reminders WHERE id='${reminder}'`)).toBe('done');
  });
});

describe('provider quote and credit reporting', () => {
  let request: string;
  it('requires authentication and validates reporting dates', async () => {
    await asRole('anon');
    await expect(db.query('SELECT provider_sales_summary()')).rejects.toThrow();
    await asRole('authenticated',pro);
    await expect(db.query(`SELECT provider_sales_summary(now()+interval '1 day')`)).rejects.toThrow('Invalid reporting period');
  });
  it('counts quoted requests once and isolates estimates between providers', async () => {
    await asRole('service_role');
    request=String(await scalar(`INSERT INTO leads(category,location_text) VALUES('Reporting Fixture','Toronto') RETURNING id`));
    await db.exec(`INSERT INTO responses(lead_id,pro_id,message,price_min,status) VALUES
      ('${request}','${pro}','First pending quote',200,'sent'),('${request}','${pro}','Second pending quote',300,'sent'),
      ('${request}','${other}','Other private quote',91000,'accepted');`);
    await asRole('authenticated',pro);
    const summary=await scalar('SELECT provider_sales_summary()') as {quotedRequests:number;acceptedRequests:number;pendingQuotes:number;pricedAccepted:number;estimatedMin:number;estimatedMax:number};
    expect(summary).toMatchObject({quotedRequests:3,acceptedRequests:2,pendingQuotes:2,pricedAccepted:1,estimatedMin:100,estimatedMax:150});
    await asRole('authenticated',other);
    const otherSummary=await scalar('SELECT provider_sales_summary()') as typeof summary;
    expect(otherSummary).toMatchObject({quotedRequests:1,acceptedRequests:1,estimatedMin:91000,estimatedMax:91000});
  });
  it('reports actual owned credit movements and excludes older quote cohorts', async () => {
    await asRole('authenticated',pro);
    const summary=await scalar('SELECT provider_sales_summary()') as {creditsSpent:number;creditsRefunded:number};
    expect(summary.creditsSpent).toBe(Number(await scalar(`SELECT COALESCE(sum(-delta),0) FROM credit_transactions WHERE reason='spend_lead' AND delta<0`)));
    expect(summary.creditsRefunded).toBe(Number(await scalar(`SELECT COALESCE(sum(delta),0) FROM credit_transactions WHERE reason='refund' AND delta>0`)));
    await asRole('service_role');
    await db.exec(`UPDATE responses SET created_at=now()-interval '40 days' WHERE pro_id='${pro}' AND lead_id='${request}'`);
    await asRole('authenticated',pro);
    const recent=await scalar(`SELECT provider_sales_summary(now()-interval '30 days')`) as {quotedRequests:number;pendingQuotes:number};
    expect(recent).toMatchObject({quotedRequests:2,pendingQuotes:0});
  });
});

describe('saved in-app notification preferences', () => {
  it('persists only the current account preferences', async () => {
    await asRole('authenticated',pro);
    await db.query('SELECT set_notification_preferences(false,false)');
    expect(await scalar(`SELECT messages FROM notification_preferences WHERE user_id='${pro}'`)).toBe(false);
    await expect(db.exec(`INSERT INTO notification_preferences(user_id) VALUES('${other}')`)).rejects.toThrow();
    await asRole('authenticated',other);
    expect(await scalar(`SELECT count(*) FROM notification_preferences WHERE user_id='${pro}'`)).toBe(0);
    await asRole('anon');
    await expect(db.query('SELECT set_notification_preferences(true,true)')).rejects.toThrow();
  });
  it('mutes future recipient message notices without suppressing the private conversation', async () => {
    await asRole('authenticated',pro);
    const before=Number(await scalar(`SELECT count(*) FROM notifications`));
    expect(await scalar(`SELECT can_customer_message_lead('${lead}','${pro}')`)).toBe(false);
    await asRole('authenticated',buyer);
    await expect(db.exec(`INSERT INTO lead_messages(lead_id,agent_id,sender_type,message) VALUES('${lead}','${buyer}','customer','An unpaid fabricated conversation')`)).rejects.toThrow();
    await db.exec(`INSERT INTO lead_messages(lead_id,agent_id,sender_type,message) VALUES('${lead}','${pro}','customer','A message with notifications muted')`);
    await asRole('authenticated',pro);
    expect(Number(await scalar('SELECT count(*) FROM notifications'))).toBe(before);
    expect(await scalar(`SELECT count(*) FROM lead_messages WHERE message='A message with notifications muted'`)).toBe(1);
    await db.query('SELECT set_notification_preferences(true,false)');
    await asRole('authenticated',buyer);
    await db.exec(`INSERT INTO lead_messages(lead_id,agent_id,sender_type,message) VALUES('${lead}','${pro}','customer','An unmuted message')`);
    await asRole('authenticated',pro);
    expect(Number(await scalar('SELECT count(*) FROM notifications'))).toBe(before+1);
  });
  it('retains due reminders while muted and delivers once after re-enabling', async () => {
    await asRole('service_role');
    await db.exec(`INSERT INTO reminders(user_id,lead_id,remind_at) VALUES('${pro}','${lead}',now()-interval '1 minute')`);
    await asRole('authenticated',pro);
    expect(await scalar('SELECT collect_due_follow_ups()')).toBe(0);
    await db.query('SELECT set_notification_preferences(true,true)');
    expect(await scalar('SELECT collect_due_follow_ups()')).toBe(1);
    expect(await scalar('SELECT collect_due_follow_ups()')).toBe(0);
  });
  it('links the background reminder to one email and honors the email switch', async () => {
    await asRole('service_role');
    await db.exec('BEGIN');
    try {
      await db.exec(`UPDATE reminders SET notified_at=now() WHERE notified_at IS NULL AND remind_at<=now();
        INSERT INTO notification_preferences(user_id,reminders,email) VALUES('${pro}',true,true),('${other}',true,false)
          ON CONFLICT(user_id) DO UPDATE SET reminders=true,email=excluded.email;
        INSERT INTO reminders(user_id,lead_id,remind_at)
          VALUES('${pro}','${lead}',now()),('${other}','${lead}',now())`);
      expect(await scalar('SELECT deliver_due_follow_ups()')).toBe(2);
      expect(await scalar('SELECT deliver_due_follow_ups()')).toBe(0);
      const { rows } = await db.query(`SELECT n.user_id, count(e.id)::int AS emails
        FROM notifications n LEFT JOIN email_outbox e ON e.payload->>'notification_id'=n.id::text
          AND e.user_id=n.user_id AND e.kind='notification'
        WHERE n.title='A follow-up reminder is due' AND n.created_at=now() GROUP BY n.user_id ORDER BY n.user_id`);
      expect(rows).toEqual([{user_id: pro, emails: 1}, {user_id: other, emails: 0}]);
      const proof = readFileSync('scripts/background-receipt.sql', 'utf8').replace(/:'reminder_id'/g, '$1');
      const reminderId = await scalar(`SELECT id FROM reminders WHERE user_id='${pro}' AND remind_at=now()`);
      expect((await db.query(proof, [reminderId])).rows[0]).toMatchObject({notices: 1, emails: 1, smtp_sent: 0});
    } finally {
      await db.exec('ROLLBACK');
    }
  });
  it('delivers due reminders in the background, once, for people who never open the app', async () => {
    await asRole('authenticated',pro);
    await expect(db.query('SELECT deliver_due_follow_ups()')).rejects.toThrow();
    await asRole('anon');
    await expect(db.query('SELECT deliver_due_follow_ups()')).rejects.toThrow();
    await asRole('service_role');
    await db.exec(`UPDATE reminders SET notified_at=now() WHERE notified_at IS NULL AND remind_at<=now() AND status='open'`);
    const notices=Number(await scalar('SELECT count(*) FROM notifications'));
    await db.exec(`INSERT INTO reminders(user_id,lead_id,remind_at) VALUES('${pro}','${lead}',now()-interval '1 minute'),('${other}','${lead}',now()-interval '1 minute'),('${pro}','${lead}',now()+interval '1 day');
      INSERT INTO reminders(user_id,lead_id,remind_at,status) VALUES('${pro}','${lead}',now()-interval '1 minute','done');
      INSERT INTO notification_preferences(user_id,messages,reminders) VALUES('${other}',true,false) ON CONFLICT(user_id) DO UPDATE SET reminders=false;`);
    expect(await scalar('SELECT deliver_due_follow_ups()')).toBe(1);
    expect(await scalar('SELECT deliver_due_follow_ups()')).toBe(0);
    expect(Number(await scalar('SELECT count(*) FROM notifications'))).toBe(notices+1);
    await db.exec(`UPDATE notification_preferences SET reminders=true WHERE user_id='${other}'`);
    expect(await scalar('SELECT deliver_due_follow_ups()')).toBe(1);
    await asRole('authenticated',pro);
    expect(await scalar('SELECT collect_due_follow_ups()')).toBe(0);
  });
});

describe('private support tickets', () => {
  let ticket: string;
  const key='12121212-1212-4212-8212-121212121212';
  it('validates requests and creates one private conversation per submission', async () => {
    await asRole('anon');
    await expect(db.query(`SELECT create_support_ticket('Help','general','A private support request','${key}')`)).rejects.toThrow();
    await asRole('authenticated',buyer);
    await expect(db.query(`SELECT create_support_ticket('x','general','A private support request','${key}')`)).rejects.toThrow('Invalid support request');
    ticket=String(await scalar(`SELECT create_support_ticket('Account help','account','A private support request','${key}')`));
    expect(await scalar(`SELECT create_support_ticket('Account help','account','A private support request','${key}')`)).toBe(ticket);
    expect(await scalar('SELECT count(*) FROM support_tickets')).toBe(1);
    expect(await scalar('SELECT count(*) FROM support_messages')).toBe(1);
    await expect(db.query(`SELECT create_support_ticket('Account help','account','Changed private support request','${key}')`)).rejects.toThrow('Support request already used');
  });
  it('prevents unrelated users reading, replying, changing status, or forging staff messages', async () => {
    await asRole('authenticated',pro);
    expect(await scalar('SELECT count(*) FROM support_tickets')).toBe(0);
    expect(await scalar('SELECT count(*) FROM support_messages')).toBe(0);
    await expect(db.query(`SELECT reply_support_ticket('${ticket}','An unauthorized reply',gen_random_uuid())`)).rejects.toThrow('Ticket not found');
    await expect(db.query(`SELECT set_support_ticket_status('${ticket}','closed')`)).rejects.toThrow('Ticket not found');
    await expect(db.exec(`INSERT INTO support_messages(ticket_id,author_id,is_staff,message,request_id) VALUES('${ticket}','${pro}',true,'Forged staff message',gen_random_uuid())`)).rejects.toThrow();
  });
  it('deduplicates staff replies, audits them, and privately links a notice to the owner ticket', async () => {
    await asRole('authenticated',other); // Membership was bootstrapped by the admin test.
    expect(await scalar('SELECT count(*) FROM support_tickets')).toBe(1);
    const id=String(await scalar(`SELECT reply_support_ticket('${ticket}','A helpful support reply','34343434-3434-4343-8343-343434343434')`));
    expect(await scalar(`SELECT reply_support_ticket('${ticket}','A helpful support reply','34343434-3434-4343-8343-343434343434')`)).toBe(id);
    expect(await scalar(`SELECT is_staff FROM support_messages WHERE id='${id}'`)).toBe(true);
    await asRole('service_role');
    expect(await scalar(`SELECT count(*) FROM operation_audit WHERE action='support_reply' AND target_id='${ticket}'`)).toBe(1);
    await asRole('authenticated',buyer);
    expect(await scalar(`SELECT count(*) FROM notifications WHERE support_ticket_id='${ticket}'`)).toBe(1);
  });
  it('supports owner replies and close/reopen without exposing other conversations', async () => {
    await asRole('authenticated',buyer);
    const id=String(await scalar(`SELECT reply_support_ticket('${ticket}','Thank you for the help',gen_random_uuid())`));
    expect(await scalar(`SELECT is_staff FROM support_messages WHERE id='${id}'`)).toBe(false);
    await db.query(`SELECT set_support_ticket_status('${ticket}','closed')`);
    await expect(db.query(`SELECT reply_support_ticket('${ticket}','A reply to a closed ticket',gen_random_uuid())`)).rejects.toThrow('Ticket is closed');
    await db.query(`SELECT set_support_ticket_status('${ticket}','open')`);
    expect(await scalar(`SELECT status FROM support_tickets WHERE id='${ticket}'`)).toBe('open');
    await asRole('authenticated',pro);
    expect(await scalar(`SELECT count(*) FROM notifications WHERE support_ticket_id='${ticket}'`)).toBe(0);
  });
  it('caps repeated support submissions per account', async () => {
    await asRole('authenticated',buyer);
    for(let n=0;n<4;n++)await db.query(`SELECT create_support_ticket('Another issue','general','Another private support request',gen_random_uuid())`);
    await expect(db.query(`SELECT create_support_ticket('Another issue','general','Another private support request',gen_random_uuid())`)).rejects.toThrow('Too many support requests');
  });
});

describe('administrator integration operations',()=>{
  let event:string;
  it('denies delivery evidence and replay to ordinary accounts and anonymous callers',async()=>{
    await asRole('anon');
    await expect(db.query('SELECT admin_attribution_health()')).rejects.toThrow();
    await asRole('authenticated',pro);
    await expect(db.query('SELECT admin_attribution_health()')).rejects.toThrow('Administrator access required');
    await expect(db.query(`SELECT admin_retry_attribution('${lead}')`)).rejects.toThrow('Administrator access required');
    await expect(db.query('SELECT * FROM takatak_attribution_outbox')).rejects.toThrow();
  });
  it('shows actual delivery evidence without customer contact or document fields',async()=>{
    await asRole('authenticated',other);
    const health=await scalar('SELECT admin_attribution_health()') as {delivered:number;recent:{id:string}[]};
    expect(health.delivered).toBe(1);event=health.recent[0].id;
    for(const privateField of ['customer_email','customer_phone','customer_name','lead_id','attribution_id','document'])expect(JSON.stringify(health)).not.toContain(privateField);
    await expect(db.query(`SELECT admin_retry_attribution('${event}')`)).rejects.toThrow('Event already delivered');
  });
  it('refuses replay while a worker holds the event lease',async()=>{
    await asRole('service_role');
    await db.query(`UPDATE takatak_attribution_outbox SET delivered_at=NULL,attempts=12,leased_until=now()+interval '1 minute',lease_id=gen_random_uuid() WHERE id='${event}'`);
    await asRole('authenticated',other);
    await expect(db.query(`SELECT admin_retry_attribution('${event}')`)).rejects.toThrow('Event is being delivered');
    const health=await scalar('SELECT admin_attribution_health()');expect(health).toMatchObject({exhausted:1,leased:1,delivered:0});
  });
  it('releases exhausted work once, keeps its external identifier, and audits the actor',async()=>{
    await asRole('service_role');await db.query(`UPDATE takatak_attribution_outbox SET leased_until=now()-interval '1 minute' WHERE id='${event}'`);
    await asRole('authenticated',other);
    expect(await scalar(`SELECT admin_retry_attribution('${event}')`)).toBe(true);
    expect(await scalar(`SELECT admin_retry_attribution('${event}')`)).toBe(false);
    await asRole('postgres');
    expect(await scalar(`SELECT count(*) FROM operation_audit WHERE action='attribution_retry' AND target_id='${event}' AND actor_id='${other}'`)).toBe(1);
    await asRole('authenticated',other);
    const health=await scalar('SELECT admin_attribution_health()') as {pending:number;exhausted:number;recent:{id:string;attempts:number;leased:boolean|null}[]};
    expect(health).toMatchObject({pending:1,exhausted:0});expect(health.recent[0]).toMatchObject({id:event,attempts:0,leased:null});
  });
  it('allows the service worker to reclaim replayed work and protects missing events',async()=>{
    await asRole('service_role');
    const {rows}=await db.query<{id:string;lease_id:string}>('SELECT * FROM claim_attribution_batch(5)');expect(rows).toHaveLength(1);expect(rows[0].id).toBe(event);
    expect(await scalar(`SELECT complete_attribution('${event}','${rows[0].lease_id}',200,true)`)).toBe(true);
    await asRole('authenticated',other);
    await expect(db.query(`SELECT admin_retry_attribution('00000000-0000-4000-8000-000000000000')`)).rejects.toThrow('Event not found');
  });
  it('creates a profile, welcome credits and statuses on sign-up without demo leads',async()=>{
    const fresh='99999999-9999-4999-8999-999999999999';
    await db.exec(`RESET ROLE; INSERT INTO auth.users(id,email,email_confirmed_at) VALUES ('${fresh}','fresh@example.test',now())`);
    expect(await scalar(`SELECT count(*)::int FROM profiles WHERE id='${fresh}'`)).toBe(1);
    expect(await scalar(`SELECT balance FROM credit_wallets WHERE user_id='${fresh}'`)).toBe(20);
    expect(await scalar(`SELECT count(*)::int FROM custom_statuses WHERE agent_id='${fresh}'`)).toBeGreaterThan(0);
    expect(await scalar(`SELECT count(*)::int FROM leads WHERE assigned_to='${fresh}'`)).toBe(0);
    expect(await scalar(`SELECT count(*)::int FROM leads WHERE customer_email LIKE '%@email.com'`)).toBe(0);
  });
  it('lets only the service role check account deletion and lists only the account\'s own files',async()=>{
    await db.exec(`RESET ROLE; INSERT INTO storage.objects(bucket_id,name,owner_id) VALUES ('provider-media','a/own.png','${pro}'),('provider-media','b/other.png','${other}'),('unrelated','c/x.png','${pro}')`);
    await asRole('authenticated',pro);
    await expect(db.query(`SELECT account_deletion_blocker('${pro}')`)).rejects.toThrow(/permission denied/);
    await expect(db.query(`SELECT * FROM account_storage_objects('${other}')`)).rejects.toThrow(/permission denied/);
    await asRole('anon');
    await expect(db.query(`SELECT account_deletion_blocker('${pro}')`)).rejects.toThrow(/permission denied/);
    await asRole('service_role');
    expect(await scalar(`SELECT account_deletion_blocker('${pro}')`)).toBeNull();
    const {rows}=await db.query<{bucket_id:string;name:string}>(`SELECT * FROM account_storage_objects('${pro}')`);
    expect(rows).toEqual([{bucket_id:'provider-media',name:'a/own.png'}]);
    await db.exec(`RESET ROLE; INSERT INTO platform_admins(user_id) VALUES ('${other}') ON CONFLICT DO NOTHING`);
    await asRole('service_role');
    expect(await scalar(`SELECT account_deletion_blocker('${other}')`)).toBe('administrator');
    await db.exec(`RESET ROLE; DELETE FROM platform_admins WHERE user_id='${other}'`);
  });
  it('limits AI drafts per day, refunds failures and keeps the allowance service-only',async()=>{
    await asRole('authenticated',pro);
    await expect(db.query(`SELECT consume_ai_assist('${pro}',2)`)).rejects.toThrow(/permission denied/);
    await expect(db.query(`SELECT * FROM ai_assist_usage`)).rejects.toThrow(/permission denied/);
    await asRole('service_role');
    expect(await scalar(`SELECT consume_ai_assist('${pro}',2)`)).toBe(true);
    expect(await scalar(`SELECT consume_ai_assist('${pro}',2)`)).toBe(true);
    expect(await scalar(`SELECT consume_ai_assist('${pro}',2)`)).toBe(false);
    await db.exec(`SELECT refund_ai_assist('${pro}')`);
    expect(await scalar(`SELECT consume_ai_assist('${pro}',2)`)).toBe(true);
    expect(await scalar(`SELECT uses FROM ai_assist_usage WHERE user_id='${pro}'`)).toBe(2);
    expect(await scalar(`SELECT consume_ai_assist('${pro}',0)`)).toBe(false);
  });
  it('ties calls to the confirmed phone on the account and connects by code only the two people of a request',async()=>{
    await db.exec('RESET ROLE');
    const callLead = String(await scalar(`INSERT INTO leads(category,location_text,customer_name,customer_email,customer_phone,details,customer_user_id) VALUES('Plumbing','Laval','Call Test','calltest@example.com','(450) 555-0142','Leak under the sink',NULL) RETURNING id`));
    await db.exec(`ALTER TABLE lead_purchases DISABLE TRIGGER USER; INSERT INTO lead_purchases(user_id,lead_id,cost) VALUES('${pro}','${callLead}',1) ON CONFLICT DO NOTHING; ALTER TABLE lead_purchases ENABLE TRIGGER USER;`);

    // Without a confirmed phone the call is refused, whatever number the app might send.
    await asRole('service_role');
    // Someone who did not unlock the request cannot call its customer, even when no professional is assigned.
    await expect(db.query(`SELECT * FROM authorize_lead_call('${other}','${callLead}')`)).rejects.toThrow('Unlock this request before calling');
    await expect(db.query(`SELECT * FROM authorize_lead_call('${pro}','${callLead}')`)).rejects.toThrow('Confirm the phone on your account');

    // A wrong code does not confirm; the right one does; the number is then held by one account only.
    await db.exec(`SELECT start_account_phone('${pro}','+15145550100','${'a'.repeat(64)}')`);
    expect(await scalar(`SELECT confirm_account_phone('${pro}','${'b'.repeat(64)}')`)).toBe('wrong');
    expect(await scalar(`SELECT confirm_account_phone('${pro}','${'a'.repeat(64)}')`)).toBe('confirmed');
    await expect(db.exec(`SELECT start_account_phone('${other}','+15145550100','${'c'.repeat(64)}')`)).rejects.toThrow('already used');
    const granted = await db.query<{customer_phone:string;pro_phone:string}>(`SELECT * FROM authorize_lead_call('${pro}','${callLead}')`);
    expect(granted.rows[0].pro_phone).toBe('+15145550100');

    // Five wrong codes lock the pending confirmation.
    await db.exec(`SELECT start_account_phone('${other}','+15145550111','${'d'.repeat(64)}')`);
    for (let i = 0; i < 5; i += 1) expect(await scalar(`SELECT confirm_account_phone('${other}','${'e'.repeat(64)}')`)).toBe('wrong');
    expect(await scalar(`SELECT confirm_account_phone('${other}','${'d'.repeat(64)}')`)).toBe('expired');

    // After a change, the number cannot change again for 7 days, and every change is logged.
    await db.exec(`UPDATE account_phones SET requested_at=now()-interval '5 minutes' WHERE user_id='${pro}'`);
    await db.exec(`SELECT start_account_phone('${pro}','+15145550133','${'f'.repeat(64)}')`);
    expect(await scalar(`SELECT confirm_account_phone('${pro}','${'f'.repeat(64)}')`)).toBe('confirmed');
    await db.exec(`UPDATE account_phones SET requested_at=now()-interval '5 minutes' WHERE user_id='${pro}'`);
    await expect(db.exec(`SELECT start_account_phone('${pro}','+15145550144','${'f'.repeat(64)}')`)).rejects.toThrow('once every 7 days');
    expect(await scalar(`SELECT count(*) FROM account_phone_changes WHERE user_id='${pro}'`)).toBe(2);

    // Text-message cost cap: a sixth code in a day is refused for the account, and for a number whoever asks.
    await db.exec(`UPDATE account_phones SET requested_at=now()-interval '5 minutes' WHERE user_id='${other}'`);
    await db.exec(`INSERT INTO account_phone_code_sends(user_id,phone) SELECT '${other}','+15145550111' FROM generate_series(1,4)`);
    await expect(db.exec(`SELECT start_account_phone('${other}','+15145550155','${'d'.repeat(64)}')`)).rejects.toThrow('Too many codes asked today');
    await db.exec(`UPDATE account_phone_code_sends SET sent_at=now()-interval '25 hours' WHERE user_id='${other}'`);
    await db.exec(`INSERT INTO account_phone_code_sends(user_id,phone) SELECT '${pro}','+15145550166' FROM generate_series(1,5)`);
    await expect(db.exec(`SELECT start_account_phone('${other}','+15145550166','${'d'.repeat(64)}')`)).rejects.toThrow('Too many codes sent to this number today');
    await db.exec(`SELECT start_account_phone('${other}','+15145550155','${'d'.repeat(64)}')`);

    // The professional reads their connection code; a stranger cannot; nobody reads another account's phone.
    await asRole('authenticated', pro);
    const code = String(await scalar(`SELECT my_call_code('${callLead}')`));
    expect(code).toMatch(/^\d{6}$/);
    expect(await scalar(`SELECT my_call_code('${callLead}')`)).toBe(code);
    expect(await scalar(`SELECT phone FROM account_phones WHERE user_id='${pro}'`)).toBe('+15145550133');
    await expect(db.query(`SELECT code_hash FROM account_phones`)).rejects.toThrow();
    await asRole('authenticated', other);
    await expect(db.query(`SELECT my_call_code('${callLead}')`)).rejects.toThrow('Unlock this request first');
    expect(await scalar(`SELECT count(*) FROM account_phones WHERE user_id='${pro}'`)).toBe(0);
    await expect(db.query(`SELECT * FROM lead_call_codes`)).rejects.toThrow();
    await expect(db.query(`SELECT * FROM resolve_inbound_call('+15145550133','${code}','CA1')`)).rejects.toThrow();

    // On the FLEXS line: the professional's phone reaches the customer, the customer's phone reaches the professional.
    await asRole('service_role');
    const fromPro = await db.query<{dial_phone:string;direction:string}>(`SELECT * FROM resolve_inbound_call('+15145550133','${code}','CA-pro')`);
    expect(fromPro.rows[0]).toMatchObject({ dial_phone: '+14505550142', direction: 'pro_dialled' });
    const fromCustomer = await db.query<{dial_phone:string;direction:string}>(`SELECT * FROM resolve_inbound_call('+14505550142','${code}','CA-customer')`);
    expect(fromCustomer.rows[0]).toMatchObject({ dial_phone: '+15145550133', direction: 'customer_dialled' });

    // A customer with an account and a confirmed phone is reached on it and may call from it only: the number typed on the request stops working.
    expect(await scalar(`SELECT confirm_account_phone('${other}','${'d'.repeat(64)}')`)).toBe('confirmed');
    await db.exec(`UPDATE leads SET customer_user_id='${other}' WHERE id='${callLead}'`);
    expect((await db.query(`SELECT * FROM resolve_inbound_call('+14505550142','${code}','CA-typed')`)).rows).toHaveLength(0);
    const fromConfirmed = await db.query<{dial_phone:string;direction:string}>(`SELECT * FROM resolve_inbound_call('+15145550155','${code}','CA-confirmed')`);
    expect(fromConfirmed.rows[0]).toMatchObject({ dial_phone: '+15145550133', direction: 'customer_dialled' });
    expect((await db.query<{dial_phone:string}>(`SELECT * FROM resolve_inbound_call('+15145550133','${code}','CA-pro2')`)).rows[0].dial_phone).toBe('+15145550155');
    await db.exec(`UPDATE leads SET customer_user_id=NULL WHERE id='${callLead}'`);
    // Any other phone, the old number, or a wrong code is refused; five refusals block that phone for a while.
    expect((await db.query(`SELECT * FROM resolve_inbound_call('+15145550100','${code}','CA-old')`)).rows).toHaveLength(0);
    expect((await db.query(`SELECT * FROM resolve_inbound_call('+15145559999','${code}','CA-x')`)).rows).toHaveLength(0);
    for (let i = 0; i < 4; i += 1) await db.query(`SELECT * FROM resolve_inbound_call('+15145559999','000000','CA-y')`);
    expect(await scalar(`SELECT count(*) FROM lead_call_refusals WHERE from_phone='+15145559999'`)).toBe(5);
    expect((await db.query(`SELECT * FROM resolve_inbound_call('+15145559999','${code}','CA-z')`)).rows).toHaveLength(0);
    // A closed request no longer connects anyone.
    await db.exec(`RESET ROLE; UPDATE leads SET archived=true WHERE id='${callLead}'`);
    await asRole('service_role');
    expect((await db.query(`SELECT * FROM resolve_inbound_call('+15145550133','${code}','CA-late')`)).rows).toHaveLength(0);
  });
  it('lets only the two sides of a request report each other and only an administrator decide',async()=>{
    await db.exec('RESET ROLE');
    const reportLead = String(await scalar(`INSERT INTO leads(category,location_text,customer_name,customer_email,customer_phone,details,customer_user_id) VALUES('Painting','Laval','Report Test','reporttest@example.com','450 555 0143','Two rooms','${buyer}') RETURNING id`));
    await db.exec(`ALTER TABLE lead_purchases DISABLE TRIGGER USER; INSERT INTO lead_purchases(user_id,lead_id,cost) VALUES('${pro}','${reportLead}',1) ON CONFLICT DO NOTHING; ALTER TABLE lead_purchases ENABLE TRIGGER USER;`);

    await asRole('authenticated', other);
    await expect(db.query(`SELECT report_counterpart('${reportLead}',NULL,'fraud','')`)).rejects.toThrow('only report someone you dealt with');
    await asRole('authenticated', buyer);
    await expect(db.query(`SELECT report_counterpart('${reportLead}','${other}','no_show','')`)).rejects.toThrow('not connected to your request');
    await expect(db.query(`SELECT report_counterpart('${reportLead}','${pro}','other','short')`)).rejects.toThrow('Describe what happened');
    const fromCustomer = String(await scalar(`SELECT report_counterpart('${reportLead}','${pro}','no_show','Did not come on Tuesday')`));
    await expect(db.query(`SELECT report_counterpart('${reportLead}','${pro}','abusive','')`)).rejects.toThrow('already reported');
    expect(await scalar(`SELECT count(*) FROM user_reports`)).toBe(1);
    await expect(db.query(`SELECT details FROM user_reports`)).rejects.toThrow();
    await expect(db.query(`SELECT * FROM admin_reports()`)).rejects.toThrow('Administrator access required');

    // The professional reports the customer; neither side sees the other's report.
    await asRole('authenticated', pro);
    await db.query(`SELECT report_counterpart('${reportLead}',NULL,'off_platform','Asked to pay outside')`);
    expect(await scalar(`SELECT count(*) FROM user_reports`)).toBe(1);
    expect(await scalar(`SELECT reported_side FROM user_reports`)).toBe('customer');
    await expect(db.query(`SELECT admin_resolve_report('${fromCustomer}',true,'')`)).rejects.toThrow('Administrator access required');

    await db.exec(`RESET ROLE; INSERT INTO platform_admins(user_id) VALUES('${other}') ON CONFLICT DO NOTHING`);
    await asRole('authenticated', other);
    const queue = await db.query<{report_id:string;reported_side:string;upheld_before:number}>(`SELECT * FROM admin_reports()`);
    expect(queue.rows.map(row => row.reported_side).sort()).toEqual(['customer','professional']);
    await db.query(`SELECT admin_resolve_report('${fromCustomer}',true,'Confirmed by messages')`);
    await expect(db.query(`SELECT admin_resolve_report('${fromCustomer}',false,'')`)).rejects.toThrow('already decided');
    expect((await db.query(`SELECT * FROM admin_reports()`)).rows).toHaveLength(1);
    await db.exec('RESET ROLE');
    expect(await scalar(`SELECT count(*) FROM operation_audit WHERE action='uphold_report' AND target_id='${fromCustomer}'`)).toBe(1);
    expect(await scalar(`SELECT status FROM user_reports WHERE id='${fromCustomer}'`)).toBe('upheld');
    await db.exec(`DELETE FROM platform_admins WHERE user_id='${other}'`);
  });
  it('writes one frozen agreement when a quote is accepted and lets each side mark the work completed',async()=>{
    await db.exec('RESET ROLE');
    const dealLead = String(await scalar(`INSERT INTO leads(category,location_text,city,customer_name,customer_email,customer_phone,details,customer_user_id) VALUES('Roofing','Laval','Laval','Deal Test','dealtest@example.com','450 555 0144','Repair','${buyer}') RETURNING id`));
    await db.exec(`ALTER TABLE lead_purchases DISABLE TRIGGER USER; INSERT INTO lead_purchases(user_id,lead_id,cost) VALUES('${pro}','${dealLead}',1) ON CONFLICT DO NOTHING; ALTER TABLE lead_purchases ENABLE TRIGGER USER;`);
    const quote = String(await scalar(`INSERT INTO responses(lead_id,pro_id,message,price_min,price_max,availability) VALUES('${dealLead}','${pro}','Roof repair, two days',1200,1500,'this_week') RETURNING id`));
    expect(await scalar(`SELECT count(*) FROM agreements WHERE lead_id='${dealLead}'`)).toBe(0);

    await asRole('authenticated', buyer);
    await db.query(`SELECT decide_quote('${quote}','accepted')`);
    const made = await db.query<{id:string;number:string;terms:string;price_min:string;pro_id:string}>(`SELECT * FROM agreements WHERE lead_id='${dealLead}'`);
    expect(made.rows).toHaveLength(1);
    expect(made.rows[0].number).toMatch(/^FX-\d{4}-\d{6}$/);
    expect(made.rows[0].terms).toBe('Roof repair, two days');
    expect(Number(made.rows[0].price_min)).toBe(1200);
    const agreement = made.rows[0].id;

    // Editing the quote afterwards does not change what was agreed.
    await db.exec(`RESET ROLE; UPDATE responses SET message='Changed later', price_min=1 WHERE id='${quote}'`);
    expect(await scalar(`SELECT terms FROM agreements WHERE id='${agreement}'`)).toBe('Roof repair, two days');

    // A stranger sees nothing and cannot mark it; neither side can write to it directly.
    await asRole('authenticated', other);
    expect(await scalar(`SELECT count(*) FROM agreements WHERE id='${agreement}'`)).toBe(0);
    await expect(db.query(`SELECT mark_agreement_done('${agreement}')`)).rejects.toThrow('Agreement not found');
    await asRole('authenticated', pro);
    await expect(db.exec(`UPDATE agreements SET price_min=9999 WHERE id='${agreement}'`)).rejects.toThrow();
    expect(await scalar(`SELECT mark_agreement_done('${agreement}')`)).toBe(false);
    await asRole('authenticated', buyer);
    expect(await scalar(`SELECT mark_agreement_done('${agreement}')`)).toBe(true);

    // After acceptance the request is closed, yet the two sides can still reach each other through the FLEXS line.
    await asRole('authenticated', pro);
    expect(String(await scalar(`SELECT my_call_code('${dealLead}')`))).toMatch(/^\d{6}$/);
  });
});


describe("consented Web Push delivery", () => {
  const buyerEndpoint = "https://fcm.googleapis.com/fcm/send/buyer-test-subscription";
  beforeAll(async () => {
    await asRole("service_role");
    await db.query(
      "INSERT INTO public.push_subscriptions(user_id,endpoint,p256dh,auth) VALUES($1,$2,$3,$4)",
      [buyer, buyerEndpoint, "a".repeat(87), "b".repeat(24)],
    );
    await db.query(
      "INSERT INTO public.notification_preferences(user_id,push_messages,push_new_leads,push_reminders) VALUES($1,true,true,true) ON CONFLICT(user_id) DO UPDATE SET push_messages=true,push_new_leads=true,push_reminders=true",
      [buyer],
    );
  });

  it("starts with the outbound worker disabled and rejects non-project URLs", async () => {
    await asRole("service_role");
    expect(await scalar("SELECT function_url IS NULL FROM public.push_settings WHERE id")).toBe(true);
    await expect(db.query("UPDATE public.push_settings SET function_url='https://invalid.example/functions/v1/push-delivery'")).rejects.toThrow();
  });

  it("keeps a withdrawn push preference off when a stale tab saves another event", async () => {
    await asRole("authenticated", other);
    const save = (kind: string, enabled: boolean | null) => db.query(
      "SELECT public.set_push_notification_preferences($1,$2)", [kind, enabled],
    );
    await save("new_leads", true);
    await save("new_leads", false);
    // The stale tab saves only its messages change. It cannot send the old lead preference.
    await save("messages", true);
    await save("reminders", true);
    await expect(save("unsupported", true)).rejects.toThrow("Invalid push preference");
    await expect(save("messages", null)).rejects.toThrow("Invalid push preference");

    const { rows } = await db.query(
      "SELECT push_new_leads,push_messages,push_reminders FROM public.notification_preferences WHERE user_id=$1",
      [other],
    );
    expect(rows).toEqual([{ push_new_leads: false, push_messages: true, push_reminders: true }]);

    await asRole("authenticated", buyer);
    expect(await scalar("SELECT push_new_leads FROM public.notification_preferences WHERE user_id='" + buyer + "'")).toBe(true);
    await asRole("anon");
    await expect(save("new_leads", true)).rejects.toThrow();
  });

  it("keeps browser subscriptions private and account-owned", async () => {
    await asRole("authenticated", other);
    expect(Number(await scalar("SELECT count(*) FROM public.push_subscriptions"))).toBe(0);
    await expect(db.query(
      "INSERT INTO public.push_subscriptions(user_id,endpoint,p256dh,auth) VALUES($1,$2,$3,$4)",
      [buyer, "https://fcm.googleapis.com/fcm/send/forged", "a".repeat(87), "b".repeat(24)],
    )).rejects.toThrow();
    await asRole("authenticated", buyer);
    expect(Number(await scalar("SELECT count(*) FROM public.push_subscriptions"))).toBe(1);
    await expect(db.query("SELECT count(*) FROM public.push_outbox")).rejects.toThrow();
  });

  it("queues generic message pushes and rechecks consent immediately before sending", async () => {
    await asRole("service_role");
    await db.query(
      "INSERT INTO public.lead_messages(lead_id,agent_id,sender_type,message) VALUES($1,$2,'pro',$3)",
      [lead, pro, "PRIVATE MESSAGE MUST NEVER ENTER PUSH"],
    );
    const { rows: queued } = await db.query<{ id: string; event_kind: string; target_path: string }>(
      "SELECT id,event_kind,target_path FROM public.push_outbox WHERE user_id=$1 ORDER BY created_at DESC LIMIT 1",
      [buyer],
    );
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({ event_kind: "message", target_path: "/app/notifications" });
    const { rows: batch } = await db.query<{ id: string; lease_id: string }>("SELECT id,lease_id FROM public.claim_push_batch(10)");
    expect(batch).toHaveLength(1);
    await db.query("UPDATE public.notification_preferences SET push_messages=false WHERE user_id=$1", [buyer]);
    const authorized = await db.query<{ allowed: boolean }>(
      "SELECT public.authorize_push_delivery($1,$2) AS allowed", [batch[0].id, batch[0].lease_id],
    );
    expect(authorized.rows[0].allowed).toBe(false);
    const completed = await db.query<{ completed: boolean }>(
      "SELECT public.complete_push_delivery($1,$2,'skipped') AS completed", [batch[0].id, batch[0].lease_id],
    );
    expect(completed.rows[0].completed).toBe(true);
    const status = await db.query<{ status: string }>("SELECT status FROM public.push_outbox WHERE id=$1", [queued[0].id]);
    expect(status.rows[0].status).toBe("skipped");
  });

  it("queues new matching leads only for opted-in subscribed professionals", async () => {
    await asRole("service_role");
    await db.query(
      "INSERT INTO public.provider_profiles(user_id,company_name,city,province) VALUES($1,'Push test professional','Toronto','ON') ON CONFLICT(user_id) DO UPDATE SET city='Toronto'",
      [pro],
    );
    const category = await scalar(`SELECT category FROM public.leads WHERE id='${lead}'`);
    await db.query("INSERT INTO public.provider_services(user_id,title) VALUES($1,$2)", [pro, category]);
    await db.query(
      "INSERT INTO public.push_subscriptions(user_id,endpoint,p256dh,auth) VALUES($1,$2,$3,$4)",
      [pro, "https://updates.push.services.mozilla.com/wpush/v2/pro-test-subscription", "c".repeat(87), "d".repeat(24)],
    );
    await db.query(
      "INSERT INTO public.notification_preferences(user_id,push_new_leads) VALUES($1,true) ON CONFLICT(user_id) DO UPDATE SET push_new_leads=true",
      [pro],
    );
    await asRole("anon");
    const created = await db.query<{ id: string }>(
      "SELECT submit_lead($1,'Toronto','Toronto',NULL,'Push test customer','push-test@example.test') AS id",
      [category],
    );
    await asRole("service_role");
    const rows = await db.query<{ event_kind: string; target_path: string }>(
      "SELECT event_kind,target_path FROM public.push_outbox WHERE user_id=$1 AND event_key=$2",
      [pro, created.rows[0].id],
    );
    expect(rows.rows).toEqual([{ event_kind: "new_lead", target_path: "/app/leads" }]);
  });
});


describe("Web Push account and device ownership", () => {
  const endpoint = "https://fcm.googleapis.com/fcm/send/buyer-test-subscription";

  it("transfers one browser endpoint only after the new account explicitly opts in", async () => {
    await asRole("service_role");
    const pending = await db.query<{ total: string }>(
      "SELECT count(*)::text AS total FROM public.push_outbox WHERE subscription_id=(SELECT id FROM public.push_subscriptions WHERE endpoint=$1)",
      [endpoint],
    );
    expect(Number(pending.rows[0].total)).toBeGreaterThan(0);

    await asRole("authenticated", other);
    await expect(db.query(
      "SELECT public.register_push_subscription($1,$2,$3)",
      ["https://attacker.example/collect", "c".repeat(87), "d".repeat(24)],
    )).rejects.toThrow("Invalid push subscription");

    const refusedRevoke = await db.query<{ revoked: boolean }>(
      "SELECT public.revoke_push_subscription($1) AS revoked", [endpoint],
    );
    expect(refusedRevoke.rows[0].revoked).toBe(false);

    const registered = await db.query<{ id: string }>(
      "SELECT public.register_push_subscription($1,$2,$3) AS id",
      [endpoint, "c".repeat(87), "d".repeat(24)],
    );
    expect(registered.rows[0].id).toMatch(/^[0-9a-f-]{36}$/i);

    await asRole("authenticated", buyer);
    expect(Number(await scalar("SELECT count(*) FROM public.push_subscriptions WHERE endpoint='" + endpoint + "'"))).toBe(0);
    await expect(db.query(
      "INSERT INTO public.push_subscriptions(user_id,endpoint,p256dh,auth) VALUES($1,$2,$3,$4)",
      [buyer, "https://push.example.test/forged", "a".repeat(87), "b".repeat(24)],
    )).rejects.toThrow();

    await asRole("service_role");
    expect(Number(await scalar(
      "SELECT count(*) FROM public.push_outbox WHERE subscription_id IN (SELECT id FROM public.push_subscriptions WHERE endpoint='" + endpoint + "')",
    ))).toBe(0);

    await asRole("authenticated", other);
    expect(Number(await scalar("SELECT count(*) FROM public.push_subscriptions WHERE endpoint='" + endpoint + "'"))).toBe(1);
    const revoked = await db.query<{ revoked: boolean }>(
      "SELECT public.revoke_push_subscription($1) AS revoked", [endpoint],
    );
    expect(revoked.rows[0].revoked).toBe(true);
    expect(Number(await scalar("SELECT count(*) FROM public.push_subscriptions WHERE endpoint='" + endpoint + "'"))).toBe(0);
  });
});
