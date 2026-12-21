"""Giao diện tiếng Việt và dòng lệnh cho vivo Office trên Windows."""
import argparse
import ctypes
import json
import os
from pathlib import Path
import queue
import subprocess
import sys
import threading
import tkinter as tk
from tkinter import filedialog, messagebox, ttk
import unicodedata

from installer import BACKUP, inspect, install
from resources_vivo import Catalog, DATA


FROZEN = getattr(sys, "frozen", False)
HOME = Path(sys.executable).parent if FROZEN else Path(__file__).resolve().parent.parent
CUSTOM = HOME/"tuy-chinh.json"
DEFAULT = Path(os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"))/"pcsuite"
BG, FG, MUTED, BLUE = "#f2f5fa", "#182743", "#50617b", "#1256ce"


def overrides():
    return json.loads(CUSTOM.read_text(encoding="utf-8-sig")) if CUSTOM.exists() else {}


def stats(cat):
    return f"{sum(cat.totals.values()):,} mục từ điển  •  {cat.literals:,} vị trí nhãn giao diện".replace(",", ".")


def plain(s):
    return "".join(c for c in unicodedata.normalize("NFD", s.casefold().replace("đ", "d"))
                   if not unicodedata.combining(c))


def edit(parent, cat, saved):
    win = tk.Toplevel(parent)
    win.title("Từ điển · vivo Office")
    win.geometry("850x590")
    win.minsize(640, 450)
    win.transient(parent)
    win.grab_set()
    box = ttk.Frame(win, padding=16)
    box.pack(expand=True, fill="both")
    box.columnconfigure(0, weight=1)
    box.rowconfigure(2, weight=1)
    ttk.Label(box,text="Tìm theo tiếng Trung hoặc tiếng Việt (có thể gõ không dấu)").grid(sticky="w")
    search = tk.StringVar()
    entry = ttk.Entry(box, textvariable=search)
    entry.grid(row=1, column=0, sticky="ew", pady=8)
    entry.focus_set()
    table = ttk.Treeview(box, columns=("zh","vi"), show="headings", selectmode="browse")
    table.heading("zh",text="Bản gốc")
    table.heading("vi",text="Tiếng Việt")
    table.column("zh",width=275)
    table.column("vi",width=480)
    scrollbar = ttk.Scrollbar(box, command=table.yview)
    table.configure(yscrollcommand=scrollbar.set)
    table.grid(row=2, column=0, sticky="nsew")
    scrollbar.grid(row=2, column=1, sticky="ns")
    label = ttk.Label(box, text="Chọn một dòng để sửa bản dịch.", wraplength=600)
    label.grid(row=3, column=0, sticky="w", pady=8)
    text = tk.Text(box,height=4,wrap="word",font=("Segoe UI",10), padx=8,pady=6)
    text.grid(row=4, column=0, sticky="ew")
    bar = ttk.Frame(box)
    bar.grid(row=5, column=0,sticky="ew",pady=(10,0))
    feedback = ttk.Label(bar, text="Giữ nguyên các biến như {0}, XX, YY.")
    feedback.pack(side="left")
    keys = sorted(cat.translations)
    custom = overrides()
    lookup = [plain(k+"\n"+cat.translations[k]) for k in keys]

    def refresh(*_):
        table.delete(*table.get_children())
        query = plain(search.get().strip())
        for i, pair in enumerate(lookup):
            if query in pair:
                k = keys[i]
                table.insert("", "end", iid=str(i), values=(k,cat.translations[k]))
        select()

    def select(*_):
        text.delete("1.0","end")
        sel = table.selection()
        if sel:
            k = keys[int(sel[0])]
            label.config(text=k)
            text.insert("1.0",cat.translations[k])
        else:
            label.config(text="Chọn một dòng để sửa bản dịch.")

    def save():
        if not table.selection():
            return
        idx = int(table.selection()[0])
        k = keys[idx]
        v = text.get("1.0","end-1c")
        try:
            pending = dict(custom)
            pending[k] = v
            Catalog(pending)
            temp = CUSTOM.with_suffix(".json.tmp")
            temp.write_text(json.dumps(pending, indent=2, ensure_ascii=False),encoding="utf-8")
            os.replace(temp,CUSTOM)
        except Exception as exc:
            messagebox.showerror("Không lưu được",str(exc),parent=win)
            return
        cat.translations[k] = custom[k] = v
        lookup[idx] = plain(k+"\n"+v)
        table.item(str(idx),values=(k,v))
        feedback.config(text="Đã lưu. Áp dụng trong lần Việt hóa kế tiếp.")
        saved()

    table.bind("<<TreeviewSelect>>", select)
    search.trace_add("write",refresh)
    ttk.Button(bar, text="Đóng", command=win.destroy).pack(side="right")
    ttk.Button(bar, text="Lưu bản dịch", command=save).pack(side="right",padx=8)
    refresh()


class Window:
    def __init__(self, root, folder):
        self.root = root
        self.events = queue.SimpleQueue()
        self.busy = False
        self.cat = None
        self.active = False
        root.title("Việt hóa vivo Office")
        icon = DATA/"vi.ico"
        if icon.is_file() and os.name == "nt":
            root.iconbitmap(default=str(icon))
        root.configure(bg=BG)
        root.resizable(True,False)
        root.option_add("*Font", "{Segoe UI} 10")
        style = ttk.Style()
        style.theme_use("clam")
        style.configure(".",font=("Segoe UI",10),foreground=FG)
        style.configure("Treeview", rowheight=30,background="white",fieldbackground="white")
        style.configure("TButton",padding=(14,8),borderwidth=0,background="#e1e9f6")
        style.map("TButton", background=[("active","#d4dfef")])
        style.configure("Accent.TButton",background=BLUE, foreground="white",
                        font=("Segoe UI Semibold",10))
        style.map("Accent.TButton", background=[("disabled","#bdcbe1"),("active","#1144a5")],
                  foreground=[("disabled","white")])
        style.configure("TEntry",padding=7)
        style.configure("TProgressbar",background=BLUE, troughcolor="#dce5f3", borderwidth=0)
        outer = tk.Frame(root,bg=BG,padx=24,pady=22)
        outer.pack(fill="both", expand=True)
        self.line(outer,"vivo Office  /  PC Suite 7.2.1    ·    Việt hóa 1.2.0",BLUE,10,True)
        self.line(outer,"Việt hóa giao diện",FG,21,True)
        self.line(outer,"Thoát ứng dụng ở khay hệ thống trước khi cài hoặc khôi phục.",MUTED)
        block = tk.Frame(outer,bg="white",padx=18,pady=16)
        block.pack(fill="x",pady=(17,12))
        self.line(block,"Thư mục cài đặt",FG,10,True)
        row = tk.Frame(block,bg="white")
        row.pack(fill="x",pady=(6,13))
        self.path = tk.StringVar(value=str(folder))
        self.pathbox = ttk.Entry(row, textvariable=self.path, width=52)
        self.pathbox.pack(side="left",fill="x",expand=True,padx=(0,10))
        self.pick = ttk.Button(row,text="Chọn…",command=self.choose)
        self.pick.pack(side="right")
        self.status = self.line(block,"Sẵn sàng",BLUE,11,True)
        self.detail = self.line(block,"Chọn thư mục chứa pcsuite.exe.",MUTED)
        self.progress = ttk.Progressbar(block, mode="indeterminate",length=360)
        self.progress.pack(fill="x",pady=(12,0))
        self.hint = self.line(outer,"Bản gốc được lưu trong pcsuite\\"+BACKUP+".",MUTED,9)
        actions = tk.Frame(outer,bg=BG)
        actions.pack(fill="x",pady=(14,0))
        self.scan = ttk.Button(actions,text="Quét",command=lambda:self.start("scan"))
        self.scan.pack(side="left")
        self.editor = ttk.Button(actions,text="Từ điển",command=self.dictionary)
        self.editor.pack(side="left",padx=8)
        self.apply = ttk.Button(actions,text="Việt hóa",style="Accent.TButton",
                                command=lambda:self.start("update" if self.active else "apply"))
        self.apply.pack(side="right")
        self.restore = ttk.Button(actions,text="Khôi phục",command=lambda:self.start("restore"))
        self.restore.pack(side="right",padx=8)
        self.path.trace_add("write",self.changed)
        root.protocol("WM_DELETE_WINDOW",self.close)
        self.controls()
        root.update_idletasks()
        root.minsize(root.winfo_reqwidth(),root.winfo_reqheight())
        root.after(100,lambda:self.start("scan"))

    @staticmethod
    def line(parent,text,color,size=10,bold=False):
        label = tk.Label(parent,text=text,bg=parent.cget("bg"),fg=color, anchor="w",justify="left",
                         font=("Segoe UI Semibold" if bold else "Segoe UI",size))
        label.pack(fill="x")
        return label

    def controls(self):
        self.apply.configure(text="Cập nhật" if self.active else "Việt hóa")
        for button,enabled in ((self.pathbox,True),(self.pick,True),(self.scan,True),
                               (self.editor,self.cat),(self.apply,self.cat),
                               (self.restore,self.active)):
            button.configure(state="normal" if enabled and not self.busy else "disabled")

    def changed(self,*_):
        self.cat = None
        self.active = False
        self.status.config(text="Nhấn Quét để kiểm tra thư mục.")
        self.detail.config(text="Chọn thư mục chứa pcsuite.exe.")
        self.controls()

    def choose(self):
        path = filedialog.askdirectory(parent=self.root,title="Chọn thư mục pcsuite")
        if path:
            self.path.set(str(Path(path)))
            self.start("scan")

    def dictionary(self):
        edit(self.root,self.cat,lambda:self.hint.config(
            text="Đã lưu tùy chỉnh. "+("Nhấn Cập nhật để áp dụng." if self.active
                                      else "Nhấn Việt hóa để áp dụng.")))

    def close(self):
        if not self.busy:
            self.root.destroy()

    def start(self,action):
        if self.busy:
            return
        folder = Path(self.path.get().strip().strip('"')).resolve()
        self.busy = True
        self.controls()
        self.progress.configure(mode="indeterminate",value=0)
        self.progress.start(12)
        self.status.config(text="Đang xử lý…",fg=BLUE)
        self.detail.config(text="Vui lòng chờ trong giây lát.")
        def work():
            log = lambda t:self.events.put(("progress",t))
            try:
                if action == "scan":
                    cat,active = inspect(folder,overrides(),log)
                elif action == "restore":
                    install(folder,{},True,log)
                    cat,active = self.cat,False
                else:
                    cat,active = install(folder,overrides(),log=log,update=action=="update"),True
                self.events.put(("done",(cat,active)))
            except Exception as e:
                self.events.put(("fail",e))
        threading.Thread(target=work,daemon=True).start()
        self.root.after(60,self.poll,action,folder)

    def poll(self,action,folder):
        while not self.events.empty():
            kind,data = self.events.get()
            if kind == "progress":
                self.status.config(text=data)
                continue
            self.progress.stop()
            self.busy = False
            if kind == "done":
                self.cat,self.active = data
                text = {"apply":"Đã Việt hóa. Bạn có thể mở lại vivo Office.",
                        "update":"Đã cập nhật. Bạn có thể mở lại vivo Office.",
                        "restore":"Đã khôi phục bản gốc.",
                        "scan":"Đang dùng bản Việt hóa" if self.active else "Đã tìm thấy bản tương thích"}[action]
                self.status.config(text=text,fg="#087657")
                self.detail.config(text=stats(self.cat) if self.cat else "Nhấn Quét để kiểm tra.")
                self.hint.config(text="Bản gốc được lưu trong pcsuite\\"+BACKUP+".")
                self.progress.configure(mode="determinate",value=100)
            else:
                self.status.config(text="Chưa thể hoàn tất.",fg="#a83434")
                self.detail.config(text="Kiểm tra thư mục và thử lại.")
                self.active = (folder/BACKUP/"active.json").is_file()
                if action=="scan":
                    self.cat = None
                if isinstance(data,PermissionError) and FROZEN and not ctypes.windll.shell32.IsUserAnAdmin():
                    if messagebox.askyesno("Quyền quản trị",
                            "Windows cần quyền quản trị để ghi vào thư mục này.\nMở lại công cụ với quyền quản trị? Sau đó nhấn lại nút vừa chọn."):
                        args = subprocess.list2cmdline(["--root",str(folder)])
                        os.environ["PYINSTALLER_RESET_ENVIRONMENT"] = "1"
                        code = ctypes.windll.shell32.ShellExecuteW(None,"runas",sys.executable,args,str(HOME),1)
                        if code > 32:
                            self.root.destroy()
                            return
                else:
                    messagebox.showerror("Việt hóa vivo Office",str(data) or type(data).__name__)
            self.controls()
            return
        self.root.after(60,self.poll,action,folder)


def main():
    parser = argparse.ArgumentParser(description="Việt hóa vivo Office 7.2.1")
    parser.add_argument("--root", type=Path, default=DEFAULT)
    parser.add_argument("action", nargs="?", choices=("scan","apply","update","restore"))
    args = parser.parse_args()
    if args.action:
        if args.action == "scan":
            cat,active = inspect(args.root,overrides())
            print(stats(cat),"•","Đã cài" if active else "Chưa cài")
        elif args.action == "restore":
            install(args.root,{},True)
        else:
            print(stats(install(args.root,overrides(),update=args.action=="update")))
        return
    if os.name == "nt":
        ctypes.windll.user32.SetProcessDPIAware()
    root = tk.Tk()
    Window(root,args.root)
    root.mainloop()


if __name__ == "__main__":
    main()
