const canSave = "serviceWorker" in navigator && window.isSecureContext;
const standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;

if (canSave) {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:calc(env(safe-area-inset-top,0px) + 74px);right:14px;z-index:8;font:14px system-ui;color:#f9e6be";
  const shadow = host.attachShadow({mode:"open"});
  shadow.innerHTML = `<style>
  button {font:inherit;color:inherit;background:#0a1e35;border:1px solid #d9c59880;border-radius:24px;padding:9px 13px;cursor:pointer}
  dialog {box-sizing:border-box;width:min(90vw,410px);color:#f9e6be;background:#0a1e35;border:1px solid #d9c59880;border-radius:18px;padding:20px;line-height:1.55;font:15px/1.55 system-ui}
  dialog::backdrop {background:#020918bd} h2 {margin-top:0;font-size:19px} progress {width:100%}
  </style>
  <button id="open">离线游玩</button>
  <dialog>
    <h2>离线游玩</h2>
    <p id="instructions"></p>
    <p id="status" role="status"></p>
    <progress hidden aria-label="离线下载进度"></progress>
    <form method="dialog"><button>关闭</button> <button id="save" type="button">下载到主屏幕</button></form>
    <p><a href="./Moonlit-Bay-Offline.html" download style="color:inherit">下载 Windows 完整版 HTML</a></p>
  </dialog>`;
  document.body.append(host);
  const get = selector => shadow.querySelector(selector);
  const dialog = get("dialog");
  const status = get("#status");
  const save = get("#save");
  const progress = get("progress");
  get("#instructions").textContent = standalone
    ? "下载完成后，即可在断网时从主屏幕打开月光岛。"
    : "在 iPhone 上，请先用 Safari 打开此页，从分享菜单选「添加到主屏幕」，再点主屏幕的月光岛图标下载。";
  let registration;
  async function worker() {
    registration ??= await navigator.serviceWorker.register("./offline-worker.js");
    if (registration.active) return registration.active;
    return (await navigator.serviceWorker.ready).active;
  }

  function request(active, type, receive) {
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel();
      let timeout;
      const finish = (handler, value) => {
        clearTimeout(timeout);
        channel.port1.close();
        handler(value);
      };
      const resetTimeout = () => {
        clearTimeout(timeout);
        timeout = setTimeout(() => finish(reject, new Error("下载响应超时，请检查网络后重试。")), 90000);
      };
      channel.port1.onmessage = ({data}) => {
        if (data.type === "progress") {
          resetTimeout();
          receive?.(data);
        } else if (data.type === "error") {
          finish(reject, new Error(data.message));
        } else if (data.type === "done") {
          finish(resolve, data.ready);
        }
      };
      resetTimeout();
      active.postMessage({type}, [channel.port2]);
    });
  }

  get("#open").onclick = async () => {
    dialog.showModal();
    const current = await navigator.serviceWorker.getRegistration().catch(() => null);
    if (!current?.active || save.disabled) return;
    try {
      if (await request(current.active, "status")) {
        status.textContent = "已可离线游玩";
        save.textContent = "更新离线版";
      }
    } catch {
      status.textContent = "暂时无法读取离线下载状态。";
    }
  };
  save.onclick = async () => {
    save.disabled = true;
    progress.hidden = false;
    progress.removeAttribute("value");
    status.textContent = "正在准备下载，请保持页面打开。";
    try {
      await request(await worker(), "download", ({done,total}) => {
        progress.max = total;
        progress.value = done;
        status.textContent = `正在保存 ${done} / ${total}`;
      });
      if(!document.getElementById("desk")){location.replace("./?v14refresh=1");return;}
      status.textContent = "已可离线游玩";
      save.textContent = "更新离线版";
    } catch (error) {
      status.textContent = error.message || "下载未完成，请联网重试。";
    } finally {
      progress.hidden = true;
      save.disabled = false;
    }
  };
}
