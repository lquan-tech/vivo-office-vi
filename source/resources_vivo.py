"""Đọc và dựng lại tài nguyên giao diện, không chạy mã trong gói."""
from __future__ import annotations

from dataclasses import dataclass, field
import hashlib
import json
from pathlib import Path
import re
import shutil
import struct
import unicodedata


DATA = Path(__file__).resolve().parent
MAIN = "resources/app.asar"
REMOTE = "vivoControl/resources/app.asar"
PRIVACY = "vivoControl/depends/x64/privacy_screen_i18n.json"
CAMERA = "vivoCamera/vivoScreen.rcc"
TARGETS = (MAIN, REMOTE, PRIVACY, CAMERA)
PC = "dist/electron/"
VC = "dist/assets/lang/"
RENDERERS = ("renderer.js", "child-window.js", "module-share-preview.js",
             "camera-preview~notice-prompt.js")
HAN = re.compile(r"[\u3400-\u9fff]")
SLOTS = re.compile(r"\{[\w.]+\}|%\d+\$[sd]|%[sd]|(?<!X)XX(?!X)|(?<!Y)YY(?!Y)|!@#")


def require(ok, why):
    if not ok:
        raise ValueError(why)


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def js_json(value):
    raw = compact(value).replace(b"\\", b"\\\\").replace(b"'", b"\\'")
    return b"JSON.parse('" + raw + b"')"


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def members(node, prefix=""):
    for key, item in node["files"].items():
        if "files" in item:
            yield from members(item, prefix + key + "/")
        elif "offset" in item and not item.get("unpacked"):
            yield prefix + key, item


class Asar:
    def __init__(self, path):
        self.path = path
        with path.open("rb") as f:
            tag, size, payload, length = struct.unpack("<4I", f.read(16))
            require(tag == 4 and size == payload + 4 and 0 <= size - length - 8 < 4
                    and length < 32 * 1024**2, f"Đầu gói ASAR không hợp lệ: {path}")
            self.start = size + 8
            self.tree = json.loads(f.read(length))
        self.entries = dict(members(self.tree))
        self.ordered = sorted(self.entries.items(), key=lambda kv: (int(kv[1]["offset"]), kv[1]["size"]))
        limit = path.stat().st_size - self.start
        end = 0
        for name, item in self.ordered:
            offset = int(item["offset"])
            require(end <= offset <= offset + item["size"] <= limit, f"Sai vị trí tệp: {name}")
            end = offset + item["size"]
        self.pkg = json.loads(self.read("package.json"))

    def read(self, name):
        item = self.entries[name]
        with self.path.open("rb") as src:
            src.seek(self.start + int(item["offset"]))
            data = src.read(item["size"])
        integrity = item.get("integrity")
        if integrity:
            require(integrity["algorithm"] == "SHA256" and
                    hashlib.sha256(data).hexdigest() == integrity["hash"],
                    f"Dữ liệu không khớp với gói: {name}")
        return data

    def write(self, output, changed):
        """Keep original ordering, gaps, links and unpacked entries; only rebuild edited members."""
        edits = []
        shift = 0
        for name, entry in self.ordered:
            original_offset = int(entry["offset"])
            entry["offset"] = str(original_offset + shift)
            if name not in changed:
                continue
            raw = changed[name]
            edits.append((self.start + original_offset, entry["size"], raw))
            shift += len(raw) - entry["size"]
            entry["size"] = len(raw)
            if "integrity" in entry:
                info = entry["integrity"]
                n = info["blockSize"]
                info["hash"] = hashlib.sha256(raw).hexdigest()
                info["blocks"] = [hashlib.sha256(raw[i:i+n]).hexdigest()
                                  for i in range(0, max(len(raw), 1), n)]
        header = compact(self.tree)
        padded = (len(header) + 3) & ~3
        with output.open("xb") as dst, self.path.open("rb") as src:
            dst.write(struct.pack("<4I", 4, padded+8, padded+4, len(header)))
            dst.write(header.ljust(padded, b"\0"))
            src.seek(self.start)
            for start, old_size, data in edits:
                while src.tell() < start:
                    part = src.read(min(4*1024**2, start - src.tell()))
                    require(part, "Gói gốc đã thay đổi khi đang đọc.")
                    dst.write(part)
                src.seek(old_size, 1)
                dst.write(data)
            shutil.copyfileobj(src, dst, 4*1024**2)
        check = Asar(output)
        require(check.entries == self.entries and all(check.read(k) == v for k, v in changed.items()),
                "Không xác minh được gói mới.")


