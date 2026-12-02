
'use strict';
const URL='https://wyursucajrputzzcwoxb.supabase.co', KEY='sb_publishable_bxstS3vp7ipoSVfoylcweA_0Rdx5hOs';
const $=id=>document.getElementById(id);
const modules=[
['Socios','socios','admin secretaria','documento,nombres,nacimiento:date,estado_auditivo,nivel_lsec,sangre,emergencia,carnet,activo:bool'],
['Cuotas','cuotas','admin caja secretaria','socio_id@socios:nombres,concepto,vencimiento:date,importe:number,pagado:number'],
['Historial','participaciones','admin secretaria','socio_id@socios:nombres,tipo,descripcion,fecha:date'],
['Cursos','cursos','admin academico','codigo,nombre,objetivos,modalidad:presencial|virtual,cupo_min:number,cupo_max:number,requisitos,costo:number,tarifa_socio:number'],
['Cohortes','cohortes','admin academico','curso_id@cursos:nombre,inicio:date,horario,instructor,interprete'],
['Matrículas','matriculas','admin academico secretaria','cohorte_id@cohortes:inicio,socio_id@socios:nombres,estudiante,documento,importe:number,estado:inscrito|aprobado|retirado'],
['Sesiones','sesiones','admin academico','cohorte_id@cohortes:inicio,fecha:date,tema'],
['Asistencias','asistencias','admin academico','sesion_id@sesiones:fecha,matricula_id@matriculas:estudiante,presente:bool'],
['Evaluaciones','evaluaciones','admin academico','matricula_id@matriculas:estudiante,concepto,nota:number,cualitativa'],
['Certificados (registro)','certificados','admin academico','matricula_id@matriculas:estudiante,tipo,hash'],
['Productos','productos','admin caja','sku,nombre,categoria,stock_min:number,precio:number'],
['Kardex','kardex','admin caja','producto_id@productos:nombre,cantidad:number,motivo,costo_unitario:number'],
['Alertas de stock','alertas_stock','admin caja',''],
['Estado de cuotas','estado_cuotas','admin caja secretaria',''],
['Cajas','cajas','admin caja','saldo_inicial:number,saldo_contado:number,cierre:datetime-local'],
['Ventas (borrador)','ventas','admin caja','caja_id@cajas:apertura,cliente'],
['Detalle de ventas','venta_detalles','admin caja','venta_id@ventas:cliente,producto_id@productos:nombre,cuota_id@cuotas:concepto,matricula_id@matriculas:estudiante,concepto,cantidad:number,precio:number,iva:number'],
['Pagos (registro)','pagos','admin caja','venta_id@ventas:cliente,metodo:efectivo|transferencia|tarjeta|deposito,importe:number,referencia,comprobante'],
['Movimientos de caja','movimientos_caja','admin caja','caja_id@cajas:apertura,concepto,importe:number'],
['Comprobantes internos','comprobantes','admin caja',''],
['Donaciones','donaciones','admin caja','donante,tipo,descripcion,importe:number,fecha:date'],
['Proyectos','proyectos','admin secretaria','nombre,descripcion,activo:bool'],
['Voluntarios','voluntarios','admin secretaria','nombre,contacto,area'],
['Horas de voluntariado','horas_voluntariado','admin secretaria','voluntario_id@voluntarios:nombre,proyecto_id@proyectos:nombre,fecha:date,horas:number'],
['Interpretación','servicios_interpretacion','admin secretaria','fecha:date,beneficiarios:number,horas:number,descripcion'],
['Usuarios','profiles','admin','id,role:admin|caja|academico|secretaria|socio,name'],
['Auditoría','auditoria','admin','']
];
let session=null, profile=null, current=null, records=[], editing=null, timer=null, generation=0;
function notify(s){$('notice').textContent=s;}
async function req(path,opts={}){const headers={apikey:KEY,'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.access_token}:{}),...opts.headers};const r=await fetch(URL+path,{...opts,headers});const txt=await r.text();let data;try{data=JSON.parse(txt)}catch{data=txt}if(!r.ok)throw Error(data.message||data.msg||data.error_description||'Error HTTP '+r.status);return data;}
function rest(table,query='',options={}){return req('/rest/v1/'+table+'?'+query,options)}
function resetTimer(){clearTimeout(timer);if(session)timer=setTimeout(()=>logout('Sesión cerrada por 15 minutos de inactividad.'),900000);}
for(const ev of ['keydown','pointerdown','touchstart'])document.addEventListener(ev,resetTimer,{passive:true});
async function logout(message='Sesión cerrada'){const old=session;session=null;profile=null;current=null;records=[];generation++;clearTimeout(timer);$('workspace').hidden=true;$('login').hidden=false;$('logout').hidden=true;$('auth').reset();$('tbody').replaceChildren();$('record').replaceChildren();notify(message);if(old)try{await req('/auth/v1/logout',{method:'POST',headers:{Authorization:'Bearer '+old.access_token}})}catch{}}
$('logout').onclick=()=>logout();
$('auth').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{session=await req('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:f.get('email'),password:f.get('password')})});const rows=await rest('profiles','id=eq.'+session.user.id+'&select=id,role,name');if(!rows.length)throw Error('Usuario sin rol asignado. Contacte al administrador.');profile=rows[0];$('identity').textContent=profile.name+' · '+profile.role;$('login').hidden=true;$('workspace').hidden=false;$('logout').hidden=false;$('nav').replaceChildren();const available=profile.role==='socio'?[['Mi ficha','socios','socio','']]:modules.filter(m=>m[2].split(' ').includes(profile.role));for(const m of available){const b=document.createElement('button');b.textContent=m[0];b.onclick=()=>open(m);$('nav').append(b)}resetTimer();notify('Sesión iniciada.');if(available.length)await open(available[0]);}catch(err){await logout(err.message)}};
function parse(s){const [key,typ='text']=s.split(':');const [name,ref]=key.split('@');return {name,type:typ,ref};}
function label(s){return s.replaceAll('_',' ');}
async function open(m){current=m;editing=null;$('heading').textContent=m[0];$('search').value='';const seq=++generation;try{await load(seq);await form(seq);if(seq===generation)notify('Datos actualizados.')}catch(e){notify(e.message)}}
async function load(seq=generation){if(!current)return;const m=current;const data=await rest(m[1],'select=*&limit=1000');if(seq!==generation)return;records=data;render();}
function render(){const q=$('search').value.toLowerCase();const rows=records.filter(r=>JSON.stringify(r).toLowerCase().includes(q));const fields=records.length?Object.keys(records[0]):current[3].split(',').filter(Boolean).map(s=>parse(s).name);const editable=!!current[3]&&!['kardex','certificados','comprobantes','pagos','venta_detalles','ventas','movimientos_caja'].includes(current[1]);$('thead').replaceChildren();$('tbody').replaceChildren();const tr=document.createElement('tr');for(const f of [...fields,...(editable||current[1]==='ventas'?['Acción']:[])]){const th=document.createElement('th');th.scope='col';th.textContent=label(f);tr.append(th)}$('thead').append(tr);for(const r of rows){const t=document.createElement('tr');for(const f of fields){const td=document.createElement('td');td.textContent=typeof r[f]==='object'&&r[f]!==null?JSON.stringify(r[f]):String(r[f]??'');t.append(td)}if(current[1]==='ventas'){const td=document.createElement('td'),b=document.createElement('button');b.textContent='Confirmar venta';b.disabled=r.estado!=='borrador';b.onclick=async()=>{if(!confirm('¿Confirmar el cobro y descontar inventario?'))return;try{const total=await req('/rest/v1/rpc/confirmar_venta',{method:'POST',body:JSON.stringify({p_venta:r.id})});await load();notify('Venta confirmada: b.textContent='Editar';b.onclick=()=>{editing=r;form(generation).catch(e=>notify(e.message))};td.append(b);t.append(td)}$('tbody').append(t)}$('metrics').replaceChildren();const n=document.createElement('span');n.textContent=rows.length+' registros visibles (máx. 1000)';$('metrics').append(n);}
async function form(seq){const f=$('record');f.replaceChildren();if(!current[3]){f.hidden=true;return}f.hidden=false;const specs=current[3].split(',').map(parse);const fragment=document.createDocumentFragment();for(const s of specs){const l=document.createElement('label');l.textContent=label(s.name);let i;if(s.ref||s.type.includes('|')||s.type==='bool'){i=document.createElement('select');const blank=new Option('Seleccionar','');i.add(blank);let options;if(s.ref){const rows=await rest(s.ref,'select=id,'+s.type+'&limit=1000');options=rows.map(r=>[r.id,String(r[s.type]??r.id)]);}else options=(s.type==='bool'?['true','false']:s.type.split('|')).map(v=>[v,v]);for(const [v,t] of options)i.add(new Option(t,v));}else{i=document.createElement('input');i.type=s.type;if(s.type==='number')i.step='any';}i.name=s.name;if(editing&&editing[s.name]!=null)i.value=String(editing[s.name]).slice(0,s.type==='datetime-local'?16:undefined);l.append(i);fragment.append(l)}if(seq!==generation)return;const b=document.createElement('button');b.textContent=editing?'Guardar cambios':'Registrar';fragment.append(b);if(editing){const c=document.createElement('button');c.type='button';c.textContent='Cancelar';c.onclick=()=>{editing=null;form(generation).catch(e=>notify(e.message))};fragment.append(c)}f.append(fragment);f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{const payload={};for(const s of specs){const v=f.elements[s.name].value;if(v===''){if(editing&&editing[s.name]!=null)payload[s.name]=null;continue;}payload[s.name]=s.ref?v:s.type==='number'?Number(v):s.type==='bool'?v==='true':s.type==='datetime-local'?new Date(v).toISOString():v;}if(current[1]==='matriculas'&&!editing&&!('importe'in payload))payload.importe=0;if(current[1]==='cajas'&&!editing)payload.usuario=session.user.id;if(editing&&current[1]==='profiles')delete payload.id;const query=editing?'id=eq.'+editing.id:'';const result=await rest(current[1],query,{method:editing?'PATCH':'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(payload)});if(!result.length)throw Error('No se modificó ningún registro.');editing=null;await load();await form(generation);notify('Registro guardado correctamente.')}catch(e){notify(e.message)}finally{b.disabled=false}};}
$('search').oninput=()=>current&&render();$('refresh').onclick=()=>load().then(()=>notify('Actualizado.')).catch(e=>notify(e.message));
$('export').onclick=()=>{if(!records.length)return notify('No hay registros.');const keys=Object.keys(records[0]);const esc=v=>{let s=typeof v==='object'?JSON.stringify(v):String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const csv=[keys.map(esc).join(','),...records.map(r=>keys.map(k=>esc(r[k])).join(','))].join('\r\n');const a=document.createElement('a');a.href=window.URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download=current[1]+'.csv';a.click();setTimeout(()=>window.URL.revokeObjectURL(a.href),1000);};
+total)}catch(e){notify(e.message)}};td.append(b);t.append(td)}if(editable){const td=document.createElement('td'),b=document.createElement('button');b.textContent='Editar';b.onclick=()=>{editing=r;form(generation).catch(e=>notify(e.message))};td.append(b);t.append(td)}$('tbody').append(t)}$('metrics').replaceChildren();const n=document.createElement('span');n.textContent=rows.length+' registros visibles (máx. 1000)';$('metrics').append(n);}
async function form(seq){const f=$('record');f.replaceChildren();if(!current[3]){f.hidden=true;return}f.hidden=false;const specs=current[3].split(',').map(parse);const fragment=document.createDocumentFragment();for(const s of specs){const l=document.createElement('label');l.textContent=label(s.name);let i;if(s.ref||s.type.includes('|')||s.type==='bool'){i=document.createElement('select');const blank=new Option('Seleccionar','');i.add(blank);let options;if(s.ref){const rows=await rest(s.ref,'select=id,'+s.type+'&limit=1000');options=rows.map(r=>[r.id,String(r[s.type]??r.id)]);}else options=(s.type==='bool'?['true','false']:s.type.split('|')).map(v=>[v,v]);for(const [v,t] of options)i.add(new Option(t,v));}else{i=document.createElement('input');i.type=s.type;if(s.type==='number')i.step='any';}i.name=s.name;if(editing&&editing[s.name]!=null)i.value=String(editing[s.name]).slice(0,s.type==='datetime-local'?16:undefined);l.append(i);fragment.append(l)}if(seq!==generation)return;const b=document.createElement('button');b.textContent=editing?'Guardar cambios':'Registrar';fragment.append(b);if(editing){const c=document.createElement('button');c.type='button';c.textContent='Cancelar';c.onclick=()=>{editing=null;form(generation).catch(e=>notify(e.message))};fragment.append(c)}f.append(fragment);f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{const payload={};for(const s of specs){const v=f.elements[s.name].value;if(v===''){if(editing&&editing[s.name]!=null)payload[s.name]=null;continue;}payload[s.name]=s.ref?v:s.type==='number'?Number(v):s.type==='bool'?v==='true':s.type==='datetime-local'?new Date(v).toISOString():v;}if(current[1]==='matriculas'&&!editing&&!('importe'in payload))payload.importe=0;if(current[1]==='cajas'&&!editing)payload.usuario=session.user.id;if(editing&&current[1]==='profiles')delete payload.id;const query=editing?'id=eq.'+editing.id:'';const result=await rest(current[1],query,{method:editing?'PATCH':'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(payload)});if(!result.length)throw Error('No se modificó ningún registro.');editing=null;await load();await form(generation);notify('Registro guardado correctamente.')}catch(e){notify(e.message)}finally{b.disabled=false}};}
$('search').oninput=()=>current&&render();$('refresh').onclick=()=>load().then(()=>notify('Actualizado.')).catch(e=>notify(e.message));
$('export').onclick=()=>{if(!records.length)return notify('No hay registros.');const keys=Object.keys(records[0]);const esc=v=>{let s=typeof v==='object'?JSON.stringify(v):String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const csv=[keys.map(esc).join(','),...records.map(r=>keys.map(k=>esc(r[k])).join(','))].join('\r\n');const a=document.createElement('a');a.href=window.URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download=current[1]+'.csv';a.click();setTimeout(()=>window.URL.revokeObjectURL(a.href),1000);};

/* Recuperación de contraseña mediante Supabase Auth (flujo implícito). */
const recoveryForm=$('recover'), resetForm=$('reset-password');
let recoveryToken=null;
function recoveryMode(mode){
 $('auth').hidden=mode!=='login'; $('forgot').hidden=mode!=='login';
 recoveryForm.hidden=mode!=='recover';resetForm.hidden=mode!=='reset';
}
$('forgot').onclick=()=>{recoveryForm.elements.email.value=$('auth').elements.email.value;recoveryMode('recover');recoveryForm.elements.email.focus();};
$('cancel-recover').onclick=()=>recoveryMode('login');
$('cancel-reset').onclick=async()=>{const token=recoveryToken;recoveryToken=null;if(token)try{await req('/auth/v1/logout',{method:'POST',headers:{Authorization:'Bearer '+token}})}catch{}resetForm.reset();recoveryMode('login');};
recoveryForm.onsubmit=async e=>{
 e.preventDefault();const b=recoveryForm.querySelector('button');b.disabled=true;
 try{
 const redirect=new window.URL(window.location.pathname,window.location.origin).href;
 await req('/auth/v1/recover?redirect_to='+encodeURIComponent(redirect),{method:'POST',body:JSON.stringify({email:recoveryForm.elements.email.value.trim()})});
 notify('Si la cuenta existe y el envío está habilitado, recibirás un enlace. Revisa el correo y spam.');recoveryForm.reset();recoveryMode('login');
 }catch(err){notify('No se pudo procesar la solicitud. Intenta de nuevo más tarde o contacta al administrador.');}finally{b.disabled=false;}
};
(async()=>{
 const hash=new URLSearchParams(window.location.hash.slice(1));
 if(hash.get('type')==='recovery'&&hash.get('access_token')){
  recoveryToken=hash.get('access_token');
  history.replaceState(null,'',window.location.pathname+window.location.search);
  try{await req('/auth/v1/user',{headers:{Authorization:'Bearer '+recoveryToken}});recoveryMode('reset');notify('Enlace validado. Establece tu nueva contraseña.');resetForm.elements.password.focus();}
  catch{recoveryToken=null;recoveryMode('login');notify('El enlace no es válido o ha caducado. Solicita otro.');}
 }else if(hash.has('error')){history.replaceState(null,'',window.location.pathname+window.location.search);notify('El enlace no es válido o ha caducado. Solicita otro.');}
})();
resetForm.onsubmit=async e=>{
 e.preventDefault();if(!recoveryToken){recoveryMode('login');return notify('Solicita un nuevo enlace de recuperación.');}
 const password=resetForm.elements.password.value;
 if(password.length<12||password!==resetForm.elements.confirm.value)return notify('Las contraseñas deben coincidir y contener al menos 12 caracteres.');
 const b=resetForm.querySelector('button');b.disabled=true;
 try{
 await req('/auth/v1/user',{method:'PUT',headers:{Authorization:'Bearer '+recoveryToken},body:JSON.stringify({password})});
 try{await req('/auth/v1/logout?scope=global',{method:'POST',headers:{Authorization:'Bearer '+recoveryToken}})}catch{}
 recoveryToken=null;resetForm.reset();$('auth').reset();recoveryMode('login');notify('Contraseña actualizada. Inicia sesión con tu nueva contraseña.');
 }catch{notify('No se pudo actualizar la contraseña. Comprueba el enlace o solicita otro.');}finally{b.disabled=false;}
};
