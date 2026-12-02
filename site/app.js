const node = id => document.getElementById(id);
const base = "https://raw.githubusercontent.com/ghost21312/mdl-updates/main/";
async function packages() {
  const response = await fetch(base + "version.json", {cache: "no-store"});
  if (!response.ok) throw Error();
  const v = await response.json();
  const basic = v.ipaPlain || v.ipa;
  const full = v.ipaFull;
  if (![basic,full].every(url => typeof url === "string" && url.startsWith(base + "ipa/"))) throw Error();
  node("version").textContent = "Versão " + v.version + " · build " + v.build;
  node("basic").href = basic;
  node("full").href = full;
  node("scarlet").href = "scarlet://install=" + basic;
  node("side").href = "sideinstaller://install?url=" + encodeURIComponent(full);
  node("packages").hidden = false;
}
packages().catch(() => node("version").textContent = "Falha ao consultar a atualização. Recarregue para tentar novamente.");
const route = new URLSearchParams(location.search).get("route");
if (route === "grupo" || /^invite:[0-9a-f-]{36}$/i.test(route || "")) {
  node("event").hidden = false;
  const destination = route === "grupo" ? "medellin://profile" : "medellin://invites/" + route.slice(7);
  node("open").href = destination;
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) {
    history.replaceState(null, "", location.pathname);
    location.assign(destination);
  }
}
const endpoint = "https://owlcyhopdifljtlybucw.supabase.co/functions/v1/web-push-link";
if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) {
  if ("serviceWorker" in navigator && "PushManager" in window) {
    node("instructions").textContent = "No app, abra Diagnóstico de push e gere um código. Cole aqui para vincular este iPhone.";
    node("pair").hidden = false;
    navigator.serviceWorker.register("sw.js").catch(() => node("status").textContent = "Falha ao iniciar as notificações.");
  } else node("instructions").textContent = "Atualize o iOS para usar notificações web na Tela de Início.";
}
node("pair").onsubmit = async e => {
  e.preventDefault();
  const button = e.currentTarget.querySelector("button");
  button.disabled = true;
  try {
    const code = node("code").value.trim();
    if (!/^[a-f0-9-]{36}$/i.test(code)) throw Error("Confira o código copiado do Medellin.");
    if (await Notification.requestPermission() !== "granted") throw Error("Ative os avisos nos Ajustes do iPhone.");
    const keys = await fetch(endpoint);
    if (!keys.ok) throw Error("O servidor de notificações ainda está indisponível.");
    const {publicKey} = await keys.json();
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription() || await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey});
    const linked = await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,subscription})});
    if (!linked.ok) throw Error("Gere um novo código no Medellin e tente novamente.");
    node("pair").hidden = true;
    node("instructions").textContent = "Este iPhone está conectado para receber avisos.";
    node("code").value = "";
  } catch (e) { node("status").textContent = e.message; }
  finally { button.disabled = false; }
};
