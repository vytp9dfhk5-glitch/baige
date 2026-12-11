/* V1.1 interactive prototype. Identity, sharing and generation use demonstration data. */
const v11Screen = document.querySelector('.phone-screen');
const v11Employees = [
  { id: 'BG001', name: '余雪薇', department: '产品项目中心' },
  { id: 'BG002', name: '林舟', department: '产品项目中心' },
  { id: 'BG003', name: '纪然', department: '技术部' },
  { id: 'BG004', name: '林舟', department: '技术部' },
  { id: 'BG005', name: '罗清', department: '运营部' },
  { id: 'BG006', name: '许念', department: '产品项目中心' },
  { id: 'BG007', name: '唐易', department: '产品项目中心' },
  { id: 'BG008', name: '沈砚', department: '技术部' },
  { id: 'BG009', name: '顾遥', department: '运营部' },
  { id: 'BG010', name: '程砚', department: '技术部' },
  { id: 'BG011', name: '孟澜', department: '产品项目中心' },
  { id: 'BG012', name: '秦露', department: '运营部' },
];
const v11OwnerRecency = new Map();
let v11OwnerSequence = 0;
let v11Record = null;
let v11Recorder = null;
let v11Stream = null;
let v11Timer = null;
let v11Seconds = 0;
let v11Chunks = [];
let v11Audio = null;
let v11AudioReady = Promise.resolve();
let v11CurrentItem = null;
let v11Selection = { share: [], cc: [] };
let v11PersonTarget = 'share';
const v11BasePanels = Object.fromEntries([...templatePanels].map(p => [p.dataset.templatePanel, p.innerHTML]));

// The existing history entries are demonstration records; ownership is explicit per record.
historyItems.forEach((item, index) => {
  item.dataset.relationship = item.dataset.meta.startsWith('余雪薇 ') ? 'own' : (index % 2 ? 'cc' : 'shared');
});
if (historyItems[0]) {
  historyItems[0].dataset.relationship = 'own';
  historyItems[0].dataset.meta = historyItems[0].dataset.meta.replace(/^\S+/, '余雪薇');
  historyItems[0].querySelector('.history-main small').textContent = historyItems[0].dataset.meta;
}
function v11UpdateHistoryBadge(item) {
  const relationship = item.dataset.relationship || 'own';
  let badge = item.querySelector('.v11-history-relationship');
  if (!badge) {
    badge = document.createElement('span');
    badge.className = 'v11-history-relationship';
    item.querySelector('.history-main').append(badge);
  }
  badge.dataset.relationship = relationship;
  badge.textContent = { own: '我创建的', shared: '分享给我', cc: '抄送给我' }[relationship] || '我创建的';
}
function v11ApplyMeetingAccess(item) {
  const editable = !item || !item.dataset.relationship || item.dataset.relationship === 'own';
  detailTitleButton.disabled = !editable;
  detailTitleButton.setAttribute('aria-label', editable ? '修改会议标题' : '会议标题');
  detailMoreButton.hidden = !editable;
  document.querySelectorAll('.summary-template .v11-task-table button').forEach(button => { button.disabled = !editable; });
}
historyItems.forEach(v11UpdateHistoryBadge);