def compatible(source, translation):
    return (isinstance(translation, str) and translation.strip() and not HAN.search(translation)
            and sorted(SLOTS.findall(source)) == sorted(SLOTS.findall(translation)))


@dataclass
class Catalog:
    custom: dict = field(default_factory=dict)
    translations: dict = field(default_factory=dict)
    manual: dict = field(default_factory=lambda: json.loads((DATA / "vi.json").read_bytes()))
    index: dict = field(default_factory=lambda: json.loads((DATA / "ui.json").read_bytes()))
    totals: dict = field(default_factory=dict)
    version: str = ""
    literals: int = 0

    def __post_init__(self):
        for z, v in self.custom.items():
            require(compatible(z, v) and not re.search(r"[<>\x00]", v) and "<" not in z,
                    f"Bản dịch không hợp lệ hoặc sai biến: {z}")
        # vivo 7.2.1 so sánh nhãn nút để chọn mục cần bật đồng bộ.
        names = [self.tr(z) for z in ("原子笔记", "日历", "相册", "录音机")]
        require(len(set(names)) == len(names), "Bốn tên trong bảng đồng bộ cần khác nhau.")

    def remember(self, cn, vi):
        for k, z in cn.items():
            if compatible(z, vi.get(k)):
                self.translations.setdefault(z, vi[k])

    def tr(self, z, candidate=None):
        text = self.custom.get(z) or self.manual.get(z) or candidate or self.translations.get(z)
        if not text and not HAN.search(z):
            text = z
        require(compatible(z, text), f"Chưa có bản dịch phù hợp: {z[:120]}")
        text = unicodedata.normalize("NFC", text)
        self.translations[z] = text
        return text

    def merge(self, group, cn, vi):
        self.totals[group] = len(cn)
        return {k: self.tr(z, vi.get(k) if compatible(z, vi.get(k)) else None)
                for k, z in cn.items()}

    def labels(self, filename, data):
        item = self.index.get(filename)
        if item is None:
            return data
        require(hashlib.sha256(data).hexdigest() == item["sha256"],
                f"Phiên bản {filename} đã thay đổi. Cần cập nhật chỉ mục giao diện.")
        parts = []
        end = 0
        for offset, size, raw, kind, *form in item["fields"]:
            require(end <= offset and offset + size <= len(data), "Lỗi chỉ mục giao diện.")
            source = raw.strip()
            if len(form) == 2 and form[0] == "as":
                # Một nhãn ghép có thể cần cả câu, thay vì dịch riêng từng từ.
                source = form[1]
            elif form == ["sync-off"]:
                source = "关闭同步"
            elif form == ["permanent"]:
                source = "永久操作"
            elif form == ["album-trash"]:
                source = "相册最近删除"
            elif form == ["album-video"]:
                source = "相册录屏"
            elif form == ["weekday"]:
                source = "周" + source
            elif form == ["relative-day"]:
                source += "天"
            if form == ["comma"]:
                text = ", "
            elif form == ["period"]:
                text = "."
            elif form == ["break"]:
                text = ". "
            elif form == ["space"]:
                text = " "
            elif form == ["omit"]:
                text = ""
            else:
                text = self.tr(source)
            if form == ["lower"]:
                text = text[:1].lower() + text[1:]
            elif form == ["capital"]:
                text = text[:1].upper() + text[1:]
            elif form == ["suffix-space"]:
                text = text.rstrip() + " "
            elif form == ["prefix-space"]:
                text = " " + text.lstrip()
            if "所选XX" in source:
                require(self.tr("所选XX") in text, f"Cần giữ cụm thay số lượng: {source}")
            text = raw[:len(raw)-len(raw.lstrip())] + text + raw[len(raw.rstrip()):]
            # Chỉ ghi chuỗi tại vị trí đã được xác định bằng cây cú pháp.
            encoded = compact(text)
            if kind == "t":
                encoded = encoded[1:-1].replace(b"`", b"\\`").replace(b"${", b"\\${")
            else:
                require(kind == "q" and data[offset:offset+1] in (b'"', b"'"), "Sai vị trí chuỗi.")
            parts.extend((data[end:offset], encoded))
            end = offset + size
            self.literals += 1
        parts.append(data[end:])
        data = b"".join(parts)
        if filename.startswith(PC):
            name = filename[len(PC):]
            if name == "renderer.js":
                data = login_display(data, self)
            data = connection_display(name, data)
            data = display_templates(name, data)
            return calendar_display(name, data, self)
        return data


