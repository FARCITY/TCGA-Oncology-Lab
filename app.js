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
let prior=null;
const stages=['0','I','II','III','IV','未分类'];
function summarize(rows,cut){
  check(rows.every(r=>r.project&&'age'in r&&'stage'in r)&&new Set(rows.map(r=>r.project)).size===1,'请使用单一项目，列名见样例');
  const x=rows.map(r=>({stage:stage(r.stage),age:r.age===''?null:num(r.age,0,125)}));
  const group=(label,arr)=>{
    const a=arr.filter(r=>r.age!==null).map(r=>r.age);
    return {stage:label,n:arr.length,median:med(a)??'—',younger:count(a,t=>t<cut),older:count(a,t=>t>=cut),unknown:arr.length-a.length};
  };
  const g=stages.map(s=>group(s,x.filter(r=>r.stage===s)));
  return {name:rows[0].project,g,all:group('全队列',x),unclassified:g.at(-1).n};
}
function pairs(a,b,cut){
  return a.g.map((v,i)=>{
    const w=b.g[i],pp=(w.n/b.all.n-v.n/a.all.n)*100;
    return {baseline:a.name,comparison:b.name,stage:v.stage,nA:v.n,totalA:a.all.n,pctA:percent(v.n,a.all.n),nB:w.n,totalB:b.all.n,pctB:percent(w.n,b.all.n),difference_pp:+pp.toFixed(2),age_cutoff:cut,olderA:v.older,olderB:w.older,age_missing_A:v.unknown,age_missing_B:w.unknown};
  });
}
function setup(){
  mountTopics();
  $('view').onclick=e=>run(()=>{
    if(e.target.id==='pin'){prior=data.slice();refresh();}
    if(e.target.id==='brca')loadData(parse(BRCA),'NCI GDC · TCGA-BRCA · 离线样例 · 2026-12-23');
    if(e.target.id==='clearBase'){prior=null;refresh();}
    if(e.target.id==='diff'){
      const cut=+$('age').value;
      save('stage-comparison.csv',csv(pairs(summarize(prior,cut),summarize(data,cut),cut)));
    }
  });
}
function compare(b,cut){
  let body='<div class="row"><button id="pin">固定当前队列为 A</button><button id="brca">载入 BRCA 样例</button>';
  if(!prior)return panel('双队列对照',body+'</div><p class="sub">固定当前队列，再载入另一个项目。固定的队列只保留在当前页面。</p>');
  const a=summarize(prior,cut),d=pairs(a,b,cut);
  body+='<button id="clearBase">取消对照</button><button id="diff">导出对照 CSV</button></div>'+
    '<p class="sub">A · '+esc(a.name)+'　/　B · '+esc(b.name)+'</p>'+
    table(['队列','总记录','年龄有效','年龄缺失','分期未分类','年龄中位数','≥ '+cut+' 岁'],[a,b].map((r,i)=>[(i?'B · ':'A · ')+r.name,r.all.n,r.all.n-r.all.unknown,r.all.unknown,r.unclassified,r.all.median,r.all.older]))+
    table(['主期','A 例数','A 占比','B 例数','B 占比','B − A（百分点）'],d.map(v=>[v.stage,v.nA,v.pctA,v.nB,v.pctB,v.difference_pp]))+
    '<p class="sub">分母为各队列全部记录，含分期未分类。百分点差用未舍入的比例计算。不同癌种的分期规则和入组构成可能不同，仅供数据探索。</p>';
  return panel('双队列对照',body);
}
function render(rows){
  const cut=+$('age').value,b=summarize(rows,cut),all=b.all,g=b.g.filter(r=>r.n);
  if(b.name==='TCGA-DLBC')return lymphoma(b,cut);
  return {rows:g.map(v=>({project:b.name,age_cutoff:cut,...v})),html:
    cards([['当前记录',all.n],['索引年龄中位数',all.median],['年龄缺失',all.unknown+' / '+all.n]])+
    contextNote(b.name)+compare(b,cut)+
    '<div class="pair">'+panel('病理分期 · 例',bars(g.map(v=>[v.stage,v.n])))+
    panel('索引年龄分布 · 例',bars([['< '+cut+' 岁',all.younger],['≥ '+cut+' 岁',all.older],['缺失',all.unknown]])+'<p class="sub">按病例统计。分期按主期合并，同一病例多个有效主期不一致时归为未分类。</p>')+'</div>'+
    panel(b.name+' · 分期与年龄交叉表',table(['主期','病例数','年龄中位数','< '+cut+' 岁','≥ '+cut+' 岁','年龄缺失'],[...g,all].map(r=>Object.values(r))))};
}

function topicCohort(k){return parse(TOPICS.sample[TOPICS.groups[k]]);}
function contextNote(name){
  const map={
    'TCGA-DLBC':['41804087','弥漫大 B 细胞淋巴瘤仅覆盖非霍奇金淋巴瘤的一部分。本项目不代表经典霍奇金淋巴瘤。'],
    'TCGA-CHOL':['40679256','胆管癌项目不覆盖所有胆道肿瘤。样例没有治疗和血钠字段，无法复现原文的关联分析。'],
    'TCGA-PAAD':['32527643','胰腺腺癌项目未限定为转移性、接受特定治疗或满足研究入组条件的人群。']
  };
  const item=map[name];
  return item?'<div class="study">'+item[1]+' <a href="https://pubmed.ncbi.nlm.nih.gov/'+item[0]+'/" target="_blank" rel="noopener">相关研究 ↗</a>　<a href="https://portal.gdc.cancer.gov/projects/'+name+'" target="_blank" rel="noopener">GDC 项目 ↗</a></div>':'';
}
function lymphoma(b,cut){
  const v=b.all;
  return {rows:[{project:b.name,n:v.n,age_cutoff:cut,age_median:v.median,below:v.younger,at_or_above:v.older,age_missing:v.unknown}],
    html:cards([['项目记录',v.n],['年龄有效',v.n-v.unknown],['年龄缺失',v.unknown]])+
    panel('TCGA-DLBC · 年龄分布',contextNote(b.name)+bars([['< '+cut+' 岁',v.younger],['≥ '+cut+' 岁',v.older],['缺失',v.unknown]])+
    '<p>年龄中位数　'+esc(v.median)+'</p><small>此视图不使用 AJCC 实体瘤分期，也不参与分期对照。年龄中位数排除缺失值。</small>')};
}
function mountTopics(){
  function describe(){
    const k=Number($('topic').value);
    $('topicInfo').textContent=TOPICS.groups[k]+' · 离线样例 '+topicCohort(k).length+' 条。仅作疾病背景参照，与论文患者无个体对应关系。';
  }
  describe();$('topic').onchange=describe;
  $('topicLoad').onclick=()=>run(()=>{
    const k=Number($('topic').value),name=TOPICS.groups[k];
    $('project').value=name;
    loadData(topicCohort(k),'GDC · '+name+' · 离线样例 · 2026-12-23');
  });
  $('topicFetch').onclick=()=>{
    $('project').value=TOPICS.groups[Number($('topic').value)];
    $('fetch').click();
  };
}
