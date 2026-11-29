const unavailable = () => Promise.reject(new Error('This desktop action requires Electron; historical settings are hosted in a browser.'));
const noSubscription = () => () => {};
const namespace = new Proxy({}, { get: (_, key) => String(key).startsWith('on') ? noSubscription : unavailable });
window.hermesDesktop = new Proxy({
    platform: 'darwin',
    api: async ({path, method='GET', body}) => {
        const response = await fetch('/history-api'+path, {method, headers: {'Content-Type':'application/json'}, body:body == null ? undefined : JSON.stringify(body)});
        if(!response.ok) throw new Error(await response.text());
        return response.json();
    },
    getConnection: async () => ({baseUrl:location.origin+'/history-api',wsUrl:'',token:''}),
    getVersion: async () => ({version:'historical-source',platform:'darwin',arch:'arm64'}),
    getConnectionConfig: async () => ({mode:'local'}),
    openExternal: unavailable,
    window: namespace,
    app: namespace,
    appearance: namespace,
    notifications: namespace,
    quickEntry: namespace,
    companion: namespace,
    power: namespace,
    haptics: namespace,
}, {get(target,key) { if(key in target)return target[key]; if(String(key).startsWith('on')) return noSubscription; return undefined; }});
window.addEventListener('error', e => {const p=document.getElementById('runtime-error');if(p){p.hidden=false;p.textContent=e.message;}});
window.addEventListener('unhandledrejection', e => {console.warn('Historical desktop bridge:', e.reason?.message||e.reason);});