def bundled_locales(archive):
    """Use the bundled framework files to identify each contiguous Webpack locale group."""
    src = archive.read(PC + "renderer.js")
    modules = list(re.finditer(rb"""JSON\.parse\((?:'(\{.*?\})'|"(\{\})")\)""", src))
    result = {}
    for lang in ("zh_CN", "vi_VN"):
        loader = archive.read(PC + "locales-" + lang + ".js")
        mapping = re.findall(rb'"\./(\w+)\.json":(\d+)', loader)
        mapping.sort(key=lambda x: int(x[1]))
        names = [k.decode("ascii") for k, _ in mapping]
        framework = json.loads(archive.read(PC + f"locales/{lang}/framework.json"))
        anchor = js_json(framework)
        require(src.count(anchor) == 1, f"Không xác định được bảng {lang}.")
        pos = src.index(anchor)
        middle = next(i for i, m in enumerate(modules) if m.start() == pos)
        first = middle - names.index("framework")
        entries = modules[first:first+len(names)]
        require(len(entries) == len(names) and all(0 < b.start() - a.end() < 90
                for a,b in zip(entries, entries[1:])), f"Sai cấu trúc Webpack {lang}.")
        values = {}
        for name, match in zip(names, entries):
            raw = match[1] or match[2]
            value = json.loads(re.sub(rb"\\([\\'])", rb"\1", raw))
            require(not value or js_json(value) == match[0], f"Sai định dạng {lang}/{name}.")
            values[name] = value
        result[lang] = values
    return result["zh_CN"], result["vi_VN"]


def component_labels(src, catalog):
    tables = []
    for num in (859, 1790):
        pattern = rb"(?:^|[,{])%d:function\(\w+,\w+,\w+\)[^{}]{0,90}\{[^{}]{0,90}\.default=(\{la:.*?\}\}\})\}," % num
        m = re.search(pattern, src)
        require(m, "Không tìm thấy từ điển bộ chọn ngày và hộp thoại.")
        obj = json.loads(re.sub(rb'([,{])(\w+):', rb'\1"\2":', m[1]))
        tables.append((m, obj))
    (match, cn), (_, vi) = tables

    def join(z, v):
        if isinstance(z, dict):
            return {k: join("周日" if k == "sun" and x == "日" else x, v[k])
                    for k,x in z.items()}
        if isinstance(z, list):
            return [join(x, v[i]) for i,x in enumerate(z)]
        catalog.totals["Điều khiển"] = catalog.totals.get("Điều khiển", 0) + 1
        return catalog.tr(z, v)

    return src[:match.start(1)] + compact(join(cn, vi)) + src[match.end(1):]


def editor(archive, catalog):
    file = next(p for p in archive.entries if p.startswith(PC+"static/tinymce/")
                and p.endswith("/langs/zh_CN.js"))
    def parse(name):
        data = archive.read(name).decode("utf-8-sig")
        require(data.startswith("tinymce.addI18n("), "Gói soạn thảo không tương thích.")
        return json.loads(data[data.index("{"):data.rindex("}")].rstrip().rstrip(",") + "}")
    vi = parse(file.replace("zh_CN.js","vi_VN.js"))
    edits = {}
    # Khi mở ghi chú, bản nội địa chuyển từ zh_CN sang zh_CN_in.
    for language, title in (("zh_CN", "Soạn thảo"), ("zh_CN_in", "Soạn thảo nội địa")):
        path = file.replace("zh_CN.js", language + ".js")
        cn = parse(path)
        catalog.remember(cn, vi)
        edited = catalog.merge(title, cn, vi)
        edits[path] = f"tinymce.addI18n('{language}',".encode() + compact(edited) + b");\n"
    return edits


def replace_one(src, old, new, where):
    require(src.count(old) == 1, f"Gói không tương thích: {where}")
    return src.replace(old, new, 1)


