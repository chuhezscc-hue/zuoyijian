/* 先做一件 V1.3: universal decision tools, no external dependencies or tracking. */
(function (global) {
  'use strict';
  const ESC = (s='') => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const txt = value => typeof value === 'string' ? value.trim() : '';
  const validNumber = val => val !== '' && val != null && Number.isFinite(Number(val)) && Number(val) >= 0;
  const number = val => Number(val);
  const freshId = () => global.crypto?.randomUUID?.() || 'lab-'+Date.now()+'-'+Math.random().toString(36).slice(2);
  const labels = {scene:'通用局面', compare:'选择利弊', matrix:'四象限', value:'性价比', learn:'向别人学习'};
  const points = [
    ['目标', x => !!txt(x.objective), '写清真正想要的结果'],
    ['证据', x => !!txt(x.facts), '写下至少一项有依据的事实'],
    ['备选', x => txt(x.options).split('\n').filter(s => s.trim()).length >= 2, '至少写两种可行的选择，包括维持现状'],
    ['代价', x => !!txt(x.risk) && (validNumber(x.money)||validNumber(x.minutes)), '同时考虑风险与金钱或时间成本（可填0）'],
    ['行动', x => !!txt(x.next), '写出一个能取得反馈的最小动作']
  ];
  const hints = {
    general:'任何事先回到目标：什么是必须解决的问题？什么只是想赢、想证明自己对？',
    position:'点位要看有效客流方向、在来客路径上的先后、可见度、停留便利、产品适配、费用和规则。所谓“鸡头凤尾”只是位置假设，必须实地验证。',
    purchase:'先设质量/安全底线，再比较总价格、使用频率、维护成本、购物时间和退换风险；不要为小额优惠花数小时。',
    project:'先找真实需求，明确一个可交付作品、投入上限及停止条件；有新点子先停车，不因此更换主项目。',
    family:'先识别共同目标和各方权益，区分必须及时处理的事情与可延后的大额决定。不能为了追求效率而跳过医疗、安全或家人的同意。',
    dispute:'先问争论的实际目标：拿回权益、达成合作、纠正事实，还是只想证明自己对？评估后续时间、关系和安全成本。'
  };
  const nav = key => `<div class="lab-links">${Object.entries(labels).map(([k,v]) => `<button type="button" data-action="lab:${k}" class="tiny ${key===k?'lab-current':''}">${v}</button>`).join('')}</div>`;
  const head = (mode,title,desc) => `<section class="card lab-shell"><div class="eyebrow">第三视角 · 通用工具箱 · V1.3</div><h2 class="lab-title">${title}</h2><p class="muted">${desc}</p>${nav(mode)}`;
  function getScene(form) {
    const d=Object.fromEntries(new FormData(form));
    return {
      title:txt(d.title).slice(0,100), type:txt(d.type), objective:txt(d.objective).slice(0,200),
      facts:txt(d.facts).slice(0,280), assumptions:txt(d.assumptions).slice(0,280),
      unknown:txt(d.unknown).slice(0,250), options:txt(d.options).slice(0,350),
      money:d.money===''?null:validNumber(d.money)?number(d.money):null,
      minutes:d.minutes===''?null:validNumber(d.minutes)?number(d.minutes):null,
      risk:txt(d.risk).slice(0,230), next:txt(d.next).slice(0,180),
      important:txt(d.important), urgent:txt(d.urgent), priorityWhy:txt(d.priorityWhy).slice(0,180),
    };
  }
  function readiness(x) {
    const p=points.map(([label,test,tip]) => ({label,ok:!!test(x),tip}));
    return {score:p.filter(y=>y.ok).length*20, parts:p, missing:p.filter(y=>!y.ok)};
  }
  function quadrant(important,urgent) {
    if(!important || !urgent) return '暂未分类';
    if(important==='yes'&&urgent==='yes') return '重要且紧急｜优先安排';
    if(important==='yes'&&urgent==='no') return '重要不紧急｜安排保护时间';
    if(important==='no'&&urgent==='yes') return '不重要但紧急｜简化、委托或限制投入';
    return '不重要不紧急｜减少或不做';
  }
  function sceneHTML() {
    return head('scene','看清当前局面','先做20秒核心判断；需要时再展开详细分析。100分只表示字段有记录，不代表选择正确。')+
      `<form id="lab-scene-form"><label>这件事是什么？*</label><input name="title" class="field" maxlength="100" required placeholder="例：要不要更换一个摊位／购买某个工具"/>
      <label>真正的目标是什么？*</label><textarea name="objective" class="field" maxlength="200" required placeholder="不是争面子。我要达成什么可观察的结果？"></textarea>
      <label>我现在有把握的事实*</label><textarea name="facts" class="field" maxlength="280" required placeholder="只写来源明确的事实；不确定的信息放下一格"></textarea>
      <label>下一步我能够执行什么？*</label><input name="next" class="field" maxlength="180" required placeholder="例如：对两种包装各试卖30份，记录成交"/>
      <details class="lab-details"><summary>展开：选择、代价、四象限与第一性原理</summary>
      <label>使用场景</label><select name="type" id="lab-scene-type" class="field">${Object.entries({general:'通用',position:'摊位点位',purchase:'购物性价比',project:'副业项目',family:'家庭大事',dispute:'人际争论'}).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
      <div class="mini-card" id="lab-context-hint">${ESC(hints.general)}</div>
      <label>别人说的／自己的猜测</label><textarea name="assumptions" class="field" maxlength="280" placeholder="例：同行在前面，所以一定更挣钱（未经验证）"></textarea>
      <label>还有什么不知道</label><textarea name="unknown" class="field" maxlength="250" placeholder="哪条信息可能明显改变选择？"></textarea>
      <label>可选方案（每行一种，含保持现状）</label><textarea name="options" class="field" maxlength="350" placeholder="方案 A：继续现在的做法\n方案 B：小范围试一试"></textarea>
      <div class="two"><div><label>预计增加金钱成本（元）</label><input name="money" type="number" min="0" max="100000000" step="0.01" class="field" placeholder="未知可不填"></div><div><label>预计占用时间（分钟）</label><input name="minutes" type="number" min="0" max="1000000" step="1" class="field" placeholder="未知可不填"></div></div>
      <label>风险底线／不可接受的后果</label><textarea name="risk" class="field" maxlength="230" placeholder="例如：不能占用孩子必要的就诊费用"></textarea>
      <div class="two"><div><label>是否真正重要？</label><select name="important" class="field"><option value="">未判断</option><option value="yes">重要</option><option value="no">不重要</option></select></div><div><label>是否确有期限？</label><select name="urgent" class="field"><option value="">未判断</option><option value="yes">紧急</option><option value="no">不紧急</option></select></div></div>
      <label>判断依据（不是因为我焦虑）</label><input name="priorityWhy" class="field" maxlength="180" placeholder="为什么影响目标？什么时候机会会真正消失？"/>
      </details><div id="lab-scene-preview" class="mini-card lab-preview" aria-live="polite"></div><button class="primary full topgap" type="submit">保存局面，接下来行动 →</button></form></section>`;
  }
  function scenePreview(form) {
    const x=getScene(form), r=readiness(x);
    const quadrantLabel=quadrant(x.important,x.urgent);
    return `<strong>信息覆盖：${r.score}/100</strong><div class="lens-track"><span style="width:${r.score}%"></span></div><p class="score-note">${r.missing.length?'下一项可补：'+ESC(r.missing[0].tip):'五项已记录。接下来仍要核实并执行，不代表决策成功。'}</p><div class="lab-tags">${r.parts.map(p=>`<span class="${p.ok?'lab-ok':'lab-missing'}">${p.ok?'✓':'○'} ${ESC(p.label)}</span>`).join('')}</div><p class="score-note">四象限：${ESC(quadrantLabel)}。紧急必须有真实期限，焦虑不等于紧急。</p>`;
  }
  const weights={fit:0.4,cost:0.25,safety:0.25,evidence:0.1};
  const compareDims=[['fit','匹配真正目标',40],['cost','总成本友好（钱＋时间）',25],['safety','风险可承受／可撤回',25],['evidence','判断依据可靠',10]];
  const selectScale=(name,label)=>`<label>${label}</label><select class="field" name="${name}"><option value="">不知道，先不打分</option>${[1,2,3,4,5].map(v=>`<option value="${v}">${v} / 5</option>`).join('')}</select>`;
  function comparisonFrom(form) {
    const d=Object.fromEntries(new FormData(form));
    const grades={};let complete=true;
    for(const op of ['a','b']) for(const k of Object.keys(weights)){
      const key=`${op}_${k}`, v=Number(d[key]);if(!d[key]||v<1||v>5){complete=false;grades[key]=null}else grades[key]=v;
    }
    const scores={};if(complete){for(const op of ['a','b'])scores[op]=Object.entries(weights).reduce((s,[k,w])=>s+grades[`${op}_${k}`]*w,0)}
    return {title:txt(d.title).slice(0,100),a:txt(d.a).slice(0,100),b:txt(d.b).slice(0,100),hardStop:txt(d.hardStop).slice(0,200),grades,complete,scores,createdAt:new Date().toISOString()};
  }
  function comparePreview(form) {
    const d=comparisonFrom(form);
    if(!d.complete)return `<strong>暂不排名</strong><p class="muted">还有主观评分未填。未知的信息不要伪装成精确分数。</p>`;
    const diff=d.scores.a-d.scores.b;
    const verdict=Math.abs(diff)<0.3?'两方案接近，优先核实关键差异':diff>0?'按你的主观标准，A 暂时更匹配':'按你的主观标准，B 暂时更匹配';
    return `<strong>A：${d.scores.a.toFixed(2)} / 5　B：${d.scores.b.toFixed(2)} / 5</strong><div class="muted">${ESC(verdict)}。这是你自己给的分数，不是软件预测的最优解。${d.hardStop?'先检查底线：'+ESC(d.hardStop):'若有安全或其他不可妥协的底线，请先填写。'}</div>`;
  }
  function compareHTML(){return head('compare','两种选择，利弊权衡','权重可解释，但不是客观真理：目标40%，总成本25%，风险可逆25%，证据10%。未知项不排名。')+
    `<form id="lab-compare-form"><label>要解决的问题*</label><input name="title" maxlength="100" required class="field" placeholder="例：选位置A还是B"/><div class="two"><div><label>方案 A*</label><input name="a" class="field" maxlength="100" required placeholder="现有位置"></div><div><label>方案 B*</label><input name="b" class="field" maxlength="100" required placeholder="新位置"></div></div><div class="lab-columns">${['a','b'].map(op=>`<div class="mini-card"><strong>方案 ${op.toUpperCase()}</strong>${compareDims.map(([key,label])=>selectScale(`${op}_${key}`,label)).join('')}</div>`).join('')}</div><label>不可突破的质量、安全或家庭底线</label><textarea name="hardStop" class="field" maxlength="200" placeholder="任何方案不达标，就不能因为总分高而选"></textarea><div id="lab-compare-preview" class="mini-card lab-preview" aria-live="polite">评分全部填写后显示比较</div><button type="submit" class="primary full topgap">保存本次比较</button></form></section>`}
  function matrixHTML(){return head('matrix','轻重缓急四象限','重要＝对目标有实际影响；紧急＝有真实期限；忙、害怕、有人催促不一定等于紧急。')+
    `<form id="lab-matrix-form"><label>要处理的任务*</label><input name="title" class="field" required maxlength="120" placeholder="例：确认明天可用的集市位置"/><div class="two"><div><label>是否重要？*</label><select class="field" name="important" required><option value="">请选择</option><option value="yes">重要</option><option value="no">不重要</option></select></div><div><label>是否紧急？*</label><select class="field" name="urgent" required><option value="">请选择</option><option value="yes">紧急</option><option value="no">不紧急</option></select></div></div><label>判断依据</label><textarea name="why" class="field" maxlength="200" placeholder="重要：影响什么目标？紧急：真正截止时间是什么？"></textarea><div id="lab-matrix-preview" class="mini-card lab-preview">请选择重要性和紧急性</div><button class="primary full topgap" type="submit">加入四象限</button></form></section>`}
  function valueCalc(form){const d=Object.fromEntries(new FormData(form)),s=d.saving,t=d.minutes,h=d.hourValue;if(!validNumber(s)||!validNumber(t)||!validNumber(h))return null;const opportunity=number(t)/60*number(h),net=number(s)-opportunity;return {saving:number(s),minutes:number(t),hourValue:number(h),opportunity,net,quality:d.quality||'',note:txt(d.note).slice(0,180)}}
  function valuePreview(form){const d=valueCalc(form);if(!d)return '<strong>填写数字后计算</strong><p class="muted">不是越便宜越合适，时间也有价值。</p>';
    return `<strong>可省 ¥${d.saving.toFixed(2)}　时间机会成本约 ¥${d.opportunity.toFixed(2)}</strong><p class="muted">差额 ¥${d.net.toFixed(2)}（仅是时间价值的主观估算）。${d.quality==='yes'?'质量／安全底线已自评满足。': '尚未确认质量／安全底线；不能仅凭金额决定。'}</p>`}
  function valueHTML(){return head('value','极致性价比，先算时间','计算只是提醒你考虑隐藏成本。大额、长期使用、医疗和安全相关购买不能机械套用“少花时间”。')+
    `<form id="lab-value-form"><label>还想继续寻找的优惠金额（元）*</label><input class="field" name="saving" type="number" min="0" step="0.01" required placeholder="例如：5"/><label>为此还要花多久（分钟）*</label><input class="field" name="minutes" type="number" min="0" step="1" required placeholder="例如：120"/><label>自己暂定的每小时时间价值（元）*</label><input class="field" name="hourValue" type="number" min="0" step="0.01" required placeholder="仅供自己比较，例如：15"/><label>质量、安全和必要功能都已经达标吗？</label><select class="field" name="quality"><option value="">尚未确认</option><option value="yes">已满足底线</option><option value="no">未满足底线</option></select><label>额外说明（可选）</label><input class="field" name="note" maxlength="180" placeholder="例：售后差异较大，暂不只看价格"/><div id="lab-value-preview" class="mini-card lab-preview" aria-live="polite">填写后计算</div><button class="primary full topgap" type="submit">保存计算，停止无效比价</button></form></section>`}
  function learnHTML(){return head('learn','把同行变成实验信息','不评判他们的人品，也不盯他们的营业额。只研究一个公开可观察的做法，尝试一个低成本改进。')+
    `<form id="lab-learn-form"><label>我亲眼看到的做法是什么？*</label><textarea class="field" name="observed" maxlength="240" required placeholder="例：有摊位把商品提前分成固定价格的小包"></textarea><label>为什么可能有效？（这是猜测）</label><textarea class="field" name="hypothesis" maxlength="240" placeholder="例：顾客不用等待称重，支付更快"></textarea><label>我能小范围测试什么？*</label><textarea class="field" name="experiment" maxlength="240" required placeholder="例：一小时试预包装，并与同时间段常规方法比较"></textarea><label>如何看效果？*</label><input class="field" name="measure" maxlength="200" required placeholder="例：问价后的成交率、每分钟处理顾客数"/><label>测试结果（可以以后再补）</label><textarea class="field" name="result" maxlength="240" placeholder="只记录自己的实际数据"></textarea><button class="primary full topgap" type="submit">记录一次学习，而不是一次比较</button></form></section>`}
  function html(mode='scene'){return ({scene:sceneHTML,compare:compareHTML,matrix:matrixHTML,value:valueHTML,learn:learnHTML})[mode]?.()||sceneHTML()}
  function refresh(root){
    const scene=root.querySelector('#lab-scene-form');if(scene){const el=root.querySelector('#lab-scene-preview');if(el)el.innerHTML=scenePreview(scene);const hint=root.querySelector('#lab-context-hint');if(hint)hint.textContent=hints[scene.elements.type.value]||hints.general}
    const compare=root.querySelector('#lab-compare-form');if(compare){const el=root.querySelector('#lab-compare-preview');if(el)el.innerHTML=comparePreview(compare)}
    const matrix=root.querySelector('#lab-matrix-form');if(matrix){const d=Object.fromEntries(new FormData(matrix)),el=root.querySelector('#lab-matrix-preview');if(el)el.textContent=quadrant(d.important,d.urgent)}
    const value=root.querySelector('#lab-value-form');if(value){const el=root.querySelector('#lab-value-preview');if(el)el.innerHTML=valuePreview(value)}
  }
  function parse(form){const id=form.getAttribute('id');let record,field;
    if(id==='lab-scene-form'){field='scenes';record=getScene(form);if(!record.title||!record.objective||!record.facts||!record.next)throw Error('请填写核心四项');record.coverage=readiness(record).score}
    else if(id==='lab-compare-form'){field='comparisons';record=comparisonFrom(form);if(!record.title||!record.a||!record.b)throw Error('请填写两个方案')}
    else if(id==='lab-matrix-form'){field='quadTasks';const d=Object.fromEntries(new FormData(form));record={title:txt(d.title).slice(0,120),important:txt(d.important),urgent:txt(d.urgent),why:txt(d.why).slice(0,200),quadrant:quadrant(d.important,d.urgent)};if(!record.title||!['yes','no'].includes(record.important)||!['yes','no'].includes(record.urgent))throw Error('填写任务及真实的重要、紧急判断')}
    else if(id==='lab-value-form'){field='valueChecks';record=valueCalc(form);if(!record)throw Error('请输入有效金额和时间')}
    else if(id==='lab-learn-form'){field='learningExperiments';const d=Object.fromEntries(new FormData(form));record={observed:txt(d.observed).slice(0,240),hypothesis:txt(d.hypothesis).slice(0,240),experiment:txt(d.experiment).slice(0,240),measure:txt(d.measure).slice(0,200),result:txt(d.result).slice(0,240)};if(!record.observed||!record.experiment||!record.measure)throw Error('补齐观察、试验和衡量指标')}
    else return null;
    record.id=freshId();record.createdAt=new Date().toISOString();return {field,record};
  }
  function historyHTML(data){const scenes=Array.isArray(data.scenes)?data.scenes:[];const labs=Array.isArray(data.learningExperiments)?data.learningExperiments:[];const tasks=Array.isArray(data.quadTasks)?data.quadTasks:[];return `<section class="card"><h3>最近的第三视角记录</h3>${scenes.slice(-2).reverse().map(x=>`<div class="line-item"><strong>${ESC(x.title)}</strong><div class="muted">${ESC(x.objective)}</div><div class="muted">下一步：${ESC(x.next)} · 信息覆盖 ${Number.isFinite(x.coverage)?x.coverage:'—'}/100</div></div>`).join('')}${tasks.slice(-2).reverse().map(x=>`<div class="line-item"><strong>${ESC(x.title)}</strong><div class="muted">${ESC(x.quadrant)}</div></div>`).join('')}${labs.slice(-2).reverse().map(x=>`<div class="line-item"><strong>观察：${ESC(x.observed)}</strong><div class="muted">最小实验：${ESC(x.experiment)}</div></div>`).join('')||(!scenes.length&&!tasks.length&&!labs.length?'<p class="muted">暂无记录。用工具帮助自己行动，不为了填表而填表。</p>':'')}</section>`}
  global.DecisionLab={html,refresh,parse,readiness,quadrant,comparisonFrom,valueCalc,historyHTML,hints};
})(window);
