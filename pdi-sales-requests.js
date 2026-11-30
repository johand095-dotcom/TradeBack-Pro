(() => {
'use strict';
const db=window.supabaseClient, $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number(v).toLocaleString('en-ZA',{style:'currency',currency:'ZAR'});
const items=window.ELT_INTERNAL_FITMENTS;
let owner=null, busy=false, rows=[], seenPending=null;
window.eltSelectedSalesRequest=null;
const roles=()=>{let r=pdiUserProfile?.roles||[];if(typeof r==='string'){try{r=JSON.parse(r)}catch{r=r.replace(/[{}\[\]"]/g,'').split(',')}}return (Array.isArray(r)?r:[r]).map(x=>String(x).trim().toLowerCase())};
const admin=()=>pdiUserProfile?.is_admin===true||roles().includes('sales admin');
const seller=()=>roles().includes('sales person');
const section=$('eltSalesRequests');
const form=$('eltRequestForm');
const make=$('eltRequestMake'), model=$('eltRequestModel');
make.innerHTML='<option value="">Select make</option>'+Object.keys(window.ELT_VEHICLE_MODELS).map(x=>'<option>'+esc(x)+'</option>').join('');
make.onchange=()=>{model.innerHTML='<option value="">Select model</option>'+(window.ELT_VEHICLE_MODELS[make.value]||[]).map(x=>'<option>'+esc(x)+'</option>').join('')};
$('eltInternalList').innerHTML=items.map((x,i)=>'<label style="display:block;padding:5px"><input type="checkbox" data-fitment="'+i+'"> '+esc(x[0])+' — '+money(x[1]+x[2])+(x[3]?' ('+esc(x[3])+')':'')+'</label>').join('');
function addExternal(){const div=document.createElement('div');div.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';div.innerHTML='<input required placeholder="Item" aria-label="Item"><input required placeholder="Supplier" aria-label="Supplier"><input required type="number" min="0" step="0.01" placeholder="Cost (excl. VAT)" aria-label="Cost"><button type="button" class="secondary-button">Remove</button>';div.querySelector('button').onclick=()=>{div.remove();total()};$('eltExternalList').append(div)}
$('eltAddExternal').onclick=addExternal;
function selected(){return [...form.querySelectorAll('[data-fitment]:checked')].map(el=>{const [item,parts,labour,note]=items[Number(el.dataset.fitment)];return {item,parts,labour,cost:parts+labour,note:note||''}})}
function external(){return [...$('eltExternalList').children].map(div=>{const [a,b,c]=div.querySelectorAll('input');return {item:a.value.trim(),supplier:b.value.trim(),cost:Number(c.value)}})}
function total(){const i=selected().reduce((s,x)=>s+x.cost,0),e=external().reduce((s,x)=>s+x.cost,0);$('eltRequestTotal').textContent='Internal '+money(i)+' | External '+money(e)+' | Total '+money(i+e)+' excl. VAT'}
form.addEventListener('input',total);total();
$('eltNewRequest').onclick=()=>{form.hidden=!form.hidden};
form.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const btn=$('eltSubmitRequest');btn.disabled=true;try{
 const id=crypto.randomUUID(), uid=pdiSession.user.id, docs=[];
 for(const [field,kind] of [['eltQuotation','quotation'],['eltPayment','payment']]){const f=$(field).files[0];const ext={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png'}[f?.type];if(!ext||f.size>10485760)throw Error('Both documents must be PDF, JPG or PNG, up to 10 MB each.');docs.push({f,path:uid+'/'+id+'/'+kind+'.'+ext})}
 const ext=external();if(ext.some(x=>!x.item||!x.supplier||!Number.isFinite(x.cost)||x.cost<0))throw Error('Complete all external fitment fields.');
 for(const d of docs){const {error}=await db.storage.from('sales-request-documents').upload(d.path,d.f,{contentType:d.f.type});if(error)throw error}
 const {error}=await db.from('sales_vehicle_requests').insert({id,customer:$('eltCustomer').value.trim(),make:make.value,model:model.value,external_fitments:ext,internal_fitments:selected(),quotation_path:docs[0].path,payment_path:docs[1].path});if(error)throw error;
 form.reset();make.onchange();$('eltExternalList').replaceChildren();total();form.hidden=true;alert('Vehicle request submitted to Sales Admin.');await refresh();
 }catch(err){alert('Request not submitted: '+err.message)}finally{busy=false;btn.disabled=false}};
async function openDoc(path){const {data,error}=await db.storage.from('sales-request-documents').createSignedUrl(path,60);if(error){alert(error.message);return}window.open(data.signedUrl,'_blank','noopener,noreferrer')}
function choose(r){if(!admin()||r.status!=='Pending')return;const order=$('preArrivalOrderSection');if(!order){alert('OEM order form not found. Refresh the page.');return;}order.hidden=false;order.classList.remove('hidden');order.style.setProperty('display','block','important');order.classList.add('is-open');$('eltOrderLink').after(order);window.eltSelectedSalesRequest=r.id;
 const set=(id,v)=>{const el=$(id);if(el){el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))}};
 set('eltOrderBodyDays','0');set('eltOrderFitments',((r.internal_fitments||[]).length||(r.external_fitments||[]).some(x=>! /\\bbody\\b|bodybuild/i.test(x.item)))?'yes':'no');set('preArrivalSupplier',r.make);window.eltSetVehicleMakeModel?.preArrivalMake?.(r.make,r.model);set('preArrivalMake',r.make);set('preArrivalModel',r.model);set('preArrivalClassification','Sold');set('preArrivalCustomer',r.customer);set('preArrivalSalesperson',r.salesperson_id);
 $('eltOrderLink').hidden=false;$('eltOrderLinkText').textContent='Ordering request for '+r.customer+' — '+r.make+' '+r.model+'. Complete OEM order details below.';order.scrollIntoView({behavior:'smooth',block:'start'});
}
window.eltClearSalesRequest=()=>{window.eltSelectedSalesRequest=null;$('eltOrderLink').hidden=true;refresh()};
$('eltCancelOrderLink').onclick=()=>{window.eltClearSalesRequest();alert('Request link cleared. Review OEM order fields before saving.')};
async function refresh(){if(!pdiSession?.user||!pdiUserProfile?.is_active||(!seller()&&!admin()))return;const uid=pdiSession.user.id;const {data,error}=await db.from('sales_vehicle_requests').select('*').order('created_at',{ascending:false});if(uid!==pdiSession?.user?.id)return;if(error){$('eltRequestQueue').textContent='Unable to load requests: '+error.message;return}rows=(data||[]).filter(r=>admin()||r.status==='Pending');const pendingRows=rows.filter(r=>r.status==='Pending');const pending=pendingRows.length;const ids=new Set(pendingRows.map(r=>r.id));if(admin()&&seenPending!==null&&pendingRows.some(r=>!seenPending.has(r.id))){$('eltRequestNotice').textContent='New vehicle request received — review the pending requests below.';}else if(admin()&&pending&&seenPending===null){$('eltRequestNotice').textContent='Vehicle requests awaiting your attention.';}if(!pending)$('eltRequestNotice').textContent='';seenPending=ids;$('eltRequestHeading').textContent=admin()?'Vehicle Requests — '+pending+' pending':'My Vehicle Requests';$('eltRequestQueue').replaceChildren();const history=$('eltOrderedHistory');history.hidden=!admin();$('eltOrderedList').replaceChildren();$('eltOrderedSummary').textContent='Ordered request history ('+rows.filter(r=>r.status==='Ordered').length+')';
 for(const r of rows){const card=document.createElement('div');card.style.cssText='border:1px solid #d9dee7;padding:12px;margin:8px 0;border-radius:8px';const all=[...(r.external_fitments||[]),...(r.internal_fitments||[])];card.innerHTML='<strong>'+esc(r.customer)+' — '+esc(r.make)+' '+esc(r.model)+'</strong><p>'+esc(r.status)+' · '+esc(new Date(r.created_at).toLocaleString())+'</p><div>'+all.map(x=>esc(x.item)+(x.supplier?' / '+esc(x.supplier):'')+' — '+money(x.cost)).join('<br>')+'</div><p>Total: '+money(all.reduce((s,x)=>s+Number(x.cost||0),0))+' excl. VAT</p>';
 for(const [label,path] of [['Quotation',r.quotation_path],['Bank Podium / POP',r.payment_path]]){const b=document.createElement('button');b.type='button';b.className='secondary-button';b.textContent=label;b.onclick=()=>openDoc(path);card.append(b)}
 if(admin()&&r.status==='Pending'){const b=document.createElement('button');b.type='button';b.className='workflow-action-btn';b.textContent='Order Vehicle';b.onclick=()=>choose(r);card.append(b)}(r.status==='Ordered'?$('eltOrderedList'):$('eltRequestQueue')).append(card)}
 if(!pending)$('eltRequestQueue').textContent='No pending vehicle requests.';
}
$('eltRefreshRequests').onclick=refresh;
function sync(){const uid=pdiSession?.user?.id;const allowed=!!uid&&pdiUserProfile?.is_active&&(seller()||admin());section.hidden=!allowed;if(!allowed||!admin()){const order=$('preArrivalOrderSection');if(order)order.style.setProperty('display','none','important');}if(allowed&&admin()){const order=$('preArrivalOrderSection');if(order){order.hidden=false;order.classList.remove('hidden');order.style.setProperty('display','block','important');}}$('eltNewRequest').hidden=!seller();if(uid!==owner){owner=uid;seenPending=null;section.dataset.loaded='';$('eltRequestNotice').textContent='';form.reset();form.hidden=true;$('eltExternalList').replaceChildren();$('eltRequestQueue').replaceChildren();$('eltOrderedList').replaceChildren();$('eltOrderedHistory').open=false;$('eltOrderedHistory').hidden=true;window.eltSelectedSalesRequest=null;$('eltOrderLink').hidden=true;if(allowed)refresh()}else if(allowed&&section.dataset.loaded!=='yes'){section.dataset.loaded='yes';refresh()}}
setInterval(sync,1000);setInterval(()=>{if(!section.hidden)refresh()},30000);sync();
})();
