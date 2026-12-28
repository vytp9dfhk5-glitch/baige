// 仅演示同一页面内的角色和绑定关系，不包含真实企业凭据。
function demoAccount(id, name, admin = false) {
  return {id, name, admin, devices:[], agentData:[], packs:expressions.slice(0,2)};
}
const accounts = [
  demoAccount('BG1001','余雪薇'),
  demoAccount('BG0001','林晓',true),
  demoAccount('BG1024','陈知远'),
  demoAccount('BG1036','周雅琳')
];
accounts[2].devices.push({type:'桌面机器人',serial:'DQ-10021',agent:'展厅助手',features:[],expression:1});
accounts[3].devices.push({type:'电子工牌',serial:'EP-10022',agent:'随行助手',features:[]});
let currentAccount = null;
let serialNumber = 10022;
function nextSerial(type) {
  return (type === '桌面机器人' ? 'DQ-' : 'EP-') + (++serialNumber);
}
function profileStorageKey() {
  return currentAccount === accounts[0] ? 'duoqi-my-profile' : 'duoqi-my-profile-' + currentAccount.id;
}

function scanStep(confirm) {
  $('#qrPane').hidden = confirm;
  $('#confirmPane').hidden = !confirm;
}
$('#demoScan').onclick = () => scanStep(true);
$('#returnScan').onclick = () => {
  history.replaceState(null,'',location.pathname+location.search);
  scanStep(false);
};
scanStep(location.hash === '#scan');
accounts.slice(0,2).forEach(account => {
  const button = document.createElement('button');
  button.innerHTML = `<span class="avatar">${account.name[0]}</span><span>${account.name}<small>${account.id}</small></span><span class="role-label">${account.admin?'管理员':'普通成员'}</span><span aria-hidden="true">›</span>`;
  button.onclick = () => loginDemo(account);
  $('#demoUsers').append(button);
});

function loginDemo(account) {
  if (currentAccount || !accounts.includes(account)) return;
  currentAccount = account;
  devices = account.devices;
  agentData = account.agentData;
  agents = agentData.map(a=>a.name);
  expressions.splice(0,expressions.length,...account.packs);
  memberNames = [account.name];
  memberProfiles = [{name:account.name,nickname:account.admin?'':'Demi',background:'',photo:''}];
  loadMyProfile();
  renderMyProfile();
  renderAgents();
  renderDevices();
  $('.account-tabs').hidden = !account.admin;
  $('#accountSummary').innerHTML = `<span class="avatar">${account.name[0]}</span>${account.name}<span class="role-label">${account.admin?'管理员':'普通成员'}</span>⌄`;
  $('#accountId').textContent = '企业微信 · ' + account.id;
  $('#login').classList.add('hidden');
  $('.shell').hidden = false;
  show('chat',$('.nav'));
  $('#top').textContent='实时对话';
  $('#chat iframe').src = $('#chat iframe').dataset.src;
}

$('#logout').onclick = () => {
  if (profileSaveTimer) saveMyProfile();
  currentAccount.packs = expressions.slice();
  currentAccount = null;
  agents = []; devices = []; agentData = []; memberProfiles = []; memberNames = [];
  draft = null;
  deviceAgentReturn = null;
  expressions.splice(2);
  $('#chat iframe').removeAttribute('src');
  $('.user').open = false;
  $('.shell').hidden = true;
  $('.account-tabs').hidden = true;
  $('#modal').classList.add('hidden');
  $('#toast').classList.add('hidden');
  $('#settingsMenu').classList.add('hidden');
  $('.settings-parent').classList.remove('expanded');
  document.body.classList.remove('sidebar-collapsed');
  $('#logFilter').value = '全部';
  $('#bindingSearch').value = $('#bindingType').value = '';
  for (const id of ['profileContent','agentList','devices','bindingRows','logList','modalBody']) {
    document.getElementById(id).replaceChildren();
  }
  $('#returnScan').click();
  $('#login').classList.remove('hidden');
};
document.addEventListener('click', e => {
  if (!e.target.closest('.user')) $('.user').open = false;
});

$('#myDevices').onclick = () => viewBindings(false);
$('#allBindings').onclick = () => viewBindings(true);
$('#bindingType').onchange = renderBindings;
$('#bindingSearch').oninput = renderBindings;
function viewBindings(all) {
  const orgView = all && !!currentAccount?.admin;
  $('#orgBindings').hidden = !orgView;
  $('#personalDevices').hidden = orgView;
  $('#myDevices').setAttribute('aria-pressed',!orgView);
  $('#allBindings').setAttribute('aria-pressed',orgView);
  if (orgView) renderBindings();
}

function renderBindings() {
  if (!currentAccount?.admin) return;
  const keyword = $('#bindingSearch').value.trim().toLowerCase();
  const type = $('#bindingType').value;
  const rows = accounts.flatMap(owner=>owner.devices.map(device=>({owner,device})))
    .filter(({owner,device})=>(!type || device.type===type) &&
      [owner.name,owner.id,device.serial,device.type].some(v=>v.toLowerCase().includes(keyword)));
  $('#bindingCount').textContent = '共 ' + rows.length + ' 台';
  const container = $('#bindingRows');
  container.innerHTML = rows.length ? rows.map(({owner,device},index)=>`
    <div class="binding-row">
      <div class="binding-identity"><img src="${photo(device.type)}" alt="">
        <div><strong>${esc(device.type)}</strong><small>${esc(device.serial)}</small></div>
      </div>
      <div><strong>${esc(owner.name)}${owner===currentAccount?'（我）':''}</strong><small>企微账号 · ${esc(owner.id)}</small></div>
      <div class="binding-agent"><small>智能体</small>${esc(device.agent || '未选择')}</div>
      <button class="device-unbind" data-binding="${index}">解绑</button>
    </div>`).join('') : '<p class="empty">没有符合条件的绑定记录</p>';
  container.querySelectorAll('button').forEach(button => {
    const {owner,device} = rows[button.dataset.binding];
    button.onclick = () => confirmAccountUnbind(device,owner);
  });
}
