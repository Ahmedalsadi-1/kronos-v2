/*!
 * Determine if an object is a Buffer
 *
 * @author   Feross Aboukhadijeh <https://feross.org>
 * @license  MIT
 */(function(){try{var e=typeof window<"u"?window:typeof global<"u"?global:typeof globalThis<"u"?globalThis:typeof self<"u"?self:{};e.SENTRY_RELEASE={id:"3.2.28+e69611da7c"};var r=new e.Error().stack;r&&(e._sentryDebugIds=e._sentryDebugIds||{},e._sentryDebugIds[r]="6ff59bad-51f2-47f3-b1d2-70bdffef1726",e._sentryDebugIdIdentifier="sentry-dbid-6ff59bad-51f2-47f3-b1d2-70bdffef1726")}catch{}})();var n,t;function u(){if(t)return n;t=1,n=function(f){return f!=null&&(e(f)||r(f)||!!f._isBuffer)};function e(f){return!!f.constructor&&typeof f.constructor.isBuffer=="function"&&f.constructor.isBuffer(f)}function r(f){return typeof f.readFloatLE=="function"&&typeof f.slice=="function"&&e(f.slice(0,0))}return n}export{u as r};
