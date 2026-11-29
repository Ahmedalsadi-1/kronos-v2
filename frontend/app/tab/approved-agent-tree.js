// Copyright 2026, KronOS. Approved reference presentation.
import * as nRuntime from "react";
const n = () => nRuntime;
import * as iRuntime from "react/jsx-runtime";
const i = () => iRuntime;
var m = n();
var H = i();
var gv = {
  queued: `Queued`,
  running: `Running`,
  waiting: `Needs you`,
  done: `Done`,
  failed: `Failed`,
  stopped: `Stopped`
};
var _v = e => e > 0 && e < .005 ? `<$0.01` : `$${e < 10 ? e.toFixed(2) : Math.round(e).toLocaleString(`en-US`)}`;
var vv = new Intl.NumberFormat(`en-US`);
var yv = e => {
  let t = Math.max(0, Math.round(e / 1e3));
  if (t < 60) return `${t}s`;
  let n = Math.floor(t / 60);
  if (n < 60) return `${n}m ${String(t % 60).padStart(2, `0`)}s`;
  let r = Math.floor(n / 60);
  return r < 24 ? `${r}h ${String(n % 60).padStart(2, `0`)}m` : `${Math.floor(r / 24)}d ${r % 24}h`;
};
var bv = e => e.split(/\s+/).map(e => Array.from(e.replace(/^[^\p{L}\p{N}]+/u, ``))[0]).filter(Boolean).slice(0, 2).join(``).toUpperCase();
var xv = e => [e, ...(e.children ?? []).flatMap(xv)];
var Sv = e => (e.cost ?? 0) + (e.children ?? []).reduce((e, t) => e + Sv(t), 0);
var Cv = () => typeof window < `u` && window.matchMedia(`(prefers-reduced-motion: reduce)`).matches;
var wv = (e, t) => {
  let n = 0,
    r = 0,
    i = e;
  for (; i && i !== t;) n += i.offsetLeft, r += i.offsetTop, i = i.offsetParent;
  return {
    x: n,
    y: r,
    w: e.offsetWidth,
    h: e.offsetHeight
  };
};
var Tv = () => (0, H.jsxs)(`svg`, {
  width: `14`,
  height: `14`,
  viewBox: `0 0 14 14`,
  "aria-hidden": `true`,
  children: [(0, H.jsx)(`path`, {
    d: `M7 1.2c.4 2.9 1.9 4.4 4.8 4.8-2.9.4-4.4 1.9-4.8 4.8C6.6 7.9 5.1 6.4 2.2 6 5.1 5.6 6.6 4.1 7 1.2Z`,
    fill: `currentColor`
  }), (0, H.jsx)(`circle`, {
    cx: `11.6`,
    cy: `11.4`,
    r: `1.1`,
    fill: `currentColor`,
    opacity: `0.55`
  })]
});
var Ev = ({
  status: e
}) => e === `running` ? (0, H.jsxs)(`svg`, {
  className: `ui-agtc__spin`,
  width: `12`,
  height: `12`,
  viewBox: `0 0 24 24`,
  fill: `none`,
  "aria-hidden": `true`,
  children: [(0, H.jsx)(`circle`, {
    cx: `12`,
    cy: `12`,
    r: `8.5`,
    stroke: `currentColor`,
    strokeOpacity: `0.25`,
    strokeWidth: `2.5`
  }), (0, H.jsx)(`path`, {
    d: `M12 3.5A8.5 8.5 0 0 1 20.5 12`,
    stroke: `currentColor`,
    strokeLinecap: `round`,
    strokeWidth: `2.5`
  })]
}) : e === `done` ? (0, H.jsx)(`svg`, {
  width: `12`,
  height: `12`,
  viewBox: `0 0 24 24`,
  fill: `none`,
  "aria-hidden": `true`,
  children: (0, H.jsx)(`path`, {
    d: `M5 14L8.5 17.5L19 6.5`,
    stroke: `currentColor`,
    strokeLinecap: `round`,
    strokeLinejoin: `round`,
    strokeWidth: `2.4`
  })
}) : e === `failed` ? (0, H.jsxs)(`svg`, {
  width: `12`,
  height: `12`,
  viewBox: `0 0 24 24`,
  fill: `none`,
  "aria-hidden": `true`,
  children: [(0, H.jsx)(`path`, {
    d: `M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z`,
    stroke: `currentColor`,
    strokeLinecap: `round`,
    strokeLinejoin: `round`,
    strokeWidth: `2`
  }), (0, H.jsx)(`path`, {
    d: `M12 9V13`,
    stroke: `currentColor`,
    strokeLinecap: `round`,
    strokeLinejoin: `round`,
    strokeWidth: `2.2`
  }), (0, H.jsx)(`path`, {
    d: `M12 16.8V17`,
    stroke: `currentColor`,
    strokeLinecap: `round`,
    strokeLinejoin: `round`,
    strokeWidth: `2.6`
  })]
}) : e === `waiting` ? (0, H.jsxs)(`svg`, {
  width: `12`,
  height: `12`,
  viewBox: `0 0 24 24`,
  fill: `none`,
  "aria-hidden": `true`,
  children: [(0, H.jsx)(`path`, {
    d: `M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z`,
    stroke: `currentColor`,
    strokeWidth: `2`
  }), (0, H.jsx)(`path`, {
    d: `M12 7.5V12L14.5 14.5`,
    stroke: `currentColor`,
    strokeLinecap: `round`,
    strokeLinejoin: `round`,
    strokeWidth: `2`
  })]
}) : e === `stopped` ? (0, H.jsx)(`svg`, {
  width: `12`,
  height: `12`,
  viewBox: `0 0 24 24`,
  fill: `none`,
  "aria-hidden": `true`,
  children: (0, H.jsx)(`rect`, {
    x: `6`,
    y: `6`,
    width: `12`,
    height: `12`,
    rx: `2.5`,
    stroke: `currentColor`,
    strokeWidth: `2.2`
  })
}) : (0, H.jsx)(`svg`, {
  width: `12`,
  height: `12`,
  viewBox: `0 0 24 24`,
  fill: `none`,
  "aria-hidden": `true`,
  children: (0, H.jsx)(`circle`, {
    cx: `12`,
    cy: `12`,
    r: `3.5`,
    fill: `currentColor`
  })
});
var Dv = () => (0, H.jsx)(`svg`, {
  width: `12`,
  height: `12`,
  viewBox: `0 0 24 24`,
  fill: `none`,
  "aria-hidden": `true`,
  children: (0, H.jsx)(`path`, {
    d: `M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9`,
    stroke: `currentColor`,
    strokeLinecap: `round`,
    strokeLinejoin: `round`,
    strokeWidth: `1.8`
  })
});
var Ov = 280;
var kv = 420;
var Av = 60;
var jv = `cubic-bezier(0.32, 0.72, 0.24, 1)`;
var Mv = e => [e, ...e.kids.flatMap(Mv)];
var Nv = e => Math.max(0, ...e.kids.map(e => Nv(e) + 1));
var Pv = {
  subs: new Set(),
  id: 0
};
var Fv = e => {
  let [t, n] = (0, m.useState)(() => Date.now());
  return (0, m.useEffect)(() => {
    if (!e) return;
    let t = () => n(Date.now());
    return t(), Pv.subs.add(t), Pv.id ||= window.setInterval(() => Pv.subs.forEach(e => e()), 1e3), () => {
      Pv.subs.delete(t), Pv.subs.size || (window.clearInterval(Pv.id), Pv.id = 0);
    };
  }, [e]), t;
};
var Iv = ({
  since: e,
  until: t,
  now: n
}) => {
  let r = Fv(t === void 0 && n === void 0);
  return (0, H.jsx)(H.Fragment, {
    children: yv((t ?? n ?? r) - e)
  });
};
function Lv({
  root: e,
  beside: t,
  top: n,
  collapsed: r,
  defaultCollapsed: i = [],
  onCollapsedChange: a,
  onSelect: o,
  selected: s,
  onResolve: c,
  now: l,
  formatCost: u = _v,
  title: d = `Agents`,
  className: f
}) {
  let p = (0, m.useRef)(null),
    [h, g] = (0, m.useState)(i),
    _ = r ?? h,
    v = e => {
      let t = _.includes(e) ? _.filter(t => t !== e) : [..._, e];
      g(t), a?.(t);
    },
    [y, b] = (0, m.useState)(null),
    x = (0, m.useRef)(null);
  (0, m.useEffect)(() => {
    if (!y) return;
    let e = e => {
      x.current?.contains(e.target) || b(null);
    };
    return document.addEventListener(`pointerdown`, e), () => document.removeEventListener(`pointerdown`, e);
  }, [y]);
  let S = [...xv(e), ...(t ? xv(t) : [])],
    C = s && s !== e.id ? S.find(e => e.id === s) : void 0,
    w = C ? new Set(xv(C).map(e => e.id)) : null,
    [T, E] = (0, m.useState)(null),
    D = e => ({
      agent: e,
      kids: _.includes(e.id) ? [] : (e.children ?? []).map(D)
    }),
    ee = D(e),
    te = new Set(Mv(ee).map(e => e.agent.id)),
    [O, k] = (0, m.useState)([]),
    A = O.filter(e => !te.has(e.shown.agent.id)),
    j = e => {
      let t = e.kids.map(j);
      return A.filter(t => t.parent === e.agent.id).sort((e, t) => e.index - t.index).forEach(e => t.splice(Math.min(e.index, t.length), 0, e.shown)), {
        ...e,
        kids: t
      };
    },
    M = j(ee),
    ne = Mv(M),
    re = !T || T.w >= Math.max(560, M.kids.reduce((e, t) => e + T.card + T.indent * Math.max(1, Nv(t)), 0) + Math.max(0, M.kids.length - 1) * 8),
    ie = (0, m.useRef)(new Map()),
    ae = (0, m.useRef)(!1),
    N = 0;
  for (let e of ne) e.leaving !== void 0 || ie.current.has(e.agent.id) || ie.current.set(e.agent.id, e === M ? 0 : (ae.current ? 160 : 200) + Math.min(N++, 12) * Av);
  let oe = (0, m.useRef)(new Map()),
    [se, ce] = (0, m.useState)([]),
    [le, ue] = (0, m.useState)({
      w: 0,
      h: 0
    }),
    de = (0, m.useRef)({
      links: ``,
      w: 0,
      h: 0
    }),
    fe = (0, m.useRef)(new Map()),
    pe = JSON.stringify([re, _, ne.map(e => [e.agent.id, e.agent.status, e.leaving ?? ``, e.kids.map(e => e.agent.id)]), t ? [t.id, t.status] : null]),
    me = () => {
      let n = p.current;
      if (!n) return;
      let r = n.getBoundingClientRect(),
        i = n.offsetWidth ? r.width / n.offsetWidth : 1,
        a = e => {
          let t = e.getBoundingClientRect();
          return {
            x: (t.left - r.left) / i,
            y: (t.top - r.top) / i,
            w: t.width / i,
            h: t.height / i
          };
        },
        o = [],
        s = n.querySelector(`:scope > .ui-agtc__level`),
        c = s ? a(s).y : null,
        l = t ? oe.current.get(t.id) : void 0,
        u = l ? a(l).y + a(l).h : 0,
        d = (e, t) => {
          let n = oe.current.get(e.agent.id);
          for (let r of e.kids) {
            let i = oe.current.get(r.agent.id);
            if (n && i) {
              let s = a(n),
                l = a(i),
                d = r.agent.status === `queued` || r.agent.status === `stopped`,
                f = {
                  id: `${e.agent.id}>${r.agent.id}`,
                  muted: d,
                  leaving: r.leaving,
                  enter: ie.current.get(r.agent.id) ?? 0
                };
              if (re && t === 0) {
                let t = s.x + s.w / 2,
                  n = s.y + s.h,
                  i = l.x + l.w / 2,
                  a = l.y,
                  p = Math.max(n, u),
                  m = Math.round(p + ((c ?? a) - p) / 2),
                  h = i - t,
                  g = Math.max(0, Math.min(8, Math.abs(h) / 2, (a - m) / 2)),
                  _ = Math.sign(h),
                  v = Math.max(0, Math.min(8, Math.abs(h) / 2 - g, (m - n) / 2)),
                  y = d ? `M${t + _ * v} ${m}` : `M${t} ${n}V${m - v}Q${t} ${m} ${t + _ * v} ${m}`,
                  b = Math.abs(h) < 12 ? `${d ? `M${t} ${m}` : `M${t} ${n}V${m}`}V${a}` : `${y}H${i - _ * g}Q${i} ${m} ${i} ${m + g}V${a}`;
                o.push({
                  ...f,
                  d: b,
                  dot: [t, n]
                });
                let x = `${e.agent.id}>stem`,
                  S = o.find(e => e.id === x);
                S ? (S.muted = S.muted && d, S.leaving = S.leaving === void 0 || r.leaving === void 0 ? void 0 : Math.max(S.leaving, r.leaving), S.enter = Math.min(S.enter, f.enter)) : o.push({
                  id: x,
                  d: `M${t} ${n}V${m}`,
                  dot: [t, n],
                  muted: d,
                  leaving: r.leaving,
                  enter: f.enter
                });
              } else {
                let e = s.x + 21,
                  t = s.y + s.h,
                  n = l.x,
                  r = l.y + 20,
                  i = Math.max(0, Math.min(8, (n - e) / 2, (r - t) / 2)),
                  a = n - e < 2 ? `M${e} ${t}V${l.y}` : `M${e} ${t}V${r - i}Q${e} ${r} ${e + i} ${r}H${n}`;
                o.push({
                  ...f,
                  d: a,
                  dot: [e, t]
                });
              }
            }
            d(r, t + 1);
          }
        };
      d(M, 0);
      let f = oe.current.get(e.id),
        m = t ? oe.current.get(t.id) : void 0;
      if (f && m) {
        let e = a(f),
          n = a(m),
          r = t.status === `queued` || t.status === `stopped`;
        if (n.x > e.x + e.w) {
          let t = Math.round(e.y + Math.min(e.h, n.h) / 2);
          o.push({
            id: `beside`,
            d: `M${e.x + e.w} ${t}H${n.x}`,
            dot: [e.x + e.w, t],
            muted: r,
            enter: 0,
            dashed: !0
          });
        } else {
          let t = e.x + 21,
            i = e.y + e.h,
            a = n.y + 20,
            s = Math.max(0, Math.min(8, (n.x - t) / 2, (a - i) / 2));
          o.push({
            id: `beside`,
            d: `M${t} ${i}V${a - s}Q${t} ${a} ${t + s} ${a}H${n.x}`,
            dot: [t, i],
            muted: r,
            enter: 0,
            dashed: !0
          });
        }
      }
      for (let e of [...fe.current.keys()]) o.some(t => t.id === e) || fe.current.delete(e);
      let h = JSON.stringify(o);
      h !== de.current.links && (de.current.links = h, ce(o));
      let g = [...oe.current.values()].map(a),
        _ = Math.ceil(Math.max(n.clientWidth, ...g.map(e => e.x + e.w))),
        v = Math.ceil(Math.max(n.clientHeight, ...g.map(e => e.y + e.h)));
      (_ !== de.current.w || v !== de.current.h) && (de.current.w = _, de.current.h = v, ue({
        w: _,
        h: v
      }));
    },
    he = (0, m.useRef)(me);
  he.current = me;
  let ge = (0, m.useRef)(0),
    P = (0, m.useRef)(0),
    F = e => {
      if (ge.current = Math.max(ge.current, performance.now() + e), P.current) return;
      let t = () => {
        he.current(), P.current = performance.now() < ge.current ? requestAnimationFrame(t) : 0;
      };
      P.current = requestAnimationFrame(t);
    };
  (0, m.useEffect)(() => () => {
    cancelAnimationFrame(P.current), P.current = 0;
  }, []);
  let _e = (0, m.useRef)(0),
    ve = (0, m.useRef)(new WeakMap()),
    ye = (0, m.useRef)(new Set()),
    be = (0, m.useRef)(null),
    xe = e => {
      let t = e.parentElement,
        n = e.offsetHeight,
        r = ve.current.get(e);
      if (ve.current.set(e, n), !t || r === void 0 || Math.abs(r - n) < .5 || Cv()) return;
      let i = t.getAnimations(),
        a = i.length ? t.offsetHeight : r;
      i.forEach(e => e.cancel());
      let o = `inset(-12px -12px 0 -12px)`;
      t.animate([{
        height: `${a}px`,
        clipPath: o
      }, {
        height: `${n}px`,
        clipPath: o
      }], {
        duration: kv,
        easing: jv
      }), _e.current = performance.now() + kv, F(460);
    },
    I = (e, t) => {
      e && (ae.current && Se.current.has(t) && !ve.current.has(e) && ve.current.set(e, 0), ye.current.add(e), typeof ResizeObserver < `u` && (be.current ??= new ResizeObserver(e => e.forEach(e => xe(e.target))), be.current.observe(e)));
    };
  (0, m.useLayoutEffect)(() => {
    for (let e of ye.current) e.isConnected ? xe(e) : (ye.current.delete(e), be.current?.unobserve(e));
  }), (0, m.useEffect)(() => () => be.current?.disconnect(), []);
  let Se = (0, m.useRef)(new Map());
  (0, m.useLayoutEffect)(() => {
    let e = p.current;
    if (!e) return;
    let t = !1;
    for (let [n, r] of oe.current) {
      let i = wv(r, e),
        a = Se.current.get(n),
        o = a ? Math.max(Math.abs(a.x - i.x), Math.abs(a.y - i.y)) : 0;
      a && o > .5 && !(performance.now() < _e.current && o < 40) && !Cv() && (r.animate([{
        translate: `${a.x - i.x}px ${a.y - i.y}px`
      }, {
        translate: `0px 0px`
      }], {
        duration: kv,
        easing: jv
      }), t = !0), Se.current.set(n, i);
    }
    for (let e of [...Se.current.keys()]) oe.current.has(e) || Se.current.delete(e);
    t && F(460);
  });
  let Ce = (0, m.useRef)(null);
  (0, m.useLayoutEffect)(() => {
    let t = Ce.current;
    Ce.current = ee, ae.current = !0;
    for (let e of [...ie.current.keys()]) ne.some(t => t.agent.id === e && t.leaving === void 0) || ie.current.delete(e);
    if (!t || Cv()) return;
    let n = [],
      r = e => e.kids.forEach((t, i) => {
        te.has(t.agent.id) ? r(t) : n.push({
          shown: t,
          parent: e.agent.id,
          index: i
        });
      });
    if (r(t), !n.length) return;
    let i = n.flatMap(e => Mv(e.shown)).reverse(),
      a = new Map(i.map((e, t) => [e.agent.id, t * Av])),
      o = e => ({
        ...e,
        leaving: a.get(e.agent.id) ?? 0,
        kids: e.kids.map(o)
      }),
      s = n.filter(t => te.has(t.parent) || t.parent === e.id).map(e => ({
        ...e,
        shown: o(e.shown)
      })),
      c = new Set(s.map(e => e.shown.agent.id));
    k(e => [...e.filter(e => !c.has(e.shown.agent.id)), ...s]);
    let l = Ov + (i.length - 1) * Av;
    window.setTimeout(() => k(e => e.filter(e => !c.has(e.shown.agent.id))), l + 30), F(l + kv + 60);
  }), (0, m.useLayoutEffect)(() => {
    me(), F(900 + Math.min(N, 12) * Av);
  }, [pe]), (0, m.useLayoutEffect)(() => {
    let e = p.current;
    if (!e) return;
    let t = new ResizeObserver(() => {
      let t = getComputedStyle(e);
      E({
        w: e.offsetWidth,
        card: parseFloat(t.getPropertyValue(`--ui-agtc-card-w`)) || 216,
        indent: parseFloat(t.getPropertyValue(`--ui-agtc-indent`)) || 32
      }), he.current();
    });
    return t.observe(e), () => t.disconnect();
  }, []);
  let we = Date.now();
  for (let e of se) fe.current.has(e.id) || fe.current.set(e.id, we);
  let Te = new Set(se.filter(e => we - fe.current.get(e.id) < 700 + e.enter).map(e => e.id)),
    Ee = (e, t) => {
      let n = e.agent,
        r = n.children ?? [],
        i = _.includes(n.id),
        a = r.length ? Sv(n) : n.cost ?? 0,
        c = n.ended ?? (n.status === `running` || n.status === `waiting` ? void 0 : n.started),
        d = i ? xv(n).length - 1 : 0,
        f = e.leaving !== void 0;
      return (0, H.jsxs)(`div`, {
        className: `ui-agtc__node`,
        "data-status": n.status,
        "data-depth": t,
        "data-leaving": f ? `` : void 0,
        "aria-hidden": f || void 0,
        style: {
          translate: n.branchOffset ? `${n.branchOffset}px 0` : void 0,
          animationDelay: `${f ? e.leaving : ie.current.get(n.id) ?? 0}ms`
        },
        ref: e => {
          e ? oe.current.set(n.id, e) : oe.current.delete(n.id);
        },
        onClick: o && !f ? () => o(n) : void 0,
        tabIndex: o && !f ? 0 : void 0,
        onKeyDown: o ? e => {
          e.target === e.currentTarget && (e.key === `Enter` || e.key === ` `) && (e.preventDefault(), o(n));
        } : void 0,
        "data-clickable": o ? `` : void 0,
        "data-kept": w?.has(n.id) ? `` : void 0,
        "aria-current": s === n.id ? `true` : void 0,
        children: [(0, H.jsxs)(`div`, {
          className: `ui-agtc__top`,
          children: [(0, H.jsx)(`span`, {
            className: `ui-agtc__avatar`,
            "data-logo": n.avatar ? `` : void 0,
            children: n.avatar ?? bv(n.name)
          }), (0, H.jsxs)(`span`, {
            className: `ui-agtc__who`,
            children: [(0, H.jsx)(`span`, {
              className: `ui-agtc__name`,
              dir: `auto`,
              title: n.name,
              children: n.name
            }), n.model && (0, H.jsx)(`span`, {
              className: `ui-agtc__model`,
              title: n.model,
              children: n.model
            })]
          }), (0, H.jsxs)(`span`, {
            className: `ui-agtc__status`,
            "data-status": n.status,
            children: [(0, H.jsx)(Ev, {
              status: n.status
            }), gv[n.status]]
          })]
        }), n.task || n.tools?.length ? (0, H.jsxs)(`p`, {
          className: `ui-agtc__task`,
          dir: `auto`,
          title: n.task,
          children: [n.tools && n.tools.length > 0 && (0, H.jsxs)(`span`, {
            className: `ui-agtc__tools`,
            "aria-hidden": `true`,
            children: [(n.tools.length > 4 ? n.tools.slice(0, 3) : n.tools).map((e, t) => (0, H.jsx)(`span`, {
              className: `ui-agtc__tool`,
              children: e
            }, t)), n.tools.length > 4 && (0, H.jsxs)(`span`, {
              className: `ui-agtc__tool ui-agtc__tool--more`,
              children: [`+`, n.tools.length - 3]
            })]
          }), n.task]
        }) : null, n.extra && (0, H.jsx)(`div`, {
          className: `ui-agtc__extra`,
          children: (0, H.jsx)(`div`, {
            className: `ui-agtc__extra-in`,
            ref: e => I(e, n.id),
            children: n.extra
          })
        }), (0, H.jsxs)(`div`, {
          className: `ui-agtc__meta`,
          children: [(0, H.jsxs)(`span`, {
            className: `ui-agtc__cost`,
            title: r.length ? `This branch, with its sub-agents` : void 0,
            children: [(0, H.jsx)(`span`, {
              className: `ui-agtc__amount`,
              "data-live": xv(n).some(e => e.status === `running`) ? `` : void 0,
              children: u(a)
            }), n.started ? (0, H.jsxs)(`span`, {
              className: `ui-agtc__time`,
              children: [` · `, (0, H.jsx)(Iv, {
                since: n.started,
                until: c,
                now: l
              })]
            }) : null]
          }), r.length > 0 && (0, H.jsxs)(`button`, {
            type: `button`,
            className: `ui-agtc__fold`,
            "aria-expanded": !i,
            "aria-label": i ? `Show ${d} sub-agents of ${n.name}` : `Fold the sub-agents of ${n.name}`,
            tabIndex: f ? -1 : void 0,
            onClick: e => {
              e.stopPropagation(), v(n.id);
            },
            children: [i ? `+${d}` : r.length, (0, H.jsx)(Dv, {})]
          })]
        })]
      });
    },
    De = (e, t) => (0, H.jsxs)(`div`, {
      className: `ui-agtc__hang`,
      style: t === 1 ? {
        "--ui-agtc-col": Math.max(1, Nv(e))
      } : void 0,
      role: `treeitem`,
      "aria-expanded": e.agent.children?.length ? !_.includes(e.agent.id) : void 0,
      "aria-label": `${e.agent.name}: ${gv[e.agent.status]}`,
      children: [Ee(e, t), e.kids.length > 0 && (0, H.jsx)(`div`, {
        className: `ui-agtc__below`,
        role: `group`,
        children: e.kids.map(e => De(e, t + 1))
      })]
    }, e.agent.id),
    Oe = (e, t) => Math.max(t, ...e.kids.map(e => Oe(e, t + 1))),
    ke = Oe(M, 0),
    Ae = Sv(e),
    je = S.filter(e => e.status === `running`).length,
    Me = S.filter(e => e.status === `waiting`).length,
    Ne = S.filter(e => e.status === `failed`).length,
    Pe = y ? S.filter(e => e.status === y) : [],
    Fe = (e, t) => {
      c?.(e, t), Pe.length <= 1 && b(null);
    },
    Ie = new Map();
  for (let e of se) {
    let t = e.dot.join(`,`),
      n = Ie.get(t),
      r = e.leaving;
    n ? Ie.set(t, {
      at: n.at,
      muted: n.muted && e.muted,
      leaving: n.leaving === void 0 || r === void 0 ? void 0 : Math.max(n.leaving, r)
    }) : Ie.set(t, {
      at: e.dot,
      muted: e.muted,
      leaving: r
    });
  }
  return (0, H.jsxs)(`div`, {
    className: [`ui-agtc`, f].filter(Boolean).join(` `),
    "data-wide": re ? `` : void 0,
    "data-picking": w ? `` : void 0,
    children: [(0, H.jsx)(`style`, {
      href: `ui-agent-tree-clean`,
      precedence: `default`,
      children: Rv
    }), (0, H.jsxs)(`header`, {
      ref: x,
      className: `ui-agtc__bar`,
      children: [(0, H.jsx)(`span`, {
        className: `ui-agtc__spark`,
        children: (0, H.jsx)(Tv, {})
      }), (0, H.jsx)(`span`, {
        className: `ui-agtc__title`,
        dir: `auto`,
        title: d,
        children: d
      }), (0, H.jsxs)(`span`, {
        className: `ui-agtc__sum`,
        "aria-live": `polite`,
        children: [(0, H.jsx)(`span`, {
          children: S.length === 1 ? `1 agent` : `${vv.format(S.length)} agents`
        }), je > 0 && (0, H.jsxs)(`span`, {
          className: `ui-agtc__sum-run`,
          children: [vv.format(je), ` running`]
        }), Me > 0 && (0, H.jsxs)(`button`, {
          type: `button`,
          className: `ui-agtc__sum-btn`,
          "data-kind": `waiting`,
          "aria-expanded": y === `waiting`,
          "aria-haspopup": `dialog`,
          onClick: () => b(e => e === `waiting` ? null : `waiting`),
          children: [vv.format(Me), ` needs you`, (0, H.jsx)(Dv, {})]
        }), Ne > 0 && (0, H.jsxs)(`button`, {
          type: `button`,
          className: `ui-agtc__sum-btn`,
          "data-kind": `failed`,
          "aria-expanded": y === `failed`,
          "aria-haspopup": `dialog`,
          onClick: () => b(e => e === `failed` ? null : `failed`),
          children: [vv.format(Ne), ` failed`, (0, H.jsx)(Dv, {})]
        }), (0, H.jsx)(`span`, {
          className: `ui-agtc__sum-cost`,
          children: (0, H.jsx)(`span`, {
            className: `ui-agtc__amount`,
            "data-live": je > 0 ? `` : void 0,
            children: u(Ae)
          })
        })]
      }), y && Pe.length > 0 && (0, H.jsx)(`div`, {
        className: `ui-agtc__pop`,
        role: `dialog`,
        "aria-label": y === `waiting` ? `Agents that need you` : `Agents that failed`,
        onKeyDown: e => e.key === `Escape` && b(null),
        children: Pe.map((e, t) => (0, H.jsxs)(`div`, {
          className: `ui-agtc__pop-item`,
          children: [(0, H.jsxs)(`span`, {
            className: `ui-agtc__pop-head`,
            children: [(0, H.jsx)(`span`, {
              className: `ui-agtc__status`,
              "data-status": e.status,
              children: (0, H.jsx)(Ev, {
                status: e.status
              })
            }), (0, H.jsx)(`span`, {
              className: `ui-agtc__pop-name`,
              dir: `auto`,
              children: e.name
            }), (0, H.jsx)(`span`, {
              className: `ui-agtc__pop-task`,
              dir: `auto`,
              children: e.task
            })]
          }), (y === `waiting` ? e.ask : e.error) && (0, H.jsx)(`span`, {
            className: `ui-agtc__pop-text`,
            dir: `auto`,
            children: y === `waiting` ? e.ask : e.error
          }), (0, H.jsxs)(`span`, {
            className: `ui-agtc__pop-actions`,
            children: [(0, H.jsx)(`button`, {
              type: `button`,
              className: `ui-agtc__btn`,
              onClick: () => Fe(e, y === `waiting` ? `reject` : `dismiss`),
              children: y === `waiting` ? `Reject` : `Dismiss`
            }), (0, H.jsx)(`button`, {
              type: `button`,
              className: `ui-agtc__btn ui-agtc__btn--primary`,
              autoFocus: t === 0,
              onClick: () => Fe(e, y === `waiting` ? `approve` : `retry`),
              children: y === `waiting` ? `Approve` : `Retry`
            })]
          })]
        }, e.id))
      })]
    }), n && (0, H.jsx)(`div`, {
      className: `ui-agtc__lead`,
      children: n
    }), (0, H.jsxs)(`div`, {
      ref: p,
      className: `ui-agtc__tree`,
      role: `tree`,
      "aria-label": d,
      style: {
        "--ui-agtc-depth": ke
      },
      children: [(0, H.jsx)(`svg`, {
        className: `ui-agtc__links`,
        width: le.w,
        height: le.h,
        "aria-hidden": `true`,
        children: se.map(e => (0, H.jsx)(`g`, {
          "data-dashed": e.dashed ? `` : void 0,
          "data-muted": e.muted ? `` : void 0,
          "data-fresh": Te.has(e.id) && e.leaving === void 0 && !Cv() ? `` : void 0,
          "data-leaving": e.leaving === void 0 ? void 0 : ``,
          children: (0, H.jsx)(`path`, {
            d: e.d,
            pathLength: e.dashed ? void 0 : 1,
            className: `ui-agtc__link`,
            style: {
              animationDelay: `${e.leaving === void 0 ? Math.max(0, e.enter - 160) : e.leaving}ms`
            }
          })
        }, e.id))
      }), (0, H.jsxs)(`div`, {
        className: `ui-agtc__root`,
        "data-beside": t ? `` : void 0,
        role: `treeitem`,
        "aria-expanded": e.children?.length ? !_.includes(e.id) : void 0,
        "aria-label": `${e.name}: ${gv[e.status]}`,
        children: [Ee(M, 0), t && (0, H.jsx)(`div`, {
          className: `ui-agtc__beside`,
          role: `treeitem`,
          "aria-label": `${t.name}: ${gv[t.status]}, beside ${e.name}`,
          children: Ee({
            agent: t,
            kids: []
          }, 0)
        })]
      }), M.kids.length > 0 && (0, H.jsx)(`div`, {
        className: `ui-agtc__level`,
        role: `group`,
        children: M.kids.map(e => De(e, 1))
      }), (0, H.jsx)(`svg`, {
        className: `ui-agtc__links ui-agtc__dots`,
        width: le.w,
        height: le.h,
        "aria-hidden": `true`,
        children: [...Ie].map(([e, t]) => (0, H.jsx)(`circle`, {
          cx: t.at[0],
          cy: t.at[1],
          r: 3.25,
          className: `ui-agtc__dot`,
          "data-muted": t.muted ? `` : void 0,
          "data-leaving": t.leaving === void 0 ? void 0 : ``,
          style: t.leaving === void 0 ? void 0 : {
            animationDelay: `${t.leaving}ms`
          }
        }, e))
      })]
    })]
  });
}
var Rv = `.ui-agtc{--ui-agtc-card: #ffffff;--ui-agtc-strong: var(--aui-ink, #000000);--ui-agtc-ink: var(--aui-ink, rgba(0, 0, 0, 0.88));--ui-agtc-text: var(--aui-muted, rgba(0, 0, 0, 0.61));--ui-agtc-muted: var(--aui-muted, rgba(0, 0, 0, 0.45));--ui-agtc-faint: var(--aui-placeholder, rgba(0, 0, 0, 0.27));--ui-agtc-line: var(--aui-border, rgba(0, 0, 0, 0.06));--ui-agtc-fill: var(--aui-subtle, rgba(0, 0, 0, 0.06));--ui-agtc-accent: rgba(0, 96, 226, 0.765);--ui-agtc-link: #83c7fe;--ui-agtc-link-muted: rgba(0, 0, 0, 0.12);--ui-agtc-brand-bg: #008ff519;--ui-agtc-brand-fg: #006dcbf2;--ui-agtc-ok-bg: #00a43319;--ui-agtc-ok-fg: #007d2ee0;--ui-agtc-warn-bg: #ff9c0029;--ui-agtc-warn-fg: var(--aui-warning, #b25e00);--ui-agtc-danger-bg: #f52b0018;--ui-agtc-danger-fg: #d72400da;--ui-agtc-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));--ui-agtc-solid: var(--aui-primary, rgba(0, 0, 0, 0.88));--ui-agtc-on-solid: var(--aui-on-primary, #fcfcfc);--ui-agtc-pop: 0 0 0 0.5px rgba(0, 0, 0, 0.08), 0 12px 28px -10px rgba(0, 0, 0, 0.18), 0 1px 2px rgba(0, 0, 0, 0.05);--ui-agtc-shadow: 0 0 0 0.5px var(--aui-border, rgba(0, 0, 0, 0.06)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);--ui-agtc-card-w: 216px;--ui-agtc-indent: 32px;--ui-agtc-shine: rgba(0, 0, 0, 0.22);--ui-agtc-ease: cubic-bezier(0.32, 0.72, 0.24, 1);position: relative;box-sizing: border-box;width: 100%;font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);font-size: 13px;font-weight: 400;line-height: 20px;color: var(--ui-agtc-text);text-align: left;-webkit-font-smoothing: antialiased}.ui-agtc *, .ui-agtc *::before, .ui-agtc *::after{box-sizing: border-box}:where(.ui-agtc) button{margin: 0;padding: 0;border: 0;background: none;font: inherit;color: inherit;text-align: inherit;cursor: pointer;-webkit-tap-highlight-color: transparent}.ui-agtc button:focus-visible{outline: 2px solid var(--ui-agtc-focus);outline-offset: 2px}.ui-agtc p{margin: 0}.ui-agtc svg{display: block;flex: none}.ui-agtc__bar{position: relative;z-index: 3;display: flex;flex-wrap: wrap;align-items: center;gap: 8px;min-width: 0;margin-bottom: 16px}.ui-agtc__spark{display: grid;flex: none;place-items: center;width: 16px;color: var(--ui-agtc-accent)}.ui-agtc__title{flex: 1 1 0;min-width: min(160px, 100%);overflow: hidden;white-space: nowrap;text-overflow: ellipsis;font-weight: 500;color: var(--ui-agtc-strong)}.ui-agtc__sum{display: flex;flex-wrap: wrap;justify-content: flex-end;align-items: center;gap: 4px 10px;margin-left: auto;font-size: 12px;line-height: 16px;color: var(--ui-agtc-muted);font-variant-numeric: tabular-nums}.ui-agtc__sum-run{color: var(--ui-agtc-brand-fg)}.ui-agtc__sum-wait{color: var(--ui-agtc-warn-fg)}.ui-agtc__sum-fail{color: var(--ui-agtc-danger-fg)}.ui-agtc__sum-cost{min-width: 44px;color: var(--ui-agtc-ink);font-weight: 500;text-align: right}.ui-agtc__sum-btn{display: inline-flex;flex: none;white-space: nowrap;align-items: center;gap: 2px;height: 22px;margin: -3px 0;padding: 0 4px 0 7px;border-radius: var(--aui-radius-sm, 5px);font-size: 12px;font-weight: 500;transition: background-color 160ms ease}.ui-agtc__sum-btn[data-kind="waiting"]{background: var(--ui-agtc-warn-bg);color: var(--ui-agtc-warn-fg)}.ui-agtc__sum-btn[data-kind="failed"]{background: var(--ui-agtc-danger-bg);color: var(--ui-agtc-danger-fg)}.ui-agtc__sum-btn:hover{filter: saturate(1.3) brightness(0.97)}.ui-agtc__sum-btn > svg{transition: transform 220ms var(--ui-agtc-ease)}.ui-agtc__sum-btn[aria-expanded="true"] > svg{transform: rotate(180deg)}.ui-agtc__pop{max-height: min(440px, 70vh);overflow-y: auto;overscroll-behavior: contain;position: absolute;top: calc(100% + 8px);right: 0;z-index: 5;display: grid;gap: 4px;width: 300px;max-width: 100%;padding: 6px;border-radius: var(--aui-radius-lg, 10px);background: var(--aui-overlay, var(--ui-agtc-card));box-shadow: var(--aui-shadow-popover, var(--ui-agtc-pop));animation: ui-agtc-pop 200ms var(--ui-agtc-ease) both}.ui-agtc__pop-item{min-width: 0;display: grid;gap: 4px;padding: 8px 8px 8px;border-radius: calc(var(--aui-radius-sm, 5px) + 2px)}.ui-agtc__pop-item + .ui-agtc__pop-item{border-top: 0.5px solid var(--ui-agtc-line);border-radius: 0 0 calc(var(--aui-radius-sm, 5px) + 2px) calc(var(--aui-radius-sm, 5px) + 2px)}.ui-agtc__pop-head{display: flex;align-items: center;gap: 8px;min-width: 0}.ui-agtc__pop-head .ui-agtc__status{width: 20px;padding: 0;justify-content: center}.ui-agtc__pop-name{flex: 0 1 auto;min-width: 0;overflow: hidden;white-space: nowrap;text-overflow: ellipsis;font-weight: 500;color: var(--ui-agtc-strong)}.ui-agtc__pop-task{flex: 1 1 0;min-width: 0;overflow: hidden;font-size: 12px;color: var(--ui-agtc-muted);white-space: nowrap;text-overflow: ellipsis}.ui-agtc__pop-text{overflow-wrap: anywhere;padding-left: 28px;font-size: 12px;line-height: 16px;color: var(--ui-agtc-text)}.ui-agtc__pop-actions{display: flex;justify-content: flex-end;gap: 6px;margin-top: 4px}.ui-agtc__btn{display: inline-flex;align-items: center;height: 28px;padding: 0 10px;border-radius: calc(var(--aui-radius, 7px) - 1px);background: var(--aui-surface, var(--ui-agtc-card));box-shadow: var(--ui-agtc-shadow);font-size: 13px;font-weight: 500;color: var(--ui-agtc-ink);transition: background-color 160ms ease, opacity 160ms ease}.ui-agtc__btn:hover{background: var(--ui-agtc-fill)}.ui-agtc__btn--primary{background: var(--ui-agtc-solid);box-shadow: none;color: var(--ui-agtc-on-solid)}.ui-agtc__btn--primary:hover{background: var(--ui-agtc-solid);opacity: 0.88}.ui-agtc__tree{position: relative;display: grid;justify-items: center}.ui-agtc__links{position: absolute;top: 0;left: 0;overflow: visible;pointer-events: none}.ui-agtc__link{fill: none;stroke: var(--ui-agtc-link);stroke-width: 1.5;stroke-linecap: round;transition: stroke 240ms ease}.ui-agtc__links [data-muted] .ui-agtc__link{stroke: var(--ui-agtc-link-muted)}.ui-agtc__links [data-fresh] .ui-agtc__link{stroke-dasharray: 1 1;stroke-dashoffset: 1;animation: ui-agtc-draw 420ms var(--ui-agtc-ease) both}.ui-agtc__dots{z-index: 2}.ui-agtc__dot{fill: var(--ui-agtc-card);stroke: var(--ui-agtc-link);stroke-width: 1.5;transition: stroke 240ms ease}.ui-agtc__dot[data-muted]{stroke: var(--ui-agtc-link-muted)}.ui-agtc__root{position: relative;z-index: 1}.ui-agtc[data-wide] .ui-agtc__root[data-beside]{display: grid;grid-template-columns: minmax(0, 1fr) var(--ui-agtc-card-w) minmax(0, 1fr);align-items: start;width: 100%}.ui-agtc[data-wide] .ui-agtc__root[data-beside] > :first-child{grid-column: 2}.ui-agtc[data-wide] .ui-agtc__root[data-beside]:has(+ .ui-agtc__level){margin-right: 0;padding-right: var(--ui-agtc-indent)}.ui-agtc__beside{width: var(--ui-agtc-card-w)}.ui-agtc[data-wide] .ui-agtc__beside{grid-column: 3;justify-self: start;margin-left: 56px}.ui-agtc:not([data-wide]) .ui-agtc__beside{width: auto;margin: 12px 0 0 var(--ui-agtc-step)}.ui-agtc__links [data-dashed] .ui-agtc__link{stroke-dasharray: 3 4;stroke-dashoffset: 0;animation: none}.ui-agtc__level{position: relative;z-index: 1;display: flex;align-items: flex-start;justify-content: center;gap: 8px;width: 100%;margin-top: 40px}.ui-agtc__level > .ui-agtc__hang{flex: none;width: calc(var(--ui-agtc-card-w) + var(--ui-agtc-indent) * var(--ui-agtc-col, 1))}.ui-agtc[data-wide] .ui-agtc__root:has(+ .ui-agtc__level){margin-right: var(--ui-agtc-indent)}.ui-agtc__hang{display: grid;align-content: start;gap: 12px}.ui-agtc__below{display: grid;gap: 12px;padding-left: var(--ui-agtc-indent)}.ui-agtc:not([data-wide]) .ui-agtc__tree{justify-items: stretch}.ui-agtc:not([data-wide]) .ui-agtc__tree{container-type: inline-size}.ui-agtc__node{width: var(--ui-agtc-card-w)}.ui-agtc:not([data-wide]) .ui-agtc__tree{--ui-agtc-step: min(var(--ui-agtc-indent), max(12px, (100cqw - 180px) / max(1, var(--ui-agtc-depth, 1))))}.ui-agtc:not([data-wide]) .ui-agtc__node{width: calc(100cqw - var(--ui-agtc-depth, 0) * var(--ui-agtc-step))}.ui-agtc:not([data-wide]) .ui-agtc__below{padding-left: var(--ui-agtc-step)}.ui-agtc:not([data-wide]) .ui-agtc__level{display: grid;gap: 12px;margin-top: 12px;padding-left: var(--ui-agtc-step)}.ui-agtc:not([data-wide]) .ui-agtc__level{justify-content: stretch}.ui-agtc:not([data-wide]) .ui-agtc__level > .ui-agtc__hang{width: auto}.ui-agtc__node{position: relative;display: grid;gap: 6px;padding: 10px 10px 8px;border-radius: calc(var(--aui-radius-lg, 10px) - 2px);background: var(--aui-surface, var(--ui-agtc-card));box-shadow: var(--aui-shadow-card, var(--ui-agtc-shadow));animation: ui-agtc-rise 360ms var(--ui-agtc-ease) both;transition: box-shadow 200ms ease, opacity 240ms ease}.ui-agtc__node[data-leaving]{animation: ui-agtc-leave ${Ov}ms var(--ui-agtc-ease) forwards;pointer-events: none}.ui-agtc__links [data-leaving] .ui-agtc__link{stroke-dasharray: 1 1;stroke-dashoffset: 0;animation: ui-agtc-retract ${Ov}ms var(--ui-agtc-ease) forwards}.ui-agtc__dot[data-leaving]{animation: ui-agtc-fade ${Ov}ms ease forwards}.ui-agtc__node[data-clickable]{cursor: pointer}.ui-agtc__lead{min-width: 0;margin-bottom: 24px}.ui-agtc__extra{min-width: 0;margin-top: -6px}.ui-agtc__extra-in{padding-top: 6px}.ui-agtc[data-picking] .ui-agtc__node:not([data-kept]){opacity: 0.4}.ui-agtc__node:focus-visible{outline: 2px solid var(--ui-agtc-focus);outline-offset: 2px}.ui-agtc__node[data-clickable]:hover{box-shadow: 0 0 0 0.5px var(--aui-border-strong, rgba(0, 0, 0, 0.1)), 0 2px 6px -2px rgba(0, 0, 0, 0.12)}.ui-agtc__node[data-status="queued"], .ui-agtc__node[data-status="stopped"]{opacity: 0.6}.ui-agtc__top{display: flex;align-items: center;gap: 8px;min-width: 0}.ui-agtc__avatar{display: grid;flex: none;place-items: center;width: 22px;height: 22px;border-radius: 6px;background: var(--ui-agtc-card);box-shadow: var(--ui-agtc-shadow);font-size: 10px;font-weight: 500;color: var(--ui-agtc-text)}.ui-agtc__avatar[data-logo] > svg{width: 13px;height: 13px}.ui-agtc__who{display: grid;flex: 1;min-width: 0}.ui-agtc__name{overflow: hidden;font-weight: 500;line-height: 16px;color: var(--ui-agtc-strong);white-space: nowrap;text-overflow: ellipsis}.ui-agtc__tools{display: inline-flex;margin-right: 6px;vertical-align: top}.ui-agtc__tool{display: grid;flex: none;place-items: center;width: 16px;height: 16px;border-radius: 4px;background: var(--ui-agtc-card);box-shadow: var(--ui-agtc-shadow)}.ui-agtc__tool + .ui-agtc__tool{margin-left: -4px}.ui-agtc__tool > svg{width: 10px;height: 10px}.ui-agtc__tool--more{width: auto;min-width: 16px;padding: 0 3px;font-size: 9px;font-weight: 600;line-height: 16px;color: var(--ui-agtc-muted);font-variant-numeric: tabular-nums}.ui-agtc__model{overflow: hidden;font-size: 11px;line-height: 14px;color: var(--ui-agtc-muted);white-space: nowrap;text-overflow: ellipsis}.ui-agtc__status{display: inline-flex;flex: none;align-self: start;align-items: center;gap: 4px;height: 18px;padding: 0 6px 0 4px;border-radius: calc(var(--aui-radius-sm, 5px) - 1px);background: var(--ui-agtc-fill);font-size: 11px;font-weight: 500;line-height: 16px;color: var(--ui-agtc-text);white-space: nowrap}.ui-agtc__status[data-status="running"]{background: var(--ui-agtc-brand-bg);color: var(--ui-agtc-brand-fg)}.ui-agtc__spin{animation: ui-agtc-spin 900ms linear infinite}.ui-agtc__status[data-status="waiting"]{background: var(--ui-agtc-warn-bg);color: var(--ui-agtc-warn-fg)}.ui-agtc__status[data-status="done"]{background: var(--ui-agtc-ok-bg);color: var(--ui-agtc-ok-fg)}.ui-agtc__status[data-status="failed"]{background: var(--ui-agtc-danger-bg);color: var(--ui-agtc-danger-fg)}.ui-agtc__task{text-align: start;overflow-wrap: anywhere;display: -webkit-box;overflow: hidden;margin: -2px -2px -3px !important;padding: 2px 2px 3px;font-size: 12px;line-height: 16px;color: var(--ui-agtc-text);-webkit-line-clamp: 2;-webkit-box-orient: vertical}.ui-agtc__meta{display: flex;align-items: center;gap: 6px;min-height: 20px}.ui-agtc__cost{flex: 1;min-width: 0;overflow: hidden;font-size: 11px;font-weight: 500;line-height: 16px;color: var(--ui-agtc-ink);white-space: nowrap;text-overflow: ellipsis;font-variant-numeric: tabular-nums}.ui-agtc__amount[data-live]{background: linear-gradient(90deg, currentColor 0%, currentColor 38%, var(--ui-agtc-shine) 50%, currentColor 62%, currentColor 100%) 0 0 / 300% 100%;-webkit-background-clip: text;background-clip: text;-webkit-text-fill-color: transparent;animation: ui-agtc-shine 1100ms linear infinite}.ui-agtc__time{font-weight: 400;color: var(--ui-agtc-muted)}.ui-agtc__fold{display: inline-flex;flex: none;align-items: center;gap: 2px;height: 20px;padding: 0 4px 0 6px;border-radius: var(--aui-radius-sm, 5px);font-size: 11px;font-weight: 500;color: var(--ui-agtc-muted);font-variant-numeric: tabular-nums;transition: background-color 160ms ease, color 160ms ease}.ui-agtc__fold:hover{background: var(--ui-agtc-fill);color: var(--ui-agtc-ink)}.ui-agtc__fold > svg{transition: transform 220ms var(--ui-agtc-ease)}.ui-agtc__fold[aria-expanded="false"] > svg{transform: rotate(-90deg)}@keyframes ui-agtc-shine{from{background-position: 100% 0}to{background-position: 0 0}}@keyframes ui-agtc-draw{to{stroke-dashoffset: 0}}@keyframes ui-agtc-retract{to{stroke-dashoffset: 1}}@keyframes ui-agtc-leave{to{opacity: 0;transform: translateY(4px) scale(0.97)}}@keyframes ui-agtc-fade{to{opacity: 0}}@keyframes ui-agtc-rise{from{opacity: 0;transform: translateY(6px) scale(0.98)}}@keyframes ui-agtc-spin{to{transform: rotate(360deg)}}@keyframes ui-agtc-pop{from{opacity: 0;transform: translateY(-4px) scale(0.98)}}@media (pointer: coarse){.ui-agtc__fold{height: 32px;padding: 0 8px 0 10px}}@media (prefers-reduced-motion: reduce){.ui-agtc *, .ui-agtc *::before, .ui-agtc *::after{animation: none !important;transition: none !important}}:where(.dark, [data-theme="dark"]) .ui-agtc{--ui-agtc-shine: rgba(255, 255, 255, 0.35);--ui-agtc-card: #1c1c1f;--ui-agtc-strong: var(--aui-ink, #ffffff);--ui-agtc-ink: var(--aui-ink, rgba(255, 255, 255, 0.9));--ui-agtc-text: var(--aui-muted, rgba(255, 255, 255, 0.62));--ui-agtc-muted: var(--aui-muted, rgba(255, 255, 255, 0.45));--ui-agtc-faint: var(--aui-placeholder, rgba(255, 255, 255, 0.28));--ui-agtc-line: var(--aui-border, rgba(255, 255, 255, 0.08));--ui-agtc-fill: var(--aui-subtle, rgba(255, 255, 255, 0.08));--ui-agtc-accent: var(--aui-blue, #4fb0fe);--ui-agtc-link: var(--aui-info, #4fb0fe);--ui-agtc-link-muted: rgba(255, 255, 255, 0.14);--ui-agtc-brand-bg: #0077ff3a;--ui-agtc-brand-fg: #70b8ff;--ui-agtc-ok-bg: #00f04a1f;--ui-agtc-ok-fg: var(--aui-green, #5fc88a);--ui-agtc-warn-bg: #fb6a0025;--ui-agtc-warn-fg: var(--aui-warning, #ffb35c);--ui-agtc-danger-bg: #ff35232b;--ui-agtc-danger-fg: var(--aui-danger, #ff8a7a);--ui-agtc-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));--ui-agtc-solid: var(--aui-primary, rgba(255, 255, 255, 0.92));--ui-agtc-on-solid: var(--aui-on-primary, #141416);--ui-agtc-pop: 0 0 0 0.5px rgba(255, 255, 255, 0.12), 0 12px 28px -10px rgba(0, 0, 0, 0.6);--ui-agtc-shadow: 0 0 0 0.5px var(--aui-border, rgba(255, 255, 255, 0.1)), 0 1px 2px 0 rgba(0, 0, 0, 0.4)}`;
export { Lv as ApprovedAgentTree };
