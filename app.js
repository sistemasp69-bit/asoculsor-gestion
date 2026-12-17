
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

let session=null,profile=null,current=null,records=[],editing=null,timer=null,generation=0,available=[],toastTimer;
const roles={admin:'Superadministrador',caja:'Tesorería / Caja',academico:'Coordinación académica',secretaria:'Secretaría',socio:'Socio / Estudiante'};
const groups=[['SOCIOS Y MEMBRESÍAS','♙',['socios','cuotas','participaciones','estado_cuotas']],['FORMACIÓN','▤',['cursos','cohortes','matriculas','sesiones','asistencias','evaluaciones','certificados']],['INVENTARIO','◇',['productos','kardex','alertas_stock']],['VENTAS Y TESORERÍA','$',['cajas','ventas','venta_detalles','pagos','movimientos_caja','comprobantes']],['IMPACTO SOCIAL','♡',['donaciones','proyectos','voluntarios','horas_voluntariado','servicios_interpretacion']],['ADMINISTRACIÓN','⚙',['profiles','auditoria']]];
function notify(s,kind='info'){$('notice').textContent=s;$('notice').dataset.kind=kind;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('notice').textContent=''},10000);}
async function req(path,opts={}){const headers={apikey:KEY,'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.access_token}:{}),...opts.headers};const r=await fetch(URL+path,{...opts,headers});const txt=await r.text();let data;try{data=JSON.parse(txt)}catch{data=txt}if(!r.ok)throw Error(data?.message||data?.msg||data?.error_description||'Error HTTP '+r.status);return data;}
function rest(table,query='',options={}){return req('/rest/v1/'+table+'?'+query,options);}
function resetTimer(){clearTimeout(timer);if(session)timer=setTimeout(()=>logout('Sesión cerrada por 15 minutos de inactividad.'),900000);}
for(const ev of ['keydown','pointerdown','touchstart'])document.addEventListener(ev,resetTimer,{passive:true});
function element(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
function metric(parent,title,value,note){const c=element('div','metric-card');c.append(element('small','',title),element('strong','',String(value)),element('div','metric-note',note));parent.append(c);return c;}
function activeNav(table){for(const b of document.querySelectorAll('#nav button,#overview')){if(b.dataset.table===table)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}}
function buildNav(){const nav=$('nav');nav.replaceChildren();for(const [label,icon,tables] of groups){const list=available.filter(m=>tables.includes(m[1]));if(!list.length)continue;nav.append(element('div','nav-group',label));for(const m of list){const b=element('button','nav-link');b.type='button';b.dataset.table=m[1];b.append(element('span','nav-icon',icon),element('span','',m[0]));b.onclick=()=>open(m);nav.append(b);}}}
async function logout(message='Sesión cerrada'){const old=session;session=null;profile=null;current=null;records=[];available=[];generation++;clearTimeout(timer);$('workspace').hidden=true;$('login').hidden=false;$('logout').hidden=true;$('auth').reset();$('tbody').replaceChildren();$('record').replaceChildren();$('dashboard-cards').replaceChildren();$('quick-links').replaceChildren();$('nav').replaceChildren();recoveryMode('login');notify(message);if(old)try{await req('/auth/v1/logout',{method:'POST',headers:{Authorization:'Bearer '+old.access_token}})}catch{}}
$('logout').onclick=()=>logout();
$('auth').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),b=e.target.querySelector('button.primary');b.disabled=true;b.textContent='Verificando…';try{session=await req('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:f.get('email'),password:f.get('password')})});const rows=await rest('profiles','id=eq.'+session.user.id+'&select=id,role,name');if(!rows.length)throw Error('Usuario sin rol asignado. Contacta al administrador.');profile=rows[0];$('identity').textContent=profile.name+' · '+(roles[profile.role]||profile.role);$('login').hidden=true;$('workspace').hidden=false;$('logout').hidden=false;$('auth').reset();available=profile.role==='socio'?[['Mi ficha','socios','socio','']]:modules.filter(m=>m[2].split(' ').includes(profile.role));buildNav();resetTimer();await dashboard();notify('Sesión iniciada correctamente.');}catch(err){await logout(err.message);$('notice').dataset.kind='error';}finally{b.disabled=false;b.textContent='Iniciar sesión →';}};
async function count(table,filter=''){const r=await fetch(URL+'/rest/v1/'+table+'?select=id&limit=1'+filter,{method:'HEAD',headers:{apikey:KEY,Authorization:'Bearer '+session.access_token,Prefer:'count=exact'}});if(!r.ok)throw Error('No disponible');const n=r.headers.get('content-range')?.split('/').pop();return n&&n!=='*'?n:'—';}
async function dashboard(){if(!session)return;current=null;records=[];editing=null;const seq=++generation;activeNav('overview');$('heading').textContent='Resumen general';$('dashboard').hidden=false;$('module').hidden=true;$('dashboard-cards').replaceChildren();$('quick-links').replaceChildren();const measures=[['Socios activos','socios','&activo=eq.true'],['Cursos disponibles','cursos',''],['Matrículas','matriculas','&estado=neq.retirado'],['Productos','productos',''],['Alertas de stock','alertas_stock',''],['Cuotas morosas','estado_cuotas','&estado=eq.moroso'],['Ventas confirmadas','ventas','&estado=eq.pagada'],['Proyectos activos','proyectos','&activo=eq.true'],['Voluntarios','voluntarios','']].filter(x=>available.some(m=>m[1]===x[1]));const results=await Promise.all(measures.map(async x=>{try{return [x[0],await count(x[1],x[2]),'Consulta en tiempo real']}catch{return [x[0],'—','Consulta no disponible']}}));if(seq!==generation)return;for(const x of results)metric($('dashboard-cards'),...x);for(const m of available.filter(m=>['socios','cursos','matriculas','productos','ventas','donaciones','proyectos','voluntarios'].includes(m[1])).slice(0,8)){const b=element('button','quick-card');b.append(element('strong','',m[0]+' →'),element('small','','Abrir módulo'));b.onclick=()=>open(m);$('quick-links').append(b);}}
$('overview').dataset.table='overview';$('overview').onclick=()=>dashboard();
function parse(s){const [key,typ='text']=s.split(':');const [name,ref]=key.split('@');return {name,type:typ,ref};}
const labels={id:'Identificador',socio_id:'Socio',cohorte_id:'Cohorte',curso_id:'Curso',producto_id:'Producto',matricula_id:'Matrícula',caja_id:'Caja',venta_id:'Venta',sesion_id:'Sesión',cuota_id:'Cuota',stock_min:'Stock mínimo',nivel_lsec:'Nivel LSEC',estado_auditivo:'Estado auditivo',costo_promedio:'Costo promedio',cupo_max:'Cupo máximo',cupo_min:'Cupo mínimo',name:'Nombre',role:'Rol'};
function label(s){return labels[s]||s.replaceAll('_',' ').replace(/^./,v=>v.toUpperCase());}
async function open(m){if(!session)return;current=m;editing=null;records=[];const seq=++generation;activeNav(m[1]);$('dashboard').hidden=true;$('module').hidden=false;$('heading').textContent=m[0];$('search').value='';$('editor').hidden=true;$('record').replaceChildren();$('new-record').hidden=!m[3];render();try{await load(seq);if(seq===generation)notify('Datos actualizados.')}catch(e){if(seq===generation)notify(e.message,'error');}}
async function load(seq=generation){if(!current)return;const m=current;const data=await rest(m[1],'select=*&limit=1000');if(seq!==generation)return;records=data;render();}
function display(f,v){if(v===null||v===undefined)return '—';if(typeof v==='boolean')return v?'Sí':'No';if(f==='role')return roles[v]||v;if(['importe','pagado','precio','costo','tarifa_socio','saldo_inicial','saldo_contado','costo_unitario','costo_promedio'].includes(f))return new Intl.NumberFormat('es-EC',{style:'currency',currency:'USD'}).format(Number(v));if(typeof v==='object')return JSON.stringify(v);return String(v);}
function render(){if(!current)return;const q=$('search').value.toLowerCase(),rows=records.filter(r=>JSON.stringify(r).toLowerCase().includes(q));const all=records.length?Object.keys(records[0]):current[3].split(',').filter(Boolean).map(s=>parse(s).name);const fields=all.filter(f=>f!=='id'&&f!=='user_id');const editable=!!current[3]&&!['kardex','certificados','comprobantes','pagos','venta_detalles','ventas','movimientos_caja'].includes(current[1]),sale=current[1]==='ventas';$('thead').replaceChildren();$('tbody').replaceChildren();const head=element('tr');for(const f of fields){const th=element('th','',label(f));th.scope='col';head.append(th)}if(editable||sale)head.append(element('th','','Acción'));$('thead').append(head);for(const r of rows){const tr=element('tr');for(const f of fields){const td=element('td');td.append(element('span',['estado','activo','presente'].includes(f)?'status-pill':'',display(f,r[f])));tr.append(td)}if(sale){const td=element('td'),b=element('button','primary','Confirmar venta');b.disabled=r.estado!=='borrador';b.onclick=async()=>{if(!confirm('¿Confirmar el cobro y descontar inventario?'))return;b.disabled=true;try{const total=await req('/rest/v1/rpc/confirmar_venta',{method:'POST',body:JSON.stringify({p_venta:r.id})});await load();notify('Venta confirmada: USD '+total);}catch(e){notify(e.message,'error');b.disabled=false}};td.append(b);tr.append(td)}if(editable){const td=element('td'),b=element('button','secondary','Editar');b.onclick=()=>{editing=r;showForm().catch(e=>notify(e.message,'error'))};td.append(b);tr.append(td)}$('tbody').append(tr)}$('empty').hidden=rows.length>0;$('metrics').replaceChildren();metric($('metrics'),'Registros visibles',rows.length,'Coincidencias de búsqueda');metric($('metrics'),'Registros cargados',records.length,'Máximo 1000 por consulta');if(current[1]==='productos')metric($('metrics'),'Stock bajo',records.filter(r=>r.stock<=r.stock_min).length,'Requieren revisión');}
const readonly=['alertas_stock','estado_cuotas','auditoria','comprobantes'];
// Las referencias interdepartamentales solo necesitan una etiqueta y un ID.
async function opcionesReferencia(s) {
  const listas = {secretaria:['cohortes'], academico:['socios'], caja:['socios','matriculas']};
  const limitada = listas[profile.role]?.includes(s.ref);
  const tabla = limitada ? 'opciones_' + s.ref : s.ref;
  const campo = limitada ? 'etiqueta' : s.type;
  const opciones = [];
  const limite = 250;
  for (let offset=0; ; offset+=limite) {
    const filas = await rest(tabla, 'select=id,' + campo + '&order=id&limit=' + limite + '&offset=' + offset);
    for (const r of filas) opciones.push([r.id, String(r[campo] ?? r.id)]);
    if (filas.length < limite) break;
  }
  return opciones.sort((a,b)=>a[1].localeCompare(b[1],'es'));
}
async function showForm(seq=generation){if(!current?.[3])return;const module=current;const row=editing;const f=$('record');f.replaceChildren();$('editor').hidden=false;$('editor-title').textContent=row?'Editar registro':'Nuevo registro';const specs=module[3].split(',').map(parse).filter(s=>!(module[1]==='matriculas'&&s.name==='importe')&&!(module[1]==='profiles'&&row&&s.name==='id'));const fragment=document.createDocumentFragment();for(const s of specs){const l=element('label','',label(s.name));let i;if(s.ref||s.type.includes('|')||s.type==='bool'){i=element('select');i.add(new Option('Seleccionar',''));let options;if(s.ref){options=await opcionesReferencia(s);if(row?.[s.name]&&!options.some(x=>x[0]===row[s.name]))options.push([row[s.name],'Valor actual']);}else options=(s.type==='bool'?['true','false']:s.type.split('|')).map(v=>[v,s.type==='bool'?(v==='true'?'Sí':'No'):roles[v]||v]);for(const [v,t] of options)i.add(new Option(t,v));}else{i=element('input');i.type=s.type;if(s.type==='number')i.step='any';}i.name=s.name;if(row&&row[s.name]!=null){i.value=s.type==='datetime-local'?String(row[s.name]).slice(0,16):String(row[s.name]);}l.append(i);fragment.append(l)}if(seq!==generation)return;const b=element('button','primary',row?'Guardar cambios':'Registrar');fragment.append(b);f.append(fragment);f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{const payload={};for(const s of specs){const v=f.elements[s.name].value;if(v===''){if(row&&row[s.name]!=null)payload[s.name]=null;continue;}payload[s.name]=s.ref?v:s.type==='number'?Number(v):s.type==='bool'?v==='true':s.type==='datetime-local'?new Date(v).toISOString():v;}if(module[1]==='matriculas'&&!row)payload.importe=0;if(module[1]==='cajas'&&!row)payload.usuario=session.user.id;const result=await rest(module[1],row?'id=eq.'+row.id:'',{method:row?'PATCH':'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(payload)});if(!result?.length)throw Error('No se modificó ningún registro.');if(seq===generation){editing=null;$('editor').hidden=true;await load();notify('Registro guardado correctamente.')}}catch(e){notify(e.message,'error')}finally{b.disabled=false}};}
$('new-record').onclick=()=>{editing=null;showForm().catch(e=>notify(e.message,'error'))};$('close-editor').onclick=()=>{editing=null;$('editor').hidden=true;$('record').replaceChildren();};
$('search').oninput=()=>current&&render();$('refresh').onclick=()=>current?load().then(()=>notify('Actualizado.')).catch(e=>notify(e.message,'error')):dashboard();
$('export').onclick=()=>{if(!records.length)return notify('No hay registros.');const keys=Object.keys(records[0]);const esc=v=>{let s=typeof v==='object'?JSON.stringify(v):String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const csv=[keys.map(esc).join(','),...records.map(r=>keys.map(k=>esc(r[k])).join(','))].join('\r\n');const a=document.createElement('a');a.href=window.URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download=current[1]+'.csv';a.click();setTimeout(()=>window.URL.revokeObjectURL(a.href),1000);};
const theme=$('theme');function setTheme(t){document.documentElement.dataset.theme=t;theme.setAttribute('aria-pressed',String(t==='dark'));try{localStorage.setItem('asoculsor-theme',t)}catch{}}
try{setTheme(localStorage.getItem('asoculsor-theme')||'light')}catch{setTheme('light')}
theme.onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
for(const b of document.querySelectorAll('[data-password]'))b.onclick=()=>{const i=b.closest('.password-wrap').querySelector('input');const visible=i.type==='password';i.type=visible?'text':'password';b.textContent=visible?'Ocultar':'Ver';b.setAttribute('aria-pressed',String(visible));b.setAttribute('aria-label',visible?'Ocultar contraseña':'Mostrar contraseña');};
/* Recuperación de contraseña mediante Supabase Auth (flujo implícito). */
const recoveryForm=$('recover'), resetForm=$('reset-password');
let recoveryToken=null;
function recoveryMode(mode){
 $('auth').hidden=mode!=='login'; $('forgot').hidden=mode!=='login';
 recoveryForm.hidden=mode!=='recover';resetForm.hidden=mode!=='reset';$('auth-title').textContent=mode==='recover'?'Recupera tu acceso':mode==='reset'?'Nueva contraseña':'Bienvenido';$('auth-subtitle').textContent=mode==='recover'?'Te enviaremos un enlace seguro a tu correo.':mode==='reset'?'Crea una contraseña nueva para proteger tu cuenta.':'Ingresa tus credenciales para continuar.';
}
$('forgot').onclick=()=>{recoveryForm.elements.email.value=$('auth').elements.email.value;recoveryMode('recover');recoveryForm.elements.email.focus();};
$('cancel-recover').onclick=()=>recoveryMode('login');
$('cancel-reset').onclick=async()=>{const token=recoveryToken;recoveryToken=null;if(token)try{await req('/auth/v1/logout',{method:'POST',headers:{Authorization:'Bearer '+token}})}catch{}resetForm.reset();recoveryMode('login');};
recoveryForm.onsubmit=async e=>{
 e.preventDefault();const b=recoveryForm.querySelector('button');b.disabled=true;
 try{
 const redirect='https://sistemasp69-bit.github.io/asoculsor-gestion/';
 await req('/auth/v1/recover?redirect_to='+encodeURIComponent(redirect),{method:'POST',body:JSON.stringify({email:recoveryForm.elements.email.value.trim()})});
 notify('Si la cuenta existe y el envío está habilitado, recibirás un enlace. Revisa el correo y spam.');recoveryForm.reset();recoveryMode('login');
 }catch(err){notify('No se pudo procesar la solicitud. Intenta de nuevo más tarde o contacta al administrador.');}finally{b.disabled=false;}
};
(async()=>{
 const hash=new URLSearchParams(window.location.hash.slice(1));
 const query=new URLSearchParams(window.location.search);
 const type=hash.get('type')||query.get('type');
 const tokenHash=query.get('token_hash');
 const access=hash.get('access_token');
 const error=hash.get('error')||query.get('error')||hash.get('error_code')||query.get('error_code');
 if(error){history.replaceState(null,'',window.location.pathname);recoveryMode('login');notify('El enlace no es válido, ya se utilizó o caducó. Solicita uno nuevo.','error');return;}
 if(type!=='recovery'||(!access&&!tokenHash))return;
 history.replaceState(null,'',window.location.pathname);
 $('auth').hidden=true;$('forgot').hidden=true;$('auth-title').textContent='Validando enlace';$('auth-subtitle').textContent='Comprobando tu solicitud de recuperación.';
 try{
  if(tokenHash){
   const data=await req('/auth/v1/verify',{method:'POST',body:JSON.stringify({token_hash:tokenHash,type:'recovery'})});
   recoveryToken=data.access_token;
  }else recoveryToken=access;
  if(!recoveryToken)throw Error('Token no disponible');
  await req('/auth/v1/user',{headers:{Authorization:'Bearer '+recoveryToken}});
  recoveryMode('reset');notify('Enlace validado. Establece tu nueva contraseña.');resetForm.elements.password.focus();
 }catch{recoveryToken=null;recoveryMode('login');notify('El enlace no es válido, ya se utilizó o ha caducado. Solicita otro.','error');}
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
