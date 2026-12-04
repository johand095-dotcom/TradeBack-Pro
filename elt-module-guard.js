/* Shared navigation guard for restricted ELT accounts. Database RLS remains authoritative. */
window.eltModuleGuard = async function(client, module, userId) {
  if (!userId) return false;
  const {data,error}=await client.from('user_profiles').select('roles,is_admin,is_active').eq('user_id',userId).single();
  if(error || !data?.is_active) return false;
  const roles=(data.roles||[]).map(r=>String(r).trim().toLowerCase());
  const target=data.is_admin?null:roles.includes('stock control')?'stock':roles.includes('ems only')?'ems':null;
  if(!target) return true;
  if(target!==module){location.replace(target+'.html');return false;}
  const hide=()=>document.querySelectorAll('a[href]').forEach(a=>{
    const url=new URL(a.getAttribute('href'),location.href);
    const page=url.pathname.split('/').pop();
    if(url.origin===location.origin && ['pdi.html','ems.html','receiving.html','index.html','stock.html'].includes(page) && page!==target+'.html') a.style.setProperty('display','none','important');
  });
  hide();
  return true;
};