def login_display(data, catalog):
    # Chỉ chọn ngôn ngữ trong URL của hộp đăng nhập PC, giữ nguyên vùng,
    # client_id, địa chỉ tài khoản, địa chỉ trả về và ngôn ngữ của hệ thống.
    data = replace_one(data, b'&lang=${this.lang}&pcsuite_version=${n}',
                       b'&lang=vi_VN&pcsuite_version=${n}', 'loginUrl')
    # Dữ liệu tải về thay thế nội dung dự phòng. Giữ ảnh, thứ tự và ID gốc.
    captions = {
        "devices": [catalog.tr("跨设备互联"), catalog.tr("镜像投屏、跨端管理传输文件，协同更流畅")],
        "XIAO_V": [catalog.tr("蓝心小V"), catalog.tr("智能办公助手")],
        "DATA_SYNC": [catalog.tr("多端同步数据"), catalog.tr("原子笔记、日历、相册多端同步，创作更高效")],
    }
    old = b'this.swipers=e.map(e=>({title:e.value.title,desc:e.value.desc,url:e.url,slideId:e.value.slideId}))'
    new = (b'this.swipers=e.map(e=>{const {title,desc,slideId}=e.value,labels=' + compact(captions)
           + ''',pair=title==="跨设备互联"?labels.devices:
              slideId==="XIAO_V"||title==="蓝心小V"?labels.XIAO_V:
              slideId==="DATA_SYNC"||title==="多端同步数据"||title==="数据同步"?labels.DATA_SYNC:[title,desc];
              return {title:pair[0],desc:pair[1],url:e.url,slideId}})'''.encode())
    return replace_one(data, old, new, 'loginSwiper')


def login_labels(archive):
    filename = PC + "preload-welcome.js"
    raw = archive.read(filename)
    require(hashlib.sha256(raw).hexdigest() == "e951249ffbe8d7afafa7836dc8d901445bacd14d91c28bddfb0e7ab8b1d86d7c",
            "Gói giao diện đăng nhập đã thay đổi.")
    return raw + b"\n;" + (DATA / "login-vi.js").read_bytes().replace(b"\r\n", b"\n")


def connection_display(file, data):
    """Điều chỉnh câu ghép ở nơi hiển thị, giữ kiểu thiết bị và thao tác gốc."""
    if file == "app-components.js":
        # Tab gửi dùng chung cho điện thoại và máy tính bảng. Tên tiếng Việt
        # đã bao gồm cả hai, không nối thêm “/Máy tính bảng” vào cuối nhãn.
        label = b'e._s(e.$t("fileManager.chuan-shu-dao-shou-ji-ping-ban"))'
        suffix = b'+e._s(e.isExport&&e.isBlockPad?"":"/"+e.$t("connection.ping-ban"))'
        return replace_one(data, label + suffix, label, file)
    if file == "app-modules.js":
        tail = b'${d}`,m="";switch(i){case l.BACKUP_STATUS.START:'
        data = replace_one(data, tail, tail.replace(b'${d}', b'${d.toLowerCase()}'), file)
        # Tên thiết bị đứng giữa câu. Giữ chữ hoa ở đầu tiêu đề kết nối USB.
        mid = b'+e._s(e.deviceTypeDesc)'
        require(data.count(mid) == 9, "Sai số nhãn thiết bị trong hướng dẫn sao lưu.")
        data = data.replace(mid, b'+e._s(e.deviceTypeDesc.toLowerCase())')
        stamp = b'.format("YYYY/MM/DD HH:mm")'
        for start in (b'formateRecordTime(e){', b'.dateFormatter=function(e){'):
            pos = data.index(start)
            end = data.index(b'}', pos)
            data = data[:pos] + replace_one(data[pos:end], stamp, b'.format("DD/MM/YYYY HH:mm")', file) + data[end:]
    if file in ("136.js", "components-connection.js"):
        data = replace_one(data, b'+e.deviceTypeDesc+', b'+e.deviceTypeDesc.toLowerCase()+', file)
        # Bảng Ghi chú dùng {1} nhưng lời gọi bản nội địa chỉ cấp một tham số.
        key = b'"connection.appUnavailableTipsText1",'
        data = replace_one(data, key + b'[e.deviceTypeDesc]', key + b'["",e.deviceTypeDesc.toLowerCase()]', file)
        # Chỉ đổi cách viết trong lời hướng dẫn. deviceTypeDesc còn được gửi
        # tới cửa sổ camera nên không thay giá trị chung của getter.
        pattern = (rb'("connection\.(?:superClipTips2?|notifyRelayUnavailableTips[15]|pictureRelayTips|'
                   rb'noteRelayTips|appUnavailableTipsText4|noteInterflowTips-01|shareCameraDesc|'
                   rb'cameraPreviewBtnText|shareCameraEnableCameraService)",\[)e\.deviceTypeDesc\b')
        data, count = re.subn(pattern, rb'\g<1>e.deviceTypeDesc.toLowerCase()', data)
        require(count == 15, f"Sai số nhãn chuyển tiếp: {file} ({count})")
    if file == "app-connection.js":
        data, count = re.subn(rb'\$\{t\}([^`]*`\);return i\|\|n\.isVPNOpened)',
                              rb'${t.toLowerCase()}\1', data)
        require(count == 1, "Sai mẫu hướng dẫn Bluetooth.")
        for old, new in (
            ('`当前${null==t?void 0:t.mobileDeviceName}正在连接，请稍后在发起连接。`',
             '`Thiết bị ${null==t?void 0:t.mobileDeviceName} đang kết nối. Vui lòng thử lại sau.`'),
            ('`设备占线，${o.mobileDeviceName}已连接`',
             '`Thiết bị đang bận. ${o.mobileDeviceName} đã kết nối.`'),
        ):
            data = replace_one(data, old.encode(), new.encode(), file)
    return data


