const api='https://api.gdc.cancer.gov/cases';
function stage(label){
  const s=String(label||'').trim().toUpperCase().replace(/^STAGE\s*/,'');
  const m=s.match(/^(IV|III|II|I|0)[ABC]?[1-3]?$/);
  return m?m[1]:'未分类';
}
function unpack(j){
  const hits=j.data.hits;
  check(hits.length===j.data.pagination.total,'数据超过单次读取上限，未使用不完整队列');
  return hits.map(r=>{
    const values=new Set((r.diagnoses||[]).map(d=>stage(d.ajcc_pathologic_stage)).filter(v=>v!=='未分类'));
    const age=r.demographic?.age_at_index;
    return {project:r.project.project_id,stage:values.size===1?[...values][0]:'未分类',age:age??''};
  });
}
async function online(){
  const name=$('project').value;
  const filters=JSON.stringify({op:'in',content:{field:'cases.project.project_id',value:[name]}});
  const j=await getJSON(api,{filters,fields:'project.project_id,diagnoses.ajcc_pathologic_stage,demographic.age_at_index',size:3000});
  return [unpack(j),'NCI GDC · '+name+' · 公开病例资料'];
}
function render(rows){
  check(rows.every(r=>r.project&&'age'in r&&'stage'in r)&&new Set(rows.map(r=>r.project)).size===1,'请使用单一项目，列名见样例');
  const x=rows.map(r=>({stage:stage(r.stage),age:r.age===''?null:num(r.age,0,125)}));
  const cut=+ $('age').value;
  const group=(label,arr)=>{
    const a=arr.filter(r=>r.age!==null).map(r=>r.age);
    return {stage:label,n:arr.length,median:med(a)??'—',younger:count(a,t=>t<cut),older:count(a,t=>t>=cut),unknown:arr.length-a.length};
  };
  const g=['0','I','II','III','IV','未分类'].map(s=>group(s,x.filter(r=>r.stage===s))).filter(v=>v.n);
  const all=group('全队列',x);
  return {rows:g.map(v=>({project:rows[0].project,age_cutoff:cut,...v})),html:
    cards([['项目记录',x.length],['索引年龄中位数',all.median],['分期未分类',count(x,r=>r.stage==='未分类')]])+
    '<div class="pair">'+panel('病理分期 · 例',bars(g.map(v=>[v.stage,v.n])))+
    panel('索引年龄分布 · 例',bars([['< '+cut+' 岁',all.younger],['≥ '+cut+' 岁',all.older],['缺失',all.unknown]])+'<p class="sub">按病例统计。分期按主期合并，同一病例多个有效主期不一致时归为未分类。</p>')+'</div>'+
    panel(rows[0].project+' · 分期与年龄交叉表',table(['主期','病例数','年龄中位数','< '+cut+' 岁','≥ '+cut+' 岁','年龄缺失'],[...g,all].map(r=>Object.values(r))))};
}

