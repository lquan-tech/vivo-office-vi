// Development only: node --expose-internals index-ui.cjs <pcsuite> <output.json>
// Parse the bundled source as data. Do not load or execute the application.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const acorn = require('internal/deps/acorn/acorn/dist/acorn');
const [root, out] = process.argv.slice(2);
const result = {};
const props = new Set(('label title text desc description placeholder content tooltip tip tips message emptyText ' +
  'btnText confirmText cancelText okText buttonText labelText dialogTitle explain hint errorText ' +
  'subTitle subtitle headerText titleText loadingText alt aria-label confirmButtonText cancelButtonText ' +
  'tipText confirmBtnText cancelBtnText subText noDataText errorMsg promptText cnt ' +
  'tipTitle loginTitle noLoginTitle helpTitle linkTitle right-title load-text confirmName cancelName ' +
  'confirmtext canceltext subBtntext descriptions templateName moduleLabel').split(' '));
const calls = new Set(('_v renderSimple soleMessage toast tooltip confirm showToast showError alert showMessage ' +
  'warnToast success hint setToolTip setTitle message $message $confirm $alert $notify showExtScreenPopup ' +
  '$soleMessage show_phone_conncect_failed showDisconnectNotify').split(' '));
const keyName = node => node?.name ?? node?.value;
const words = s => new Set(s.split(/\s+/));
// Reviewed display getters, including the fragments they combine. Never translate
// general string literals, object keys, routes, device data or arbitrary "name" fields.
const displayMethods = words(`getTips privacyTxt privacyTooltip privacyStatus getTextType1 getTextType2
  getTextType4 textType2Btn textType3 modulesData getBackupTag titleTipsText getPlaceholder
  syncSwitchList getNoteSyncSwitchData getCalendarSyncSwitchData getAlbumSyncSwitchData
  getRecordSyncSwitchData openSyncSwitch syncModuleConfigs syncSwitchListMobile albumOptimizeStorageList
  getStatusText formatSyncTime phoneContentext subTitleBySystem webNewVerDesc getPath
  deviceTypeDesc deviceDesc getDeviceTypeDesc pageTitle wlanConnectTip tipText tipsText
  showSameTypeDeviceConnectedConfirm cloudConnectPrompt moduleNameText statusText processTips
  namingStatusText computeText loadingText organizeLoadingText regenerateTip currentScenesName
  speakerDisplayText dialogTitle dialogDesc emptyTips warnText todoEmptyText timeDateText
  statusTitle statusShowInfo btnText passwordText verisonTypeText verificationTips
  renderInfo currentRestore delBackupRecord showVdfsAuthorizationDialog aiContent retryTitle retryText
  titleList1 onDeleteAll openDialogDrag`);
const nameBundles = words(`renderer.js child-window.js module-share-preview.js camera-preview~notice-prompt.js
  app-components.js components-connection.js app-connection.js app-modules.js app-modules-note.js
  13.js 14.js 28.js 134.js 135.js 136.js 137.js 138.js 139.js 141.js 144.js 145.js 146.js`);
const menuLabels = words(`原子笔记 日历 相册 录音机 蓝心小V 云服务 云盘 浏览器 联系人 骚扰拦截 查找设备 信息 应用列表 便签
  同步设置 笔记 笔记默认字号 笔记快捷键 日程与待办管理 日程导入 添加类型 编辑类型 账号详情 账号信息 同步的日程类型
  使用帮助 如何从Exchange邮箱账号中导入日程？ 邮箱账号导入 CalDav账号导入 时区优先 默认提醒时间 默认待办提醒时间
  扬声器 手机投屏 反馈记录 反馈详情 办公套件 电脑本地 设备互联 账号与同步 通用设置 意见反馈 版本信息 隐私保护
  文档 日程导入与管理 钉钉 飞书 CalDav账号登录 设置 下载客户端 全部 待办 日程 录音文件 说话人 修改时间 所属文件夹
  新建Word 新建Excel 新建PPT 导入本地文件 下载文档 打开文档 打开方式 复制文档 重命名 新建相册 文件夹 图片 视频
  音频 压缩文件 可执行文件 其他 移动到 复制到 待办列表 黄色 绿色 蓝色 橙色 红色
  语篇规整 续写 润色 简化篇幅 扩充篇幅 修正语法 改写语气 总结 待办提取 朋友圈文案 小红书文案 写诗 评价
  头脑风暴 日报/周报 工作总结 待办清单 简历 演讲稿 文章大纲 请假条 心得体会 自我介绍 文章 申请 会议通知
  活动方案 宣传方案 新闻稿 职位描述 邀请函 SWOT分析 波特五力分析 PEST分析 缩写 扩写 智能排版 周报`);
