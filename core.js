'use strict';
const $ = id => document.getElementById(id);
function check(ok, msg){ if(!ok) throw Error(msg); }
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function parse(s){
  const rows=[]; let row=[], cell='', quoted=false, closed=false;
  s=s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  check(!s.includes('\uFFFD'),'请使用 UTF-8 编码的 CSV');
  for(let i=0;i<=s.length;i++){
    const c=s[i]??'\n';
    if(quoted){
      if(c!=='"') cell+=c;
      else if(s[i+1]==='"'){cell+='"'; i++;}
      else{quoted=false;closed=true;}
    } else if(c===','||c==='\n'){
      row.push(cell.trim()); cell='';closed=false;
      if(c==='\n'){if(row.length>1||row[0]) rows.push(row);row=[];}
    } else if(c==='"'&&!cell&&!closed) quoted=true;
    else{check(!closed&&c!=='"','引号位置错误');cell+=c;}
  }
  check(!quoted&&rows.length>1,'需要表头和至少一条完整数据');
  const h=rows.shift();
  check(h.every(Boolean)&&new Set(h).size===h.length,'列名不能为空或重复');
  check(rows.length<=20000&&h.length<=100,'最多 20,000 行和 100 列');
  return rows.map((r,i)=>{
    check(r.length===h.length,'第 '+(i+2)+' 条记录列数不符');
    return Object.fromEntries(h.map((k,j)=>[k,r[j]]));
  });
}
function csv(rows){
  check(rows.length,'没有可导出的记录');
  const h=Object.keys(rows[0]);
  const quote=x=>{
    let s=String(x??'');
    if(/^\s*[=+@-]/.test(s)&&!Number.isFinite(Number(s))) s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  return [h,...rows.map(r=>h.map(k=>r[k]))].map(r=>r.map(quote).join(',')).join('\r\n');
}
function save(name,content){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF',content],{type:'text/plain;charset=UTF-8'}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function unique(rows,key){
  const seen=new Set();
  rows.forEach((r,i)=>{
    check(r[key]&&!seen.has(r[key]),'第 '+(i+2)+' 条记录的 '+key+' 缺失或重复');
    seen.add(r[key]);
  });
}
function num(x,lo=0,hi=Infinity){
  check(x!=null&&String(x).trim()!==''&&Number.isFinite(+x)&&+x>=lo&&+x<=hi,'数值缺失或不在允许范围内，请检查模板');
  return +x;
}
const percent=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—';
function med(a){
  const b=[...a].sort((x,y)=>x-y),n=b.length;
  return n?(b[(n-1)>>1]+b[n>>1])/2:null;
}
const count=(a,f)=>a.filter(f).length;
function cards(items){return '<section class="cards">'+items.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</section>';}
function panel(title,body){return '<section class="panel"><h2>'+esc(title)+'</h2>'+body+'</section>';}
function table(headers,rows){
  return '<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
  rows.slice(0,300).map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
  (rows.length>300?'<small>仅预览前 300 行，导出包含全部结果。</small>':'');
}
function bars(entries){
  const max=Math.max(1,...entries.map(x=>x[1]));
  return entries.map(([label,v])=>'<div class="bar"><span>'+esc(label)+'</span><div class="track"><i style="width:'+100*v/max+'%"></i></div><b>'+esc(v)+'</b></div>').join('');
}
function options(a){return a.map(x=>'<option>'+esc(x)+'</option>').join('');}
function setStatus(s,bad=false){$('status').textContent=s;$('status').className=bad?'bad':'';}
async function getJSON(base,params){
  const res=await fetch(base+'?'+new URLSearchParams(params),{signal:AbortSignal.timeout(18000)});
  check(res.ok,'数据源返回 HTTP '+res.status);
  return res.json();
}
let data=[],result=[],origin='',requestId=0;
function refresh(){
  try{
    const view=render(data);
    $('view').innerHTML=view.html;result=view.rows;
    $('export').disabled=!result.length;
    setStatus(origin+'   ·   输入 '+data.length+' 条   /   可导出 '+result.length+' 条');
  }catch(e){$('view').textContent='';result=[];$('export').disabled=true;setStatus(e.message,true);}
}
function loadData(rows,label){
  check(rows.length,'检索结果为空，保留上次数据');
  // Validate before replacing a usable view, including app-specific fields.
  render(rows);
  requestId++;
  data=rows;origin=label;refresh();
}
async function run(action){
  try{await action();}catch(e){setStatus(e.message+'。'+(result.length?'当前仍显示 '+origin+' 的结果。':'请检查输入或恢复样例。'),true);}
}
function init(){
  $('sample').onclick=()=>loadData(parse(SAMPLE),SOURCE);
  $('template').onclick=()=>save(NAME+'-example.csv',SAMPLE);
  $('export').onclick=()=>run(()=>save(NAME+'-result.csv',csv(result)));
  $('file').onchange=e=>run(async()=>{
    const f=e.target.files[0];if(!f)return;e.target.value='';
    check(f.size<=5000000,'文件不能超过 5 MB');
    const id=++requestId, text=await f.text();
    if(id===requestId)loadData(parse(text),'本地 CSV · '+f.name);
  });
  $('filters').onchange=refresh;
  if($('fetch')) $('fetch').onclick=()=>run(async()=>{
    $('fetch').disabled=true;setStatus('正在读取公开数据…');
    const id=++requestId;
    try{const [rows,label]=await online();if(id===requestId)loadData(rows,label);}
    catch(e){if(id===requestId)throw e;}
    finally{$('fetch').disabled=false;}
  });
  if(typeof setup==='function')setup();
  $('sample').click();
}
if(typeof document!=='undefined')init();
