const deviceDialog = document.getElementById('deviceDialog');
const expressions = [
  {name:'经典原版', size:'680.34 KiB'},
  {name:'星莓', size:'509.60 KiB'}
];
const phases = ['待机','聆听','思考','回复'];

function packIcon(name) {
  const shapes = {
    face:'<circle cx="12" cy="12" r="10"/><path d="M8 14q4 5 8 0M9 9h.1M15 9h.1"/>',
    upload:'<path d="M12 16V3m-6 6 6-6 6 6M3 14v6h18v-6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    zoom:'<path d="M14 4h6v6M20 4l-7 7M4 14v6h6M4 20l7-7"/>',
    back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
    check:'<path stroke-width="3" d="m5 12 5 5 9-10"/>'
  };
  const size = name==='face'?24:18;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`;
}

function openDeviceDialog(mode, content) {
  deviceDialog.dataset.mode = mode;
  deviceDialog.innerHTML = content;
  deviceDialog.querySelector('.dismiss').onclick = () => deviceDialog.close();
  if (!deviceDialog.open) deviceDialog.showModal();
  deviceDialog.scrollTop = 0;
}

function confirmUnbind(device) {
  const label = device.type + (device.agent ? ' · ' + device.agent : '');
  openDeviceDialog('unbind', `
    <div class="pack-heading">
      <h2 id="deviceTitle">解绑设备</h2>
      <button class="dismiss" aria-label="关闭">${packIcon('close')}</button>
    </div>
    <p class="unbind-copy">确定解绑「${esc(label)}」吗？解绑后，这台设备会从列表中移除，智能体和其他设备不受影响。再次使用时需要重新绑定。</p>
    <div class="unbind-controls"><button autofocus>取消</button><button class="unbind-confirm">确认解绑</button></div>`);
  deviceDialog.querySelector('[autofocus]').onclick = () => deviceDialog.close();
  deviceDialog.querySelector('.unbind-confirm').onclick = () => {
    const index = devices.indexOf(device);
    deviceDialog.close();
    if (index < 0) return;
    devices.splice(index,1);
    renderDevices();
    renderAgents();
    logOperation('用户操作','解绑设备',label);
    notice(device.type + '已解绑（演示）');
    ($('#devices .device-unbind') || $('#device .heading button')).focus();
  };
}

// 内置演示包在不同状态下使用同一套脸型和各自的配色。
function expressionArt(index, phase) {
  const pack = expressions[index];
  if (pack.images) return `<img alt="" src="${pack.images[phase] || pack.images[0]}">`;
  const berry = index===1;
  const ink = berry?'#111626':'#060608';
  const eye = x => `<g transform="translate(${x},54)">
    <circle r="27" fill="${berry?'#fffef4':'white'}"/>
    ${phase===0 ? '<path d="M-12 2 Q0 22 12 2" fill="none" stroke="'+ink+'" stroke-linecap="round" stroke-width="6"/>' :
      phase===3 ? '<path d="M-13 6 Q0 -14 13 6" fill="none" stroke="'+ink+'" stroke-linecap="round" stroke-width="6"/>' :
      `<circle cx="${phase===2?8:0}" cy="${phase===2?-8:0}" r="13" fill="${ink}"/><circle cx="${phase===2?4:-4}" cy="${phase===2?-12:-4}" r="4" fill="#fff"/>`}
  </g>`;
  const accent = [
    berry ? '<g class="pack-stars"><path fill="#ffdd64" d="M64 22a11 11 0 1 0 15 15A14 14 0 0 1 64 22"/><path fill="#fff6a5" d="m81 18 2 6 5 2-5 2-2 6-2-6-5-2 5-2Z"/><path d="M220 41h9l-9 10h9m7-22h6l-6 7h6m6-17h4l-4 5h4" fill="none" stroke="white" stroke-width="2.5"/></g>' : '',
    '<path stroke="#6de6ec" stroke-width="5" stroke-linecap="round" fill="none" d="M78 39q-12 16 0 32M66 32q-17 23 0 46M230 39q12 16 0 32M242 32q17 23 0 46"/>',
    '<g fill="#ffdc62" class="pack-stars"><circle cx="222" cy="44" r="3"/><circle cx="232" cy="34" r="5"/><circle cx="244" cy="20" r="8"/></g>',
    '<path stroke="#ffdd73" stroke-width="5" stroke-linecap="round" d="M69 48v14M59 40v30M49 50v10M239 48v14M249 40v30M259 50v10"/>'
  ][phase];
  const cover = berry ? `<path fill="#24acaa" d="M42 114Q148 82 265 114v42q0 12-13 12H55q-13 0-13-12Z"/>
    <path fill="none" stroke="#88fae2" stroke-width="4" d="M42 115Q148 83 265 115M42 127Q148 95 265 127"/>
    <g fill="#a6ffde">${[55,82,104,122,181,204,231,249].map((x,i)=>`<path d="M${x} ${i%2?147:130}l3 5-3 5-3-5Z"/>`).join('')}</g>
    <path d="m154 124 6 10 11 2-8 9 2 11-11-5-11 5 2-11-8-9 11-2Z" fill="#ffde57" stroke="#e4a634" stroke-linejoin="round" stroke-width="3"/>
    <path stroke="#412c29" stroke-linecap="round" stroke-width="3" d="M149 140v1m10-1v1"/>` :
    '<path d="M42 117Q58 102 80 105Q116 90 152 100Q193 90 222 105Q249 102 266 117V155Q266 168 253 168H55Q42 168 42 155Z" fill="#ffcf54"/>';
  const paw = x => `<g transform="translate(${x},105)" stroke="black" stroke-width="4">
    <path fill="white" d="M-17 0C-16-22 14-21 18-2Q21 12 7 14L1 13Q-15 16-17 0Z"/>
    ${berry?'<path d="M-10-3v5M-5-5V1" stroke="#c4edfa" stroke-width="2" stroke-linecap="round"/>':''}</g>`;
  return `<svg viewBox="0 0 308 168" aria-hidden="true">
    ${accent}
    <g class="pack-face">
      <path stroke="white" fill="none" stroke-linecap="round" stroke-width="4" d="${berry?'M116 20q7-4 14-1m48 0q7-3 14 1':'M112 19l13 5m58 0 13-5'}"/>
      ${eye(124)}${eye(184)}
      <g fill="#ff5369"><ellipse cx="103" cy="80" rx="13" ry="7"/><ellipse cx="205" cy="80" rx="13" ry="7"/>
        <ellipse cx="154" cy="86" rx="${phase===3?12:6}" ry="${phase===3?10:5}"/></g>
      ${berry?'<path d="m98 79-2 3m8-3-2 3m98-3-2 3m8-3-2 3" stroke="#fff" stroke-width="2" stroke-linecap="round"/><ellipse cx="154" cy="85" rx="3" ry="2" fill="#171220"/>':''}
    </g>
    ${cover}${paw(92)}${paw(216)}
  </svg>`;
}

function openExpressions(device) {
  let phase = 0;
  let expanded = false;
  const current = () => device.expression ?? 0;
  function render() {
    const selected = current();
    const cards = expressions.map((pack,index) => `
      <button class="pack-card" data-pack="${index}" aria-pressed="${index===selected}">
        <span class="pack-art">${expressionArt(index,phase)}</span>
        <span class="pack-meta">
          <span class="pack-copy">
            <span class="pack-name"><strong>${esc(pack.name)}</strong>${index===selected?'<span>模拟使用中</span>':''}</span>
            <small>${pack.size}</small>
          </span>
          <span class="pack-tick">${index===selected?packIcon('check'):''}</span>
        </span>
      </button>`).join('');
    openDeviceDialog('expressions', `
      <div class="pack-heading">
        <div class="pack-title"><span>${packIcon('face')}</span><h2 id="deviceTitle">${expanded?esc(expressions[selected].name)+' · 预览':'表情资源包'}</h2></div>
        <div class="pack-tools">
          ${expanded?'':`<button class="tool upload">${packIcon('upload')}上传表情包</button>
            <input hidden type="file" id="packFiles" multiple accept="image/gif,image/webp,image/png,image/jpeg">`}
          <button class="dismiss" aria-label="关闭">${packIcon('close')}</button>
        </div>
      </div>
      <p class="upload-info" role="status"></p>
      ${expanded?`<div class="pack-art preview-art">${expressionArt(selected,phase)}</div>`:
        `<div class="pack-grid" role="group" aria-label="选择表情包">${cards}</div>`}
      <div class="pack-controls">
        <div class="pack-tabs" role="group" aria-label="表情状态">
          ${phases.map((name,i)=>`<button data-phase="${i}" aria-pressed="${i===phase}">${name}</button>`).join('')}
        </div>
        <button class="tool preview">${expanded?packIcon('back')+'返回':packIcon('zoom')+'预览'}</button>
      </div>`);
    const grid = deviceDialog.querySelector('.pack-grid');
    if (grid) {
      grid.onclick = e => {
        const card = e.target.closest('[data-pack]');
        if (!card || !devices.includes(device)) return;
        const index = Number(card.dataset.pack);
        if (index===current()) return;
        device.expression = index;
        logOperation('配置变更','切换表情包',device.type+' · '+expressions[index].name);
        render();
        deviceDialog.querySelector('[aria-pressed=true].pack-card').focus();
      };
      const input = deviceDialog.querySelector('#packFiles');
      const info = deviceDialog.querySelector('.upload-info');
      deviceDialog.querySelector('.upload').onclick = () => {
        info.textContent = '选择一张图片通用，或按文件名排序上传四张，依次用于待机、聆听、思考、回复。';
        input.click();
      };
      input.onchange = async () => {
        const files = [...input.files].sort((a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true}));
        if (!files.length) return;
        if (![1,4].includes(files.length) || files.some(f=>!/^image\/(gif|webp|png|jpeg)$/.test(f.type))) {
          info.textContent = '请选择 1 张或 4 张 GIF、WebP、PNG 或 JPG 图片。';
          input.value = '';
          return;
        }
        const images = files.map(f=>URL.createObjectURL(f));
        try {
          await Promise.all(images.map(src=>{const image=new Image();image.src=src;return image.decode()}));
          if (!deviceDialog.open || !input.isConnected) throw Error();
        } catch {
          images.forEach(src=>URL.revokeObjectURL(src));
          info.textContent = '无法读取图片，请重新选择。';
          input.value = '';
          return;
        }
        const name = files[0].name.replace(/\.[^.]+$/,'') || '自定义表情包';
        const size = (files.reduce((total,f)=>total+f.size,0)/1024).toFixed(2)+' KiB';
        expressions.push({name,size,images});
        render();
        deviceDialog.querySelector('.pack-card:last-child').focus();
        deviceDialog.querySelector('.upload-info').textContent = '已添加到本次预览，点击卡片即可使用。';
      };
    }
    deviceDialog.querySelectorAll('[data-phase]').forEach(button => {
      button.onclick = () => {
        phase = Number(button.dataset.phase);
        deviceDialog.querySelectorAll('[data-phase]').forEach(b=>b.setAttribute('aria-pressed',b===button));
        deviceDialog.querySelectorAll('.pack-art').forEach((art,i)=>{
          art.innerHTML=expressionArt(expanded?selected:i,phase);
        });
      };
    });
    deviceDialog.querySelector('.preview').onclick = () => {
      expanded = !expanded;
      render();
      deviceDialog.querySelector('.preview').focus();
    };
  }
  render();
}

deviceDialog.addEventListener('click', e => {
  if (e.target !== deviceDialog) return;
  const rect = deviceDialog.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) deviceDialog.close();
});
deviceDialog.addEventListener('close', () => {
  if (!deviceDialog.open) deviceDialog.replaceChildren();
});