const syncLabels = words(`笔记 日历 相册 录音机 日程、待办 录音文件 同步开关 将不再自动上传至云端及其他同步设备中。`);
const solarTerms = words(`小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至
  小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至`);
const calendarData = words('app-modules.js main.js 22.js');
const calendarViews = words('137.js 138.js 148.js');
const weekday = (file, key, text) => /^[日一二三四五六]$/.test(text) &&
  (key === 'labelText' || (file === '176.js' && ['weekList','setWeekCounStar'].includes(key)) ||
   (calendarViews.has(file) && key === 7787));
function birthday(nodes, method) {
  return method === 'formatBirthday' ||
    nodes.some(n => n.type === 'AssignmentExpression' && keyName(n.left.property) === 'formatBirthday');
}
function extra(nodes, file, text) {
  const n = nodes.at(-1), parent = nodes.at(-2);
  if ((parent.type === 'Property' && parent.key === n) ||
      (parent.type === 'MemberExpression' && parent.property === n)) return false;
  const prop = nodes.findLast(p => p.type === 'Property');
  const key = keyName(prop?.key);
  const method = keyName(nodes.findLast(p => p.type === 'MethodDefinition')?.key);
  const call = nodes.findLast(p => p.type === 'CallExpression');
  const fn = keyName(call?.callee.property) ?? keyName(call?.callee);
  if (['info','log','warn','debug','error','Error','sendTask','commonLog'].includes(fn)) return false;
  // This is the persisted notebook name used by an SQL lookup, not a menu.
  if (file === 'app-modules-note.js' && key === 'name' && text === '蓝心小V') return false;
  if (file === 'app-modules-note.js' && /^(p|h[1-6]|ParaIndent|ParaOutdent)$/.test(key) &&
      /^(正文|标题[1-6]|增加缩进|减少缩进)$/.test(text)) return true;
  if (['135.js','app-modules-note.js'].includes(file) && method === 'menuList' && key === 'unit' && text === '字') return true;
  if (file === '134.js' && method === 'folderName' && /^(全部|录音机|电话|应用|最近删除)$/.test(text)) return true;
  // Album navigation uses IDs. Do not change clientBucketDisplayName, paths
  // or the storage names sent to the device.
  if (file === 'app-modules.js') {
    if (key === 'folderName' && /^(全部项目|相机|视频|截屏|录屏|导入项目|最近删除)$/.test(text)) return true;
    if (key === 'folderList' && fn === 'map' && keyName(parent.left?.property) === 'folderName' && text === '导入项目') return true;
  }
  if (['137.js','144.js','145.js'].includes(file) && key === 'folderName' && text === '全部项目') return true;
  // Translate holiday names and their matching filters as a unit.
  if (calendarData.has(file) && (solarTerms.has(text) || /^(除夕|父亲节|母亲节|感恩节|节|班|休)$/.test(text))) return true;
  if (file === 'app-modules.js' && (key === 'holiday' ||
      (key === 778 && /^(元旦|春节|劳动节|端午节|中秋节|国庆节)$/.test(text)))) return true;
  if (['36.js','137.js'].includes(file) && method === 'getNlOrYslDateStr' && /^(父亲节|母亲节|感恩节)$/.test(text)) return true;
  if (weekday(file, key, text)) return true;
  if (file === '155.js' && ['isWork','allDayText'].includes(key)) return true;
  if (file === '167.js' && (['moreLinkText','moreLinkHint'].includes(key) || text === '班')) return true;
  if (file === '176.js' && /^(班|农历初一|伊斯兰历初一)$/.test(text)) return true;
  if (calendarViews.has(file)) {
    if (method === 'reminderTimeStr') return true;
    if (['timeDisplay','weekText','yearText','computeIslamicText','ordinary','anniversary','birthday'].includes(method)) return true;
    if (birthday(nodes, method) || key === 7814 && /^(全天|上午|下午| - 开始|结束 - |明天|后天)$/.test(text)) return true;
    if (/^(农历每年\(|每月底\(公历每月最后一日\)|工作日\(周一至周五\)|课程表 — )$/.test(text)) return true;
    if (method === 'formatData' && /^(的生日| 至 )$/.test(text)) return true;
  }
  // getDate also constructs the input for the Chinese natural-language parser.
  if ((calendarViews.has(file) || file === '13.js') && n.type === 'Literal' &&
      fn === 'format' && /^(YYYY年)?MM月DD日$/.test(text)) return true;
  if (file === '13.js' && (keyName(parent.left?.property) === 'freqName' || method === 'formatRule')) return true;
  if (file === 'app-components.js' && fn === 'format' && /^(YYYY\[ 年\] )?MM\[ 月\] DD\[ 日\] HH:mm$/.test(text)) return true;
  if (key === 'name' && nameBundles.has(file) && menuLabels.has(text)) return true;
  if (key === 'value' && ['13.js','139.js','143.js'].includes(file)) return true;
  if (key === 'default' && fn === 'Prop') return true;
  if (key === 'format' && /^MM月dd日 +HH:mm$/.test(text)) return true;
  if (file === '134.js' && (key === 'error' || key === 'msg' || /^Error[A-Z]/.test(key))) return true;
  if (file === 'app-components.js' && fn === 'Prop' && key === 'label') return true;
  if (file === 'app-components.js' && /^quarter[1-4]$/.test(key)) return true;
  if (displayMethods.has(method)) return true;
  if (method === 'title' && ['137.js','145.js','135.js','app-modules-note.js','components-connection.js'].includes(file)) return true;
  if (method === 'title' && /^(?:vivo办公套件|vivo云服务|所选XX|个)$/.test(text)) return true;
  if (method === 'desc' && /^(?:此|所选|将在“最近删除”保留|天。)$/.test(text)) return true;
  if (keyName(prop?.key.object?.property) === 'SYNC_DELETE_TYPE' && text.includes('XX')) return true;
  if ((file === '136.js' || file === '137.js') && (text === '平板' || text === '手机') &&
      (key === 'createDesc' || key === 'confirmtext' || key === 'desc')) return true;
  if (text.startsWith('开启键鼠协同将会关闭手机投屏')) return true;
  if (text === '小V Claw' || text === '无文件' || text === '无图片') return true;
  if (text === '关闭' && n.type === 'TemplateLiteral' && n.quasis.at(-1).value.cooked === '同步开关') return true;
  if (method === 'isWlanConnError' && fn === 'endsWith') return true;
  if (method === 'connectDevice' && file === 'components-connection.js' && n.type === 'TemplateLiteral') return true;
  if (text === '导入图片视频，便捷查看共享' && ['noDataStatus','openToAlbum'].includes(method)) return true;
  // This build compares the names shown in the sync bubble directly. Index both
  // the four map entries and the three comparisons (recorder is the fallback).
  if (method === 'handleEnableSync' && menuLabels.has(text)) return true;
  if (method === 'handleMenuClick' && text === '设备互联') return true;
  if (keyName(prop?.key.property) && /^(SyncModuleTypeEnum|MODULE_TYPE)$/.test(keyName(prop.key.object?.property))
      && (syncLabels.has(text) || text === '原子笔记')) return true;
  if (/^(?:确定关闭"相册云同步"吗？|经优化以节省空间的|同步开关$|将不再自动上传至云端及其他同步设备中。)/.test(text)) return true;
  if (/^(?:手动优化存储空间|正在优化存储空间|日历最大值为2099年|日历最小值为1901年|Exchange日程|Google日程|钉钉日程|iCloud日程|飞书日程|全天日程|全天待办|网络异常，无法获取数据，请您稍后再试。)$/.test(text)) return true;
  return false;
}
function isDisplay(nodes) {
  let current = nodes.at(-1);
  for (let i = nodes.length - 2; i >= 0; --i) {
    const p = nodes[i];
    if (p.type === 'Property') return p.value === current && props.has(keyName(p.key));
    if (p.type === 'CallExpression') {
      const fn = keyName(p.callee.property) ?? keyName(p.callee);
      if (fn === '_s' || fn === 'String') { current = p; continue; }
      return calls.has(fn) && p.arguments.includes(current);
    }
    if (p.type === 'AssignmentExpression') return props.has(keyName(p.left.property)) && p.right === current;
    if (p.type === 'ConditionalExpression' && current === p.test) return false;
    if (p.type === 'BinaryExpression' && p.operator !== '+') return false;
    if (!['ConditionalExpression','LogicalExpression','BinaryExpression','ArrayExpression','TemplateLiteral'].includes(p.type)) return false;
    current = p;
  }
  return false;
}
function scan(bytes, file) {
  const src = bytes.toString('utf8');
  const nodes = [], locs = [];
  let pos = 0, offset = 0;
  function save(start, end, text, kind) {
    if (!text || text.length > 1200 || text.startsWith('<symbol') || !/[\u3400-\u9fff]/.test(text)) return;
    // app-components contains separate structured locale dictionaries. They
    // must be paired by locale key, not indexed as individual literals.
    if (file === 'app-components.js' && nodes.some(p => p.type === 'Property' && keyName(p.key) === 'la')) return;
    if (file.startsWith('tinymce/')) {
      // Only menu/toolbar labels and user-facing messages, never prompt
      // templates, commands, document content or analytics events.
      const prop = nodes.at(-2);
      const key = keyName(prop.key);
      const label = prop.type === 'Property' && prop.value === nodes.at(-1) &&
        (['text','tooltip','tip'].includes(key) ||
         (key === 'message' && /^(已达输入上限|恢复失败，请稍后再试|复制失败|请先输入内容)$/.test(text)) ||
         (key === 'name' && menuLabels.has(text)) ||
         (file === 'tinymce/vnoteheading' && /^(正文|标题 [1-4])$/.test(text)) ||
         (file === 'tinymce/vnotebase' && key === 'VnoteApplyHeading-p'));
      if (!label && !(file === 'tinymce/popover' && /^(回到AI总结|下一处)$/.test(text))) return;
    } else if (!isDisplay(nodes) && !extra(nodes, file, text)) return;
    if (start < pos) throw new Error('Unexpected order');
    offset += Buffer.byteLength(src.slice(pos, start));
    const len = Buffer.byteLength(src.slice(start, end));
    const method = keyName(nodes.findLast(p => p.type === 'MethodDefinition')?.key);
    const key = keyName(nodes.findLast(p => p.type === 'Property')?.key);
    const field = [offset, len, text, kind];
    if (file === 'app-modules.js' && key === 'folderName' && text === '最近删除') field.push('album-trash');
    else if (file === 'app-modules.js' && key === 'folderName' && text === '录屏') field.push('album-video');
    else if (weekday(file, key, text)) field.push('weekday');
    else if (key === 'label' && text === '周') field.push('capital');
    else if ((calendarData.has(file) && text === '节') || (method === 'formatRule' && text === '重复') ||
             (method === 'ordinary' && text === ' 周') || (method === 'yearText' && text === '年') ||
             (method === 'weekText' && text === '周')) field.push('omit');
    else if (calendarViews.has(file) && birthday(nodes, method)) {
      const after = nodes.at(-2).type === 'ConditionalExpression' && nodes.at(-3)?.left === nodes.at(-2);
      if (text === '天' && kind === 'q') field.push('omit');
      else if (['明','昨'].includes(text) || (after && ['后','前'].includes(text))) field.push('relative-day');
      else if (['天','后','前'].includes(text)) field.push('prefix-space');
    }
    else if (file === '167.js' && (key === 'moreLinkText' || key === 'moreLinkHint'))
      field.push(text === '还有' || text === '显示' ? 'suffix-space' : 'prefix-space');
    else if (file === '13.js' && ['天','周','月','年'].includes(text) && keyName(nodes.at(-2).left?.property) === 'freqName') field.push('lower');
    else if (['modulesData','getTextType1','getTextType2','getTextType4'].includes(method)
        && /^(查看|录音文件|录音|笔记|待办|日程|相册|录音机)$/.test(text)) field.push('lower');
    else if (method === 'privacyTooltip' || (text === '连接' && nodes.some(p => keyName(p.key) === 'confirmtext')) ||
             (method === 'processTips' && text.includes('正在')) || text === '说话人') field.push('suffix-space');
    else if (method === 'privacyStatus' || (method === 'formatSyncTime' && !/^\s|刚刚/.test(text))) field.push('prefix-space');
    else if (method === 'title' && text === '个') field.push('space');
    else if (method === 'title' && text === '永久') field.push('permanent');
    else if (text === '关闭' && kind === 't' && nodes.at(-1).quasis.at(-1).value.cooked === '同步开关') field.push('sync-off');
    locs.push(field);
    pos = end;
    offset += len;
  }
  function visit(n) {
    if (!n?.type) return;
    nodes.push(n);
    if (n.type === 'Literal' && typeof n.value === 'string') {
      save(n.start, n.end, n.value, 'q');
    } else if (n.type === 'TemplateLiteral') {
      for (let j = 0; j < n.quasis.length; j++) {
        const part = n.quasis[j];
        save(part.start, part.end, part.value.cooked, 't');
        visit(n.expressions[j]);
      }
    } else {
      for (const k in n) {
        const child = n[k];
        if (Array.isArray(child)) child.forEach(visit);
        else if (child?.type) visit(child);
      }
    }
    nodes.pop();
  }
  visit(acorn.parse(src, {ecmaVersion:'latest',allowReturnOutsideFunction:true}));
  return locs;
}
for (const [archive, folder] of [['resources/app.asar', 'dist/electron'], ['vivoControl/resources/app.asar','dist']]) {
  const fd = fs.openSync(path.join(root, archive), 'r');
  function read(offset, size) {
    const b = Buffer.alloc(size);
    if (fs.readSync(fd, b, 0, size, offset) !== size) throw new Error('Truncated ASAR');
    return b;
  }
  const prefix = read(0,16), base = prefix.readUInt32LE(4) + 8;
  let tree = JSON.parse(read(16,prefix.readUInt32LE(12)));
  for (const segment of folder.split('/')) tree = tree.files[segment];
  for (const [name, entry] of Object.entries(tree.files)) {
    if (!name.endsWith('.js') || /^(locales-|vendors|verdor|runtime|app-svg|heic-to|formatjs)/.test(name)) continue;
    const data = read(base+Number(entry.offset),entry.size);
    if (!/[\u3400-\u9fff]/.test(data.toString('utf8'))) continue;
    const fields = scan(data, folder === 'dist' ? 'vc/'+name : name);
    if (fields.length) result[folder+'/'+name] = {sha256:createHash('sha256').update(data).digest('hex'),fields};
  }
  if (folder === 'dist/electron') {
    const tiny = tree.files.static.files.tinymce.files;
    for (const [version, dir] of Object.entries(tiny)) {
      for (const [plugin, subdir] of Object.entries(dir.files?.plugins?.files ?? {})) {
        const entry = subdir.files?.['plugin.min.js'];
        if (!entry) continue;
        const data = read(base+Number(entry.offset),entry.size);
        if (!/[\u3400-\u9fff]/.test(data.toString('utf8'))) continue;
        const fields = scan(data, 'tinymce/'+plugin);
        const name = `${folder}/static/tinymce/${version}/plugins/${plugin}/plugin.min.js`;
        if (fields.length) result[name] = {sha256:createHash('sha256').update(data).digest('hex'),fields};
      }
    }
  }
  fs.closeSync(fd);
}
fs.writeFileSync(out,JSON.stringify(result));