def display_templates(file, data):
    """Các mẫu dùng chung giữa cửa sổ chính, cửa sổ con và bản xem trước."""
    def one(old, new):
        nonlocal data
        data = replace_one(data, old.encode(), new.encode(), file + ": " + old[:35])

    if file in ("renderer.js", "child-window.js", "module-share-preview.js", "main.js"):
        # getAppName cũng đặt tên thư mục sao lưu. Chỉ đổi tiêu đề báo lỗi.
        wrapper, module = {"renderer.js": ("o", "i"), "main.js": ("a", "r")}.get(file, ("r", "n"))
        title = f'title:{wrapper}({module}.getAppName()'
        one(title + '),message:', title + '.replace("vivo办公套件","vivo Office")),message:')
    if file in ("app-components.js", "135.js"):
        one('||"XXXX")', '||"Mục này")')
    if file in ("app-modules.js", "134.js"):
        for old, new in (('来自录音机', 'Từ ứng dụng Ghi âm'),
                         ('${t.unifiedProgress}%）。`', '${t.unifiedProgress}%).`'),
                         ('${i}。`', '${i}.`')):
            require(data.count(old.encode()) == 2, f"Sai mẫu ghi âm: {file} ({old})")
            data = data.replace(old.encode(), new.encode())
        one('`（${e.percent}%）`', '` (${e.percent}%)`')
    if file in ("renderer.js", "child-window.js", "module-share-preview.js", "app-modules-note.js"):
        date = "i" if file == "renderer.js" else "n"
        one(f'`${{{date}.getMonth()+1}}月${{{date}.getDate()}}日 ',
            f'`${{{date}.getDate()}}/${{{date}.getMonth()+1}} ')
    if file in ("renderer.js", "14.js"):
        tag = "l" if file == "renderer.js" else "i"
        one('`含有${'+tag+'.value}的笔记、待办`', '`Ghi chú và việc cần làm chứa ${'+tag+'.value}`')
        for name in (tag, "e"):
            one('`含有${'+name+'.value}的笔记`', '`Ghi chú chứa ${'+name+'.value}`')
    if file == "renderer.js":
        for source, label in (("钉钉日程", "Lịch DingTalk"), ("iCloud", "iCloud"),
                              ("飞书", "Feishu"), ("CalDAV账号", "Tài khoản CalDAV")):
            one('`'+source+'（${e.account}）`', '`'+label+' (${e.account})`')
        one(r'`意见反馈 \n${e.typeName}：${e.description}。\n反馈码：${e.extractCode}`',
            r'`Phản hồi\n${e.typeName}: ${e.description}\nMã phản hồi: ${e.extractCode}`')
        # Chỉ đổi thứ tự ngày/tháng trong danh sách gói dung lượng.
        for obj, prefix in (("l", "new Date(e.time),i="), ("i", "new Date(e.expireMills),t="),
                            ("a", "new Date(e.startTime),i=")):
            old = f'{obj}.getFullYear()+"/"+({obj}.getMonth()+1)+"/"+{obj}.getDate()'
            new = f'{obj}.getDate()+"/"+({obj}.getMonth()+1)+"/"+{obj}.getFullYear()'
            if obj == "l":
                one('`将于 ${'+old+'} 到期`', '`Hết hạn ngày ${'+new+'}`')
            one(prefix + old, prefix + new)
        one(r'${e.label.replace(/\s+/g,"")} 将于 ${t} 到期', r'${e.label.replace(/\s+/g,"")} hết hạn ngày ${t}')
        one('${u} 将于 ${i} 生效', '${u} có hiệu lực từ ${i}')
        one('${e.autoStr} 将于 ${i} 生效', '${e.autoStr} có hiệu lực từ ${i}')
        one('`将于 ${i} 生效`', '`Có hiệu lực từ ${i}`')
        one('`将于 ${i} 到期`', '`Hết hạn ngày ${i}`')
    return data


