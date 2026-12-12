/* MIT · 理工阿白菌 / TechABJ. Private, native-selected data; never an upload. */
(function(root){'use strict';
 function layout(width,height,canvasWidth=640,canvasHeight=420){if(![width,height,canvasWidth,canvasHeight].every(n=>Number.isFinite(n)&&n>0))throw Error('IMAGE_LAYOUT_DIMENSIONS');const scale=Math.min(canvasWidth/width,canvasHeight/height);return{scale,x:(canvasWidth-width*scale)/2,y:(canvasHeight-height*scale)/2,width:width*scale,height:height*scale};}
 if(typeof module==='object')module.exports={layout};if(!root.document)return;
 const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const api=(method,...args)=>root.studioForge?.dataset?root.studioForge.dataset(method,...args):root.studioDesk?.forge('dataset',method,...args);
 const available=()=>!!(root.studioForge?.dataset||root.studioDesk?.forge);
 const english=()=>root.ForgeI18n?root.ForgeI18n.language==='en':root.DeskApp?.getProject()?.settings?.language==='en';
 const t=(zh,en)=>english()?en:zh;
 const S={picked:null,task:'detect',job:null,result:null,selected:-1,message:'',busy:false,image:null};let timer;
 const codes={'box-bounds':['框超出图像或宽高为零','Box outside image or zero size'],'normalized-range':['坐标不在 0～1 内','Coordinates outside 0–1'],'class-id':['类别必须是十进制整数','Class must be a decimal integer'],'class-range':['类别编号超出类别表','Class outside the class list'],'column-count':['列数与所选任务不匹配','Column count does not match this task'],'polygon-area':['多边形退化为一条线','Polygon has zero area'],'cross-split-identical-image':['相同图片进入不同集合','Identical image in different splits'],'identical-image':['相同内容的图片','Identical image content'],'label-missing':['图片没有对应标签','Image has no matching label'],'label-without-image':['标签没有对应图片','Label has no matching image'],'class-upper-bound-not-checked':['缺少 classes.txt，未检查类别上界','No classes.txt; class upper bound unchecked'],'link-skipped':['已跳过链接','Link skipped'],'image-header-unrecognized':['未识别图像头，不能确认尺寸','Image header/size unrecognized'],'image-hash-budget-skipped':['超出查重预算，未计算此图哈希','Image hash omitted by resource budget'],'no-supported-images':['images/ 内没有 PNG/JPEG 图片','No PNG/JPEG images under images/']};
 function issueName(code){const pair=codes[code];return pair?t(...pair):code;}
// Original single-class fixture. Only synthetic geometry is used here.
const targets=[[75,84,82,82],[244,106,82,82],[411,58,82,82]];
function scene(mode=0){
 return {mode,score:50,threshold:50,boxes:[[mode===1?75:94,84,82,82,96],[246,109,82,82,85],[412,64,82,82,mode===1?91:44],[mode===2?87:328,mode===2?82:36,82,82,mode===1?24:63]]};
}
let demo=scene();
function overlap(a,b){
 const width=Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]));
 const height=Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));
 return width*height/(a[2]*a[3]+b[2]*b[3]-width*height);
}
function evaluate(){
 const used=new Set(),results=[];
 for(const [i,b] of Array.from(demo.boxes.entries()).sort((a,b)=>b[1][4]-a[1][4])){
  const scores=targets.map(x=>overlap(x,b)),best=Math.max(...scores);
  const index=scores.reduce((prev,v,j)=>!used.has(j)&&v>=(demo.threshold/100)&&(prev<0||v>scores[prev])?j:prev,-1);
  const status=b[4]<demo.score?'skip':index>=0?'hit':best>=demo.threshold/100?'duplicate':'miss';
  if(status==='hit')used.add(index);
  results[i]={status,iou:index>=0?scores[index]:best};
 }
 const tp=used.size,fp=results.filter(x=>['duplicate','miss'].includes(x.status)).length;
 return {tp,fp,fn:targets.length-tp,results,used};
}
function diagram(){
 const {tp,fp,fn,results,used}=evaluate();
 const labels={hit:t('匹配','Hit'),skip:t('已过滤','Filtered'),duplicate:t('重复','Duplicate'),miss:t('误检','False positive')};
 const colors={hit:'#6ff6c2',skip:'#93a9ba',duplicate:'#ffbe62',miss:'#ff927d'};
 const metrics=[[t('查准率','Precision'),tp+fp?Math.round(tp/(tp+fp)*100)+'%':'—'],[t('召回率','Recall'),Math.round(tp/3*100)+'%'],[t('误检','FP'),fp],[t('漏检','FN'),fn]];
 return `<div class="det-stats">${metrics.map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')}</div>
 <svg role="img" aria-label="${t('三件样品与四个预测框','Three parts and four predictions')}" viewBox="0 0 560 246">
 <defs><pattern id="det-belt" patternUnits="userSpaceOnUse" width="28" height="28"><path d="M0 0V28" stroke="#ffffff15" stroke-width="3"/></pattern></defs>
 <rect width="560" height="246" fill="#112733" rx="16"/><rect y="26" width="560" height="194" fill="url(#det-belt)"/>
 <path d="M0 26H560M0 220H560" stroke="#9ab3be" stroke-width="4"/>
 ${targets.map(([x,y],i)=>`<g transform="translate(${x} ${y})"><circle cx="41" cy="45" r="38" fill="#0a1723"/><circle cx="41" cy="41" r="32" stroke="#a9bac4" stroke-width="14" fill="#445970"/><circle cx="41" cy="41" r="18" stroke="#dae5eb" stroke-width="6" fill="#192f3f"/><rect width="82" height="82" stroke="white" stroke-width="2" stroke-dasharray="4 4" fill="none"/><text x="41" y="47" text-anchor="middle" font-size="16" fill="white">${used.has(i)?i+1:'FN'}</text></g>`).join('')}
 ${demo.boxes.map(([x,y,w,h,c],i)=>`<g transform="translate(${x} ${y})" opacity="${results[i].status==='skip'?.34:1}" data-pred="${i}"><rect width="${w}" height="${h}" rx="3" fill="${colors[results[i].status]}" fill-opacity=".09" stroke="${colors[results[i].status]}" stroke-width="3"/><text x="2" y="-7" font-size="14" fill="${colors[results[i].status]}">${'ABCD'[i]} · ${c}%</text></g>`).join('')}</svg>
 <div class="det-results">${results.map((r,i)=>`<span>${'ABCD'[i]} · ${labels[r.status]} · IoU ${r.iou.toFixed(2)}</span>`).join('')}</div>
 <p>${t('已匹配','Matched')} ${tp}/3 · ${t('查准率 = 匹配数 ÷ 保留框数，召回率 = 匹配数 ÷ 真实目标数。','Precision = hits / retained boxes. Recall = hits / actual objects.')}</p>`;
}
function bench(){
 const slider=(key,label,value,min,max)=>`<label>${label}<output>${value}</output><input data-det="${key}" type="range" min="${min}" max="${max}" value="${value}"></label>`;
 return `<section class="det-lab"><div class="det-title"><div><small>01 / VISION LAB</small><h2>${t('传送带上的三个零件','Three parts on a conveyor')}</h2></div><div>${[t('复位','Reset'),t('低误检','Clean'),t('重复框','Duplicate')].map((x,i)=>`<button data-scene="${i}">${x}</button>`).join('')}</div></div>
 <div class="det-grid"><div data-belt>${diagram()}</div><div class="det-side">
 <p>${t('白虚线是真值。拖动彩色预测框，或用滑块移动 A。按置信度从高到低，每件零件只能匹配一次。','Dashed white = truth. Drag a prediction or move A with sliders. Highest confidence matches first. Each part counts once.')}</p>
 ${slider('score',t('置信度下限 %','Min confidence %'),demo.score,0,100)}${slider('threshold',t('重叠率 IoU 下限 %','Min IoU %'),demo.threshold,5,100)}
 ${slider('x','A · X',demo.boxes[0][0],0,478)}${slider('y','A · Y',demo.boxes[0][1],22,164)}
 <p>${t('试一试：把置信度下限调到 40，移动 D 到空白处，再选「重复框」。为什么两个框套住同一件零件，仍有一次误检？','Try 40% confidence. Move D into open space, then select Duplicate. Why does a second box on one part cost a false positive?')}</p>
 <small>${t('单类别合成练习 · IoU = 交集面积 ÷ 并集面积。独立于你的文件和真实模型。','Synthetic single-class exercise · IoU = intersection / union. Independent of files and trained models.')}</small>
 </div></div></section>`;
}
function refresh(lab){
 lab.querySelector('[data-belt]').innerHTML=diagram();
 for(const r of lab.querySelectorAll('[data-det]')){
  const k=r.dataset.det;
  r.value=demo[k]??demo.boxes[0][k==='x'?0:1];
  r.previousElementSibling.textContent=r.value;
 }
}
document.addEventListener('input',e=>{
 const lab=e.target.closest('.det-lab'),key=e.target.dataset.det;if(!lab||!key)return;
 if(key==='x'||key==='y')demo.boxes[0][key==='x'?0:1]=+e.target.value;else demo[key]=+e.target.value;
 refresh(lab);
});
document.addEventListener('click',e=>{
 const b=e.target.closest('.det-lab [data-scene]');if(!b)return;
 demo=scene(+b.dataset.scene);refresh(b.closest('.det-lab'));
});
document.addEventListener('pointerdown',e=>{
 const g=e.target.closest('.det-lab [data-pred]');if(!g)return;
 const lab=g.closest('.det-lab'),belt=lab.querySelector('[data-belt]'),r=g.ownerSVGElement.getBoundingClientRect();
 const box=demo.boxes[+g.dataset.pred],x=box[0],y=box[1];
 belt.setPointerCapture(e.pointerId);
 belt.onpointermove=m=>{
  if(m.pointerId!==e.pointerId)return;
  box[0]=Math.max(0,Math.min(478,Math.round(x+(m.clientX-e.clientX)*560/r.width)));
  box[1]=Math.max(22,Math.min(164,Math.round(y+(m.clientY-e.clientY)*246/r.height)));
  refresh(lab);
 };
 belt.onlostpointercapture=()=>{belt.onpointermove=null;};
});

 function html(){const r=S.result,disabled=!available()||S.busy||S.job?.status==='running';return`<section id="forge-dataset" class="dataset-tool"><span class="eyebrow">VISION / DATASET REVIEW</span><h1>${t('先看清数据，再开始训练。','Inspect the data before training.')}</h1><p class="lead">${t('从原始图片、类别与标签，到可复查的问题清单。所有检查留在本机，不训练模型、不上传图片。','From images, classes and labels to an inspectable issue list. All checks stay local; no model training or image upload.')}</p>${bench()}<ol class="dataset-steps"><li>${t('选择目录','Choose folder')}</li><li>${t('核对任务','Select task')}</li><li>${t('检查与对照','Inspect and compare')}</li><li>${t('导出记录','Export review')}</li></ol><div class="panel"><div class="actions"><button data-dataset-action="select" ${disabled?'disabled':''}>${t('选择数据集目录','Choose dataset folder')}</button><label>${t('标签任务','Label task')} <select data-dataset-task ${disabled?'disabled':''}><option value="detect" ${S.task==='detect'?'selected':''}>${t('目标检测 · 5 列','Detection · 5 columns')}</option><option value="segment" ${S.task==='segment'?'selected':''}>${t('实例分割 · 多边形','Segmentation · polygons')}</option></select></label><button data-dataset-action="example" ${disabled?'disabled':''}>${t("创建内置练习数据集","Create a practice dataset")}</button><button class="primary" data-dataset-action="start" ${!S.picked||disabled?'disabled':''}>${t('开始检查','Run review')}</button>${S.job?.status==='running'?`<button data-dataset-action="cancel">${t('停止检查','Stop review')}</button>`:''}${r?`<button data-dataset-action="export">${t('导出 JSON 报告','Export JSON report')}</button>`:''}</div><p class="dataset-path" data-preserve-text>${E(S.picked?.path||t('仅在你选择后读取目录。','A folder is read only after you select it.'))}</p><p class="muted">${t('目录约定：images/train、images/val 与 labels/train、labels/val 一一对应；classes.txt 每行一个类别，从 0 编号。空标签表示背景图；缺少标签会单独指出。','Expected layout: matching images/train, images/val and labels/train, labels/val; one class per line in classes.txt, indexed from 0. Empty labels represent background; missing labels are reported separately.')}</p><p id="dataset-progress" role="status">${E(S.message||'')}</p></div>${r?`<div class="dataset-metrics">${[[t('图片','Images'),r.stats.images],[t('有效标注行','Valid rows'),r.stats.validRows],[t('无效标注行','Invalid rows'),r.stats.invalidRows],[t('跨集合重复','Cross-split duplicates'),r.stats.crossSplitDuplicates]].map(([label,value])=>`<article class="metric"><span>${label}</span><strong>${value}</strong></article>`).join('')}</div><div class="notice ${r.ok?'':'warning'}">${r.ok?t('已通过本次文件、数值与元数据检查。仍需人工核对标注含义与真实图像。','This file, numeric and metadata review passed. Human review of annotation meaning and image content is still required.'):t('发现需复查的项目；请结合下方记录修正后重新检查。','Items need review; use the records below, fix the data and run again.')} ${r.partial?t('检查达到资源预算，结果只覆盖已处理部分。','A resource budget was reached; results cover only the processed portion.'):''}</div><div class="dataset-grid"><section class="panel"><h2>${t('逐张对照','Image-by-image review')}</h2><div class="dataset-file-list">${r.items.map((item,i)=>`<button class="dataset-file ${S.selected===i?'selected':''}" data-dataset-image="${i}"><span data-preserve-text>${E(item.file)}</span><small>${item.dimensions?item.dimensions.width+' × '+item.dimensions.height:t('尺寸未确认','Size unknown')} · ${item.records.length} ${t('条预览标注','preview annotations')} ${item.invalidRows?'· ⚠ '+item.invalidRows:''}</small></button>`).join('')||`<p>${t('没有可预览的图片。','No images available for preview.')}</p>`}</div></section><section class="panel dataset-preview"><h2>${t('图像与标注叠加','Image and annotation overlay')}</h2><canvas id="dataset-canvas" width="640" height="420" aria-label="${t('数据集图像与标注预览','Dataset image and label preview')}"></canvas><p class="muted">${t('坐标按原图归一化后叠加；不会改动原始图片或标签。每图最多显示 200 条有效标注。','Coordinates are overlaid in the original normalized image frame. Source files stay unchanged. At most 200 valid annotations are shown per image.')}</p></section></div><section class="panel"><h2>${t('问题与复查依据','Issues and evidence')}</h2><div class="table-wrap"><table><thead><tr><th>${t('文件','File')}</th><th>${t('发现','Finding')}</th><th>${t('位置或对照','Line or comparison')}</th></tr></thead><tbody>${r.issues.map(x=>`<tr><td data-preserve-text>${E(x.file)}</td><td>${E(issueName(x.code))}</td><td data-preserve-text>${E(x.line?'#'+x.line:x.other||'—')}</td></tr>`).join('')||`<tr><td colspan="3">${t('本次检查未发现上述类型的问题。','No issues of the checked types were found.')}</td></tr>`}</tbody></table></div>${r.omittedIssues?`<p>${t('另有未展开记录：','Additional unexpanded issues: ')}${r.omittedIssues}</p>`:''}</section>`:''}<details class="panel"><summary>${t('为什么这一步会影响最终成品？','Why does this affect the final artifact?')}</summary><p>${t('框坐标通常是中心 x、中心 y、宽、高，全部归一化到 0～1；分割标签则是一串边界点。类别 0 对应类别表第一行。图片重复进入训练集与验证集会让评估偏乐观，不能把高分当成可靠识别。','Detection rows usually store center x/y and width/height normalized to 0–1; segmentation rows store boundary points. Class 0 is the first class-list entry. Identical images in training and validation can make evaluation optimistic; a high score alone does not establish reliable recognition.')}</p><p>${t('本工具只检查格式、范围、配对、有限图像头与有预算的哈希查重。报告可能含你的文件名和类别名，分享前仍要检查；它不会自动进入公开网站。','This tool checks format, ranges, pairing, bounded image headers and budgeted hash duplicates. Reports may contain file/class names; review them before sharing. They are never added automatically to a public site.')}</p></details></section>`;}
 function paint(){const canvas=document.getElementById('dataset-canvas');if(!canvas)return;const c=canvas.getContext('2d');if(!c)return;c.clearRect(0,0,640,420);c.fillStyle='#e8eeea';c.fillRect(0,0,640,420);if(!S.image){c.fillStyle='#466963';c.font='16px sans-serif';c.fillText(t('选择左侧图片查看叠加。','Select an image to inspect its overlay.'),24,42);return;}const item=S.result?.items[S.selected];if(!item)return;const box=layout(S.image.naturalWidth,S.image.naturalHeight);c.drawImage(S.image,box.x,box.y,box.width,box.height);const colors=['#ffb347','#45e2bc','#6fb0ff','#f38bb4','#c4a5ff','#ffef8d'];c.lineWidth=2;c.font='13px sans-serif';for(const record of item.records){c.strokeStyle=colors[record.category%colors.length];c.fillStyle=c.strokeStyle;const v=record.values;if(S.task==='detect'){const [x,y,w,h]=v,left=box.x+(x-w/2)*box.width,top=box.y+(y-h/2)*box.height;c.strokeRect(left,top,w*box.width,h*box.height);c.fillText(String(record.category),left+3,Math.max(13,top-3));}else{c.beginPath();for(let i=0;i<v.length;i+=2){const x=box.x+v[i]*box.width,y=box.y+v[i+1]*box.height;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.stroke();}}}
 function render(){const host=document.getElementById('forge-dataset');if(host){host.outerHTML=html();paint();}}
 async function poll(){clearTimeout(timer);if(!S.job)return;try{S.job=await api('status',S.job.id);if(S.job.status==='running'){const p=document.getElementById('dataset-progress');if(p)p.textContent=t('已检查文件：','Files inspected: ')+S.job.processed;timer=setTimeout(poll,350);return;}S.result=S.job.result;S.message=S.job.status==='complete'?t('检查完成。','Review complete.'):S.job.status==='cancelled'?t('已停止；原始文件保持不变。','Stopped; original files remain unchanged.'):t('检查未完成：','Review incomplete: ')+S.job.error;render();}catch{S.message=t('无法读取检查状态，请重新开始。','Cannot read review status. Start again.');render();}}
 document.addEventListener('change',e=>{if(e.target.matches('[data-dataset-task]')){S.task=e.target.value;S.result=null;S.job=null;S.image=null;S.selected=-1;S.message=t('任务已切换，请重新检查。','Task changed. Run a new review.');render();}});
 document.addEventListener('click',async e=>{const b=e.target.closest('[data-dataset-action],[data-dataset-image]');if(!b||S.busy)return;S.busy=true;try{if(b.dataset.datasetImage!==undefined){const index=Number(b.dataset.datasetImage),item=S.result?.items[index];if(!item)throw Error('IMAGE');const result=await api('image',S.job.id,item.file),img=new Image();await new Promise((ok,bad)=>{img.onload=ok;img.onerror=bad;img.src=result.dataUrl;});S.selected=index;S.image=img;}
  const action=b.dataset.datasetAction;if(action==="example"){const picked=await api("example");if(picked){S.picked=picked;S.job=null;S.result=null;S.image=null;S.selected=-1;S.task="detect";S.message=t("练习目录已创建，包含故意设置的问题。点击开始检查，再按 README 逐项修正。","Practice folder created with intentional issues. Run a review, then work through its README.");}}if(action==='select'){const picked=await api('select');if(picked){S.picked=picked;S.job=null;S.result=null;S.image=null;S.selected=-1;S.message='';}}if(action==='start'){S.result=null;S.image=null;S.selected=-1;S.job={...await api('start',{directoryId:S.picked.directoryId,task:S.task}),status:'running'};S.message=t('正在检查；可以随时停止。','Reviewing; you can stop at any time.');void poll();}if(action==='cancel')await api('cancel',S.job.id);if(action==='export'){const result=await api('exportReport',S.job.id);if(result?.saved)S.message=t('报告已保存在你选择的位置。','Report saved to your selected location.');}}
 catch(err){const code=String(err?.message||'').match(/DATASET_[A-Z_]+/)?.[0];S.message=code==='DATASET_PREVIEW_PIXEL_LIMIT'?t('图片尺寸未知或超过预览上限；统计结果仍可保留。','Image size is unknown or exceeds the preview limit; review results are retained.'):t('操作未完成，请检查所选目录与文件后重试。','Operation incomplete. Check the selected directory/files and try again.');}finally{S.busy=false;render();}});
 root.ForgeDataset={html,mount:paint,currentReport:()=>S.result?JSON.parse(JSON.stringify(S.result)):null,layout};
})(typeof window==='undefined'?globalThis:window);
