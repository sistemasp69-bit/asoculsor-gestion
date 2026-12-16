
/* Documentos y reportes ASOCULSOR. No envía datos personales a servicios QR. */
const reportDefs=[
 {title:'Ingresos por período',table:'reporte_ingresos',role:'admin caja',date:'fecha',fields:['fecha','cliente','metodo','importe'],money:['importe']},
 {title:'Estado de cuentas de socios',table:'estado_cuotas',role:'admin caja secretaria',date:'vencimiento',fields:['concepto','vencimiento','importe','pagado','estado'],money:['importe','pagado']},
 {title:'Ventas por producto',table:'reporte_ventas_producto',role:'admin caja',date:'fecha',fields:['fecha','sku','nombre','cantidad','precio','total'],money:['precio','total']},
 {title:'Matrículas por curso',table:'reporte_cursos',role:'admin academico',date:'inicio',fields:['codigo','nombre','inicio','inscritos','importe_matriculas'],money:['importe_matriculas']},
 {title:'Arqueo de caja',table:'reporte_arqueo',role:'admin caja',date:'fecha',fields:['fecha','saldo_inicial','cobros_efectivo','movimientos_netos','saldo_esperado','saldo_contado'],money:['saldo_inicial','cobros_efectivo','movimientos_netos','saldo_esperado','saldo_contado']}
];
reportDefs.push({title:'Indicadores de impacto social',table:'reporte_impacto',role:'admin',date:null,fields:['indicador','grupo','valor'],money:[]});
const certModule=modules.find(m=>m[1]==='certificados');certModule[0]='Certificados PDF';certModule[3]='';
for(const r of reportDefs)if(!modules.some(m=>m[1]===r.table))modules.push([r.title,r.table,r.role,'']);
groups.unshift(['REPORTES Y DOCUMENTOS','▤',reportDefs.map(r=>r.table)]);
const estadoGroup=groups.find(g=>g[0]==='SOCIOS Y MEMBRESÍAS');if(estadoGroup)estadoGroup[2]=estadoGroup[2].filter(t=>t!=='estado_cuotas');
const reportLabel={
 codigo:'Código',nombre:'Nombre',inicio:'Inicio',inscritos:'Inscritos',importe_matriculas:'Matrículas (USD)',saldo_inicial:'Saldo inicial',saldo_contado:'Saldo contado',saldo_esperado:'Saldo esperado',cobros_efectivo:'Cobros efectivo',movimientos_netos:'Movimientos netos',metodo:'Forma de pago',alumno_snapshot:'Estudiante',curso_snapshot:'Curso',asistencia_pct:'Asistencia (%)',promedio:'Promedio',emitido:'Fecha de emisión',hash:'Hash SHA-256'
};
Object.assign(labels,reportLabel);
const documentActions=element('div','document-actions');
const pdfButton=element('button','secondary','↓ Descargar PDF');pdfButton.type='button';
const certButton=element('button','primary','+ Emitir certificado');certButton.type='button';
const fromLabel=element('label','','Desde'),toLabel=element('label','','Hasta'),fromInput=element('input'),toInput=element('input');fromInput.type=toInput.type='date';fromLabel.append(fromInput);toLabel.append(toInput);
const filterButton=element('button','secondary','Aplicar fechas');filterButton.type='button';
const resetFilter=element('button','text-button','Limpiar');resetFilter.type='button';
documentActions.append(fromLabel,toLabel,filterButton,resetFilter,pdfButton,certButton);
$('actions').after(documentActions);
const currency=v=>new Intl.NumberFormat('es-EC',{style:'currency',currency:'USD'}).format(Number(v||0));
const reportFor=()=>reportDefs.find(r=>current&&r.table===current[1]);
function visibleRows(){const q=$('search').value.trim().toLowerCase();return records.filter(r=>JSON.stringify(r).toLowerCase().includes(q));}
const originalOpen=open;
open=async function(m){fromInput.value=toInput.value='';await originalOpen(m);};
const originalLoad=load;
load=async function(seq=generation){
 const r=reportFor();if(!r)return originalLoad(seq);
 let query='select=*&limit=1000&order='+(r.date?r.date+'.desc':'indicador.asc,grupo.asc');
 if(r.date&&fromInput.value)query+='&'+r.date+'=gte.'+fromInput.value;
 if(r.date&&toInput.value)query+='&'+r.date+'=lte.'+toInput.value;
 const rows=await rest(r.table,query);if(seq!==generation)return;
 records=rows;
 if(r.table==='estado_cuotas'){
   try{const names=await rest('socios','select=id,nombres&limit=1000');if(seq!==generation)return;const byId=new Map(names.map(s=>[s.id,s.nombres]));records=rows.map(s=>({...s,socio:byId.get(s.socio_id)||s.socio_id,saldo_pendiente:Number(s.importe)-Number(s.pagado)}));}
   catch{records=rows.map(s=>({...s,socio:s.socio_id,saldo_pendiente:Number(s.importe)-Number(s.pagado)}));}
 }
 render();
};
function reportFields(r){return r.table==='estado_cuotas'?['socio',...r.fields,'saldo_pendiente']:r.fields;}
function reportMoney(r){return r.table==='estado_cuotas'?[...r.money,'saldo_pendiente']:r.money;}
function docTable(fields,rows,format,actions){
 const h=element('tr');for(const f of fields){const th=element('th','',label(f));th.scope='col';h.append(th)}if(actions){const th=element('th','','Documento');th.scope='col';h.append(th)}
 $('thead').replaceChildren(h);$('tbody').replaceChildren();
 for(const row of rows){const tr=element('tr');for(const f of fields)tr.append(element('td','',format(f,row[f],row)));if(actions){const td=element('td');actions(td,row);tr.append(td)}$('tbody').append(tr);}
 $('empty').hidden=rows.length>0;
}
const originalRender=render;
render=function(){
 if(!current)return;
 const r=reportFor(),isCert=current[1]==='certificados';documentActions.hidden=!(r||isCert);
 for(const node of [fromLabel,toLabel,filterButton,resetFilter])node.hidden=!r?.date;
 const ayuda=$('empty').querySelector('p');
 ayuda.textContent=$('search').value.trim()?'Revisa el texto de búsqueda o borra el filtro.':
   isCert?'Para emitir el primer certificado, registra la matrícula, las sesiones y las asistencias. Para aprobación, añade las notas.':
   r?'Comprueba las fechas seleccionadas y los registros del módulo de origen.':
   current[3]?'Pulsa Nuevo registro para añadir información.':'Aún no hay información disponible en esta consulta.';
 design.hidden=!isCert;pdfButton.hidden=!r;certButton.hidden=!isCert;
 if(r){
  const rows=visibleRows(),fields=reportFields(r),money=reportMoney(r);
  docTable(fields,rows,(f,v)=>v==null?'—':money.includes(f)?currency(v):String(v));
  $('metrics').replaceChildren();metric($('metrics'),'Registros del reporte',rows.length,'Hasta 1.000 filas');
  const sumField=({reporte_ingresos:'importe',reporte_ventas_producto:'total',reporte_cursos:'importe_matriculas',estado_cuotas:'saldo_pendiente'})[r.table];
  if(sumField)metric($('metrics'),r.table==='estado_cuotas'?'Saldo pendiente':r.table==='reporte_cursos'?'Valor de matrículas':'Total del reporte',currency(rows.reduce((sum,v)=>sum+Number(v[sumField]||0),0)),'Según filtros actuales');
  if(r.table==='reporte_arqueo')metric($('metrics'),'Cajas cerradas',rows.filter(v=>v.cierre).length,'Cierres registrados');
  $('new-record').hidden=true;return;
 }
 if(isCert){
  const rows=visibleRows();docTable(['alumno_snapshot','curso_snapshot','tipo','asistencia_pct','promedio','emitido'],rows,(f,v,row)=>v==null?'—':f==='emitido'?new Date(v).toLocaleDateString('es-EC'):String(v),(td,row)=>{
   const valid=/^[a-f0-9]{64}$/.test(row.hash||'')&&row.alumno_snapshot&&row.curso_snapshot;
   if(!valid){td.append(element('span','muted','Registro sin validación'));return;}
   const b=element('button','primary','↓ PDF + QR');b.onclick=()=>editarPDF(null,null,row);const re=element('button','secondary','Reemitir');re.onclick=()=>editarPDF(row);const fix=element('button','secondary','Corregir nombre');
   fix.onclick=async()=>{
     const seq=generation;
     fix.disabled=true;
     try{
       const [mat]=await rest('matriculas','select=estudiante&id=eq.'+encodeURIComponent(row.matricula_id));
       if(seq!==generation)return;
       if(!mat?.estudiante)throw Error('Matrícula no disponible.');
       editarPDF(row,mat.estudiante);
     }catch(err){notify(err.message,'error')}finally{fix.disabled=false}
   };
   td.style.minWidth='155px';td.append(b,fix,re);
  });
  $('metrics').replaceChildren();metric($('metrics'),'Certificados registrados',rows.length,'Según la búsqueda actual');metric($('metrics'),'Con hash de validación',rows.filter(v=>/^[a-f0-9]{64}$/.test(v.hash||'')&&v.alumno_snapshot).length,'Descargables');$('new-record').hidden=true;return;
 }
 if(current[1]==='comprobantes'){
  const rows=visibleRows();docTable(['numero','tipo','fecha','estado'],rows,(f,v)=>v==null?'—':f==='fecha'?new Date(v).toLocaleDateString('es-EC'):String(v),(td,row)=>{
    const b=element('button','primary','↓ Recibo PDF');b.onclick=()=>receiptPDF(row).catch(e=>notify(e.message,'error'));td.append(b);
  });$('metrics').replaceChildren();metric($('metrics'),'Recibos internos',rows.length,'No son comprobantes autorizados por el SRI');return;
 }
 originalRender();
};
filterButton.onclick=()=>{if(fromInput.value&&toInput.value&&fromInput.value>toInput.value)return notify('La fecha inicial debe ser anterior a la final.','error');load().catch(e=>notify(e.message,'error'));};
resetFilter.onclick=()=>{fromInput.value=toInput.value='';load().catch(e=>notify(e.message,'error'));};
certButton.onclick=async()=>{
 const seq=generation;
 try{
 const rows=await rest('matriculas','select=id,estudiante,estado&estado=neq.retirado&order=estudiante&limit=1000');if(seq!==generation)return;
 if(!rows.length){
   notify('Primero registra un curso, una cohorte y una matrícula activa. Comprueba las asistencias y las notas antes de emitir.');
   return;
 }
 const f=$('record');f.replaceChildren();$('editor').hidden=false;$('editor-title').textContent='Emitir certificado académico';
 const l=element('label','','Estudiante / matrícula'),sel=element('select');sel.required=true;sel.add(new Option('Seleccionar estudiante',''));for(const m of rows)sel.add(new Option(m.estudiante+' · '+m.estado,m.id));l.append(sel);
 const l2=element('label','','Tipo de certificado'),type=element('select');type.add(new Option('Aprobación','aprobacion'));type.add(new Option('Asistencia','asistencia'));l2.append(type);
 const note=element('p','muted','Se requiere al menos 80 % de asistencia. Para aprobación, el promedio debe ser de 70/100 o más y la matrícula debe estar aprobada.');const b=element('button','primary','Emitir y revisar PDF');f.append(l,l2,note,b);
 f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{let data=await req('/rest/v1/rpc/emitir_certificado',{method:'POST',body:JSON.stringify({p_matricula:sel.value,p_tipo:type.value})});if(Array.isArray(data))data=data[0];if(seq!==generation)return;
   $('editor').hidden=true;
   await load(seq);
   if(seq===generation)editarPDF(null,null,data);}catch(err){notify(err.message,'error');}finally{b.disabled=false;}};
 }catch(e){notify(e.message,'error');}
};
function pdfDoc(options){if(!window.jspdf?.jsPDF)throw Error('La biblioteca PDF no cargó. Verifica tu conexión y vuelve a intentar.');return new window.jspdf.jsPDF(options);}
const defaults = {
  lema:'FORMACIÓN E INCLUSIÓN', texto:'Se reconoce la participación académica de:',
  firma:'', cargo:'', color:'#08766b'
};
let formato = {...defaults};
const plantillas={
  'Institucional':defaults,
  'Lengua de señas':{...defaults,lema:'ESCUELA DE LENGUA DE SEÑAS',texto:'La Fundación de Sordos ASOCULSOR otorga este certificado a',color:'#22529b'},
  'Taller comunitario':{...defaults,lema:'TALLERES COMUNITARIOS',texto:'En reconocimiento a la participación de',color:'#863e62'}
};
function editarPDF(row,original=null,descarga=null){
 const corregir=original!==null;
 const f=$('record');
 f.replaceChildren();
 $('editor').hidden=false;
 $('editor-title').textContent=descarga?'Editar antes de descargar':corregir?'Corregir nombre y reemitir':row?'Reemitir certificado':'Personalizar PDF';
 const field=(key,title,value,max,kind='text')=>{
   const l=element('label','',title), i=element('input');
   i.name=key; i.type=kind; i.maxLength=max; i.value=value;
   l.append(i); f.append(l); return i;
 };
 const note=element('p','muted');
 note.style.gridColumn='1/-1'; f.append(note);
 if(row){
   note.textContent=row.alumno_snapshot+' · '+row.curso_snapshot+' · '+row.tipo+
   '. Corrige primero Matrículas, Cursos, Asistencias o Evaluaciones. Se recalcularán los resultados y el QR anterior dejará de ser válido.';
   if(corregir){
     note.textContent='En el certificado figura '+row.alumno_snapshot+' · '+row.curso_snapshot+
      '. Corrige solo una errata de la misma persona. Se actualizará esta matrícula y se sustituirá este QR. Otros certificados y la ficha del socio no cambian.';
     const name=field('nombre','Nombre en la matrícula',original,100);
     name.required=true;name.minLength=2;
   }
   const reason=field('motivo','Motivo de la corrección','',240);
   reason.required=true; reason.minLength=5;
 }else{
   note.textContent='Se aplicará a las próximas descargas durante esta sesión. El QR verifica el registro académico. No acredita el texto ni la firma.';
   if(descarga){
     note.textContent=descarga.alumno_snapshot+' · '+descarga.curso_snapshot+
       ' · '+(descarga.tipo==='aprobacion'?'Aprobación':'Asistencia')+
       '. El diseño no cambia el QR. Para cambiar un apellido, cierra este panel y elige Corregir nombre.';
   }
   const label=element('label','','Plantilla'),preset=element('select');
   preset.add(new Option('Diseño actual',''));
   for(const key of Object.keys(plantillas))preset.add(new Option(key,key));
   label.append(preset);f.append(label);
   preset.onchange=()=>{
     const style=plantillas[preset.value]||formato;
     for(const key of ['lema','texto','color'])f.elements[key].value=style[key];
   };
   field('lema','Lema',formato.lema,54).required=true;
   field('texto','Texto introductorio',formato.texto,86).required=true;
   field('firma','Nombre del firmante',formato.firma,38);
   field('cargo','Cargo',formato.cargo,40);
   field('color','Color de detalle',formato.color,7,'color');
   const reset=element('button','secondary','Restablecer');
   reset.type='button';reset.onclick=()=>{preset.value="Institucional";for(const k in defaults)f.elements[k].value=defaults[k]};
   f.append(reset);
 }
 const save=element('button','primary',descarga?'Descargar PDF editable':row?'Reemitir y revisar':'Aplicar diseño');
 const final=element('button','secondary','Descargar PDF final');
 if(descarga){
   const line=element('div','pdf-options');
   const help=element('p','muted','El PDF editable permite cambiar lema, texto, firmante y cargo en un lector de formularios. El PDF final conserva el diseño sin campos rellenables. El QR solo verifica el registro académico.');
   line.append(save,final,help);
   f.append(line);
 }else f.append(save);
 const seq=generation;
 f.onsubmit=async e=>{
   e.preventDefault();
   if(seq!==generation)return;
   const values=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,v.trim()]));
   if(!row){
     if(!values.lema||!values.texto)return notify('Completa el lema y el texto.','error');
     if(!descarga){
       formato=values;$('editor').hidden=true;
       notify('Diseño aplicado. Selecciona PDF + QR para revisar el documento.');return;
     }
     const editable=e.submitter!==final;
     save.disabled=final.disabled=true;
     try{
       const [vigente]=await rest('certificados','select=id,hash&id=eq.'+encodeURIComponent(descarga.id)+'&limit=1');
       if(seq!==generation||$('editor').hidden||!save.isConnected)return;
       if(!vigente||vigente.hash!==descarga.hash)throw Error('El certificado cambió. Actualiza el listado y usa el registro vigente.');
       await certificatePDF(descarga,editable,values);
       formato=values;
       notify(editable?'PDF editable generado. Abre el archivo y guarda una copia con tus cambios.':'PDF final generado.');
     }catch(err){notify(err.message,'error')}
     finally{save.disabled=final.disabled=false}
     return;
   }
   if(values.motivo.length<5)return notify('Escribe al menos cinco caracteres.','error');
   if(corregir&&(values.nombre.length<2||values.nombre===original)){
     return notify('Escribe un nombre corregido diferente del actual.','error');
   }
   const warning=corregir?'¿Cambiar «'+original+'» por «'+values.nombre+'» en la matrícula y sustituir el QR?':'¿Reemplazar el certificado y desactivar su código anterior?';
   if(!confirm(warning))return;
   save.disabled=true;
   let completed=false;
   try{
     const body={p_id:row.id,p_motivo:values.motivo};
     if(corregir)Object.assign(body,{p_anterior:original,p_nombre:values.nombre});
     const rpc=corregir?'corregir_nombre_certificado':'reemitir_certificado';
     const result=await req('/rest/v1/rpc/'+rpc,{
       method:'POST',body:JSON.stringify(body)
     });
     completed=true;
     if(seq!==generation)return;
     $('editor').hidden=true;await load(seq);
     if(seq!==generation)return;
     editarPDF(null,null,Array.isArray(result)?result[0]:result);
     notify('Certificado reemitido. Revisa el diseño antes de descargar.');
   }catch(err){
     notify(completed?'Reemisión registrada. Actualiza y descarga PDF + QR.':
       /reemitir_certificado|PGRST202/.test(err.message)?'Falta habilitar la reemisión en Supabase.':err.message,'error');
   }finally{save.disabled=false}
 };
 f.querySelector('input').focus();
 $('editor').scrollIntoView({block:'center'});
}
const design=element('button','secondary','Personalizar PDF');
design.type='button';design.onclick=()=>editarPDF(null);
documentActions.append(design);
const salir=logout;
logout=async function(...args){formato={...defaults};return salir(...args)};
$('logout').onclick=()=>logout();
function lineaPDF(d,text,x,y,width,size){
 d.setFontSize(size);
 const fit=size*width/Math.max(1,d.getTextWidth(text));
 if(fit<7)throw Error('Texto demasiado largo para el certificado.');
 d.setFontSize(Math.min(size,fit));
 d.text(text,x,y,{align:'center'});
}
function campoPDF(d,nombre,valor,x,y,ancho,alto,tamano,maximo){
 const campo=new d.AcroFormTextField();
 campo.fieldName=nombre;
 campo.Rect=[x,y,ancho,alto];
 campo.textAlign='center';
 campo.maxLength=maximo;
 campo.fontName='helvetica';
 campo.fontSize=0;
 campo.maxFontSize=tamano;
 campo.value=valor;
 campo.defaultValue=valor;
 d.addField(campo);
}
function certificatePDF(row,editable,formato){
 return Promise.resolve().then(()=>{
 if(!row||!row.alumno_snapshot||!row.curso_snapshot||!/^[a-f0-9]{64}$/.test(row.hash))throw Error('Este certificado no tiene un hash verificable.');
 if(typeof window.qrcode!=='function')throw Error('No se pudo cargar el generador QR.');
 if(/^demo(?:\s|$)/i.test(row.alumno_snapshot))throw Error('Los registros de capacitación no se pueden emitir.');
 const d=pdfDoc({orientation:'landscape',unit:'mm',format:'a4'});
 const link=new window.URL('validar.html',window.location.href);link.searchParams.set('hash',row.hash);const qr=window.qrcode(0,'M');qr.addData(link.href);qr.make();
 d.setFillColor(15,34,52);d.rect(0,0,297,26,'F');d.setFillColor(formato.color);d.rect(0,26,297,3,'F');d.setTextColor(255,255,255);d.setFont('helvetica','bold');d.setFontSize(19);d.text('ASOCULSOR',20,16);d.setFontSize(10);d.text('FUNDACIÓN DE SORDOS',277,16,{align:'right'});
 d.setDrawColor(formato.color);d.setLineWidth(.8);d.roundedRect(10,35,277,162,3,3,'S');d.setTextColor(formato.color);d.setFontSize(13);if(editable)campoPDF(d,'Lema',formato.lema,33.5,39,230,10,13,54);
 else lineaPDF(d,formato.lema,148.5,47,230,13);
 d.setFontSize(27);d.setTextColor(15,34,52);d.text(row.tipo==='aprobacion'?'CERTIFICADO DE APROBACIÓN':'CERTIFICADO DE ASISTENCIA',148.5,60,{align:'center'});

 d.setFont('helvetica','normal');d.setTextColor(65,83,103);d.setFontSize(12);if(editable)campoPDF(d,'Texto',formato.texto,28.5,73,240,11,12,86);
 else lineaPDF(d,formato.texto,148.5,81,240,12);
 d.setFont('helvetica','bold');d.setTextColor(15,34,52);d.setFontSize(24);lineaPDF(d,row.alumno_snapshot,148.5,96,235,24);
 d.setFont('helvetica','normal');d.setFontSize(15);lineaPDF(d,row.curso_snapshot,148.5,113,235,15);
 d.setFontSize(12);d.text('Asistencia: '+row.asistencia_pct+'%'+(row.promedio!=null?'    |    Promedio: '+row.promedio+'/100':''),148.5,132,{align:'center'});
 d.text('Emitido: '+new Date(row.emitido).toLocaleDateString('es-EC'),148.5,142,{align:'center'});
 const n=qr.getModuleCount(),size=35,cell=size/(n+8),x=235,y=151;
 d.setFillColor(255,255,255);d.rect(x,y,size,size,'F');d.setFillColor(0,0,0);for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))d.rect(x+(c+4)*cell,y+(r+4)*cell,cell+.012,cell+.012,'F');
 d.setFontSize(9);d.setTextColor(65,83,103);d.text('Código de validación SHA-256',20,157);d.setFont('courier','normal');d.setFontSize(9);d.text(row.hash,20,165);d.setFont('helvetica','normal');d.text('Escanea el QR para comprobar el registro en ASOCULSOR.',20,173);d.text('Documento generado por el sistema. No constituye firma electrónica acreditada.',20,184);d.text('Validar QR',252.5,191,{align:'center'});d.link(x,y,size,size,{url:link.href});
 if(editable){
   d.line(154,162,226,162);
   campoPDF(d,'Firmante',formato.firma,154,163,72,8,11,38);
   campoPDF(d,'Cargo',formato.cargo,154,172,72,8,10,40);
 }else if(formato.firma||formato.cargo){
   d.line(156,165,224,165);
   d.setFont('helvetica','bold');
   lineaPDF(d,formato.firma,190,171,68,11);
   d.setFont('helvetica','normal');
   lineaPDF(d,formato.cargo,190,177,68,10);
 }
 d.save('ASOCULSOR-Certificado-'+row.id.slice(0,8)+(editable?'-editable':'-final')+'.pdf');
 });
}
function csvExport(rows,fields,money,name){
 const esc=(v,numeric=false)=>{if(v==null)return '""';let s=numeric&&Number.isFinite(Number(v))?String(v).replace('.',','):typeof v==='object'?JSON.stringify(v):String(v);if(!numeric&&/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 const csv=[fields.map(f=>esc(label(f))).join(';'),...rows.map(r=>fields.map(f=>esc(r[f],money.includes(f)||typeof r[f]==='number')).join(';'))].join('\r\n');
 const url=window.URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=element('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>window.URL.revokeObjectURL(url),1000);
}
const previousExport=$('export').onclick;
$('export').onclick=()=>{const r=reportFor();if(!r){if(current?.[1]==='certificados'){const rows=visibleRows();if(!rows.length)return notify('No hay certificados para exportar.');csvExport(rows,['alumno_snapshot','curso_snapshot','tipo','asistencia_pct','promedio','emitido','hash'],['asistencia_pct','promedio'],'ASOCULSOR-Certificados');notify('Listado de certificados exportado para Excel.');return;}return previousExport();}const rows=visibleRows();if(!rows.length)return notify('No hay registros para exportar.');csvExport(rows,reportFields(r),reportMoney(r),'ASOCULSOR-'+r.table);notify('CSV compatible con Excel generado.');};
pdfButton.onclick=()=>{try{
 const r=reportFor(),rows=visibleRows();if(!r||!rows.length)return notify('No hay registros para exportar.');
 const d=pdfDoc({orientation:'landscape',unit:'mm',format:'a4'}),fields=reportFields(r),money=reportMoney(r),width=267/fields.length;let y;
 function page(){d.setFillColor(15,34,52);d.rect(0,0,297,23,'F');d.setTextColor(255,255,255);d.setFont('helvetica','bold');d.setFontSize(16);d.text('ASOCULSOR | '+r.title,15,14);d.setTextColor(65,83,103);d.setFontSize(10);d.setFont('helvetica','normal');d.text('Generado: '+new Date().toLocaleDateString('es-EC')+'  |  Desde: '+(fromInput.value||'Todos')+'  Hasta: '+(toInput.value||'Todos')+'  |  Registros: '+rows.length,15,30);d.setFillColor(225,240,237);d.rect(15,36,267,11,'F');d.setFont('helvetica','bold');fields.forEach((f,i)=>d.text(d.splitTextToSize(label(f),width-4),17+i*width,41));d.setFont('helvetica','normal');y=47;}
 page();for(const [i,row] of rows.entries()){const cells=fields.map(f=>d.splitTextToSize(row[f]==null?'—':money.includes(f)?currency(row[f]):String(row[f]),width-4));const height=Math.max(10,...cells.map(c=>c.length*4+4));if(y+height>190){d.addPage();page();}if(i%2===0){d.setFillColor(245,248,250);d.rect(15,y,267,height,'F');}d.setTextColor(15,34,52);cells.forEach((c,j)=>d.text(c,17+j*width,y+5));y+=height;}
 const totalField=({reporte_ingresos:'importe',reporte_ventas_producto:'total',reporte_cursos:'importe_matriculas',estado_cuotas:'saldo_pendiente'})[r.table];if(totalField){if(y>180){d.addPage();page();}d.setFont('helvetica','bold');d.text('Total: '+currency(rows.reduce((s,v)=>s+Number(v[totalField]||0),0)),15,y+9);}
 const pages=d.getNumberOfPages();for(let i=1;i<=pages;i++){d.setPage(i);d.setFontSize(9);d.setTextColor(65,83,103);d.text('ASOCULSOR  /  Informe de gestión',15,202);d.text(i+'/'+pages,282,202,{align:'right'});}d.save('ASOCULSOR-'+r.table+'.pdf');
 }catch(e){notify(e.message,'error');}};

async function receiptPDF(row){
 const [sales,lines,paid]=await Promise.all([rest('ventas','id=eq.'+row.venta_id+'&select=cliente,fecha,estado'),rest('venta_detalles','venta_id=eq.'+row.venta_id+'&select=concepto,cantidad,precio,iva'),rest('pagos','venta_id=eq.'+row.venta_id+'&select=metodo,importe,referencia')]);
 const v=sales[0];if(!v||v.estado!=='pagada')throw Error('La venta no está confirmada.');
 const d=pdfDoc({orientation:'portrait',unit:'mm',format:'a4'});let y=30;
 const line=(s)=>{const chunks=d.splitTextToSize(String(s),175);if(y+chunks.length*5>270){d.addPage();y=20;}d.text(chunks,17,y);y+=chunks.length*5+3;};
 d.setFillColor(15,34,52);d.rect(0,0,210,22,'F');d.setFont('helvetica','bold');d.setTextColor(255,255,255);d.setFontSize(16);d.text('ASOCULSOR | RECIBO INTERNO',17,14);
 d.setTextColor(15,34,52);d.setFontSize(11);d.setFont('helvetica','normal');
 line('Número: '+row.numero);line('Fecha: '+new Date(row.fecha).toLocaleString('es-EC'));line('Cliente: '+v.cliente);line('Documento interno no autorizado por el SRI.');if(/^demo(?:\s|$)/i.test(v.cliente))throw Error('Este recibo pertenece al archivo de capacitación.');
 d.setFont('helvetica','bold');line('DETALLE');d.setFont('helvetica','normal');
 for(const x of lines)line(x.concepto+' | '+x.cantidad+' × '+currency(x.precio)+' | IVA '+x.iva+'% | '+currency(Math.round(x.cantidad*Number(x.precio)*(1+Number(x.iva)/100)*100)/100));
 d.setFont('helvetica','bold');line('Total pagado: '+currency(paid.reduce((s,x)=>s+Number(x.importe),0)));d.setFont('helvetica','normal');
 for(const x of paid)line('Pago: '+x.metodo+' | '+currency(x.importe)+(x.referencia?' | Ref: '+x.referencia:''));
 d.save('ASOCULSOR-Recibo-'+row.id.slice(0,8)+'.pdf');
}