def calendar_display(file, data, catalog):
    """Định dạng ngày động sau khi kiểm tra SHA-256. Giữ dữ liệu âm lịch và phép so sánh gốc."""
    if file not in ("13.js", "36.js", "137.js", "138.js", "139.js", "148.js",
                    "167.js", "176.js", "app-components.js", "app-modules.js"):
        return data
    text = data.decode()
    week = [catalog.tr("周" + d) for d in "日一二三四五六"]
    weekdays = compact(week).decode()

    def one(old, new):
        nonlocal text
        text = replace_one(text, old, new, file + ": " + old[:32])

    def substitute(pattern, replacement, expected):
        nonlocal text
        text, count = re.subn(pattern, replacement, text)
        require(count == expected, f"Sai số vị trí định dạng ngày: {file} ({count}/{expected})")

    # Chỉ đọc trường ngày/tháng dạng số. Tên tháng và ngày tiếng Trung còn
    # được bộ chọn ngày dùng để kiểm tra tháng nhuận và ngày đầu tháng.
    def lunar(obj):
        return f'({obj}.lDay+"/"+{obj}.lMonth+({obj}.isLeap?"N":""))'

    # Các màn hình sự kiện so sánh kết quả formatRepeatRule với ba nhãn
    # đặc biệt. Dịch cả hai đầu, không đụng đến bộ phân tích RRULE.
    if file == "app-modules.js":
        one('),o.join("")+', '),o.join(" ")+')
        for cn, vi in (("天", "ngày"), ("周", "tuần"), ("月", "tháng"), ("年", "năm")):
            one('r+=`每${a}' + cn + '`', 'r+=`Mỗi ${a?a+" ":""}' + vi + '`')
        one('t.formatWeekly(e.BYDAY).join("、")', 't.formatWeekly(e.BYDAY).join(", ")')
        one('e.BYMONTHDAY.map(e=>e+"日").join("、")', 'e.BYMONTHDAY.map(e=>"ngày "+e).join(", ")')
        one('r+=`(${t.formatWeekly', 'r+=` (${t.formatWeekly')
        one('r+=`(${e.BYMONTHDAY', 'r+=` (${e.BYMONTHDAY')
        one('r+="(",-1===e.num?r+="最后一个"', 'r+=" (",-1===e.num?r+=e.weekly?"lần cuối: ":"cuối tháng"')
        one('r+=o(e.weekly)+")"', 'r+=(e.weekly?o(e.weekly):"")+")"')
        one('r+="最后一个",a=a.substring(2)', 'r+="lần cuối: ",a=a.substring(2)')
        for num in ("e.num", "a.substring(0,1)"):
            one('r+=`第${n.calendar.nStr1[' + num + ']}个`', 'r+=`lần ${' + num + '}: `')
    if file in ("137.js", "138.js"):
        for old, new in (("每年", "Mỗi năm"), ("每月(最后一个自然日)", "Mỗi tháng (cuối tháng)"),
                         ("每周(周一、周二、周三、周四、周五)", "Mỗi tuần (" + ", ".join(week[1:6]) + ")")):
            substitute('"' + re.escape(old) + '"==', lambda _: compact(new).decode() + "==",
                       2 if file == "137.js" else 3)

    if file in ("36.js", "137.js"):
        var = "n" if file == "36.js" else "i"
        one(f"ncWeek:{var}.ncWeek.substring(2)", f"ncWeek:{weekdays}[{var}.nWeek%7]")
        one(f"nlTitleStr:{var}.IMonthCn+{var}.IDayCn", "nlTitleStr:" + lunar(var))
        one("t.IMonthCn+t.IDayCn", lunar("t"))
        one(f'{var}=t.IDayCn,"初一"===t.IDayCn&&({var}=t.IMonthCn+"")',
            f'{var}=String(t.lDay),"初一"===t.IDayCn&&({var}={lunar("t")})')
    if file in ("137.js", "138.js"):
        substitute(r'\w\.calendar\.nStr1\[(\w\.day\(\))\]',
                   lambda m: weekdays + "[" + m[1] + "]", 3 if file == "137.js" else 6)
    if file in ("138.js", "148.js"):
        var = "i" if file == "138.js" else "s"
        one(f'`${{{var}.IMonthCn}}${{{var}.IDayCn}}`', lunar(var))
        one('`${String(t.month()+1).padStart(2,"0")}/${String(t.date()).padStart(2,"0")}`',
            '`${String(t.date()).padStart(2,"0")}/${String(t.month()+1).padStart(2,"0")}`')
    if file == "138.js":
        one('this.lunar=-1!=t?t.IMonthCn+t.IDayCn', 'this.lunar=-1!=t?' + lunar("t"))
        one('"weekly","周"+i[s.day()]', '"weekly",' + weekdays + '[s.day()]')
        substitute(r't\.date\.year\+"(?:[^"\\]|\\.)*"\+t\.date\.month\+"(?:[^"\\]|\\.)*"\+t\.date\.date\+"(?:[^"\\]|\\.)*"',
                   't.date.date+"/"+t.date.month+"/"+t.date.year', 1)
    if file in ("13.js", "app-components.js"):
        one('weekly:"周"+r.calendar.nStr1[e.day()]', 'weekly:' + weekdays + '[e.day()]')
    if file == "13.js":
        one('`${i.yearCn}年${i.monthCn}${i.dateCn}${i.weekly}`',
            '`${i.lDate}/${i.lMonth}${i.isLeap?"N":""}/${i.lYear} ${i.weekly}`')
        one('`${i.year}年${i.month}月${i.date}日${i.weekly}`', '`${i.date}/${i.month}/${i.year} ${i.weekly}`')
        # Đổi tên thứ khi hiển thị, giữ i để kiểm tra cuối tuần.
        substitute(r'\$\{i\}\)`(?=:""\),value:"FREQ=WEEKLY;|,value:`FREQ=MONTHLY;)',
                   lambda _: '${' + weekdays + '[e.day()]})`', 2)
        one('${r.calendar.nStr1[a]}', '${a}')
        one('`(${e.date()}', '` (ngày ${e.date()}')
        one('`(${e.format(', '` (${e.format(')
        one('`(${s}${l})`', '` (${s}${l})`')
    if file == "app-components.js":
        one('${t.IMonthCn}</b>`:t.IDayCn}return e.text',
            '${' + lunar("t") + '}</b>`:String(t.lDay)}return e.text')
    if file == "167.js":
        one('d=t[0]+"月"+t[1]+"日"', 'd=t[1]+"/"+t[0]')
    if file == "176.js":
        one('nlYear=a.gzYear+a.Animal+"年"', 'nlYear="Âm lịch "+a.lYear')
        one('nlYear=`伊斯兰历${a}年`', 'nlYear=`Lịch Hồi giáo ${a}`')

    # Trong các nhãn lặp, đổi ngày tháng sang dạng d/m[/yyyy] tại chỗ hiển thị.
    # Không sửa tham số của solar2lunar, quy tắc lặp hoặc thời gian sự kiện.
    counts = {"13.js": 1, "137.js": 3, "138.js": 6, "139.js": 1}
    if file in counts:
        def date_label(m):
            value = lunar("viDate")
            if m[1]:
                value += '+"/"+viDate.lYear'
            return " viDate" + m[4] + "${" + value + "}"

        substitute(r'\{(IYearCn:\w,)?IMonthCn:(\w),IDayCn:(\w)\}'
                   r'(=[\w.]+\.solar2lunar\([^;]{1,100}\);.{0,512}?)'
                   r'(?:\$\{\w\}年)?\$\{\2\}\$\{\3\}', date_label, counts[file])
    return text.encode()