function v11Dialog(title, content, footer = '') {
  const layer = document.createElement('section');
  layer.className = 'v11-overlay';
  layer.innerHTML = `<div class="v11-scrim"></div><div class="v11-sheet panel" role="dialog" aria-modal="true" aria-label="${title}"><div class="modal-handle"></div><div class="v11-sheet-head"><h3>${title}</h3><button class="v11-close" type="button" aria-label="关闭">×</button></div><div class="v11-sheet-body">${content}</div>${footer}</div>`;
  const close = () => layer.remove();
  layer.querySelector('.v11-scrim').addEventListener('click', close);
  layer.querySelector('.v11-close').addEventListener('click', close);
  v11Screen.append(layer);
  return { layer, close };
}
function v11Escape(s) { const el = document.createElement('span'); el.textContent = String(s); return el.innerHTML; }
function v11Toast(message) { showExportToast(message); hideExportToastLater(); }
function v11Time(s) { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60; return [h,m,sec].map(n => String(n).padStart(2,'0')).join(':'); }
async function startMobileRecording() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    v11Dialog('无法开始录音', '<p>当前环境不支持手机麦克风录音，请在支持录音的浏览器或应用中重试。</p>'); return;
  }
  try {
    v11Stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    v11Chunks = []; v11Seconds = 0; v11Audio = null;
    v11Recorder = new MediaRecorder(v11Stream);
    v11Recorder.addEventListener('dataavailable', e => { if (e.data.size) v11Chunks.push(e.data); });
    v11AudioReady = new Promise(resolve => v11Recorder.addEventListener('stop', () => {
      v11Audio = new Blob(v11Chunks, { type: v11Recorder.mimeType });
      v11Stream?.getTracks().forEach(track => track.stop()); resolve(v11Audio);
    }, { once:true }));
    v11Recorder.start(); beginRecording(); timerValue.textContent = v11Time(0);
    v11Timer = setInterval(() => { if (!recorderCard.classList.contains('is-paused')) timerValue.textContent = v11Time(++v11Seconds); }, 1000);
  } catch (e) {
    v11Stream?.getTracks().forEach(track => track.stop());
    v11Dialog('无法使用麦克风', '<p>请在手机或浏览器设置中允许麦克风权限后，再返回重试。</p>');
  }
}
function toggleMobileRecording(paused) {
  if (v11Recorder?.state === 'recording' && paused) v11Recorder.pause();
  else if (v11Recorder?.state === 'paused' && !paused) v11Recorder.resume();
}
function finishMobileRecording() {
  clearInterval(v11Timer); if (v11Recorder && v11Recorder.state !== 'inactive') v11Recorder.stop();
  recorderCard.classList.remove('is-recording','is-paused'); voiceStage.classList.add('voice-stage--idle');
  recordingActions.classList.add('recorder-actions--hidden'); startRecording.classList.remove('record-orb--compact'); pauseRecording.textContent = '暂停';
}
function createRecordedMeeting(template) {
  const title = '新会议录音';
  const meta = `余雪薇 刚刚 · ${templateLabel(template)} · ${v11Time(v11Seconds)}`;
  const item = historyItems[0].cloneNode(true);
  item.dataset.title = title; item.dataset.meta = meta; delete item.dataset.folderId;
  item.dataset.relationship = 'own';
  v11UpdateHistoryBadge(item);
  item.querySelector('.history-main strong').textContent = title; item.querySelector('.history-main small').textContent = meta;
  item.v11 = { templates:{}, generated:[], tasks:[], sharing:{share:[],cc:[]}, audioReady:v11AudioReady, recorded: true };
  v11AudioReady.then(blob => { item.v11.audioBlob = blob; });
  historyItems.unshift(item); bindHistoryItem(item); renderFolders(); renderHistoryList();
  openDetail({ title, meta, from:'history', template, historyItem:item });
  selectTemplate(template, { forceGeneration:true });
}
function v11Data(item = activeHistoryItem) {
  if (!item) return null;
  if (!item.v11) item.v11 = { templates:{}, generated:[], tasks:[], sharing:{share:[],cc:[]}, recorded:false };
  return item.v11;
}
function saveMeetingTemplate() {
  const data = v11Data(v11CurrentItem); const panel = getActiveSummaryTemplate();
  if (data && panel) { data.templates[currentSummaryTemplate] = panel.innerHTML; if (!data.generated.includes(currentSummaryTemplate)) data.generated.push(currentSummaryTemplate); }
}
function restoreMeetingTemplates(item) {
  if (v11CurrentItem) saveMeetingTemplate();
  v11CurrentItem = item;
  const data = v11Data(item);
  templatePanels.forEach(panel => { panel.innerHTML = data?.templates[panel.dataset.templatePanel] || v11BasePanels[panel.dataset.templatePanel]; });
  if (data && !data.recorded && !data.generated.length) data.generated.push(item.dataset.meta.includes('头脑风暴') ? 'brainstorm' : item.dataset.meta.includes('图文纪要') ? 'visual' : 'standard');
  v11RestorePoster();
  setTimeout(v11RenderTasks, 0);
}
function v11RestorePoster() {
  document.querySelector('#open-poster-preview')?.addEventListener('click', () => openModal(posterModal, 'poster-modal--open'));
  document.querySelector('.poster-tool--edit')?.addEventListener('click', v11RegenerateImage);
}
function prepareTemplateSwitch(template, options) {
  const data = v11Data(v11CurrentItem);
  if (!data) return options;
  if (template !== currentSummaryTemplate && !options.skipLoading) saveMeetingTemplate();
  if (!options.skipLoading && data.generated.includes(template) && !options.forceGeneration) return { ...options, skipLoading:true };
  return options;
}
function finishTemplateGeneration(template) {
  const data = v11Data(v11CurrentItem); if (!data) return;
  if (!data.generated.includes(template)) data.generated.push(template);
  v11RenderTasks(); saveMeetingTemplate();
  if (template === 'visual') v11ImageState();
}
function v11ImageState() {
  const poster = document.querySelector('[data-template-panel="visual"] .poster-preview');
  if (!poster) return;
  let status = poster.querySelector('.v11-image-status');
  if (!status) { status = document.createElement('div'); status.className = 'v11-image-status'; poster.prepend(status); }
  status.textContent = '概括图生成中…';
  setTimeout(() => { if (status.isConnected) { status.textContent = '概括图已生成'; setTimeout(() => status.remove(), 1600); } }, 1800);
}
function v11RegenerateImage() {
  const dialog = v11Dialog('重新生成概括图', '<p>将根据当前确认的纪要内容重新生成图片，当前图片会被替换；文字纪要和其他模板不受影响。</p>', '<div class="v11-actions"><button class="secondary-button" data-cancel>取消</button><button class="confirm-button" data-confirm>确认生成</button></div>');
  dialog.layer.querySelector('[data-cancel]').onclick = dialog.close;
  dialog.layer.querySelector('[data-confirm]').onclick = () => { dialog.close(); v11ImageState(); };
}

