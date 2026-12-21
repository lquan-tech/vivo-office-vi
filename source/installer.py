"""Giao dịch cài đặt và khôi phục cho đúng các gói tài nguyên đã biết."""
from contextlib import contextmanager
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from uuid import uuid4

from resources_vivo import Catalog, MAIN, REMOTE, PRIVACY, CAMERA, TARGETS, build, digest, require


BACKUP = "_VietHoa_vivo"
NAMES = {MAIN:"vivo Office", REMOTE:"Điều khiển PC", PRIVACY:"Màn hình riêng tư",
         CAMERA:"Chọn camera"}


def safe(root, name):
    p = root / name
    require(p.resolve() == p.absolute(), f"Không hỗ trợ đường dẫn liên kết: {p}")
    return p


def read_state(root):
    path = safe(root, BACKUP+"/active.json")
    if not path.exists():
        return {}
    data = json.loads(path.read_bytes())
    require(isinstance(data, dict) and MAIN in data and set(data) <= set(TARGETS),
            "Thông tin sao lưu không hợp lệ.")
    for entry in data.values():
        require(set(entry) == {"old","new"} and
                all(re.fullmatch("[0-9a-f]{64}", s) for s in entry.values()),
                "Thiếu mã kiểm tra bản sao lưu.")
    return data


def original(root, entry):
    path = safe(root, BACKUP+"/"+entry["old"]+".bak")
    require(path.is_file() and digest(path) == entry["old"], f"Bản sao lưu không khớp: {path}")
    return path


def check_running():
    if os.name != "nt":
        return
    names = {"pcsuite.exe", "pcsuite_.exe", "vivocontrol.exe", "vcamera.exe",
             "vivoscreen.exe", "pcmode.exe", "phonecall.exe"}
    result = subprocess.run([os.path.join(os.environ["SystemRoot"], "System32", "tasklist.exe"),
                             "/FO", "CSV", "/NH"], capture_output=True, timeout=20,
                            creationflags=subprocess.CREATE_NO_WINDOW, check=True)
    active = {line.split(b'",',1)[0].strip(b'"').decode("ascii","ignore").lower()
              for line in result.stdout.splitlines()} & names
    require(not active, "Hãy thoát vivo Office ở khay hệ thống rồi thử lại. Đang chạy: "
            + ", ".join(sorted(active)))


@contextmanager
def lock(folder):
    folder.mkdir(exist_ok=True)
    with safe(folder,"install.lock").open("a+b") as f:
        if os.name == "nt":
            import msvcrt
            f.seek(0)
            try:
                msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
            except OSError as exc:
                raise ValueError("Một bản công cụ khác đang hoạt động.") from exc
        yield


@contextmanager
def staging(folder):
    # Python 3.13 tạo TemporaryDirectory với ACL riêng cho tài khoản quản trị.
    # Tệp chuyển bằng os.replace giữ ACL của nơi tạo. Tạo thư mục thường để
    # tệp sao lưu và nhật ký kế thừa quyền đọc của thư mục ứng dụng.
    work = folder / ("work-" + uuid4().hex)
    work.mkdir(mode=0o777)
    try:
        yield work
    finally:
        shutil.rmtree(work)


def replace_resource(source, target):
    """Giữ quyền truy cập của tệp ứng dụng khi thay nội dung trên Windows."""
    if os.name != "nt":
        os.replace(source, target)
        return
    import ctypes
    from ctypes import wintypes
    replace = ctypes.WinDLL("kernel32", use_last_error=True).ReplaceFileW
    replace.argtypes = (wintypes.LPCWSTR, wintypes.LPCWSTR, wintypes.LPCWSTR,
                        wintypes.DWORD, ctypes.c_void_p, ctypes.c_void_p)
    replace.restype = wintypes.BOOL
    # Không bỏ qua lỗi sao chép DACL.
    if not replace(str(target), str(source), None, 0, None, None):
        raise ctypes.WinError(ctypes.get_last_error())


def validate(root, state):
    for name, entry in state.items():
        require(digest(safe(root, name)) in (entry["old"],entry["new"]),
                f"{name} đã thay đổi, có thể do cập nhật. Đã dừng để tránh ghi đè.")


