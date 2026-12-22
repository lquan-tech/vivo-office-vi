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
  'confirmtext canceltext subBtntext descriptions templateName moduleLabel buttonLabel').split(' '));
const calls = new Set(('_v renderSimple soleMessage toast tooltip confirm showToast showError showErrorBox alert showMessage ' +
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
const transferViews = words('renderer.js child-window.js module-share-preview.js');
const relayViews = words('136.js components-connection.js');
const allViews = words('renderer.js child-window.js module-share-preview.js main.js');
const recordViews = words('app-modules.js 134.js');
const winFileViews = words('renderer.js 14.js');
const backupGetters = words('infoForConnect DEVICE_BACKUP_CARD_STATE PATH_USING_TOOLTIP_TEXT');
const recordTexts = new Set(`标准模式
讲座模式
采访模式
未命名音频
未命名录音
已达到最大字符
不能以"."开头
未找到云端音频信息
录音时长超过4小时
录音内容较少
服务器异常
网络异常，请检查网络连接
内容无法处理
文本内容较多，可下载客户端生成大纲
服务异常，请稍候再试。
请求超时，请稍候再试。
服务繁忙，请稍候再试。
正在生成大纲
正在生成文本整理
正在转文本
正在转文本、文本整理
正在转文本，文本整理（
正在转文本、文本整理（
正在文本整理
转文本已完成。
文本整理已完成。
转文本失败。
文本整理失败。
生成失败。
其他文件正在转文本，请稍候。
其他文件正在转文本，请稍候
其他文件正在转文本、文本整理，请稍候
正在生成AI总结，生成完成后开始生成AI洞察...
正在生成AI洞察，生成完成后开始生成AI总结...
此录音存在部分内容未完成转写。
的录音未完成转写。
此录音存在部分内容未完成AI洞察。
的录音未完成AI洞察。
网络异常，转文本失败。
网络异常，文本整理失败。
本月转文本上限已达到上限75小时。
文本整理结果为空
请求超时，请稍候再试
服务异常，请稍候再试
服务繁忙，请稍候再试
参数不符合要求，智能命名失败
软件版本过低
请求超时，请稍后再试
抱歉，生成异常，暂时无法输出
命名失败
转文本失败
最多支持3条录音同时智能命名
AI 命名返回结果为空
AI命名返回结果为空
用户取消
录音时长超过4小时，无法智能命名
录音内容较少，AI总结生成失败
用户token过期
服务端超时
输入内容审核不通过
输出内容审核不通过
主题不明确，AI总结生成失败
录音内容较少，无需生成AI洞察。
服务端超时，请稍后再试
录音内容较少，要点生成失败
主题不明确，要点生成失败
智能命名失败
转文本结果处理失败
文件路径为空
网络异常，智能命名失败
内容无法处理，智能命名失败
录音内容较少，无需生成AI洞察
录音内容较少，无需生成大纲。
录音内容较少，无需生成AI总结。
录音内容较少，要点关联失败
无AI洞察
无AI总结`.split('\n'));
const calendarTexts = new Set(`服务器地址格式错误
服务器无应答
服务器地址错误
账号密码错误
连接被拒绝
未知错误
添加失败
用户名密码错误
账号添加成功
账号更新成功
您已经添加该账号
已达到登录上限，请前往钉钉应用清理CalDAV账号
CalDAV账号数超出上限`.split('\n'));
const calendarNames = words('个人 生日 工作 笔记 纪念日 倒数日');
const reminderTexts = words('准时 当天 5分钟前 15分钟前 30分钟前 1小时前 2小时前 1天前 2天前 3天前 1周前');
const meetingTexts = words('会议变更 变更 会议取消 取消 会议冲突 冲突');
const albumTexts = new Set(`导入图片失败
搜索图片失败
移动图片失败
更名失败
创建文件夹成功
导入照片失败
搜索图片成功
搜索照片失败
移动失败
参数错误，更名失败
文件夹不存在，更名失败
获取文件夹成功
获取文件夹为空
获取文件夹异常
搜索分词异常，搜索失败
获取移动目标文件夹失败
未搜索到需要移动的文件夹
移动照片失败
更名过程失败
导入照片成功
移动文件成功
更名成功
获取移动文件内容为空`.split('\n'));
const albumResults = words('handleGenericResult sendImportResult sendSearchResult sendMoveResult sendRenameResult sendFolderResult');
const assigned = (nodes, name) => nodes.some(n => n.type === 'AssignmentExpression' &&
  ['FunctionExpression','ArrowFunctionExpression'].includes(n.right.type) && keyName(n.left.property) === name);
const cloudImageFunctions = new WeakSet();
const crashDialogFunctions = new WeakSet();
function cloudImage(nodes, text) {
  if (!/^(查看|复制|保存|访问|图片过大|当前处于云连接状态|以下图片|较大图片|超过传输限量|（当前剩余|），不足以|该图片。如需)/.test(text.trim())) return false;
  // The local download routine has different minified names in the three views.
  return cloudImageFunctions.has(nodes.findLast(n => n.type === 'FunctionDeclaration'));
}
const propKey = nodes => {
  const prop = nodes.findLast(p => p.type === 'Property');
  return keyName(prop?.key) ?? keyName(prop?.key.property);
};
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
  // The same notification text is present in the main process and its views.
  if (transferViews.has(file) || file === 'main.js') {
    if (key === 'fileType' && text === '个文件' || assigned(nodes, 'buildFailedMsg')) return true;
    if (transferViews.has(file) && cloudImage(nodes, text)) return true;
    const obj = nodes.findLast(p => p.type === 'ObjectExpression');
    if (obj?.properties.some(p => keyName(p.key) === 'source' && p.value?.value === 'originIsland') &&
        ((key === 'nickName' && text === '的') || (key === 'deviceName' && text === '手机'))) return true;
    const fnNode = nodes.findLast(p => p.type === 'FunctionExpression');
    if (crashDialogFunctions.has(fnNode) &&
        /^(抱歉，vivo办公套件运行异常|退出|重新加载)/.test(text)) return true;
  }
  if (key === 'expireTimeInfo' && /^(已过期| 小时后过期)$/.test(text)) return true;
  if (file === 'renderer.js') {
    if (method === 'explain' && text === '在投屏的QQ、微信的聊天界面中快速发送消息。') return true;
    if (method === 'tokenExplain' && /^(只读|读写|永久有效|有效期至 |已于 | 过期|权限：)$/.test(text)) return true;
    if (parent.type === 'AssignmentExpression' && keyName(parent.left?.property) === 'phoneContentext') return true;
  }
  if (file === '136.js' && method === 'save2Local' && /^(等|个文件\.zip)$/.test(text)) return true;
  if (file === 'components-connection.js' && method === 'matchVersionDescs' && key === 'descList') return true;
  if (file === 'app-modules.js') {
    if (backupGetters.has(propKey(nodes)) || assigned(nodes, 'buildErrMsg')) return true;
    if (assigned(nodes, 'timeFormat') && /^ (小时|分钟|秒)$/.test(text)) return true;
    if (assigned(nodes, 'checkCloudDirectorySize') && /^(当前处于云连接状态|（当前剩余|），不足以)/.test(text)) return true;
    if (keyName(parent.left?.property) === 'usbConnectTip' || fn === 'showGlobalLoading' && text === '正在取消') return true;
    if (method === 'formateRecordTime' && text === '项失败') return true;
    if (key === 'reason' && /^文件名(不能包含|过长)/.test(text) || text.startsWith('无法传输文件名包含')) return true;
    if (key === 1669 && /^(音频加载失败|网络异常)$/.test(text) && keyName(parent.test?.property) === 'onLine') return true;
  }
  if ((file === 'app-modules.js' || file === 'renderer.js') &&
      ['error','warning'].includes(fn) && keyName(call.callee.object?.property) === '$message') return true;
  // Keep the compact label and the status colours in sync with the Vuex getter.
  if (file === '136.js' && (method === 'deviceBackupStyle' ||
      key === 'defaultHeader' && text === '整机备份与恢复' ||
      keyName(parent.right?.property) === 'txt' && /^(备份与恢复手机数据|正在保存备份信息)$/.test(text))) return true;
  if (relayViews.has(file) && ['pcsuiteName','vCameraName'].includes(method) && text === 'vivo办公套件摄像头') return true;
  if (file === 'app-connection.js') {
    if (method === 'analysisPreConnectDeviceFailResason' && /^(开启|的蓝牙和WLAN开关；)$/.test(text)) return true;
    if (method === 'showExtScreenPopup' && text === '“屏幕扩展”和“键鼠协同”') return true;
    if (propKey(nodes) === 'QCLOUD' && text === '云连接') return true;
    if (method === 'disconnectPrompt' && key === 'reason' && text === '”的图片视频备份已暂停。') return true;
    if (['doBleConnect','doWlanConnect'].includes(method) && /^(手机|平板)$/.test(text)) return true;
    if (text === 'vivo办公套件摄像头' || text.endsWith('切换为USB连接</div>')) return true;
    if (key === 'text1' && text === '使用vivo办公套件发送到vivo设备') return true;
    if (nodes.some(p => p.type === 'NewExpression' && keyName(p.callee.property) === 'ErrorX') &&
        /^(无法找到手机|连接失败,请确认|连接通道正在用于|前往电脑的|为了确保连接安全)/.test(text)) return true;
  }
  if (['info','log','warn','debug','error','Error','sendTask','commonLog'].includes(fn)) return false;
  if ((allViews.has(file) || recordViews.has(file)) &&
      ['DELETE_CODE','UPDATE_CODE','SAVE_CODE','PARAME_DEFECT','SQL_ERROR_CODE','SUCCESS_CODE'].includes(key) &&
      /^(删除成功|修改成功|保存成功|参数缺失|数据库操作异常|操作成功)$/.test(text)) return true;
  if (allViews.has(file) &&
      nodes.some(p => p.type === 'AssignmentExpression' && keyName(p.left?.property) === 'HttpMessage') &&
      /^(成功|失败|webContents未找到|设备未连接|请求转发失败|请求超时|设备不支持全搜|设备全搜未授权|底座未授权|网络异常|服务器异常|不存在搜索关键字|不存在设备ID|意图识别不通过|终止解析|索引不存在，解析异常|检测到不存在 AI 占位|已存在上传中的任务|下载文件不存在|未知异常)$/.test(text)) return true;
  if (allViews.has(file) && text === '未知错误' && parent.type === 'ConditionalExpression' &&
      parent.alternate === n) return true;
  if (['main.js','app-modules.js'].includes(file)) {
    if (method === 'handleError' && /^(网络异常，请检查网络连接|网络异常，请稍后再试|请求超时，请稍后再试|服务器错误|图片上传失败|文件上传失败|链接内容获取失败|服务异常，请稍后再试|音频文件不存在，请检查录音文件|音频文件无法读取，请检查文件权限|音频文件无法访问，请检查文件权限|请求超时，请稍后重试|，请检查网络连接|，请稍后再试)$/.test(text)) return true;
    if (albumResults.has(fn) && albumTexts.has(text)) return true;
    if (fn === 'endError' && method === 'forwardRequest' && text.endsWith('失败')) return true;
  }
  if (file === 'main.js') {
    if (key === 'msg' && /^(更新包含性能优化|pdf导出成功|pdf文件导出失败|word导出成功|word文件导出失败|文件打开失败|请检查文件路径是否正确)/.test(text)) return true;
    if (fn === 'showSaveDialog' && key === 'defaultPath' && text === 'vivo办公套件 ') return true;
    if (method === 'searchComputerFiles' && text === '搜索服务未开启') return true;
  }
  // FileOperationFailureError contains substrings matched against OS errors.
  // Translate only FileOperationFailureReason and WinFileOperationText.
  if (winFileViews.has(file) && parent.type === 'AssignmentExpression' &&
      /^(NOT_FOUND|WIN_NOT_FOUND|PERMISSION_DENIED|UNKNOWN_ERROR|ERROR_SUCCESS|ERROR_CANCELLED|ERROR_BAD_NETPATH|ERROR_ACCESS_DENIED|ERROR_FILE_NOT_FOUND|ERROR_PATH_NOT_FOUND)$/.test(keyName(parent.left?.property) ?? '') &&
      /^(文件不存在|没有权限操作文件|未知错误|删除成功|用户取消了操作。|指定的网络路径无效|拒绝访问，可能是由于权限不足或文件被占用。|未找到指定的文件|指定的路径无效)$/.test(text)) return true;
  if (['135.js','app-components.js'].includes(file) &&
      key === 4862 && /^(同步开关未开启|通过链接进行分享，需要开启|同步开关后重试。)$/.test(text)) return true;
  if (file === 'app-components.js' &&
      /^(无内容|无文件|无图片|网络不可用|网络异常|网络不稳定|无笔记|无搜索内容)$/.test(text) &&
      ['content','file','image','netdisable','neterror','netstable','note','search'].includes(key)) return true;
  if (file === 'app-components.js' && /^(昨天|天前) $/.test(text)) return true;
  if (file === 'renderer.js') {
    if (method === 'showCaldavDialog' && text === '账号登录失效') return true;
    if (method === 'handleSpaceInfo' && /^(永久有效|永久生效)$/.test(text)) return true;
    if (method === 'getMergedSpace' && /^(兑换空间|权益领取空间|付费空间|连续包[月季年])$/.test(text)) return true;
  }
  if ((calendarViews.has(file) || file === 'app-modules.js') && key === 'data' && text === '创建异常') return true;
  if (file === 'app-modules.js') {
    if (assigned(nodes, 'calTitleFormat') && calendarNames.has(text)) return true;
    if (assigned(nodes, 'formatReminder') && reminderTexts.has(text)) return true;
    if (assigned(nodes, 'getReminderExce') && /^(天|小时|分钟|前)$/.test(text)) return true;
    if (assigned(nodes, 'getMeetStatusTextAndUrl') && meetingTexts.has(text)) return true;
    if (key === 7508 && /^(寿星名字|纪念内容|事件名称|试着输入“明晚7点聚餐”|准备做什么？)$/.test(text)) return true;
    if (fn === 'default' && /^(网络未连接，部分日程同步失败|Exchange日程保存失败)$/.test(text)) return true;
    if (calendarTexts.has(text) && (['checkLogin','addAccount'].includes(method) ||
        nodes.some(p => keyName(p.left?.property) === 'MESSAGE'))) return true;
  }
  if (recordViews.has(file) && !['fail_reason','error_code'].includes(key) && fn !== '$sendTask' &&
      (parent.type !== 'BinaryExpression' || parent.operator === '+')) {
    if (nodes.some(p => keyName(p.left?.property) === 'scenesTypeNameMap')) return true;
    if (recordTexts.has(text.trim())) return true;
  }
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
    if (!text || text.length > 1200 || text.startsWith('<symbol')) return;
    const punctuation = /^[，。]$/.test(text);
    if (!punctuation && !/[\u3400-\u9fff]/.test(text)) return;
    if (punctuation && !(file === 'app-modules.js' && nodes.some(p =>
        p.type === 'MethodDefinition' && /^(statusShowInfo|formateRecordTime|renderInfo)$/.test(keyName(p.key)) ||
        p.type === 'Property' && keyName(p.key) === 4526)) && !assigned(nodes, 'buildFailedMsg')) return;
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
    } else if (!punctuation && !isDisplay(nodes) && !extra(nodes, file, text)) return;
    if (start < pos) throw new Error('Unexpected order');
    offset += Buffer.byteLength(src.slice(pos, start));
    const len = Buffer.byteLength(src.slice(start, end));
    const method = keyName(nodes.findLast(p => p.type === 'MethodDefinition')?.key);
    const key = file === 'app-modules.js' ? propKey(nodes) : keyName(nodes.findLast(p => p.type === 'Property')?.key);
    const field = [offset, len, text, kind];
    if (punctuation) field.push(text === '，' ? 'comma' : src.startsWith('${',end) ? 'break' : 'period');
    else if (key === 'DEVICE_BACKUP_CARD_STATE' && /^(手机|平板)$/.test(text)) field.push('as',`备份与恢复${text}数据`);
    else if (key === 'DEVICE_BACKUP_CARD_STATE' && kind === 't') field.push('omit');
    else if (key === 'infoForConnect' && text === '自动备份') field.push('as','自动备份照片');
    else if (file === 'app-modules.js' && assigned(nodes, 'formatReminder') &&
             /^(当天|[123]天前|1周前)$/.test(text)) field.push('suffix-space');
    else if (file === 'app-modules.js' && assigned(nodes, 'getReminderExce')) field.push('prefix-space');
    else if (key === 'infoForConnect' && text === '照片') field.push('omit');
    else if (key === 'infoForConnect' && text === '个') field.push('as','个项目');
    else if (key === 'infoForConnect' && text === '正在备份' && kind === 't') field.push('suffix-space');
    else if (file === 'app-modules.js' && text === '打开' && key === 4526) field.push('as','请在设备上打开');
    else if (relayViews.has(file) && text === '开启' && src.startsWith('+e.deviceTypeDesc+',end)) field.push('as','在设备上开启');
    else if (method === 'analysisPreConnectDeviceFailResason' && text === '开启') field.push('as','开启蓝牙和WLAN');
    else if (transferViews.has(file) && /^(查看|复制|保存|访问)$/.test(text) && cloudImage(nodes,text)) field.push('lower');
    else if (assigned(nodes, 'buildFailedMsg') && kind === 't' && text === '接收失败') field.push('as','未能接收');
    else if ((transferViews.has(file) || file === 'main.js') && key === 'nickName' && text === '的' &&
             nodes.findLast(p => p.type === 'ObjectExpression')?.properties.some(p => keyName(p.key) === 'source' && p.value?.value === 'originIsland')) field.push('as','的分隔');
    else if (file === 'renderer.js' && method === 'tokenExplain' && text === ' 过期') field.push('omit');
    else if (file === 'app-modules.js' && key === 'folderName' && text === '最近删除') field.push('album-trash');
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
    if (transferViews.has(file) && n.type === 'FunctionDeclaration' && n.end-n.start < 16000 &&
        src.slice(n.start,n.end).includes('cloudDownloadImage 图片大小超限')) {
      cloudImageFunctions.add(n);
    }
    if ((transferViews.has(file) || file === 'main.js') && n.type === 'FunctionExpression' &&
        n.end-n.start < 900 && src.slice(n.start,n.end).includes('Sorry, vivo Office Kit ran into an error.')) {
      crashDialogFunctions.add(n);
    }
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