function v11RenderTasks() {
  document.querySelectorAll('.v11-task-list').forEach(el => el.remove());
  const panel = getActiveSummaryTemplate(); const data = v11Data(); if (!panel || !data) return;
  const list = document.createElement('section'); list.className = 'v11-task-list';
  const tasks = data.tasks.length ? data.tasks : [{ title:'示例：梳理后续行动与合作方案', owner:null, deadline:'', original:'' }];
  data.tasks = tasks;
  list.innerHTML = '<h3>待办事项</h3><div class="v11-task-table-wrap"><table class="v11-task-table"><thead><tr><th scope="col">待办事项</th><th scope="col">负责人</th><th scope="col">截止时间</th></tr></thead><tbody></tbody></table></div>';
  const body = list.querySelector('tbody');
  tasks.forEach((task, i) => {
    const row = document.createElement('tr');
    const owners = Array.isArray(task.owners) ? task.owners : (task.owner ? [task.owner] : []);
    const ownerLabel = owners.length ? owners.map(owner => '@' + v11Escape(owner.name)).join('、') : '待确认';
    row.innerHTML = `<td>${v11Escape(task.title)}</td><td><button type="button" data-owner="${i}">${ownerLabel}</button></td><td><button type="button" data-date="${i}">${task.deadline ? v11Escape(v11DisplayDate(task.deadline)) : (v11Escape(task.original) || '待确认')}</button></td>`;
    body.append(row);
  });
  panel.append(list);
  const editable = !activeHistoryItem || !activeHistoryItem.dataset.relationship || activeHistoryItem.dataset.relationship === 'own';
  list.querySelectorAll('button').forEach(button => { button.disabled = !editable; });
  list.querySelectorAll('[data-owner]').forEach(button => button.onclick = () => v11OwnerPicker(Number(button.dataset.owner)));
  list.querySelectorAll('[data-date]').forEach(button => button.onclick = () => v11DatePicker(Number(button.dataset.date)));
}
function v11DisplayDate(date) { const parts = date.split('-'); return parts.length === 3 ? `${Number(parts[1])}月${Number(parts[2])}日` : date; }
function v11OwnerPicker(index) {
  const task = v11Data().tasks[index];
  let selected = [...(Array.isArray(task.owners) ? task.owners : (task.owner ? [task.owner] : []))];
  const dialog = v11Dialog('选择负责人', '<input class="v11-input" id="v11-owner-search" type="search" placeholder="搜索姓名或输入外部人员姓名" aria-label="搜索负责人姓名" autocomplete="off"><div class="v11-owner-selected" hidden><span>已选择</span><div class="v11-owner-selected-list"></div></div><div class="v11-owner-shortcuts"><span>近期协作</span><div class="v11-owner-shortcut-list"></div></div><div class="v11-people" id="v11-owner-list" aria-live="polite"></div>', '<div class="v11-owner-actions"><button class="confirm-button" id="v11-owner-submit" type="button">确认</button></div>');
  const input = dialog.layer.querySelector('#v11-owner-search');
  const list = dialog.layer.querySelector('#v11-owner-list');
  const selectedSection = dialog.layer.querySelector('.v11-owner-selected');
  const selectedList = dialog.layer.querySelector('.v11-owner-selected-list');
  const shortcuts = dialog.layer.querySelector('.v11-owner-shortcuts');
  const shortcutList = dialog.layer.querySelector('.v11-owner-shortcut-list');
  const key = person => person.external ? `external:${person.name.trim()}` : `internal:${person.id}`;
  const includes = person => selected.some(item => key(item) === key(person));
  function togglePerson(person) {
    selected = includes(person) ? selected.filter(item => key(item) !== key(person)) : [...selected, person];
    render();
  }
  function render() {
    const query = input.value.trim().toLowerCase();
    const matches = query ? v11Employees.filter(person => person.name.toLowerCase().includes(query)) : [];
    selectedList.replaceChildren();
    selectedSection.hidden = selected.length === 0;
    selected.forEach(person => {
      const tag = document.createElement('button'); tag.type = 'button';
      tag.textContent = `${person.name} ×`;
      tag.setAttribute('aria-label', `移除${person.name}${person.department ? '，' + person.department + '，' + person.id : '，外部人员'}`);
      tag.onclick = () => togglePerson(person); selectedList.append(tag);
    });
    shortcuts.hidden = Boolean(query);
    shortcutList.replaceChildren();
    const recentNames = new Set();
    [...v11Employees].sort((a, b) => (v11OwnerRecency.get(b.id) || 0) - (v11OwnerRecency.get(a.id) || 0)).forEach(person => {
      if (recentNames.has(person.name) || recentNames.size >= 6) return;
      recentNames.add(person.name);
      const button = document.createElement('button'); button.type = 'button'; button.textContent = person.name;
      button.classList.toggle('is-selected', includes(person)); button.setAttribute('aria-pressed', String(includes(person)));
      button.setAttribute('aria-label', `${person.name}，${person.department}，${person.id}`);
      button.onclick = () => togglePerson(person); shortcutList.append(button);
    });
    list.replaceChildren();
    matches.forEach(person => {
      const button = document.createElement('button'); button.type = 'button';
      button.innerHTML = `<strong>${v11Escape(person.name)}</strong><small>${v11Escape(person.department)} · ${v11Escape(person.id)}</small>`;
      button.classList.toggle('is-selected', includes(person)); button.setAttribute('aria-pressed', String(includes(person)));
      button.onclick = () => { togglePerson(person); input.value = ''; render(); input.focus(); };
      list.append(button);
    });
    if (query && !matches.length) {
      const person = { name: input.value.trim(), external: true };
      const button = document.createElement('button'); button.type = 'button';
      button.className = 'v11-owner-add-external';
      button.textContent = includes(person) ? `已选择 ${person.name}` : `＋ ${person.name}`;
      button.setAttribute('aria-pressed', String(includes(person)));
      button.onclick = () => { if (!includes(person)) togglePerson(person); input.value = ''; render(); input.focus(); };
      list.append(button);
    }
  }
  input.addEventListener('input', render);
  dialog.layer.querySelector('#v11-owner-submit').addEventListener('click', () => {
    const typed = input.value.trim();
    if (typed && !v11Employees.some(person => person.name.toLowerCase().includes(typed.toLowerCase()))) {
      const person = { name: typed, external: true }; if (!includes(person)) selected.push(person);
    }
    const data = v11Data();
    task.owners = [...selected]; delete task.owner;
    selected.filter(person => !person.external).forEach(person => {
      v11OwnerRecency.set(person.id, ++v11OwnerSequence);
      if (!data.sharing.share.some(p => p.id === person.id)) {
        data.sharing.cc = data.sharing.cc.filter(p => p.id !== person.id);
        data.sharing.share.push(person);
      }
    });
    dialog.close(); v11RenderTasks(); saveMeetingTemplate();
  });
  render(); input.focus();
}
function v11DatePicker(index) {
  const task=v11Data().tasks[index]; const dialog=v11Dialog('选择截止日期', '<input class="v11-input" type="date" id="v11-date">');
  const input=dialog.layer.querySelector('#v11-date'); input.value=task.deadline || '';
  input.onchange=()=>{ if (!input.value) return; task.deadline=input.value; dialog.close(); v11RenderTasks(); saveMeetingTemplate(); };
}