def app_edits(archive, catalog):
    require(archive.pkg["name"] == "pcsuite" and archive.pkg["version"] == "7.2.1",
            "Công cụ này hỗ trợ vivo PC Suite 7.2.1 bản Trung Quốc.")
    catalog.version = archive.pkg["version"]
    cn, vi = bundled_locales(archive)
    for group, data in cn.items():
        catalog.remember(data, vi.get(group, {}))
    tiny = editor(archive, catalog)
    tables = {g: catalog.merge(g, data, vi.get(g, {})) for g,data in cn.items() if data}
    components = PC + "app-components.js"
    edits = {PC+"locales/zh_CN/framework.json": compact(tables["framework"]), **tiny,
             PC+"preload-welcome.js": login_labels(archive),
             components: component_labels(catalog.labels(components, archive.read(components)), catalog)}
    for path in catalog.index.keys() | {PC + p for p in RENDERERS}:
        if not path.startswith(PC) or path == components:
            continue
        data = catalog.labels(path, archive.read(path))
        if path[len(PC):] in RENDERERS:
            for group, translated in tables.items():
                data = replace_one(data, js_json(cn[group]), js_json(translated), path + ": " + group)
        edits[path] = data
    html = ("index.html", "camera-preview.html", "child-window.html", "module-share-preview.html",
            "notice-prompt.html", "static/html/load.html", "static/html/pdf.html")
    for filename in html:
        path = PC + filename
        text = archive.read(path).decode("utf-8")
        for z in ("vivo办公套件", "正在开启...", "模块分享预览", "正在加载...", "请使用其他现代浏览器以获取最佳体验。"):
            if z in text:
                text = text.replace(z, catalog.tr(z))
        edits[path] = text.encode("utf-8")
    return edits


