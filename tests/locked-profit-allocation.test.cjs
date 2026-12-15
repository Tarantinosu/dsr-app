const fs = require('node:fs');
const assert = require('node:assert/strict');
const {test} = require('node:test');
const html = fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const cut = (a,b) => html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const functions = cut('function isFrozenSplit(', '// ===== INSTALLMENTS =====') + cut('function _buildSplitUpdate(', 'async function _saveSplitPct(') + cut('async function _applyAllocChange(', 'function _buildSplitUpdate(');
const harness = new Function('assert', functions + `
function roundHU(n){return Math.round((n+Number.EPSILON)*100)/100}
function roundPct(n){return Math.round(((Number(n)||0)+Number.EPSILON)*1000000)/1000000}
function resolvePartnerVat(sp){return {vatEnabled:!!sp.partner_vat_enabled,vatRate:sp.partner_vat_rate||7}}
let rows=[],profit=0,writes=[];
const getQuotation=()=>({}),getPartnerSplits=()=>rows,calcProfitBase=()=>profit,dsrResolveRecordId=x=>x,dsrClearManualPending=()=>{},showToast=()=>{};
const window={dataSdk:{update:async r=>{writes.push(r.__backendId);rows=rows.map(s=>s.__backendId===r.__backendId?r:s);return {isOk:true}}}};
const make=(id,amount,pct,locked,paid=false)=>({__backendId:id,partner_share_type:'percent',partner_share_value:pct,partner_amount:amount,share_locked:locked,partner_paid:paid,partner_wht_rate:3,partner_wht_amount:roundHU(amount*.03),partner_net_amount:roundHU(amount*.97)});
return async function(){
 rows=[make('a',100,100/3,true),make('b',100,100/3,true),make('c',100,100/3,false)];
 const frozenSnapshots=JSON.stringify(rows.slice(0,2));
 profit=280;await cascadePartnerSplits('p',true);
 assert.deepEqual(rows.map(r=>r.partner_amount),[100,100,80]);
 assert.equal(JSON.stringify(rows.slice(0,2)),frozenSnapshots);
 assert.deepEqual(writes,['c']);
 profit=300;await cascadePartnerSplits('p',true);
 assert.deepEqual(rows.map(r=>r.partner_amount),[100,100,100]);
 writes=[];
 rows=[make('a',50000,50,true),make('b',30000,30,false),make('c',20000,20,false)];
 const snapshot=JSON.stringify(rows[0]);
 profit=90000;await cascadePartnerSplits('p',true);
 assert.equal(JSON.stringify(rows[0]),snapshot);
 assert.deepEqual(writes,['b','c']);
 assert.deepEqual(rows.slice(1).map(r=>r.partner_amount),[24000,16000]);
 assert.equal(rows[1].partner_wht_amount,720);assert.equal(rows[1].partner_net_amount,23280);
 profit=40000;await cascadePartnerSplits('p',true);
 assert.deepEqual(rows.slice(1).map(r=>r.partner_amount),[0,0]);assert.equal(JSON.stringify(rows[0]),snapshot);
 profit=100000;await cascadePartnerSplits('p',true);
 assert.deepEqual(rows.slice(1).map(r=>r.partner_amount),[30000,20000]);
 rows=[make('a',50000,50,true),make('b',30000,30,true,true),make('c',20000,20,false)];
 writes=[];profit=90000;await cascadePartnerSplits('p',true);
 assert.deepEqual(writes,['c']);assert.equal(rows[2].partner_amount,10000);
 rows=[make('a',50000,50,true),make('b',30000,30,false),make('c',20000,20,false)];
 await _applyAllocChange('b','p',profit,20,true);
 assert.equal(rows[1].partner_amount,18000);assert.equal(rows[1].share_locked,true);assert.equal(rows[2].partner_amount,22000);
 rows=[make('a',5000,50,false)];profit=10000;await cascadePartnerSplits('p',true);assert.equal(rows[0].partner_amount,5000);
 assert.equal(Math.round(allocateSplitGross([{}, {}, {}],0.05,true).reduce((a,b)=>a+b,0)*100),5);
}
`);
test('locked profit snapshots and expense redistribution', async()=>{await harness(assert)()});