function v11Share() {
  const data = v11Data(); if (!data) return;
  v11Selection = { share: [...data.sharing.share], cc: [...data.sharing.cc] };
  const departments = ['董事会', '总裁室', '战略运营事业部', '场景发展事业部', '机构管理事业部', '长三角运营事业部', '大湾区运营事业部', '北方运营事业部', '海西运营事业部', '海外发展事业部', '西南运营事业部', '客户价值运营事业部', '数智科技事业部', '财务中心', '综合运营中心', '企业公邮', '客服呼叫中心账号'];
  const dialog = v11Dialog('分享会议', '<p>分享后，同事可查看会议录音、转写和纪要。</p><div class="v11-share-groups"><div class="v11-share-group" data-kind="share"><strong>分享给</strong><div id="v11-share-tags" class="v11-tags"></div><button class="v11-link" id="v11-add-share" type="button" aria-expanded="false">＋ 添加同事</button></div><div class="v11-share-group" data-kind="cc"><strong>抄送给</strong><div id="v11-cc-tags" class="v11-tags"></div><button class="v11-link" id="v11-add-cc" type="button" aria-expanded="false">＋ 添加同事</button></div></div>', '<div class="v11-actions"><button class="secondary-button" data-cancel>取消</button><button class="confirm-button" data-submit>确认分享</button></div>');
  const picker = document.createElement('div');
  picker.className = 'v11-picker';
  picker.hidden = true;
  picker.innerHTML = '<input class="v11-input" type="search" placeholder="搜索同事姓名" aria-label="搜索同事姓名"><div class="v11-org-tree" aria-label="组织架构"></div>';
  const input = picker.querySelector('input');
  const tree = picker.querySelector('.v11-org-tree');
  const expanded = new Set();
  let activeKind = null;

  function renderTags() {
    for (const kind of ['share', 'cc']) {
      const tags = dialog.layer.querySelector(`#v11-${kind}-tags`);
      tags.replaceChildren();
      v11Selection[kind].forEach(person => {
        const tag = document.createElement('button');
        tag.type = 'button';
        tag.textContent = `${person.name} ×`;
        tag.setAttribute('aria-label', `移除${person.name}，${person.department}`);
        tag.onclick = () => { v11Selection[kind] = v11Selection[kind].filter(p => p.id !== person.id); renderTags(); renderTree(); };
        tags.append(tag);
      });
    }
  }
  function renderTree() {
    tree.replaceChildren();
    const query = input.value.trim().toLowerCase();
    let matches = 0;
    for (const department of departments) {
      const children = department === '数智科技事业部' ? [...new Set(v11Employees.map(person => person.department))] : [];
      const staff = child => v11Employees.filter(person => person.department === child && (!query || person.name.toLowerCase().includes(query)));
      const visibleChildren = children.filter(child => !query || staff(child).length);
      if (query && !visibleChildren.length) continue;
      const branch = document.createElement('div');
      branch.className = 'v11-org-branch';
      const departmentButton = document.createElement('button');
      departmentButton.type = 'button';
      departmentButton.className = 'v11-org-department';
      const isOpen = query ? true : expanded.has(department);
      departmentButton.setAttribute('aria-expanded', String(isOpen));
      departmentButton.innerHTML = `<span class="v11-tree-arrow" aria-hidden="true"></span><span class="v11-folder-icon" aria-hidden="true"></span><span>${v11Escape(department)}</span>`;
      branch.append(departmentButton);
      const content = document.createElement('div');
      content.className = 'v11-org-children';
      content.hidden = !isOpen;
      if (!children.length) {
        const empty = document.createElement('p'); empty.className = 'v11-org-empty'; empty.textContent = '暂无可展示的同事'; content.append(empty);
      }
      for (const child of visibleChildren) {
        const group = document.createElement('div'); group.className = 'v11-org-subgroup';
        const groupButton = document.createElement('button'); groupButton.type = 'button'; groupButton.className = 'v11-org-department v11-org-department--child';
        const groupKey = `${department}/${child}`;
        const groupOpen = query ? true : expanded.has(groupKey);
        groupButton.setAttribute('aria-expanded', String(groupOpen));
        groupButton.innerHTML = `<span class="v11-tree-arrow" aria-hidden="true"></span><span class="v11-folder-icon" aria-hidden="true"></span><span>${v11Escape(child)}</span>`;
        const people = document.createElement('div'); people.className = 'v11-org-members'; people.hidden = !groupOpen;
        staff(child).forEach(person => {
          matches += 1;
          const selectedShare = v11Selection.share.some(p => p.id === person.id);
          const selectedCc = v11Selection.cc.some(p => p.id === person.id);
          const selected = selectedShare || selectedCc;
          const button = document.createElement('button'); button.type = 'button'; button.className = 'v11-org-person'; button.disabled = selected;
          const state = selectedShare ? '已在分享给' : selectedCc ? '已在抄送给' : '';
          button.innerHTML = `<span class="v11-person-mark" aria-hidden="true">${v11Escape(person.name.slice(0, 1))}</span><span><strong>${v11Escape(person.name)}</strong><small>${v11Escape(person.department)} · ${v11Escape(person.id)}${state ? ` · ${state}` : ''}</small></span><span class="v11-org-check" aria-hidden="true">${selected ? '✓' : '＋'}</span>`;
          button.onclick = () => {
            v11Selection[activeKind].push(person);
            input.value = '';
            expanded.clear();
            renderTags();
            renderTree();
          };
          people.append(button);
        });
        groupButton.onclick = () => { if (query) return; if (expanded.has(groupKey)) expanded.delete(groupKey); else expanded.add(groupKey); renderTree(); };
        group.append(groupButton, people); content.append(group);
      }
      departmentButton.onclick = () => { if (query) return; if (expanded.has(department)) expanded.delete(department); else expanded.add(department); renderTree(); };
      branch.append(content); tree.append(branch);
    }
    if (query && !matches) { const empty = document.createElement('p'); empty.className = 'v11-org-empty'; empty.textContent = '未找到匹配的同事'; tree.append(empty); }
  }
  for (const kind of ['share', 'cc']) {
    const button = dialog.layer.querySelector(`#v11-add-${kind}`);
    button.onclick = () => {
      if (activeKind === kind && !picker.hidden) {
        picker.hidden = true; activeKind = null; button.setAttribute('aria-expanded', 'false'); return;
      }
      dialog.layer.querySelectorAll('.v11-share-group > .v11-link').forEach(item => item.setAttribute('aria-expanded', 'false'));
      activeKind = kind; v11PersonTarget = kind; input.value = ''; expanded.clear();
      button.after(picker); picker.hidden = false; button.setAttribute('aria-expanded', 'true'); renderTree(); input.focus();
    };
  }
  input.addEventListener('input', renderTree);
  renderTags();
  dialog.layer.querySelector('[data-cancel]').onclick = dialog.close;
  dialog.layer.querySelector('[data-submit]').onclick = () => { data.sharing = { share: [...v11Selection.share], cc: [...v11Selection.cc] }; dialog.close(); v11Toast('分享已保存（演示）'); };
}
document.querySelector('#detail-share-open').addEventListener('click',()=>{closeModal(detailMoreModal,'detail-more-modal--open');v11Share();});