def control_edits(archive, catalog):
    require(archive.pkg["name"] == "vcontrol" and archive.pkg["version"] == "3.0.6",
            "Bản vivoControl chưa được hỗ trợ.")
    cn, vi = (json.loads(archive.read(VC + p + ".json")) for p in ("vzh_rCN", "vvi"))
    translated = {}
    for group, data in cn.items():
        catalog.remember(data, vi[group])
        translated[group] = catalog.merge("PC từ xa / " + group, data, vi[group])
    edits = {VC+"vzh_rCN.json": compact(translated)}
    bundles = {"dist/renderer.js", "dist/preload-allownInBackground.js", "dist/preload-macAuth.js"}
    for path in bundles | catalog.index.keys():
        if path.startswith(PC):
            continue
        data = catalog.labels(path, archive.read(path))
        if path in bundles:
            data = replace_one(data, js_json(cn), js_json(translated), path)
        edits[path] = data
    name = "dist/static/html/monitor.html"
    edits[name] = archive.read(name).replace("远程控制".encode(), catalog.tr("远程控制").encode())
    return edits


def privacy_edits(raw, catalog):
    data = json.loads(raw)
    rows = {item["language"]:item for item in data["i18n"]}
    for k in ("title", "content"):
        rows["vzh_rCN"][k] = catalog.merge("Riêng tư / "+k, rows["vzh_rCN"][k], rows["vvi"][k])
    return compact(data)


def camera_edits(raw, catalog):
    # Qt RCC v2: the first resource is an uncompressed JSON entry. Offsets are big-endian.
    magic, version, tree, data, names = struct.unpack_from(">4s4I", raw)
    require(magic == b"qres" and version == 2 and data == 20 and data < names < tree
            and (len(raw)-tree) % 22 == 0, "Gói camera không tương thích.")
    size, = struct.unpack_from(">I", raw, data)
    end = data + 4 + size
    require(end <= names, "Kích thước từ điển camera không hợp lệ.")
    original = json.loads(raw[data+4:end])
    replacement = compact(catalog.merge("Camera", original, {}))
    delta = len(replacement) - size
    table = bytearray(raw[tree:])
    found = False
    for i in range(0, len(table), 22):
        name, flags, _, _, offset = struct.unpack_from(">IHHHI", table, i)
        if flags & 2:  # folder
            continue
        if offset:
            require(end <= data+offset < names, "Lỗi bảng tài nguyên camera.")
            struct.pack_into(">I", table, i+10, offset+delta)
        else:
            n, = struct.unpack_from(">H", raw, names+name)
            start = names+name+6
            require(flags == 0 and raw[start:start+n*2].decode("utf-16be") ==
                    "vcamera_selector_strings.json", "Sai tên tài nguyên camera.")
            found = True
    require(found, "Không có bảng chọn camera.")
    return struct.pack(">4s5I", magic, version, tree+delta, data, names+delta, len(replacement)) + \
        replacement + raw[end:tree] + table


def build(name, source, catalog, output=None):
    if name in (MAIN, REMOTE):
        archive = Asar(source)
        edits = (app_edits if name == MAIN else control_edits)(archive, catalog)
        if output:
            archive.write(output, edits)
        return len(edits)
    fn = {PRIVACY: privacy_edits, CAMERA: camera_edits}[name]
    data = fn(source.read_bytes(), catalog)
    if output:
        with output.open("xb") as dst:
            dst.write(data)
        require(output.read_bytes() == data, "Không xác minh được " + name)
    return 1
