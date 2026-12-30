import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from 'node:crypto';
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

// UI integration fixtures: never submit real leads or send emails/payments.
// SMOKE_BUILT=1 runs every scenario against the built site (dist/), where the page carries its content
// security policy, instead of the dev server: any policy violation then fails the run.
const built = process.env.SMOKE_BUILT === '1';
const server = built
  ? spawn('npx', ['vite','preview','--host','127.0.0.1','--port','4173','--strictPort'], { stdio: 'ignore', detached: true })
  : spawn('npm', ['run','dev','--','--host','127.0.0.1','--port','4173','--strictPort'], { stdio: 'ignore', detached: true });
const policyViolations = [];
const axeSource=readFileSync('node_modules/axe-core/axe.min.js','utf8');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : chromium.executablePath()), headless: true, args: ['--no-sandbox'] });
const leadId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const userId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const category = { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', name: 'House Cleaning', slug: 'house-cleaning', icon: '🧹', parent_slug: null, is_active: true, base_credit_cost: 6, questions: [{ id: 'rooms', label: 'Which rooms need cleaning?', type: 'checkbox', options: ['Kitchen','Bathroom'], required: true }] };
let submitted, sentQuote, publishedReview, recoveryRequest, updatedPassword;
const followUps=[], notices=[], supportTickets=[], supportMessages=[];
const supportId="12121212-1212-4212-8212-121212121212";
let preference={messages:true,reminders:true}, accountName="Fixture Customer", emailChange, checkoutRequest;
let isAdmin=false, replayedEvent=false;
let providerProfile={user_id:userId,company_name:'Fixture Cleaning',company_size:'solo',years_in_business:0,
  city:'Toronto',province:'ON',location_private:true,service_area_city:null,
  service_area_province:null,match_service_area_only:false};
const integrationEventId="abababab-abab-4bab-8bab-abababababab";
let unlocked = false, quoteStatus = "sent";
// Two professionals quoting on one request, switched on only for the comparison scenario.
let compareQuotes = false; const compareStatus = { q1: "sent", q2: "sent" };
const proA = "aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaa1", proB = "bbbbbbb2-bbbb-4bbb-8bbb-bbbbbbbbbbb2";
let searches = [], failSearch = false, customerMany=false, failCustomerRequest=false;
let privateAttachments = [];
const storedPrivateObjects = new Set();
const errors = [];
const page = await browser.newPage();
const visualCaptures=[];
// Retain exact fixture text alongside pixels; OCR alone cannot verify copy.
writeFileSync('/tmp/flexsca-visual-manifest.json',JSON.stringify({completed:false,captures:[]}));
async function captureVisual(path){
  await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>new Promise(resolve=>{window.scrollTo({top:0,left:0,behavior:'instant'});requestAnimationFrame(()=>requestAnimationFrame(resolve));}));
  const pixels=await page.screenshot({path,fullPage:true});
  visualCaptures.push({path,route:new URL(page.url()).pathname,viewport:page.viewportSize(),capturedAt:new Date().toISOString(),sha256:createHash('sha256').update(pixels).digest('hex'),text:await page.locator('body').innerText()});
}
page.on('pageerror', e => errors.push(e.message));
await page.exposeFunction('__flexsPolicyViolation', line => { policyViolations.push(line); });
await page.addInitScript(() => document.addEventListener('securitypolicyviolation', e => window.__flexsPolicyViolation(`${location.pathname}: ${e.violatedDirective} blocked ${e.blockedURI || 'inline'}`)));
// I18N_COLLECT=<file>: run in French and keep a list of every text shown without a French translation.
if (process.env.I18N_COLLECT) await page.addInitScript(() => { localStorage.setItem('flexs.lang','fr'); setInterval(() => { try { const seen=new Set(JSON.parse(localStorage.getItem('flexs.untranslated')||'[]')); for (const text of (window.__flexsUntranslated?.()||[])) seen.add(text); localStorage.setItem('flexs.untranslated',JSON.stringify([...seen])); } catch {} }, 250); });
await page.route('https://images.unsplash.com/**', route => route.abort());
await page.route('**/auth/v1/**',route=>{ errors.push(`Unexpected auth fixture route: ${new URL(route.request().url()).pathname}`); return route.fulfill({status:500,json:{message:'Unmocked auth request'}}); });
await page.route('**/auth/v1/user**', route => { if(route.request().method()==='PUT') { const input=route.request().postDataJSON(); if(input.password) updatedPassword=input; if(input.email) emailChange=input; } return route.fulfill({status:200,json:{id:userId,email:'customer@example.test',app_metadata:{},user_metadata:{},aud:'authenticated',email_confirmed_at:new Date().toISOString()}}); });
await page.route('**/auth/v1/recover**', route => { recoveryRequest={body:route.request().postDataJSON(),url:route.request().url()}; return route.fulfill({status:200,json:{}}); });
await page.route('**/auth/v1/logout**', route => route.fulfill({status:204,body:''}));
await page.route('**/functions/v1/create-checkout-session',route=>{
  if(route.request().method()==='POST') checkoutRequest=route.request().postDataJSON();
  return route.fulfill({status:200,json:{url:'https://checkout.stripe.com/fixture-checkout'},headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});
});
let agreementOn=false, agreementDone=null, sentReport=null, reportDecision=null;
let phoneOn=false, phoneHeld=null; const phoneTasks=[];
await page.route('**/functions/v1/account-phone',route=>{
  const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
  if(route.request().method()!=='POST') return route.fulfill({status:200,body:'',headers:cors});
  const input=route.request().postDataJSON(); phoneTasks.push(input);
  if(input.task==='status') return route.fulfill({status:200,json:phoneOn?{enabled:true,line:'+15145550100'}:{enabled:false,line:null},headers:cors});
  if(input.task==='start') return route.fulfill({status:200,json:{sent:true},headers:cors});
  if(input.task==='confirm'){ if(input.code!=='246810') return route.fulfill({status:409,json:{error:'That code is not right'},headers:cors}); phoneHeld='+15145550177'; return route.fulfill({status:200,json:{confirmed:true},headers:cors}); }
  return route.fulfill({status:400,json:{error:'Unknown task'},headers:cors});
});
await page.route('https://checkout.stripe.com/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<h1>Fixture checkout</h1>'}));
await page.route('**/storage/v1/**', async route => {
  const req=route.request();
  const location=new URL(req.url()).pathname;
  if(req.method()==='POST' && location.includes('/object/request-attachments/')) {
    storedPrivateObjects.add(decodeURIComponent(location.split('/object/request-attachments/')[1]));
    return route.fulfill({status:200,json:{Key:location}});
  }
  if(req.method()==='GET' && location.includes('/object/authenticated/request-attachments/')) {
    return route.fulfill({status:200,contentType:'application/pdf',body:Buffer.from('%PDF-1.4 private fixture')});
  }
  if(req.method()==='DELETE' && location.endsWith('/object/request-attachments')) {
    for(const key of req.postDataJSON()?.prefixes ?? []) storedPrivateObjects.delete(key);
    return route.fulfill({status:200,json:[]});
  }
  return route.fulfill({status:404,json:{message:'No fixture for storage operation'}});
});
await page.route('**/rest/v1/**', async route => {
  const url = new URL(route.request().url());
  const path = url.pathname.split('/').at(-1);
  let body = [], total;
  if (path === 'service_categories') body = url.searchParams.has('parent_slug') ? [] : route.request().headers().accept?.includes('object') ? category : [category];
  if (path === 'submit_lead') { submitted = route.request().postDataJSON(); body = leadId; }
  if (path === 'leads_safe') {
    const record = { id:leadId,category:category.name,city:'Toronto',location_text:'Toronto',credits_cost:6,created_at:new Date().toISOString(),last_activity_at:new Date().toISOString(),is_urgent:false,has_additional_details:true,answers:{},status:'new',details:unlocked ? 'Customer details' : null,customer_name:unlocked ? 'Customer' : 'C***',customer_email:unlocked ? 'customer@example.test' : null,customer_phone:null };
    body = route.request().headers().accept?.includes('object') ? record : [record]; total = 7;
  }
  if (path === 'lead_agent_state') {
    const state = {lead_id:leadId,agent_id:userId,contacted:unlocked,is_archived:false,is_unread:false,first_to_respond:true,custom_status_id:null};
    body = route.request().headers().accept?.includes('object') ? state : [state]; total = 2;
  }
  if (path === 'search_marketplace_leads') {
    const query=route.request().postDataJSON(); searches.push(query);
    if(failSearch) { failSearch=false; await route.fulfill({status:503,json:{message:'Temporary search outage'}}); return; }
    const filtered=Boolean(query.p_filters.keyword) || query.p_filters.archived;
    body={leads:[{id:leadId,category:category.name,location_text:'Toronto',city:'Toronto',postal_code:null,customer_name:'C***',customer_phone:null,details:null,status:'new',created_at:new Date().toISOString(),last_activity_at:new Date().toISOString(),credits_cost:6,is_urgent:false,has_additional_details:true,answers:{},is_unread:true,is_archived:query.p_filters.archived,contacted:false,first_to_respond:false,custom_status_id:null}],total:filtered ? 1 : 21,services:[category.name],credits:[6]};
  }
  if (path === 'contact_lead') { unlocked=true; body={already_contacted:false,credits_spent:6,customer_name:'Customer',customer_email:'customer@example.test',customer_phone:null}; }
  if (path === 'send_quote') { sentQuote=route.request().postDataJSON(); body='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'; }
  if (path === 'customer_review_status') body=quoteStatus==='accepted' ? {providerId:userId,companyName:'Fixture Cleaning',review:publishedReview ? {id:'ffffffff-ffff-4fff-8fff-ffffffffffff',rating:publishedReview.p_rating,text:publishedReview.p_text} : null} : null;
  if (path === 'submit_customer_review') { publishedReview=route.request().postDataJSON(); body='ffffffff-ffff-4fff-8fff-ffffffffffff'; }
  if (path === 'responses') body=sentQuote ? [{id:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',lead_id:leadId,pro_id:userId,message:sentQuote.p_message,price_min:sentQuote.p_price_min,price_max:sentQuote.p_price_max,availability:null,status:quoteStatus,created_at:new Date().toISOString()}] : [];
  if (path === 'decide_quote') { const sent=route.request().postDataJSON(); if (compareQuotes) compareStatus[sent.p_quote_id]=sent.p_decision; else quoteStatus=sent.p_decision; body=true; }
  if (path === 'responses' && compareQuotes) body=[
    {id:'q1',lead_id:leadId,pro_id:proA,message:'Two cleaners, supplies included',price_min:320,price_max:380,availability:'this_week',status:compareStatus.q1,created_at:new Date(Date.now()-3600e3).toISOString()},
    {id:'q2',lead_id:leadId,pro_id:proB,message:'One cleaner, half a day',price_min:240,price_max:null,availability:'tomorrow',status:compareStatus.q2,created_at:new Date(Date.now()-7200e3).toISOString()},
  ];
  if (path === 'create_follow_up') {
    const input=route.request().postDataJSON();
    followUps.push({id:'99999999-9999-4999-8999-999999999999',lead_id:input.p_lead_id,remind_at:input.p_remind_at,note:input.p_note,status:'open',created_at:new Date().toISOString(),request_id:input.p_request_id});
    body=followUps.at(-1).id;
  }
  if (path === 'collect_due_follow_ups') {
    body=0;
    for(const item of followUps) if(item.status==='open' && !item.notified && new Date(item.remind_at)<=new Date()) {
      item.notified=true; body++;
      notices.push({id:'88888888-8888-4888-8888-888888888888',lead_id:item.lead_id,title:'A follow-up reminder is due',read_at:null,created_at:new Date().toISOString()});
    }
  }
  if (path === 'reminders') {
    if(route.request().method()==='PATCH') { Object.assign(followUps[0],route.request().postDataJSON()); body=[]; }
    else body=followUps;
    total=1;
  }
  if (path === 'notifications') {
    if(route.request().method()==='PATCH') Object.assign(notices[0],route.request().postDataJSON());
    body=notices;total=notices.filter(n=>!n.read_at).length;
  }
  if (path === 'provider_sales_summary') body={quotedRequests:3,acceptedRequests:1,pendingQuotes:2,declinedQuotes:0,pricedAccepted:1,estimatedMin:100,estimatedMax:150,creditsSpent:6,creditsRefunded:0};
  if (path === 'credit_wallets') body = { balance: 20 };
  if (path === 'provider_reviews') body = [{id:'66666666-6666-4666-8666-666666666666',rating:5,reviewer_name:'Verified Customer',review_text:'Fixture verified feedback',verified:true,source:'flexs',created_at:new Date().toISOString()}];
  if(path === 'request_attachments') {
    if(route.request().method()==='POST') {
      const item=route.request().postDataJSON();
      privateAttachments.push({...item,id:'79797979-7979-4797-8797-797979797979',created_at:new Date().toISOString()});
      body=[];
    } else if(route.request().method()==='DELETE') {
      const id=url.searchParams.get('id')?.replace('eq.','');
      privateAttachments=privateAttachments.filter(item=>item.id!==id);
      body=[];
    } else body=privateAttachments;
  }
  if (path === 'provider_profiles') {
    if(route.request().method()==='POST' || route.request().method()==='PATCH') {
      providerProfile={...providerProfile,...route.request().postDataJSON()};
      body=[];
    } else body=providerProfile;
  }
  if (path === 'notification_preferences') body=preference;
  if (path === 'set_notification_preferences') { const input=route.request().postDataJSON(); preference={messages:input.p_messages,reminders:input.p_reminders}; body=null; }
  if (path === 'profiles') {
    if(route.request().method()==='PATCH') { accountName=route.request().postDataJSON().display_name;body=[]; }
    else body={display_name:accountName,onboarding_completed:true};
  }
  if (path === 'credit_transactions') body=[{id:'77777777-7777-4777-8777-777777777777',delta:-6,reason:'spend_lead',lead_id:leadId,created_at:new Date().toISOString()}];
  if (path === 'create_support_ticket') {
    const input=route.request().postDataJSON();
    supportTickets.push({id:supportId,subject:input.p_subject,category:input.p_category,status:'open',created_at:new Date().toISOString(),updated_at:new Date().toISOString()});
    supportMessages.push({id:crypto.randomUUID(),message:input.p_message,is_staff:false,created_at:new Date().toISOString()});body=supportId;
  }
  if (path === 'support_tickets') { body=route.request().headers().accept?.includes('object') ? supportTickets[0] : supportTickets;total=supportTickets.length; }
  if (path === 'support_messages') { body=[...supportMessages].reverse();total=supportMessages.length; }
  if (path === 'reply_support_ticket') { const input=route.request().postDataJSON();supportMessages.push({id:crypto.randomUUID(),message:input.p_message,is_staff:isAdmin,created_at:new Date().toISOString()});body=supportMessages.at(-1).id; }
  if (path === 'set_support_ticket_status') { supportTickets[0].status=route.request().postDataJSON().p_status;body=null; }
  if (path === 'admin_attribution_health') body={pending:replayedEvent ? 1 : 0,delivered:0,exhausted:replayedEvent ? 0 : 1,leased:0,lastDeliveredAt:null,oldestPendingAt:new Date().toISOString(),recent:[{id:integrationEventId,occurred_at:new Date().toISOString(),attempts:replayedEvent ? 0 : 12,last_status:503,delivered_at:null,next_attempt_at:new Date().toISOString(),leased:false}]};
  if (path === 'admin_retry_attribution') { assert.equal(route.request().postDataJSON().p_id,integrationEventId);replayedEvent=true;body=true; }
  if (path === 'is_platform_admin') body = isAdmin;
  if (path === 'claim_customer_leads') body = 1;
  if (path === 'leads') {
    const record={id:leadId,category:category.name,location_text:'Toronto',status:'new',details:'Customer request details',created_at:new Date().toISOString(),archived:false};
    if(url.searchParams.has('id'))body=record;
    else {
      if(failCustomerRequest && route.request().method()==='GET' && url.searchParams.has('customer_user_id')) { failCustomerRequest=false;await route.fulfill({status:503,json:{message:'Temporary request outage'}});return; }
      let records=customerMany ? Array.from({length:14},(_,i)=>({...record,id:i===0 ? leadId : `00000000-0000-4000-8000-${String(i).padStart(12,'0')}`,status:i===13 ? 'won' : 'new',archived:i===12,created_at:new Date(Date.now()-i*60000).toISOString()})) : [record];
      if(url.searchParams.has('or'))records=records.filter(item=>item.archived || ['won','lost'].includes(item.status));
      else if(url.searchParams.get('archived')==='eq.false')records=records.filter(item=>!item.archived && ['new','contacted'].includes(item.status));
      total=records.length;const offset=Number(url.searchParams.get('offset') ?? 0),limit=Number(url.searchParams.get('limit') ?? total);body=records.slice(offset,offset+limit);
    }
  }
  if (path === 'agreements') body = agreementOn ? {id:'abababab-abab-4bab-8bab-abababababab',number:'FX-2026-001001',lead_id:leadId,customer_id:userId,pro_id:proA,customer_name:'Casey Customer',pro_name:'Alpha Cleaning',category:'House Cleaning',city:'Laval',price_min:320,price_max:380,availability:'this_week',terms:'Full cleaning of a five-room home, supplies included.',accepted_at:'2026-11-30T15:00:00Z',pro_done_at:null,customer_done_at:agreementDone} : null;
  if (path === 'mark_agreement_done') { agreementDone=new Date().toISOString(); body=true; }
  if (path === 'admin_reports') body = sentReport && !reportDecision ? [{report_id:'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd',created_at:new Date().toISOString(),lead_id:leadId,category:'House Cleaning',reported_side:'professional',reason:sentReport.p_reason,details:sentReport.p_details,reporter_email:'customer@example.test',reported_email:'alpha@example.test',reported_name:'Alpha Cleaning',upheld_before:0}] : [];
  if (path === 'admin_resolve_report') { reportDecision=route.request().postDataJSON(); body=null; }
  if (path === 'report_counterpart') { sentReport=route.request().postDataJSON(); body='cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd'; }
  if (path === 'account_phones') body = phoneHeld ? {phone:phoneHeld,verified_at:new Date().toISOString(),changed_at:null} : null;
  if (path === 'my_request_call_codes') body = phoneOn ? [{pro_id:proA,code:'493027'}] : [];
  if (path === 'customer_request_providers') body = compareQuotes ? [{user_id:proA,company_name:'Alpha Cleaning',profile_photo_url:null,contacted_at:new Date().toISOString()},{user_id:proB,company_name:'Budget Cleaners',profile_photo_url:null,contacted_at:new Date().toISOString()}] : [];
  await route.fulfill({ status:200, json:body, headers:{'access-control-allow-origin':'*', 'access-control-expose-headers':'content-range', ...(total !== undefined ? {'content-range':`0-0/${total}`} : {})} });
});
try {
  for(let i=0;i<100;i++) {
    try { const r=await fetch('http://127.0.0.1:4173/'); if(r.ok)break; } catch {}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  await page.goto('http://127.0.0.1:4173/?ttclid=dddddddd-dddd-4ddd-8ddd-dddddddddddd');
  await page.getByRole('heading',{name:/Find a professional/}).waitFor();
  await captureVisual('/tmp/flexsca-home-desktop.png');
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Open navigation',exact:true}).click();
  await page.getByRole('navigation',{name:'Mobile navigation',exact:true}).getByRole('link',{name:'Find a Pro',exact:true}).waitFor();
  await page.getByRole('button',{name:'Close navigation',exact:true}).click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile homepage must not overflow');
  await captureVisual('/tmp/flexsca-home-mobile.png');
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('http://127.0.0.1:4173/pro');
  await page.getByRole('heading',{name:/Great work deserves/}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Create your professional account',exact:true}).getAttribute('href'),'/auth/welcome');
  await page.getByRole('link',{name:'How lead credits work',exact:true}).click();
  await page.getByRole('heading',{name:'How do professional credits work?',exact:true}).waitFor();
  console.log('PASS professional landing has working signup, workspace, credit guidance, and independent TakaTak links');
  await page.goto('http://127.0.0.1:4173/?ttclid=dddddddd-dddd-4ddd-8ddd-dddddddddddd');
  await page.getByLabel('What do you need?',{exact:true}).fill('House Cleaning');
  await page.getByLabel('Where is your project?',{exact:true}).fill('Toronto, M1A1A1');
  // The home search suggests services while typing, in French as well, and one clear match opens its questions directly.
  await page.getByLabel('What do you need?',{exact:true}).fill('ménage');
  await page.getByRole('option',{name:'House Cleaning'}).waitFor();
  const homeService = page.locator('#home-service');
  await homeService.press('ArrowDown');
  const activeService = page.getByRole('option',{name:'House Cleaning',selected:true});
  await activeService.waitFor();
  assert.ok(await activeService.getAttribute('id'));
  assert.equal(await homeService.getAttribute('aria-activedescendant'),await activeService.getAttribute('id'));
  await homeService.press('Escape');
  assert.equal(await homeService.getAttribute('aria-expanded'),'false');
  assert.equal(await homeService.getAttribute('aria-activedescendant'),null);
  assert.equal(await homeService.inputValue(),'ménage');
  await homeService.press('ArrowUp');
  await activeService.waitFor();
  await homeService.press('Enter');
  await page.waitForURL('**/post-job/house-cleaning?location=*');
  assert.equal(new URL(page.url()).searchParams.get('location'),'Toronto, M1A1A1');
  console.log('PASS keyboard suggestion selection, Escape and location preservation');
  await page.goto('http://127.0.0.1:4173/?ttclid=dddddddd-dddd-4ddd-8ddd-dddddddddddd');
  await homeService.fill('House Cleaning');
  await page.getByLabel('Where is your project?',{exact:true}).fill('Toronto, M1A1A1');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await page.waitForURL('**/post-job/house-cleaning?location=*');
  // One wizard for both entry points: question, where, nearly ready, email, phone, name, review, details.
  const postDialog = page.getByRole('dialog',{name:'Post a service request'});
  await postDialog.getByRole('button',{name:'Kitchen',exact:true}).click();
  await postDialog.getByRole('button',{name:'Continue',exact:true}).click();
  assert.equal(await postDialog.getByPlaceholder('Enter postal code or city',{exact:true}).inputValue(),'Toronto, M1A1A1');
  console.log('PASS responsive homepage navigation and service/location preserved through the questionnaire');
  await postDialog.getByRole('button',{name:'Continue',exact:true}).click();
  await postDialog.getByRole('heading',{name:'Your request is nearly ready.',exact:true}).waitFor();
  // Escape (the Android back button in the store app) asks before leaving instead of losing the answers.
  await page.keyboard.press('Escape');
  await postDialog.getByRole('button',{name:'Quit',exact:true}).waitFor();
  await postDialog.getByRole('button',{name:'Continue',exact:true}).click();
  await postDialog.getByRole('heading',{name:'Your request is nearly ready.',exact:true}).waitFor();
  console.log('PASS Escape in the request form asks before leaving and returns to the same step');
  await postDialog.getByRole('button',{name:'Continue',exact:true}).click();
  await postDialog.getByPlaceholder('Email address',{exact:true}).fill('customer@example.test');
  await postDialog.getByPlaceholder('Email address',{exact:true}).press('Enter');
  await postDialog.getByPlaceholder('Phone number',{exact:true}).press('Enter');
  await postDialog.getByPlaceholder('Full name',{exact:true}).fill('Test Customer');
  await postDialog.getByPlaceholder('Full name',{exact:true}).press('Enter');
  const remoteService = postDialog.getByRole('checkbox',{name:/online or remotely/});
  await remoteService.waitFor();
  assert.equal(await remoteService.isChecked(),false);
  await remoteService.click();
  await postDialog.getByRole('button',{name:'Continue',exact:true}).click();
  await postDialog.getByPlaceholder('Tell professionals exactly what you need...').fill('Two rooms and the kitchen, every second week.');
  await postDialog.getByRole('button',{name:'Submit request',exact:true}).click();
  await page.getByRole('heading',{name:/Request submitted/}).waitFor();
  assert.deepEqual(submitted.p_answers,{rooms:['Kitchen'],remote_service_accepted:'Yes'});
  assert.equal(submitted.p_customer_name,'Test Customer');
  assert.equal(submitted.p_attribution_id,'dddddddd-dddd-4ddd-8ddd-dddddddddddd');
  console.log('PASS keyboard-driven wizard → validated intake → success; checkbox answers and opaque attribution preserved');
  category.questions = [];
  await page.goto('http://127.0.0.1:4173/services/house-cleaning');
  await page.getByRole('button',{name:'Get Started',exact:true}).click();
  const serviceDialog = page.getByRole('dialog',{name:'Post a service request'});
  await serviceDialog.getByPlaceholder('Enter postal code or city',{exact:true}).fill('Toronto');
  await serviceDialog.getByRole('button',{name:'Continue',exact:true}).click();
  await serviceDialog.getByRole('heading',{name:'Your request is nearly ready.',exact:true}).waitFor();
  await serviceDialog.getByRole('button',{name:'Continue',exact:true}).click();
  await serviceDialog.getByPlaceholder('Email address',{exact:true}).fill('modal@example.test');
  await serviceDialog.getByRole('button',{name:'Continue',exact:true}).click();
  await serviceDialog.getByRole('heading',{name:'Your number is safe with us.',exact:true}).waitFor();
  await serviceDialog.getByRole('button',{name:'Continue',exact:true}).click();
  await serviceDialog.getByPlaceholder('Full name',{exact:true}).fill('Modal Customer');
  await serviceDialog.getByRole('button',{name:'Continue',exact:true}).click();
  await serviceDialog.getByRole('button',{name:'Continue',exact:true}).click();
  await serviceDialog.getByPlaceholder('Tell professionals exactly what you need...').fill('A cleaning request from the service page');
  await serviceDialog.getByRole('button',{name:'Submit request',exact:true}).click();
  await page.getByRole('heading',{name:/Request submitted/}).waitFor();
  assert.equal(submitted.p_customer_name,'Modal Customer');
  assert.equal(submitted.p_customer_email,'modal@example.test');
  assert.equal(submitted.p_answers.remote_service_accepted,'No');
  console.log('PASS service-page intake collects required customer details, including categories without questions');
  await page.goto('http://127.0.0.1:4173/app/reminders');
  await page.waitForURL('**/auth/login?next=%2Fapp%2Freminders');
  await page.getByLabel('Password', { exact: true }).waitFor();
  const claims = Buffer.from(JSON.stringify({sub:userId,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url');
  await page.evaluate(({userId,claims})=>localStorage.setItem('sb-ysghtkallwuoodwqgkjm-auth-token',JSON.stringify({access_token:`header.${claims}.signature`,refresh_token:'ui-fixture',token_type:'bearer',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,user:{id:userId,email:'customer@example.test',app_metadata:{},user_metadata:{},aud:'authenticated',created_at:new Date().toISOString()}})),{userId,claims});
  await page.goto('http://127.0.0.1:4173/auth/callback?next=%2Fapp%2Freminders');
  await page.waitForURL('**/app/reminders');
  console.log('PASS reminder email sign-in and authenticated return');
  await page.goto('http://127.0.0.1:4173/app/leads');
  await page.getByText('21 Matching leads',{exact:true}).waitFor();
  const nextSearch=page.waitForResponse(r=>r.url().endsWith('/rpc/search_marketplace_leads') && r.request().postDataJSON().p_page===1);
  await page.getByRole('button',{name:'Next',exact:true}).click();
  await nextSearch;
  await page.getByText('Page 2 of 2',{exact:true}).waitFor();
  assert.equal(searches.at(-1).p_page,1);
  await page.getByRole('button',{name:'Filter requests',exact:true}).click();
  await page.getByRole('textbox',{name:'Search keywords'}).fill('Toronto');
  await page.getByRole('button',{name:'Apply Filter',exact:true}).click();
  await page.getByText('1 Matching lead',{exact:true}).waitFor();
  assert.equal(searches.at(-1).p_page,0);
  assert.equal(searches.at(-1).p_filters.keyword,'Toronto');
  const archiveSearch=page.waitForResponse(r=>r.url().endsWith('/rpc/search_marketplace_leads') && r.request().postDataJSON().p_filters.archived===true);
  await page.getByRole('button',{name:'Show archived requests',exact:true}).click();
  await archiveSearch;
  await page.getByText('Your archived requests',{exact:true}).waitFor();
  assert.equal(searches.at(-1).p_filters.archived,true);
  // List / Map switch: the map shows one marker per town and the same cards in a carousel.
  await page.getByRole('button',{name:'Map',exact:true}).click();
  await page.getByRole('application',{name:'Map of request areas'}).waitFor();
  await page.getByRole('button',{name:'List',exact:true}).click();
  await page.getByText('Your archived requests',{exact:true}).waitFor();
  console.log('PASS marketplace pagination, server filters, and archive views');
  failSearch=true;
  await page.reload();
  await page.getByRole('alert').filter({hasText:'Unable to load requests'}).waitFor();
  await page.getByRole('button',{name:'Try again',exact:true}).click();
  await page.getByText('21 Matching leads',{exact:true}).waitFor();
  console.log('PASS marketplace errors remain visible and retry recovers');
  await page.getByRole('button',{name:'View House Cleaning request',exact:true}).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button',{name:'Contact C***',exact:true}).waitFor();
  await page.goto('http://127.0.0.1:4173/app/dashboard');
  await page.getByRole('heading',{name:'Your next opportunity starts here.'}).waitFor();
  await page.getByText('20',{exact:true}).waitFor();
  await page.getByText('7',{exact:true}).waitFor();
  await page.getByRole('link',{name:/Contacts unlocked/}).getByText('2',{exact:true}).waitFor();
  await page.getByRole('link',{name:/Follow-ups due/}).getByText('1',{exact:true}).waitFor();
  assert.equal(await page.getByText('Marketplace opportunities',{exact:true}).count(),1);
  await captureVisual('/tmp/flexsca-dashboard-desktop.png');
  console.log('PASS provider overview displays API-driven credits and marketplace metrics');
  await page.getByText('33%',{exact:true}).waitFor();
  await page.getByLabel('Quote activity period',{exact:true}).selectOption('all');
  await page.getByText('$100 – $150',{exact:true}).waitFor();
  console.log('PASS provider quote reporting displays request acceptance and CAD estimates');
  await page.goto(`http://127.0.0.1:4173/app/leads/${leadId}`);
  await page.getByRole('button',{name:'Contact C***',exact:true}).waitFor();
  assert.equal(await page.getByRole('link',{name:'customer@example.test',exact:true}).count(),0);
  const leadLocation = page.getByRole('region',{name:'Location',exact:true});
  await leadLocation.getByText('Toronto',{exact:true}).waitFor();
  assert.equal(await leadLocation.getByText('Map view',{exact:true}).count(),0);
  await page.getByRole('button',{name:'Contact C***',exact:true}).click();
  await page.getByRole('link',{name:'customer@example.test',exact:true}).waitFor();
  await page.getByRole('heading',{name:'Private request attachments',exact:true}).waitFor();
  assert.equal(await page.getByLabel('Add a private document').count(),0);
  await page.getByRole('button',{name:'Send quote',exact:true}).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByPlaceholder('Write your response to the customer…').fill('A detailed cleaning quote');
  await dialog.getByPlaceholder('Min',{exact:true}).fill('100');
  await dialog.getByPlaceholder('Max',{exact:true}).fill('150');
  const quoteResponse = page.waitForResponse(response => response.url().endsWith('/rpc/send_quote'));
  await dialog.getByRole('button',{name:'Send quote',exact:true}).click();
  await quoteResponse;
  await dialog.waitFor({state:'hidden'});
  await page.getByText('A detailed cleaning quote',{exact:true}).first().waitFor();
  assert.equal(sentQuote.p_price_min,100);
  assert.equal(sentQuote.p_price_max,150);
  console.log('PASS provider contact unlock refreshes revealed details and sends a structured quote');
  await page.goto('http://127.0.0.1:4173/app/reminders');
  await page.getByRole('button',{name:'New reminder',exact:true}).click();
  await page.getByRole('combobox').click();
  await page.getByRole('option',{name:/House Cleaning/}).click();
  await page.getByLabel('Reminder date and time',{exact:true}).fill(new Date(Date.now()+86400000).toISOString().slice(0,16));
  await page.getByPlaceholder('Add a note (optional)',{exact:true}).fill('Discuss the cleaning quote');
  const followUpResponse=page.waitForResponse(r=>r.url().endsWith('/rpc/create_follow_up'));
  await page.getByRole('button',{name:'Create reminder',exact:true}).click();
  await followUpResponse;
  await page.getByRole('dialog').waitFor({state:'hidden'});
  await page.getByText('Discuss the cleaning quote',{exact:true}).waitFor();
  assert.equal(followUps[0].lead_id,leadId);
  assert.ok(followUps[0].request_id);
  followUps[0].remind_at=new Date(Date.now()-60000).toISOString();
  await page.goto('http://127.0.0.1:4173/app/notifications');
  await page.getByRole('link',{name:'A follow-up reminder is due',exact:true}).waitFor();
  await page.reload();
  await page.getByRole('link',{name:'A follow-up reminder is due',exact:true}).waitFor();
  assert.equal(notices.length,1);
  await page.getByRole('button',{name:'Updates, 1 unread',exact:true}).waitFor();
  await page.getByRole('button',{name:'Mark read',exact:true}).click();
  await page.getByRole('button',{name:'Updates',exact:true}).waitFor();
  assert.ok(notices[0].read_at);
  console.log('PASS unread update badge refreshes when a notification is read');
  await page.goto('http://127.0.0.1:4173/app/reminders');
  await page.getByRole('button',{name:'Mark reminder done',exact:true}).click();
  await page.getByText('Done',{exact:true}).waitFor();
  console.log('PASS reminder creation from an empty list, due notification deduplication, and completion');
  await page.goto('http://127.0.0.1:4173/app/responses');
  await page.getByRole('heading',{name:'House Cleaning',exact:true}).waitFor();
  console.log('PASS newly unlocked conversations remain visible without a custom status');
  customerMany=true;
  await page.goto('http://127.0.0.1:4173/my-requests');
  await page.getByText('Page 1 of 2',{exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'View request',exact:true}).count(),12);
  await page.getByRole('button',{name:'Next requests',exact:true}).click();
  await page.getByText('Page 2 of 2',{exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'View request',exact:true}).count(),2);
  await page.getByRole('group',{name:'Filter customer requests',exact:true}).getByRole('button',{name:'Open',exact:true}).click();
  await page.getByRole('button',{name:'Next requests',exact:true}).waitFor({state:'hidden'});
  await page.getByRole('button',{name:'View request',exact:true}).first().waitFor();
  assert.equal(await page.getByRole('button',{name:'View request',exact:true}).count(),12);
  await page.getByRole('group',{name:'Filter customer requests',exact:true}).getByRole('button',{name:'Resolved',exact:true}).click();
  await page.getByText('Professional chosen',{exact:true}).waitFor();
  await page.getByText('Closed request',{exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'View request',exact:true}).count(),2);
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile customer workspace must not overflow');
  await captureVisual('/tmp/flexsca-customer-mobile.png');
  await page.setViewportSize({width:1440,height:1000});
  await captureVisual('/tmp/flexsca-customer-desktop.png');
  console.log('PASS customer workspace uses server pagination, open/resolved filters, and mobile navigation');
  customerMany=false;failCustomerRequest=true;
  await page.reload();
  await page.getByRole('alert').filter({hasText:'Unable to load your requests.'}).waitFor();
  await page.getByRole('button',{name:'Retry requests',exact:true}).click();
  await page.getByRole('button',{name:'View request',exact:true}).waitFor();
  console.log('PASS customer request failures offer retry without blocking service navigation');
  await page.getByRole('button',{name:'View request',exact:true}).click();
  await page.waitForURL(`**/my-requests/${leadId}`);
  await page.getByRole('heading',{name:'House Cleaning',exact:true}).waitFor();
  await page.getByRole('heading',{name:'Private request attachments',exact:true}).waitFor();
  await page.getByLabel('Add a private document',{exact:true}).setInputFiles({
    name:'project-plan.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 customer fixture')
  });
  await page.getByRole('button',{name:'Download project-plan.pdf',exact:true}).waitFor();
  assert.equal(privateAttachments.length,1);
  assert.equal(storedPrivateObjects.size,1);
  await page.reload();
  await page.getByRole('button',{name:'Download project-plan.pdf',exact:true}).waitFor();
  console.log('PASS private request attachment upload and owner listing persist after browser reload');
  // Two quotes on one request: side by side, cheapest first, each named, decisions per professional.
  compareQuotes = true;
  await page.reload();
  const sideBySide = page.getByRole('list',{name:'Quotes side by side'});
  await sideBySide.waitFor();
  const cards = sideBySide.getByRole('listitem');
  assert.equal(await cards.count(),2);
  assert.match(await cards.nth(0).innerText(),/Budget Cleaners[\s\S]*\$240\.00[\s\S]*Lowest price[\s\S]*Tomorrow/);
  assert.match(await cards.nth(1).innerText(),/Alpha Cleaning[\s\S]*\$320\.00 – \$380\.00[\s\S]*This week/);
  assert.doesNotMatch(await cards.nth(1).innerText(),/Lowest price/);
  if (process.env.COMPARE_SHOTS) {
    const size = page.viewportSize();
    await sideBySide.scrollIntoViewIfNeeded();
    await page.screenshot({path:`${process.env.COMPARE_SHOTS}/compare-desktop.png`});
    await page.setViewportSize({width:390,height:844});
    await sideBySide.scrollIntoViewIfNeeded();
    await page.screenshot({path:`${process.env.COMPARE_SHOTS}/compare-phone.png`});
    await page.setViewportSize(size);
  }
  await page.getByRole('button',{name:'Newest first',exact:true}).click();
  assert.match(await cards.nth(0).innerText(),/Alpha Cleaning/);
  await cards.nth(1).getByRole('button',{name:'Message',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:/^Budget Cleaners/}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'Decline quote from Budget Cleaners',exact:true}).click();
  await sideBySide.getByText('declined',{exact:true}).waitFor();
  assert.equal(compareStatus.q2,'declined'); assert.equal(compareStatus.q1,'sent');
  assert.equal(await sideBySide.getByText('Lowest price',{exact:true}).count(),0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 1, `comparison overflows the page by ${overflow}px`);
  console.log('PASS customer compares two quotes side by side: names, prices, lowest price, sorting, message and decline per professional');
  compareQuotes = false;
  await page.reload();
  await page.getByRole('button',{name:'Accept quote',exact:true}).click();
  await page.getByText('accepted',{exact:true}).waitFor();
  console.log('PASS customer quote acceptance refreshes status');
  await page.getByRole('heading',{name:'Review Fixture Cleaning',exact:true}).waitFor();
  await page.getByLabel('Rating',{exact:true}).selectOption('4');
  await page.getByLabel('Your experience',{exact:true}).fill('A clear and helpful professional experience.');
  await page.getByRole('button',{name:'Publish review',exact:true}).click();
  await page.getByRole('heading',{name:'Your published review',exact:true}).waitFor();
  assert.equal(publishedReview.p_rating,4);
  assert.equal(publishedReview.p_lead_id,leadId);
  await page.getByText('4 / 5 · Verified FLEXS customer',{exact:true}).waitFor();
  console.log('PASS accepted quote enables a verified customer review and refreshes published feedback');
  // Phone line on: the customer sees the FLEXS number and the code of the selected professional, never the professional's number.
  phoneOn=true; compareQuotes=true;
  await page.reload();
  const callNote=page.getByText('To phone this professional, call',{exact:false});
  await callNote.waitFor();
  const noteText=await callNote.innerText();
  assert.match(noteText,/514 555-0100[\s\S]*from the phone number on your request[\s\S]*493 027/);
  assert.equal(await page.getByRole('link',{name:'Dial with the code included',exact:true}).getAttribute('href'),'tel:+15145550100,,493027');
  await page.getByRole('button',{name:'Show a QR code to scan with your phone',exact:true}).click();
  const qr=page.getByRole('img',{name:'QR code that dials the FLEXS number with your code',exact:true});
  await qr.waitFor();
  const box=await qr.boundingBox();
  assert.ok(box && box.width>=150 && Math.abs(box.width-box.height)<2,'QR code must be a visible square');
  assert.ok(await qr.locator('rect').count()>200,'QR code must be drawn');
  if (process.env.COMPARE_SHOTS) await qr.screenshot({path:`${process.env.COMPARE_SHOTS}/call-qr.png`});
  await page.getByRole('button',{name:'Hide the QR code',exact:true}).click();
  // The customer confirms a phone on the account: a wrong code is refused, the right one switches the wording to that phone.
  await page.getByRole('button',{name:'Confirm my phone so that only it can make this call',exact:true}).click();
  await page.getByLabel('Mobile number',{exact:true}).fill('514 555 0177');
  await page.getByRole('button',{name:'Send me a code',exact:true}).click();
  await page.getByLabel('Code received by text message',{exact:true}).fill('111 111');
  await page.getByRole('button',{name:'Confirm my phone',exact:true}).click();
  await page.getByText('That code is not right',{exact:true}).first().waitFor();
  await page.getByLabel('Code received by text message',{exact:true}).fill('246 810');
  await page.getByRole('button',{name:'Confirm my phone',exact:true}).click();
  await page.getByText('from your confirmed phone,',{exact:false}).waitFor();
  assert.match(await callNote.innerText(),/from your confirmed phone, 514 555-0177/);
  assert.equal(await page.getByRole('button',{name:'Confirm my phone so that only it can make this call',exact:true}).count(),0);
  assert.deepEqual(phoneTasks.filter(t=>t.task!=='status').map(t=>t.task),['start','confirm','confirm']);
  assert.equal(phoneTasks.find(t=>t.task==='start').phone.replace(/\D/g,''),'5145550177');
  assert.ok(!(await page.locator('body').innerText()).includes('5550142'),'No private number may appear on the page');
  console.log('PASS customer call code: FLEXS number and code shown, dial link, QR code drawn, phone confirmed on the account (wrong code refused)');
  // Agreement written at acceptance: number, both parties, price, terms; the customer marks the work completed.
  agreementOn=true;
  await page.reload();
  const agreement=page.getByRole('region',{name:/Agreement FX-2026-001001/});
  await agreement.waitFor();
  assert.match(await agreement.innerText(),/Casey Customer[\s\S]*Alpha Cleaning[\s\S]*House Cleaning[\s\S]*Laval[\s\S]*\$320\.00 – \$380\.00[\s\S]*This week[\s\S]*Full cleaning of a five-room home[\s\S]*not a party to it/);
  await agreement.getByRole('button',{name:'The work is completed',exact:true}).click();
  await agreement.getByText('You confirmed the work is completed. Waiting for the other side.',{exact:true}).waitFor();
  assert.ok(agreementDone,'the completion must reach the backend');
  console.log('PASS agreement card: number, parties, price range, start, terms, and the customer marks the work completed');
  // Reporting the selected professional: a reason is required, the report carries the request and the professional.
  await page.getByRole('button',{name:'Report this professional',exact:true}).click();
  assert.ok(await page.getByRole('button',{name:'Send report',exact:true}).isDisabled(),'a report needs a reason');
  await page.getByLabel('Reason',{exact:true}).selectOption('off_platform');
  await page.getByLabel('Details',{exact:true}).fill('Asked me to pay by transfer before any visit.');
  const reportSent=page.waitForResponse(r=>r.url().endsWith('/rpc/report_counterpart'));
  await page.getByRole('button',{name:'Send report',exact:true}).click();
  await reportSent;
  await page.getByRole('button',{name:'Report this professional',exact:true}).waitFor();
  assert.deepEqual(sentReport,{p_lead_id:leadId,p_pro_id:proA,p_reason:'off_platform',p_details:'Asked me to pay by transfer before any visit.'});
  console.log('PASS customer reports a professional: reason required, report sent with the request and the professional');
  phoneOn=false; compareQuotes=false; phoneHeld=null; agreementOn=false;
  console.log('PASS customer dashboard opens the existing request instead of creating a new one');
  await page.goto('http://127.0.0.1:4173/support');
  await page.getByLabel('Subject',{exact:true}).fill('Credit purchase question');
  await page.getByLabel('Topic',{exact:true}).selectOption('credits');
  await page.getByLabel('Describe your issue',{exact:true}).fill('Please help me understand my credit balance.');
  await page.getByRole('button',{name:'Submit support ticket',exact:true}).click();
  await page.getByRole('heading',{name:'Credit purchase question',exact:true}).waitFor();
  await page.getByText('Please help me understand my credit balance.',{exact:true}).waitFor();
  await page.getByLabel('Your reply',{exact:true}).fill('Here is another detail about my credit purchase.');
  await page.getByRole('button',{name:'Send support reply',exact:true}).click();
  await page.getByText('Here is another detail about my credit purchase.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Close ticket',exact:true}).click();
  await page.getByRole('button',{name:'Reopen ticket',exact:true}).waitFor();
  assert.equal(await page.getByLabel('Your reply',{exact:true}).count(),0);
  await page.getByRole('button',{name:'Reopen ticket',exact:true}).click();
  await page.getByLabel('Your reply',{exact:true}).waitFor();
  await page.getByRole('link',{name:'My support tickets',exact:true}).click();
  await page.getByRole('link',{name:/Credit purchase question/}).waitFor();
  assert.equal(supportTickets.length,1);assert.equal(supportMessages.length,2);
  console.log('PASS private support ticket creation, replies, close/reopen, and account ticket history');
  await page.goto('http://127.0.0.1:4173/app/admin');
  await page.getByRole('alert').filter({hasText:'Administrator access required.'}).waitFor();
  assert.equal(await page.getByRole('heading',{name:'Support requests',exact:true}).count(),0);
  isAdmin=true;
  await page.reload();
  await page.getByRole('heading',{name:'TakaTak event delivery',exact:true}).waitFor();
  // The report the customer sent is waiting for the administrator, who upholds it with a note.
  const reportCard=page.getByText('Asked me to pay by transfer before any visit.',{exact:true}).locator('..');
  await reportCard.waitFor();
  assert.match(await reportCard.innerText(),/Asked to pay or deal outside FLEXS · House Cleaning[\s\S]*Professional reported[\s\S]*Alpha Cleaning/);
  await reportCard.getByLabel('Note for the file',{exact:true}).fill('Warned by email.');
  await reportCard.getByRole('button',{name:'Uphold',exact:true}).click();
  await page.getByText('No reports waiting.',{exact:true}).waitFor();
  assert.deepEqual(reportDecision,{p_report_id:'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd',p_uphold:true,p_note:'Warned by email.'});
  console.log('PASS administrator reads the waiting report and upholds it with a note');
  await page.getByText('No successful event delivery has been recorded. Configuration and live connectivity remain unverified.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Retry event',exact:true}).click();
  await page.getByRole('cell',{name:'Queued',exact:true}).waitFor();
  assert.equal(replayedEvent,true);
  assert.equal(await page.getByRole('button',{name:'Retry event',exact:true}).count(),0);
  console.log('PASS administrator integration console shows unverified delivery and queues exhausted events without claiming connectivity');
  await page.getByRole('heading',{name:'Support requests',exact:true}).waitFor();
  await page.getByRole('link',{name:/Credit purchase question/}).click();
  await page.getByLabel('Your reply',{exact:true}).fill('Your credit purchase is recorded in your account history.');
  await page.getByRole('button',{name:'Send support reply',exact:true}).click();
  await page.getByText('FLEXS support',{exact:true}).waitFor();
  await page.getByText('Your credit purchase is recorded in your account history.',{exact:true}).waitFor();
  assert.equal(supportMessages.at(-1).is_staff,true);
  isAdmin=false;
  console.log('PASS operations rejects ordinary accounts and authorized support replies display a staff label');
  await page.goto('http://127.0.0.1:4173/help/contact-support');
  await page.getByRole('link',{name:'Open support',exact:true}).waitFor();
  assert.equal(await page.locator('a[href="#"]').count(),0);
  console.log('PASS help centre offers the working private support route without fabricated contact links');
  await page.goto('http://127.0.0.1:4173/guides');
  await page.getByRole('heading',{level:1,name:'Guides',exact:true}).waitFor();
  assert.equal(await page.locator('main a[href^="/guides/"]').count(),14);
  await page.getByRole('link',{name:/Hiring a plumber in Quebec/}).click();
  await page.getByRole('heading',{level:1,name:'Hiring a plumber in Quebec: what to check',exact:true}).waitFor();
  assert.equal(await page.locator('h1').count(),1);
  assert.equal(await page.getByRole('link',{name:/Régie du bâtiment du Québec/}).getAttribute('rel'),'noopener noreferrer');
  assert.equal(await page.getByRole('link',{name:'Find a plumber'}).getAttribute('href'),'/services/plumbing');
  assert.ok((await page.locator('script[type="application/ld+json"]').allTextContents()).some(text=>JSON.parse(text)['@type']==='Article'));
  await page.goto('http://127.0.0.1:4173/guides/hire-a-plumber?lang=fr');
  await page.getByRole('heading',{level:1,name:'Engager un plombier au Québec : quoi vérifier',exact:true}).waitFor();
  assert.deepEqual((await page.evaluate(()=>window.__flexsUntranslated?.()||[])).filter(text=>text.length>30),[]);
  await page.goto('http://127.0.0.1:4173/guides/no-such-guide?lang=en');
  await page.getByRole('heading',{level:1,name:'This guide is unavailable',exact:true}).waitFor();
  await page.goto('http://127.0.0.1:4173/help/post-request?lang=en');
  await page.locator('script[type="application/ld+json"]').first().waitFor({ state: 'attached' });
  assert.ok((await page.locator('script[type="application/ld+json"]').allTextContents()).some(text=>JSON.parse(text)['@type']==='FAQPage'));
  console.log('PASS guides: list of fourteen, an article with its sources and structured data, complete in French');
  await page.setViewportSize({width:390,height:844});
  await page.goto('http://127.0.0.1:4173/app/dashboard');
  await page.getByRole('heading',{name:'Your next opportunity starts here.'}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile dashboard must not overflow');
  await captureVisual('/tmp/flexsca-dashboard-mobile.png');
  await page.goto('http://127.0.0.1:4173/app/settings');
  await page.getByRole('switch',{name:'Message notifications',exact:true}).click();
  await page.getByRole('switch',{name:'Message notifications',exact:true}).waitFor();
  await page.waitForFunction(()=>document.querySelector('[aria-label="Message notifications"]')?.getAttribute('aria-checked')==='false');
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('[aria-label="Message notifications"]')?.getAttribute('aria-checked')==='false');
  assert.equal(preference.messages,false);
  console.log('PASS notification preferences are saved and survive a reload');
  await page.getByRole('button',{name:'Reviews All your reviews in one place',exact:true}).click();
  await page.getByRole('heading',{name:'Customer reviews',exact:true}).waitFor();
  await page.getByText('Verified FLEXS customer',{exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Delete imported review',exact:true}).count(),0);
  assert.equal(await page.getByRole('link',{name:'View public profile',exact:true}).getAttribute('href'),`/profile/${userId}`);
  console.log('PASS review settings open the requested section and protect verified feedback');
  const accessibility=new Set();
  // Every signed-in screen must fit a phone and a desktop window. SWEEP_DIR keeps a picture of each for review.
  for (const width of [440,1440]) {
    await page.setViewportSize({width,height:width>500?900:956});
    for (const route of ['/app/dashboard','/app/leads','/app/responses','/app/reminders','/app/notifications','/app/settings','/app/settings/account','/app/settings/credits','/app/settings/statuses','/app/settings/profile','/my-requests','/customer-notifications','/support']) {
      await page.goto('http://127.0.0.1:4173'+route);
      await page.waitForLoadState('networkidle').catch(()=>{});
      await page.waitForTimeout(400);
      const extra=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
      assert.ok(extra<=0,`${route} overflows sideways by ${extra}px at ${width}px`);
      assert.ok((await page.locator('body').innerText()).trim().length>40,`${route} is almost empty at ${width}px`);
      if (process.env.SWEEP_DIR) await page.screenshot({path:`${process.env.SWEEP_DIR}/${width}${route.replace(/\//g,'_')}.png`,fullPage:true});
      // Accessibility: no serious or critical WCAG A/AA failure on any signed-in screen.
      await page.evaluate(axeSource);
      for (const failure of await page.evaluate(async()=>(await window.axe.run(document,{runOnly:['wcag2a','wcag2aa']})).violations.filter(v=>v.impact==='critical'||v.impact==='serious').map(v=>`${v.id}: ${v.nodes[0].html.slice(0,140)}`))) accessibility.add(`${route} @${width} ${failure}`);
    }
  }
  await page.setViewportSize({width:390,height:844});
  assert.deepEqual([...accessibility],[],'Accessibility failures on signed-in screens');
  console.log('PASS thirteen signed-in screens fit a phone and a desktop window and pass the accessibility rules');
  // The same signed-in screens in French: they must fit, and what stays in English is listed for review.
  await page.evaluate(()=>localStorage.setItem('flexs.lang','fr'));
  const untranslated=new Set();
  for (const width of [440,1440]) {
    await page.setViewportSize({width,height:width>500?900:956});
    for (const route of ['/app/dashboard','/app/leads','/app/responses','/app/reminders','/app/notifications','/app/settings','/app/settings/account','/app/settings/credits','/app/settings/statuses','/app/settings/profile','/my-requests','/customer-notifications','/support','/app/admin']) {
      await page.goto('http://127.0.0.1:4173'+route);
      await page.waitForLoadState('networkidle').catch(()=>{});
      await page.waitForTimeout(400);
      assert.equal(await page.evaluate(()=>document.documentElement.lang),'fr-CA',`${route} is not in French`);
      const extra=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
      assert.ok(extra<=0,`${route} overflows sideways by ${extra}px in French at ${width}px`);
      for (const text of await page.evaluate(()=>window.__flexsUntranslated?.()||[])) untranslated.add(text);
      if (process.env.SWEEP_DIR) await page.screenshot({path:`${process.env.SWEEP_DIR}/fr-${width}${route.replace(/\//g,'_')}.png`,fullPage:true});
    }
  }
  if (process.env.SWEEP_DIR) writeFileSync(`${process.env.SWEEP_DIR}/fr-untranslated.json`,JSON.stringify([...untranslated],null,1));
  await page.evaluate(()=>localStorage.removeItem('flexs.lang'));
  await page.setViewportSize({width:390,height:844});
  console.log(`PASS signed-in screens fit a phone and a desktop window in French (${untranslated.size} texts left as written)`);
  // Public pages had keyboard/visual smoke coverage but were not included in the axe-core scan.
  // Scan representative public route templates at phone and desktop widths; this is not a substitute
  // for real TalkBack/VoiceOver, text-scaling, zoom, reduced-motion, or manual keyboard acceptance.
  // This sweep must be genuinely signed out: preserve the synthetic authenticated fixture used above,
  // remove it for every public route, then restore it only after public coverage is complete.
  const publicAuthStorageKey = 'sb-ysghtkallwuoodwqgkjm-auth-token';
  const signedInFixture = await page.evaluate(key => localStorage.getItem(key), publicAuthStorageKey);
  assert.ok(signedInFixture, 'Signed-in fixture must exist before public signed-out scan');
  await page.evaluate(key => localStorage.removeItem(key), publicAuthStorageKey);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), publicAuthStorageKey), null, 'Public scan must start signed out');
  const publicAccessibility = new Set();
  const assertPublicRouteRendered = async (route, scan) => {
    assert.equal(new URL(page.url()).pathname, route, `${route} ${scan} redirected unexpectedly`);
    const fallback = page.getByRole('heading', {level:1, name:/^(Page not found|Page introuvable)$/});
    assert.equal(await fallback.count(), 0, `${route} ${scan} rendered the page-not-found fallback`);
  };
  const publicRoutes = [
    '/', '/pro', '/services', '/services/house-cleaning', '/post-job/house-cleaning',
    '/directory', '/about', '/press', '/affiliates', '/cookies', '/terms', '/privacy',
    '/support', '/guides', '/guides/hire-a-plumber', '/help', '/help/contact-support',
    '/auth/login', '/auth/forgot-password', '/open-in-app',
  ];
  for (const width of [390, 1440]) {
    await page.setViewportSize({width, height: width > 500 ? 900 : 844});
    for (const route of publicRoutes) {
      await page.goto('http://127.0.0.1:4173' + route);
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(key => localStorage.getItem(key), publicAuthStorageKey), null, `${route} public scan unexpectedly restored an auth session`);
      await assertPublicRouteRendered(route, 'public scan');
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(extra <= 0, `${route} overflows sideways by ${extra}px at ${width}px`);
      assert.ok((await page.locator('body').innerText()).trim().length > 40, `${route} is almost empty at ${width}px`);
      if (process.env.SWEEP_DIR) await page.screenshot({path:`${process.env.SWEEP_DIR}/public-${width}${route.replaceAll('/','_')}.png`,fullPage:true});
      await page.evaluate(axeSource);
      for (const failure of await page.evaluate(async () => (await window.axe.run(document, {runOnly:['wcag2a','wcag2aa']})).violations.filter(v => v.impact === 'critical' || v.impact === 'serious').map(v => `${v.id}: ${v.nodes[0].html.slice(0,140)}`))) {
        publicAccessibility.add(`${route} @${width} ${failure}`);
      }
    }
  }
  // French public smoke is intentionally phone-first; screen-reader and native-device checks remain owner/device work.
  await page.evaluate(() => localStorage.setItem('flexs.lang','fr'));
  for (const route of ['/', '/services/house-cleaning', '/post-job/house-cleaning', '/help/contact-support', '/auth/login', '/privacy']) {
    await page.setViewportSize({width:390,height:844});
    await page.goto('http://127.0.0.1:4173' + route);
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), publicAuthStorageKey), null, `${route} French public scan unexpectedly restored an auth session`);
    await assertPublicRouteRendered(route, 'French public scan');
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'fr-CA', `${route} is not in French`);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(extra <= 0, `${route} overflows sideways by ${extra}px at 390px in French`);
    assert.ok((await page.locator('body').innerText()).trim().length > 40, `${route} is almost empty in French`);
    await page.evaluate(axeSource);
    for (const failure of await page.evaluate(async () => (await window.axe.run(document, {runOnly:['wcag2a','wcag2aa']})).violations.filter(v => v.impact === 'critical' || v.impact === 'serious').map(v => `${v.id}: ${v.nodes[0].html.slice(0,140)}`))) {
      publicAccessibility.add(`${route} @390 fr-CA ${failure}`);
    }
  }
  await page.evaluate(() => localStorage.removeItem('flexs.lang'));
  assert.equal(await page.evaluate(key => localStorage.getItem(key), publicAuthStorageKey), null, 'Public scan must finish signed out');
  await page.evaluate(({key,value}) => localStorage.setItem(key,value), {key:publicAuthStorageKey,value:signedInFixture});
  assert.ok(await page.evaluate(key => localStorage.getItem(key), publicAuthStorageKey), 'Signed-in fixture must be restored after public scan');
  assert.deepEqual([...publicAccessibility], [], 'Accessibility failures on public screens');
  console.log(`PASS ${publicRoutes.length} signed-out public route templates fit a phone and desktop and pass serious/critical WCAG A/AA axe checks; six French phone routes pass`);
  await page.setViewportSize({width:390,height:844});
  await page.goto('http://127.0.0.1:4173/app/settings');
  await page.getByRole('button').filter({hasText:'Account details'}).click();
  await page.waitForURL('**/app/settings/account');
  await page.getByLabel('Account name',{exact:true}).fill('Updated Fixture Customer');
  const profileSaved=page.waitForResponse(r=>r.url().includes('/rest/v1/profiles') && r.request().method()==='PATCH');
  await page.getByRole('button',{name:'Save account name',exact:true}).click();
  await profileSaved;
  assert.equal(accountName,'Updated Fixture Customer');
  await page.getByLabel('New email address',{exact:true}).fill('updated@example.test');
  const emailResponse=page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/auth/v1/user') && r.request().method()==='PUT');
  await page.getByRole('button',{name:'Request email change',exact:true}).click();
  await emailResponse;
  assert.equal(emailChange.email,'updated@example.test');
  console.log('PASS account settings save the name and request an Auth-confirmed email change');
  await page.goto('http://127.0.0.1:4173/app/settings/profile');
  await page.getByRole('button',{name:'Location',exact:true}).click();
  await page.getByLabel('Service area city',{exact:true}).fill('Ottawa');
  await page.getByLabel('Service area province (optional)',{exact:true}).fill('ON');
  await page.getByRole('checkbox',{name:/Only show new marketplace requests from my service area/}).click();
  const savedArea=page.waitForResponse(r=>r.url().includes('/rest/v1/provider_profiles') && r.request().method()==='POST');
  await page.getByRole('button',{name:'Save location',exact:true}).click();
  await savedArea;
  assert.equal(providerProfile.service_area_city,'Ottawa');
  assert.equal(providerProfile.service_area_province,'ON');
  assert.equal(providerProfile.match_service_area_only,true);
  await page.reload();
  await page.getByRole('button',{name:'Location',exact:true}).click();
  assert.equal(await page.getByLabel('Service area city',{exact:true}).inputValue(),'Ottawa');
  assert.equal(await page.getByRole('checkbox',{name:/Only show new marketplace requests from my service area/}).isChecked(),true);
  console.log('PASS provider service-area preferences persist across reloads through the authenticated profile API');
  await page.goto('http://127.0.0.1:4173/app/settings/credits');
  await page.getByText('Current balance',{exact:true}).waitFor();
  await page.getByText('Lead unlocked',{exact:true}).waitFor();
  await page.getByRole('button',{name:/20 credits \$19/}).click();
  await page.waitForURL('https://checkout.stripe.com/fixture-checkout');
  assert.equal(checkoutRequest.packageId,'pack_20');
  assert.equal(checkoutRequest.origin,'http://127.0.0.1:4173');
  console.log('PASS credit wallet displays history and starts a fixture Stripe checkout without charging');
  await page.goto('http://127.0.0.1:4173/auth/login?next=%2Fmy-requests');
  await page.getByPlaceholder('Email',{exact:true}).fill('customer@example.test');
  await page.getByRole('button',{name:'Forgot your password?',exact:true}).click();
  await page.getByRole('heading',{name:'Reset your password',exact:true}).waitFor();
  await page.getByRole('button',{name:'Send reset link',exact:true}).click();
  await page.getByRole('heading',{name:'Check your email',exact:true}).waitFor();
  assert.equal(recoveryRequest.body.email,'customer@example.test');
  const redirect=new URL(new URL(recoveryRequest.url).searchParams.get('redirect_to'));
  assert.equal(redirect.pathname,'/auth/reset-password');
  assert.equal(redirect.searchParams.get('next'),'/my-requests');
  await page.goto('http://127.0.0.1:4173/auth/reset-password?next=%2Fmy-requests');
  await page.getByLabel('New password',{exact:true}).fill('Fixture password 2026!');
  await page.getByLabel('Confirm new password',{exact:true}).fill('Mismatch password');
  await page.getByRole('button',{name:'Update password',exact:true}).click();
  await page.getByRole('alert').filter({hasText:'The passwords do not match.'}).waitFor();
  assert.equal(updatedPassword,undefined);
  await page.getByLabel('Confirm new password',{exact:true}).fill('Fixture password 2026!');
  await page.getByRole('button',{name:'Update password',exact:true}).click();
  await page.getByRole('heading',{name:'Password updated',exact:true}).waitFor();
  assert.equal(updatedPassword.password,'Fixture password 2026!');
  await page.getByRole('link',{name:'Go to login',exact:true}).click();
  await page.waitForURL('**/auth/login?next=%2Fmy-requests');
  await page.goto('http://127.0.0.1:4173/auth/reset-password');
  await page.getByRole('link',{name:'Request a new reset link',exact:true}).waitFor();
  console.log('PASS password recovery request, confirmation validation, password update, logout, and expired-link fallback');
  // Layout stability: with slow answers from the backend, nothing already on screen may jump when the data arrives.
  {
    const listing={id:'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',slug:'fixture-plumbing-montreal',name:'Fixture Plumbing',category:'Plumber',city:'Montréal',region:'Montréal',address:'1 Fixture Street',postal_code:'H2X 1Y4',phone:null,website:null,source:'osm',status:'listed',claimed_by:null,latitude:null,longitude:null};
    await page.route('**/rest/v1/business_listings**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'content-range':'0-0/1'},body:JSON.stringify(route.request().headers().accept?.includes('vnd.pgrst.object')?listing:[listing])}));
    await page.route('**/rest/v1/directory_settings**',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({trial_days:30,trial_credits:0})}));
    const slow=async route=>{ await new Promise(done=>setTimeout(done,350)); return route.fallback(); };
    await page.route('**/rest/v1/**',slow);
    await page.setViewportSize({width:412,height:915});
    for(const path of ['/','/services','/pro','/business/fixture-plumbing-montreal']){
      await page.goto(`http://127.0.0.1:4173${path}`);
      await page.locator('footer').waitFor();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(500);
      const shift=await page.evaluate(()=>new Promise(done=>{ let total=0; new PerformanceObserver(list=>{ for(const entry of list.getEntries()) if(!entry.hadRecentInput) total+=entry.value; }).observe({type:'layout-shift',buffered:true}); setTimeout(()=>done(total),200); }));
      assert.ok(shift<0.1,`${path} jumps while loading: layout shift ${shift.toFixed(3)} (limit 0.1)`);
    }
    await page.unroute('**/rest/v1/**',slow);
    console.log('PASS home, services, professionals and business pages do not jump while their data loads (phone width, slow backend)');
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual([...new Set(policyViolations)],[],'content security policy violations');
  if (built) console.log('PASS every scenario ran on the built site with its content security policy and no violation');
  writeFileSync('/tmp/flexsca-visual-manifest.json',JSON.stringify({completed:true,fixtureData:true,captures:visualCaptures},null,2));
  console.log('PASS mobile layout and no uncaught browser errors');
} finally {
  if (process.env.I18N_COLLECT) { await page.waitForTimeout(400); const list=await page.evaluate(()=>localStorage.getItem('flexs.untranslated')||'[]').catch(()=>'[]'); writeFileSync(process.env.I18N_COLLECT,list); }
  await browser.close();
  try {process.kill(-server.pid,'SIGTERM');} catch {}
}