function openExportChoice() {
  const d=v11Dialog('选择导出内容','<div class="detail-action-list"><button class="detail-action-item" data-audio><strong>导出音频</strong><span>选择 MP3 或 WAV 格式</span></button><button class="detail-action-item" data-minutes><strong>导出纪要</strong><span>选择 Word 或 PDF 格式</span></button></div>');
  d.layer.querySelector('[data-minutes]').onclick=()=>{d.close();openModal(exportFormatModal,'export-format-modal--open');};
  d.layer.querySelector('[data-audio]').onclick=()=>{d.close();v11AudioChoice();};
}
function v11AudioSize(size) {
  if (!Number.isFinite(size)) return '—';
  if (size >= 1024 ** 3) return `${(size / 1024 ** 3).toFixed(1)} GB`;
  if (size >= 1024 ** 2) return `${(size / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.ceil(size / 1024))} KB`;
}
async function v11MakeWav(blob) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) throw new Error('音频转换不可用');
  const context = new AudioContextClass();
  try {
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    const channels = audio.numberOfChannels, frames = audio.length;
    const buffer = new ArrayBuffer(44 + frames * channels * 2), view = new DataView(buffer);
    const write = (offset, value) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
    write(0, 'RIFF'); view.setUint32(4, buffer.byteLength - 8, true); write(8, 'WAVE'); write(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
    view.setUint32(24, audio.sampleRate, true); view.setUint32(28, audio.sampleRate * channels * 2, true);
    view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, buffer.byteLength - 44, true);
    const samples = Array.from({ length: channels }, (_, channel) => audio.getChannelData(channel));
    let offset = 44;
    for (let frame = 0; frame < frames; frame++) for (let channel = 0; channel < channels; channel++) {
      const sample = Math.max(-1, Math.min(1, samples[channel][frame]));
      view.setInt16(offset, sample < 0 ? sample * 32768 : sample * 32767, true); offset += 2;
    }
    return new Blob([buffer], { type: 'audio/wav' });
  } finally { await context.close(); }
}
function v11AudioChoice() {
  const data = v11Data();
  const d = v11Dialog('选择音频格式', '<div class="v11-audio-formats"><button class="v11-audio-format" data-format="mp3" type="button"><strong>MP3</strong><span data-size="mp3">—</span><i aria-hidden="true">›</i></button><button class="v11-audio-format" data-format="wav" type="button"><strong>WAV</strong><span data-size="wav">—</span><i aria-hidden="true">›</i></button></div><p class="v11-error v11-audio-error" aria-live="polite"></p>');
  const error = d.layer.querySelector('.v11-audio-error');
  const blob = data?.audioBlob;
  let mp3 = blob?.type.includes('mpeg') ? blob : null;
  let wav = blob?.type.includes('wav') ? blob : null;
  let wavPreparing = false;
  const updateSizes = () => {
    d.layer.querySelector('[data-size="mp3"]').textContent = v11AudioSize(mp3?.size);
    d.layer.querySelector('[data-size="wav"]').textContent = wavPreparing ? '计算中…' : v11AudioSize(wav?.size);
  };
  if (blob?.size && !wav) {
    wavPreparing = true; updateSizes();
    v11MakeWav(blob).then(result => { wav = result; }).catch(() => {}).finally(() => { wavPreparing = false; updateSizes(); });
  } else updateSizes();
  d.layer.querySelectorAll('[data-format]').forEach(button => button.addEventListener('click', () => {
    if (!data?.recorded || !blob?.size) { error.textContent = '音频不可用，请录制后重试。'; return; }
    const format = button.dataset.format;
    const selected = format === 'mp3' ? mp3 : wav;
    if (!selected) { error.textContent = format === 'wav' && wavPreparing ? '音频正在准备，请稍后重试。' : `${format.toUpperCase()} 格式暂不可用，请选择其他格式重试。`; return; }
    const file = new File([selected], `${sanitizeFileName(detailTitle.textContent)}.${format}`, { type: selected.type });
    const shareData = { files: [file], title: detailTitle.textContent.trim() };
    if (!navigator.share || !navigator.canShare?.(shareData)) { error.textContent = '当前浏览器不支持分享音频文件，请在支持文件分享的手机浏览器或应用中重试。'; return; }
    try {
      navigator.share(shareData).then(() => d.close()).catch(err => { if (err.name !== 'AbortError') error.textContent = '分享失败，请稍后重试。'; });
    } catch (err) { if (err.name !== 'AbortError') error.textContent = '分享失败，请稍后重试。'; }
  }));
}