def inspect(root, custom, log=print):
    root = root.resolve()
    state = read_state(root)
    validate(root, state)
    cfg = safe(root, "resources/build-config.json")
    require(safe(root, MAIN).is_file() and cfg.is_file(), "Hãy chọn thư mục cài đặt pcsuite.")
    require(json.loads(cfg.read_bytes()).get("IS_EXPORT") is False, "Cần bản nội địa Trung Quốc.")
    cat = Catalog(custom)
    for name in TARGETS:
        if name == MAIN or safe(root, name).is_file():
            log("Kiểm tra: " + NAMES[name])
            build(name, original(root, state[name]) if name in state else root/name, cat)
    return cat, bool(state)


def restore_files(root, state, stage):
    # Kiểm tra đủ tất cả bản gốc trước khi thay bất cứ tệp nào.
    for i,(name, entry) in enumerate(state.items()):
        dst = stage/f"restore-{i}"
        shutil.copyfile(original(root, entry), dst)
        require(digest(dst) == entry["old"], "Không sao chép được bản gốc.")
    validate(root, state)
    for i,(name, entry) in enumerate(state.items()):
        target = safe(root, name)
        if digest(target) != entry["old"]:
            replace_resource(stage/f"restore-{i}", target)
        require(digest(target) == entry["old"], "Khôi phục chưa xong: "+name)
    (root/BACKUP/"active.json").unlink()


def install(root, custom, restore=False, log=print, *, update=False):
    root = root.resolve()
    require(safe(root, MAIN).is_file(), "Không tìm thấy vivo PC Suite.")
    check_running()
    folder = safe(root, BACKUP)
    with lock(folder), staging(folder) as stage:
        state = read_state(root)
        validate(root, state)
        if restore:
            require(state, "Chưa có bản Việt hóa do công cụ này cài đặt.")
            log("Đang kiểm tra bản sao lưu và khôi phục…")
            restore_files(root, state, stage)
            return
        require(bool(state) == update, "Trạng thái cài đặt đã thay đổi. Hãy quét lại.")
        previous, state = state, {}
        cfg = safe(root, "resources/build-config.json")
        require(json.loads(cfg.read_bytes()).get("IS_EXPORT") is False,
                "Chỉ hỗ trợ bản nội địa Trung Quốc.")
        names = [n for n in TARGETS if safe(root,n).is_file()]
        required = 2*sum((root/n).stat().st_size for n in names) + 64*1024**2
        require(shutil.disk_usage(root).free >= required, "Cần khoảng 1,1 GB dung lượng trống.")
        cat = Catalog(custom)
        for i,name in enumerate(names):
            log("Sao lưu và dịch: "+NAMES[name])
            if name in previous:
                backup = original(root, previous[name])
                fingerprint = previous[name]["old"]
            else:
                src = root/name
                fingerprint = digest(src)
                backup = safe(folder, fingerprint+".bak")
                if not backup.exists():
                    temp = stage/"copy"
                    shutil.copyfile(src,temp)
                    require(digest(temp) == fingerprint, "Tệp gốc thay đổi khi sao lưu.")
                    os.replace(temp, backup)
                require(digest(backup) == fingerprint, "Bản sao lưu không khớp với "+name)
            dst = stage/str(i)
            build(name, backup, cat, dst)
            state[name] = {"old":fingerprint, "new":digest(dst)}
        check_running()
        if previous:
            # Chỉ thay bản cũ sau khi đã dựng thành công tất cả gói mới.
            # Dùng bản gốc làm mốc chuyển tiếp giữa hai nhật ký cài đặt.
            log("Đang cập nhật từ bản sao lưu gốc…")
            restore_files(root, previous, stage)
            check_running()
        log("Kiểm tra và áp dụng bản dịch…")
        validate(root, state)
        # Nhật ký được ghi trước khi thay tệp: nếu mất điện, vẫn dùng được Khôi phục.
        manifest = stage/"active.json"
        manifest.write_text(json.dumps(state,indent=2),encoding="utf-8")
        os.replace(manifest, folder/"active.json")
        try:
            for i,(name, entry) in enumerate(state.items()):
                target = safe(root, name)
                require(digest(target) == entry["old"], "Tệp đã thay đổi: "+name)
                replace_resource(stage/str(i), target)
                require(digest(target) == entry["new"], "Ghi không thành công: "+name)
        except Exception:
            log("Đang hoàn tác…")
            restore_files(root, state, stage)
            raise
        return cat