function v11RegenerateMinutes() {
  const data = v11Data(); if (!data) return;
  const label = templateLabel(currentSummaryTemplate);
  const d = v11Dialog('重新生成纪要', `<p>将重新生成当前“${label}”的文字内容；其他模板和已确认的负责人、截止日期不受影响。当前内容会保留为历史版本，请确认是否继续。</p>`, '<div class="v11-actions"><button class="secondary-button" data-cancel>取消</button><button class="confirm-button" data-confirm>确认生成</button></div>');
  d.layer.querySelector('[data-cancel]').onclick = d.close;
  d.layer.querySelector('[data-confirm]').onclick = () => {
    saveMeetingTemplate(); data.versions ||= [];
    data.versions.unshift({template:currentSummaryTemplate, content:data.templates[currentSummaryTemplate], time:new Date().toLocaleString('zh-CN')});
    d.close(); selectTemplate(currentSummaryTemplate,{forceGeneration:true});
  };
}
function v11ShowVersions() {
  const data=v11Data(); if(!data) return; const versions=data.versions||[];
  const body=versions.length ? `<div class="v11-version-list">${versions.map((v,i)=>`<button type="button" data-version="${i}"><strong>${v11Escape(templateLabel(v.template))}</strong><small>${v11Escape(v.time)} · 查看历史内容</small></button>`).join('')}</div>` : '<p>暂无历史版本。重新生成前会保留当前内容。</p>';
  const d=v11Dialog('版本记录',body);
  d.layer.querySelectorAll('[data-version]').forEach(button=>button.onclick=()=>{const v=versions[Number(button.dataset.version)];d.close();const preview=v11Dialog('历史版本',`<p>${v11Escape(templateLabel(v.template))} · ${v11Escape(v.time)}</p><div class="v11-version-content"></div>`);const container=preview.layer.querySelector('.v11-version-content');container.innerHTML=v.content;container.querySelectorAll('button').forEach(b=>b.remove());});
}
