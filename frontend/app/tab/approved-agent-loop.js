// Copyright 2026, KronOS. Approved reference presentation.
import * as eRuntime from "react";
const e = () => eRuntime;
import * as JSXRuntime from "react/jsx-runtime";
const t = () => JSXRuntime;
var i = e();
var a = t();
var o = e => {
  let t = Math.max(0, Math.round(e / 1e3));
  if (t < 60) return `${t}s`;
  let n = Math.floor(t / 60);
  return n < 60 ? `${n}m ${String(t % 60).padStart(2, `0`)}s` : `${Math.floor(n / 60)}h ${String(n % 60).padStart(2, `0`)}m`;
};
var s = e => typeof e == `number` && Number.isFinite(e);
var c = e => new Intl.NumberFormat(`en`).format(Math.max(0, Math.round(e)));
var l = e => e >= 1e3 ? new Intl.NumberFormat(`en`, {
  notation: `compact`,
  maximumFractionDigits: e >= 1e4 ? 0 : 1
}).format(Math.max(0, e)) : c(e);
var u = e => e.id ?? `${e.from}->${e.to}`;
var d = {
  queued: `Queued`,
  running: `Running`,
  done: `Done`,
  failed: `Failed`
};
var f = e => /^\s*(✗|×|fail|err)/i.test(e) ? `bad` : /^\s*(✓|pass|ok\b)/i.test(e) ? `ok` : void 0;
var p = [0, 120, 240, 120, 240, 360, 240, 360, 480];
var m = e => {
  let t = 0;
  for (let n of e) t = t * 31 + n.charCodeAt(0) >>> 0;
  for (let e = 0; e < 64; e++) {
    let n = t >> e % 26 & 63,
      r = [0, 1, 2].flatMap(e => {
        let t = n >> e * 2 & 1;
        return [t, n >> e * 2 + 1 & 1, t];
      });
    if (r.filter(Boolean).length >= 5) return r;
    t = t * 1103515245 + 12345 >>> 0;
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1];
};
var h = [`#a651f0`, `#3fb873`, `#f28a2e`, `#0190fe`, `#ee3e9e`, `#13b3a0`, `#e8b000`, `#14b3f0`];
function g({
  id: e,
  busy: t,
  color: n
}) {
  return (0, a.jsx)(`span`, {
    className: `ui-alpc__mark`,
    "data-busy": t ? `` : void 0,
    "aria-hidden": `true`,
    style: n ? {
      "--ui-alpc-mark": n
    } : void 0,
    children: m(e).map((e, t) => (0, a.jsx)(`i`, {
      "data-on": e ? `` : void 0,
      style: {
        animationDelay: `${p[t]}ms`
      }
    }, t))
  });
}
var _ = () => (0, a.jsx)(`svg`, {
  width: `12`,
  height: `12`,
  viewBox: `0 0 24 24`,
  fill: `none`,
  "aria-hidden": `true`,
  children: (0, a.jsx)(`path`, {
    d: `M18 6 6 18M6 6l12 12`,
    stroke: `currentColor`,
    strokeWidth: `2`,
    strokeLinecap: `round`
  })
});
var v = () => (0, a.jsx)(`svg`, {
  width: `12`,
  height: `12`,
  viewBox: `0 0 24 24`,
  fill: `none`,
  "aria-hidden": `true`,
  children: (0, a.jsx)(`path`, {
    d: `M5 12h14m-5-5 5 5-5 5`,
    stroke: `currentColor`,
    strokeWidth: `1.8`,
    strokeLinecap: `round`,
    strokeLinejoin: `round`
  })
});
var ee = ({
  status: e
}) => e === `running` ? null : (0, a.jsx)(`svg`, {
  className: `ui-alpc__icon`,
  "data-status": e,
  width: `12`,
  height: `12`,
  viewBox: `0 0 24 24`,
  fill: `none`,
  "aria-hidden": `true`,
  children: e === `queued` ? (0, a.jsx)(`circle`, {
    cx: `12`,
    cy: `12`,
    r: `9`,
    stroke: `currentColor`,
    strokeWidth: `2`,
    strokeDasharray: `3.5 3.2`
  }) : (0, a.jsxs)(a.Fragment, {
    children: [(0, a.jsx)(`circle`, {
      cx: `12`,
      cy: `12`,
      r: `10`,
      fill: `currentColor`
    }), (0, a.jsx)(`path`, {
      d: e === `done` ? `M7.5 12.5l3 3 6-6.5` : `M9 9l6 6M15 9l-6 6`,
      stroke: `var(--ui-alpc-box)`,
      strokeWidth: `2.4`,
      strokeLinecap: `round`,
      strokeLinejoin: `round`
    })]
  })
});
var y = 4;
var b = 46;
function te({
  svg: e,
  lines: t,
  burst: n
}) {
  let r = `ui-alpc-sp` + (0, i.useId)().replace(/[^a-zA-Z0-9_-]/g, ``),
    o = (0, i.useRef)([]),
    s = (0, i.useRef)([]),
    c = (0, i.useRef)(t);
  c.current = t;
  let l = (0, i.useRef)(Array.from({
    length: 5
  }, () => ({
    id: ``,
    start: 1 / 0,
    dur: 1e3
  }))).current;
  return (0, i.useEffect)(() => {
    n && (l[y] = {
      id: n.id,
      start: performance.now(),
      dur: 0
    });
  }, [n, l]), (0, i.useEffect)(() => {
    if (window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches) return;
    let t = () => {
        let e = c.current,
          t = e.reduce((e, t) => e + t.w, 0),
          n = Math.random() * t;
        return e.find(e => (n -= e.w) < 0)?.id ?? ``;
      },
      n = performance.now();
    l.forEach((e, t) => t < y && Object.assign(e, {
      id: ``,
      start: n + 400 + Math.random() * 2400
    }));
    let r = 0,
      i = n => {
        l.forEach((r, i) => {
          let a = o.current[i],
            c = s.current[i];
          if (!a || !c) return;
          if (n < r.start) return void (a.style.opacity = `0`);
          !r.id && i < y && (r.id = t());
          let l = r.id ? e.current?.querySelector(`[data-spark="${CSS.escape(r.id)}"]`) : null,
            u = l?.getTotalLength() ?? 0;
          if (!l || u < 4) {
            a.style.opacity = `0`, i < y ? Object.assign(r, {
              id: ``,
              start: n + 600 + Math.random() * 1200
            }) : r.start = 1 / 0;
            return;
          }
          r.dur ||= Math.max(700, Math.min(1500, u * 4));
          let d = (n - r.start) / r.dur;
          if (d >= 1) {
            a.style.opacity = `0`, i < y ? Object.assign(r, {
              id: ``,
              start: n + 500 + Math.random() * 2e3,
              dur: 0
            }) : r.start = 1 / 0;
            return;
          }
          let f = Math.min(b, u * .6),
            p = d * (u + f),
            m = Math.min(u, p),
            h = Math.max(0, Math.min(u, p - f));
          if (m - h < .5) return void (a.style.opacity = `0`);
          let g = Array.from({
            length: 10
          }, (e, t) => l.getPointAtLength(h + (m - h) * t / 9));
          a.setAttribute(`d`, `M` + g.map(e => `${e.x.toFixed(1)} ${e.y.toFixed(1)}`).join(` L`));
          let _ = g[0],
            v = g[g.length - 1];
          c.setAttribute(`x1`, _.x.toFixed(1)), c.setAttribute(`y1`, _.y.toFixed(1)), c.setAttribute(`x2`, v.x.toFixed(1)), c.setAttribute(`y2`, v.y.toFixed(1)), a.style.opacity = String(Math.max(0, Math.min(1, d / .08, (1 - d) / .1)));
        }), r = requestAnimationFrame(i);
      };
    return r = requestAnimationFrame(i), () => cancelAnimationFrame(r);
  }, [e, l]), (0, a.jsxs)(`g`, {
    className: `ui-alpc__sparks`,
    children: [(0, a.jsx)(`defs`, {
      children: l.map((e, t) => (0, a.jsxs)(`linearGradient`, {
        id: `${r}-${t}`,
        gradientUnits: `userSpaceOnUse`,
        ref: e => void (s.current[t] = e),
        children: [(0, a.jsx)(`stop`, {
          offset: `0`,
          style: {
            stopColor: `var(--ui-alpc-spark)`,
            stopOpacity: 0
          }
        }), (0, a.jsx)(`stop`, {
          offset: `1`,
          style: {
            stopColor: `var(--ui-alpc-spark)`,
            stopOpacity: 1
          }
        })]
      }, t))
    }), l.map((e, t) => (0, a.jsx)(`path`, {
      className: `ui-alpc__spark`,
      stroke: `url(#${r}-${t})`,
      ref: e => void (o.current[t] = e),
      style: {
        opacity: 0
      }
    }, t))]
  });
}
function x({
  anchor: e,
  bounds: t,
  label: n,
  focusIn: r,
  wide: o,
  onClose: s,
  children: c
}) {
  let l = (0, i.useRef)(null);
  return (0, i.useEffect)(() => {
    r && l.current?.querySelector(`.ui-alpc__card-close`)?.focus();
  }, [r]), (0, i.useLayoutEffect)(() => {
    let n = l.current;
    if (!n) return;
    try {
      n.showPopover?.();
    } catch {}
    let r = () => {
      let r = e.getBoundingClientRect(),
        i = (t.current ?? document.body).getBoundingClientRect(),
        a = n.offsetWidth,
        o = n.offsetHeight,
        s = Math.max(8, i.left),
        c = Math.min(window.innerWidth - 8, i.right),
        l = Math.min(Math.max(r.left + r.width / 2 - a / 2, s), Math.max(s, c - a)),
        u = r.bottom + 8,
        d = `below`;
      u + o > window.innerHeight - 8 && r.top - 8 - o > 8 && (u = r.top - 8 - o, d = `above`), n.style.left = `${Math.round(l)}px`, n.style.top = `${Math.round(u)}px`, n.dataset.side = d;
    };
    r();
    let i = new ResizeObserver(r);
    return i.observe(n), window.addEventListener(`scroll`, r, !0), window.addEventListener(`resize`, r), () => {
      i.disconnect(), window.removeEventListener(`scroll`, r, !0), window.removeEventListener(`resize`, r);
      try {
        n.hidePopover?.();
      } catch {}
    };
  }, [e, t]), (0, i.useEffect)(() => {
    let t = t => {
        let n = t.target;
        l.current?.contains(n) || e.contains(n) || n.closest?.(`.ui-alpc__step, .ui-alpc__count, .ui-alpc__art`) || s();
      },
      n = e => {
        e.key === `Escape` && s(!0);
      };
    return document.addEventListener(`pointerdown`, t), document.addEventListener(`keydown`, n), () => {
      document.removeEventListener(`pointerdown`, t), document.removeEventListener(`keydown`, n);
    };
  }, [e, s]), (0, a.jsx)(`div`, {
    ref: l,
    popover: `manual`,
    role: `dialog`,
    "aria-label": n,
    className: `ui-alpc__card`,
    "data-wide": o ? `` : void 0,
    children: c
  });
}
function S({
  a: e,
  lines: t = 6
}) {
  return e.status === `pending` ? (0, a.jsx)(`span`, {
    className: `ui-alpc__thumb`,
    "data-pending": ``,
    "aria-hidden": `true`
  }) : e.kind === `log` ? (0, a.jsx)(`span`, {
    className: `ui-alpc__thumb ui-alpc__thumb--log`,
    "aria-hidden": `true`,
    children: (0, a.jsx)(`span`, {
      className: `ui-alpc__log`,
      children: (e.lines ?? []).slice(-t).map((e, t) => (0, a.jsx)(`span`, {
        "data-tone": f(e),
        dir: `auto`,
        children: e || ` `
      }, t))
    })
  }) : (0, a.jsx)(`span`, {
    className: `ui-alpc__thumb`,
    "aria-hidden": `true`,
    children: e.src ? (0, a.jsx)(`img`, {
      src: e.src,
      alt: ``,
      loading: `lazy`
    }) : e.preview
  });
}
var C = 92;
var w = 18;
var T = 124;
var ne = 260;
var E = 26;
var re = 6;
var ie = 560;
function D({
  steps: e,
  loops: t = [],
  artifacts: n = [],
  title: r = `Agent loop`,
  subtitle: f,
  logo: p,
  iteration: m,
  onSelect: y,
  children: b,
  formatTime: D = o,
  className: oe,
  branching = false,
  hoverPreview = false
}) {
  let O = (0, i.useRef)(null),
    k = (0, i.useRef)(null),
    [A, j] = (0, i.useState)(0);
  (0, i.useLayoutEffect)(() => {
    let e = k.current;
    if (!e) return;
    let t = new ResizeObserver(() => j(e.clientWidth - 12));
    return t.observe(e), j(e.clientWidth - 12), () => t.disconnect();
  }, []);
  let M = (0, i.useMemo)(() => {
      let n = new Set(),
        r = e.filter(e => !n.has(e.id) && n.add(e.id)),
        i = new Map(r.map((e, t) => [e.id, t])),
        a = new Set(),
        o = t.filter(e => i.has(e.from) && i.has(e.to) && i.get(e.to) <= i.get(e.from) && !a.has(u(e)) && a.add(u(e))).sort((e, t) => i.get(e.from) - i.get(e.to) - (i.get(t.from) - i.get(t.to)) || i.get(e.to) - i.get(t.to)),
        s = r.length,
        c = o.length,
        l = branching ? Math.max(A || 900, s * (ne + w) - w) : A || 900,
        d = !branching && l < ie,
        f,
        p,
        m,
        h,
        g;
      if (d) {
        let e = c ? 32 + (c - 1) * 22 + 22 : 0,
          t = Math.max(160, l - e);
        f = r.map((e, n) => ({
          s: e,
          i: n,
          x: 0,
          y: n * 114,
          w: t
        })), p = t + e, g = f.slice(1).map((e, t) => {
          let n = (f[t].y + C + e.y) / 2;
          return {
            i: t,
            head: `M24 ${n - 2.5}L28 ${n + 3}L32 ${n - 2.5}Z`
          };
        }), h = o.map((e, n) => {
          let r = f[i.get(e.from)],
            a = f[i.get(e.to)],
            s = o.filter(t => t.from === e.from),
            c = o.filter(t => t.to === e.to),
            l = r.y + C / 2 + 12 + s.indexOf(e) * 9,
            d = a.y + C / 2 - 12 - c.indexOf(e) * 9,
            p = t + re,
            m = t + 26 + n * 22;
          return {
            l: e,
            id: u(e),
            from: r,
            to: a,
            d: `M${p} ${l}H${m - 5}Q${m} ${l} ${m} ${l - 5}V${d + 5}Q${m} ${d} ${m - 5} ${d}H${p + 6}`,
            head: `M${p + 6} ${d - 3.5}L${p} ${d}L${p + 6} ${d + 3.5}Z`,
            chip: [m, (l + d) / 2],
            room: 0
          };
        }), m = s ? s * C + (s - 1) * 22 : 0;
      } else {
        let e = s > 1 ? Math.max(14, Math.min(w, (l - s * T) / (s - 1))) : w,
          t = s ? Math.max(T, Math.min(ne, (l - (s - 1) * e) / s)) : 0;
        f = r.map((n, r) => ({
          s: n,
          i: r,
          x: r * (t + e),
          y: branching ? r % 3 * 24 : 0,
          w: t
        })), p = s ? s * t + (s - 1) * e : 0, g = f.slice(1).map((e, n) => {
          let r = (f[n].x + t + e.x) / 2,
            i = C / 2 + (f[n].y + e.y) / 2;
          return {
            i: n,
            head: `M${r - 2.5} ${i - 4}L${r + 3} ${i}L${r - 2.5} ${i + 4}Z`
          };
        }), h = o.map((e, n) => {
          let r = f[i.get(e.from)],
            a = f[i.get(e.to)],
            s = o.filter(t => t.from === e.from),
            c = o.filter(t => t.to === e.to),
            l = r.x + t / 2 + 14 + s.indexOf(e) * 10,
            d = a.x + t / 2 - 14 - c.indexOf(e) * 10,
            p = 122 + n * E;
          return {
            l: e,
            id: u(e),
            from: r,
            to: a,
            d: `M${l} 98V${p - 5}Q${l} ${p} ${l - 5} ${p}H${d + 5}Q${d} ${p} ${d} ${p - 5}V104`,
            head: `M${d - 3.5} 104L${d} 98L${d + 3.5} 104Z`,
            chip: [(l + d) / 2, p],
            room: Math.max(0, l - d - 16)
          };
        }), m = C + (branching ? 48 : 0) + (c ? 30 + (c - 1) * E + 14 : 2);
      }
      let _ = !branching && !d && A && p > A ? A / p : 1;
      return {
        boxes: f,
        arcs: h,
        links: g,
        width: p,
        height: m,
        fit: _,
        stacked: d
      };
    }, [e, t, A, branching]),
    N = (0, i.useMemo)(() => {
      let e = new Map();
      return M.boxes.forEach(t => {
        let n = M.arcs.reduce((e, n) => e + (n.to.i <= t.i && t.i <= n.from.i ? Math.max(0, n.l.count) : 0), 0);
        e.set(t.s.id, t.s.status === `queued` ? n : 1 + n);
      }), e;
    }, [M]),
    P = (0, i.useRef)(null),
    F = M.boxes.find(e => e.s.status === `running`),
    se = (0, i.useMemo)(() => [...M.arcs.filter(e => e.l.count > 0).map(e => ({
      id: e.id,
      w: 1
    }))], [M]),
    ce = (0, i.useRef)(F?.i),
    I = (0, i.useRef)(new Map(M.arcs.map(e => [e.id, e.l.count]))),
    [le, ue] = (0, i.useState)(null);
  (0, i.useEffect)(() => {
    let e = I.current,
      t = M.arcs.find(t => (e.get(t.id) ?? t.l.count) < t.l.count);
    t && ue(e => ({
      id: t.id,
      n: (e?.n ?? 0) + 1
    })), ce.current = F?.i, I.current = new Map(M.arcs.map(e => [e.id, e.l.count]));
  }, [M.arcs, F]);
  let [L, R] = (0, i.useState)(null),
    [z, B] = (0, i.useState)(null),
    V = (0, i.useCallback)(e => {
      B(t => (e && t && requestAnimationFrame(() => t.el.focus()), t && y?.(null), null));
    }, [y]),
    H = z?.kind === `step` ? z.id : L?.step,
    U = z?.kind === `loop` ? M.arcs.find(e => e.id === z.id) : L?.loop ? M.arcs.find(e => e.id === L.loop) : void 0,
    W = e => H ? e.l.from === H || e.l.to === H : U ? e === U : !1,
    de = e => U ? e.s.id !== U.l.from && e.s.id !== U.l.to : !1,
    fe = !!(H || U),
    G = M.boxes.find(e => e.s.status === `failed`),
    K = M.boxes.length,
    pe = K > 0 && M.boxes.every(e => e.s.status === `done`),
    q = G ? `failed` : F ? `active` : pe ? `done` : M.boxes.some(e => e.s.status === `done`) ? `paused` : `idle`,
    me = {
      failed: `Failed · ${G?.s.label}`,
      active: `Running · ${F?.s.label}`,
      done: `Done`,
      paused: `Paused`,
      idle: `Not started`
    }[q],
    he = M.arcs.reduce((e, t) => e + Math.max(0, t.l.count), 0),
    ge = s(m) ? Math.max(1, Math.round(m)) : 1 + he,
    J = M.boxes.reduce((e, t) => e + (s(t.s.time) ? Math.max(0, t.s.time) : 0), 0),
    _e = M.boxes.reduce((e, t) => e + (s(t.s.tokens) ? Math.max(0, t.s.tokens) : 0), 0),
    Y = e => M.boxes.find(t => t.s.id === e)?.s.label,
    ve = (0, i.useRef)([]),
    ye = (e, t) => {
      let n = {
        ArrowRight: t + 1,
        ArrowDown: t + 1,
        ArrowLeft: t - 1,
        ArrowUp: t - 1,
        Home: 0,
        End: K - 1
      }[e.key];
      n !== void 0 && (e.preventDefault(), ve.current[Math.max(0, Math.min(K - 1, n))]?.focus());
    },
    X = z?.kind === `step` ? M.boxes.find(e => e.s.id === z.id) : void 0,
    Z = z?.kind === `loop` ? M.arcs.find(e => e.id === z.id) : void 0,
    Q = z?.kind === `art` ? n.find(e => e.id === z.id) : void 0,
    $ = (e, t, n, r, i) => {
      let a = z?.kind === e && z.id === t;
      B(a ? null : {
        kind: e,
        id: t,
        el: n,
        kb: r
      }), y?.(a ? null : i);
    };
  return (0, a.jsxs)(`section`, {
    ref: O,
    className: [`ui-alpc`, oe].filter(Boolean).join(` `),
    "aria-label": r,
    children: [(0, a.jsx)(`style`, {
      href: `ui-agent-loop-clean`,
      precedence: `default`,
      children: ae
    }), (0, a.jsxs)(`div`, {
      className: `ui-alpc__head`,
      children: [(0, a.jsxs)(`span`, {
        className: `ui-alpc__title`,
        children: [(0, a.jsx)(`b`, {
          dir: `auto`,
          children: r
        }), f ? (0, a.jsxs)(`span`, {
          className: `ui-alpc__sub`,
          dir: `auto`,
          children: [p ? (0, a.jsx)(`span`, {
            className: `ui-alpc__tile`,
            "aria-hidden": `true`,
            children: p
          }) : null, (0, a.jsx)(`span`, {
            children: f
          })]
        }) : null]
      }), K ? (0, a.jsxs)(`span`, {
        className: `ui-alpc__sum`,
        children: [(0, a.jsxs)(`span`, {
          className: `ui-alpc__nums`,
          children: [(0, a.jsxs)(`span`, {
            children: [`Iteration `, c(ge)]
          }), J ? (0, a.jsx)(`span`, {
            children: D(J)
          }) : null, _e ? (0, a.jsxs)(`span`, {
            children: [l(_e), ` tokens`]
          }) : null]
        }), (0, a.jsxs)(`span`, {
          className: `ui-alpc__badge`,
          "data-state": q,
          role: `status`,
          children: [q === `active` ? (0, a.jsx)(`span`, {
            className: `ui-alpc__pulse`,
            "aria-hidden": `true`
          }) : null, me]
        })]
      }) : null]
    }), (0, a.jsx)(`div`, {
      ref: k,
      className: `ui-alpc__track`,
      children: K ? (0, a.jsxs)(`div`, {
        className: `ui-alpc__canvas`,
        "data-stacked": M.stacked ? `` : void 0,
        "data-focus": fe ? `` : void 0,
        style: {
          width: M.width,
          height: M.height,
          zoom: M.fit < 1 ? M.fit : void 0
        },
        children: [(0, a.jsxs)(`svg`, {
          ref: P,
          className: `ui-alpc__lines`,
          width: M.width,
          height: M.height,
          viewBox: `0 0 ${M.width} ${M.height}`,
          "aria-hidden": `true`,
          children: [M.links.map(e => {
            let t = M.boxes[e.i + 1].s.status !== `queued`;
            return (0, a.jsx)(`g`, {
              className: `ui-alpc__link`,
              "data-state": t ? `done` : `never`,
              style: {
                "--ui-alpc-i": e.i
              },
              children: (0, a.jsx)(`path`, {
                className: `ui-alpc__head`,
                d: e.head
              })
            }, `l${e.i}`);
          }), M.arcs.map((e, t) => (0, a.jsxs)(`g`, {
            className: `ui-alpc__arc`,
            "data-state": e.l.count > 0 ? `done` : `never`,
            "data-lit": W(e) ? `` : void 0,
            style: {
              "--ui-alpc-i": t + M.links.length
            },
            children: [(0, a.jsx)(`path`, {
              d: e.d,
              pathLength: 1,
              "data-spark": e.id
            }), (0, a.jsx)(`path`, {
              className: `ui-alpc__head`,
              d: e.head
            })]
          }, e.id)), (0, a.jsx)(te, {
            svg: P,
            lines: se,
            burst: le
          })]
        }), M.boxes.map(e => {
          let t = e.s,
            n = N.get(t.id) ?? 0,
            r = z?.kind === `step` && z.id === t.id,
            i = s(t.tokens) ? `${l(t.tokens)} tokens` : ``,
            o = s(t.progress) ? Math.max(0, Math.min(1, t.progress)) : void 0;
          return (0, a.jsxs)(`button`, {
            ref: t => void (ve.current[e.i] = t),
            type: `button`,
            className: `ui-alpc__step`,
            "data-status": t.status,
            "data-dim": de(e) ? `` : void 0,
            style: {
              left: e.x,
              top: e.y,
              width: e.w,
              "--ui-alpc-i": e.i
            },
            "aria-expanded": r,
            "aria-label": `${t.label}, step ${e.i + 1} of ${K}: ${d[t.status]}${t.model ? `, ${t.model}` : ``}${t.summary ? `. ${t.summary}` : ``}${s(t.time) ? `. ${D(t.time)}` : ``}${i ? `, ${i}` : ``}${n > 1 ? `, ran ${c(n)} times` : ``}${t.tools?.length ? `. Tools: ${t.tools.map(e => e.name).join(`, `)}` : ``}`,
            onPointerEnter: event => {
              R({ step: t.id });
              if (hoverPreview) B({ kind: "step", id: t.id, el: event.currentTarget, kb: false });
            },
            onPointerLeave: () => R(null),
            onFocus: event => {
              R({ step: t.id });
              if (hoverPreview) B({ kind: "step", id: t.id, el: event.currentTarget, kb: false });
            },
            onBlur: () => R(null),
            onKeyDown: t => ye(t, e.i),
            onClick: e => $(`step`, t.id, e.currentTarget, e.detail === 0, {
              step: t
            }),
            children: [(0, a.jsxs)(`span`, {
              className: `ui-alpc__step-top`,
              children: [(0, a.jsx)(g, {
                id: t.agent?.id ?? t.id,
                busy: t.status === `running`,
                color: t.agent?.color ?? (K > 1 ? h[e.i % h.length] : void 0)
              }), (0, a.jsx)(`span`, {
                className: `ui-alpc__step-name`,
                dir: `auto`,
                children: t.label
              }), t.model || t.logo ? (0, a.jsxs)(`span`, {
                className: `ui-alpc__step-model`,
                dir: `auto`,
                title: t.model,
                children: [t.logo ? (0, a.jsx)(`span`, {
                  className: `ui-alpc__tile`,
                  "aria-hidden": `true`,
                  children: t.logo
                }) : null, t.model ? (0, a.jsx)(`span`, {
                  children: t.model
                }) : null]
              }) : null, (0, a.jsx)(ee, {
                status: t.status
              })]
            }), (0, a.jsx)(`span`, {
              className: `ui-alpc__step-sum`,
              dir: `auto`,
              children: t.summary ?? (t.status === `queued` ? `Waiting for its turn` : `\xA0`)
            }), (0, a.jsxs)(`span`, {
              className: `ui-alpc__step-meta`,
              children: [(0, a.jsx)(`span`, {
                children: i || `–`
              }), t.tools?.length ? (0, a.jsxs)(`span`, {
                className: `ui-alpc__tiles`,
                "aria-hidden": `true`,
                children: [t.tools.slice(0, t.tools.length > 3 ? 2 : 3).map((e, t) => (0, a.jsx)(`span`, {
                  className: `ui-alpc__tile`,
                  title: e.name,
                  children: e.logo ?? (0, a.jsx)(`b`, {
                    children: Array.from(e.name)[0]?.toUpperCase()
                  })
                }, t)), t.tools.length > 3 ? (0, a.jsxs)(`span`, {
                  className: `ui-alpc__tile ui-alpc__tile--more`,
                  children: [`+`, t.tools.length - 2]
                }) : null]
              }) : null]
            }), t.status === `running` ? (0, a.jsx)(`span`, {
              className: `ui-alpc__bar`,
              "data-sweep": o === void 0 ? `` : void 0,
              "aria-hidden": `true`,
              children: (0, a.jsx)(`i`, {
                style: {
                  width: o === void 0 ? void 0 : `${Math.max(4, o * 100)}%`
                }
              })
            }) : null]
          }, t.id);
        }), M.arcs.map(e => {
          let t = Math.max(0, e.l.count),
            n = z?.kind === `loop` && z.id === e.id,
            r = e.l.label && !M.stacked && e.room > 70;
          return (0, a.jsxs)(`button`, {
            type: `button`,
            className: `ui-alpc__count`,
            "data-never": t ? void 0 : ``,
            "data-lit": W(e) ? `` : void 0,
            style: {
              left: e.chip[0],
              top: e.chip[1],
              maxWidth: r ? e.room : void 0
            },
            "aria-expanded": n,
            "aria-label": `${e.l.label ? `${e.l.label}: ` : ``}${e.from.s.label} back to ${e.to.s.label}, ${t ? `${c(t)} ${t === 1 ? `time` : `times`}` : `never`}`,
            onPointerEnter: () => R({
              loop: e.id
            }),
            onPointerLeave: () => R(null),
            onFocus: () => R({
              loop: e.id
            }),
            onBlur: () => R(null),
            onClick: t => $(`loop`, e.id, t.currentTarget, t.detail === 0, {
              loop: e.l
            }),
            children: [r ? (0, a.jsx)(`span`, {
              className: `ui-alpc__count-label`,
              dir: `auto`,
              children: e.l.label
            }) : null, (0, a.jsxs)(`span`, {
              className: `ui-alpc__count-n`,
              children: [c(t), `×`]
            }, t)]
          }, e.id);
        })]
      }) : (0, a.jsx)(`p`, {
        className: `ui-alpc__empty`,
        children: `No steps yet`
      })
    }), n.length ? (0, a.jsxs)(`div`, {
      className: `ui-alpc__arts`,
      children: [(0, a.jsxs)(`p`, {
        className: `ui-alpc__arts-head`,
        children: [(0, a.jsx)(`span`, {
          children: `Artifacts`
        }), (0, a.jsx)(`span`, {
          children: c(n.length)
        })]
      }), (0, a.jsx)(`ul`, {
        className: `ui-alpc__arts-grid`,
        children: n.map((e, t) => {
          let n = Y(e.step),
            r = H ? e.step !== H : U ? e.step !== U.l.from && e.step !== U.l.to : !1,
            i = z?.kind === `art` && z.id === e.id;
          return (0, a.jsx)(`li`, {
            style: {
              "--ui-alpc-i": t
            },
            children: (0, a.jsxs)(`button`, {
              type: `button`,
              className: `ui-alpc__art`,
              "data-dim": r ? `` : void 0,
              "data-status": e.status,
              "aria-expanded": i,
              "aria-label": `${e.title}${n ? `, from ${n}` : ``}${e.status === `pending` ? `, pending` : e.status ? `, ${e.status === `pass` ? `passed` : `failed`}` : ``}`,
              onClick: t => $(`art`, e.id, t.currentTarget, t.detail === 0, {
                artifact: e
              }),
              children: [(0, a.jsxs)(`span`, {
                className: `ui-alpc__art-pic`,
                children: [(0, a.jsx)(S, {
                  a: e,
                  lines: 4
                }), e.status && e.status !== `pending` ? (0, a.jsx)(`span`, {
                  className: `ui-alpc__status ui-alpc__art-badge`,
                  "data-status": e.status === `pass` ? `done` : `failed`,
                  children: e.status === `pass` ? `Pass` : `Fail`
                }) : null]
              }), (0, a.jsxs)(`span`, {
                className: `ui-alpc__art-foot`,
                children: [e.logo ? (0, a.jsx)(`span`, {
                  className: `ui-alpc__tile`,
                  "aria-hidden": `true`,
                  children: e.logo
                }) : null, (0, a.jsx)(`span`, {
                  className: `ui-alpc__art-title`,
                  dir: `auto`,
                  children: e.title
                })]
              }), (0, a.jsxs)(`span`, {
                className: `ui-alpc__art-step`,
                dir: `auto`,
                children: [e.status === `pending` ? `Pending` : e.kind === `log` ? `Log` : `Screenshot`, n ? ` · ${n}` : ``]
              })]
            })
          }, e.id);
        })
      })]
    }) : null, b ? (0, a.jsx)(`div`, {
      className: `ui-alpc__slot`,
      children: b
    }) : null, X && z ? (0, a.jsxs)(x, {
      anchor: z.el,
      bounds: O,
      label: X.s.label,
      focusIn: z.kb,
      onClose: V,
      children: [(0, a.jsxs)(`div`, {
        className: `ui-alpc__card-top`,
        children: [(0, a.jsx)(`span`, {
          className: `ui-alpc__status`,
          "data-status": X.s.status,
          children: d[X.s.status]
        }), (0, a.jsxs)(`span`, {
          className: `ui-alpc__card-muted`,
          children: [`Step `, X.i + 1, ` of `, K]
        }), (0, a.jsx)(`button`, {
          type: `button`,
          className: `ui-alpc__card-close`,
          "aria-label": `Close`,
          onClick: () => V(!0),
          children: (0, a.jsx)(_, {})
        })]
      }), (0, a.jsx)(`p`, {
        className: `ui-alpc__card-title`,
        dir: `auto`,
        children: X.s.label
      }), X.s.model || X.s.agent?.name ? (0, a.jsxs)(`p`, {
        className: `ui-alpc__card-who`,
        dir: `auto`,
        children: [(0, a.jsx)(g, {
          id: X.s.agent?.id ?? X.s.id,
          busy: X.s.status === `running`,
          color: X.s.agent?.color ?? (K > 1 ? h[X.i % h.length] : void 0)
        }), X.s.agent?.name && X.s.agent.name !== X.s.label ? (0, a.jsx)(`span`, {
          children: X.s.agent.name
        }) : null, X.s.logo ? (0, a.jsx)(`span`, {
          className: `ui-alpc__tile`,
          "aria-hidden": `true`,
          children: X.s.logo
        }) : null, X.s.model ? (0, a.jsx)(`span`, {
          className: `ui-alpc__card-muted`,
          children: X.s.model
        }) : null]
      }) : null, X.s.summary ? (0, a.jsx)(`p`, {
        className: `ui-alpc__card-text`,
        dir: `auto`,
        children: X.s.summary
      }) : null, X.s.tools?.length ? (0, a.jsx)(`ul`, {
        className: `ui-alpc__card-tools`,
        "aria-label": `Tools`,
        children: X.s.tools.map((e, t) => (0, a.jsxs)(`li`, {
          children: [(0, a.jsx)(`span`, {
            className: `ui-alpc__tile`,
            "aria-hidden": `true`,
            children: e.logo ?? (0, a.jsx)(`b`, {
              children: Array.from(e.name)[0]?.toUpperCase()
            })
          }), (0, a.jsx)(`span`, {
            dir: `auto`,
            children: e.name
          })]
        }, t))
      }) : null, n.filter(artifact => artifact.step === X.s.id && artifact.src).map(artifact => (0, a.jsx)(S, { a: artifact }, artifact.id)), (0, a.jsxs)(`dl`, {
        className: `ui-alpc__card-stats`,
        children: [(0, a.jsxs)(`div`, {
          children: [(0, a.jsx)(`dt`, {
            children: `Time`
          }), (0, a.jsx)(`dd`, {
            children: s(X.s.time) ? D(X.s.time) : `–`
          })]
        }), (0, a.jsxs)(`div`, {
          children: [(0, a.jsx)(`dt`, {
            children: `Tokens`
          }), (0, a.jsx)(`dd`, {
            children: s(X.s.tokens) ? c(X.s.tokens) : `–`
          })]
        }), (0, a.jsxs)(`div`, {
          children: [(0, a.jsx)(`dt`, {
            children: `Ran`
          }), (0, a.jsx)(`dd`, {
            children: N.get(X.s.id) ?? 0 ? `${c(N.get(X.s.id))}×` : `Not yet`
          })]
        })]
      }), M.arcs.some(e => e.l.from === X.s.id || e.l.to === X.s.id) ? (0, a.jsx)(`ul`, {
        className: `ui-alpc__card-list`,
        "aria-label": `Loops`,
        children: M.arcs.filter(e => e.l.from === X.s.id || e.l.to === X.s.id).map(e => (0, a.jsxs)(`li`, {
          children: [(0, a.jsx)(`span`, {
            dir: `auto`,
            children: e.from.s.label
          }), (0, a.jsx)(v, {}), (0, a.jsx)(`span`, {
            dir: `auto`,
            children: e.to.s.label
          }), (0, a.jsxs)(`span`, {
            className: `ui-alpc__card-n`,
            children: [c(e.l.count), `×`]
          })]
        }, e.id))
      }) : null]
    }) : null, Z && z ? (0, a.jsxs)(x, {
      anchor: z.el,
      bounds: O,
      label: Z.l.label ?? `${Z.from.s.label} back to ${Z.to.s.label}`,
      focusIn: z.kb,
      onClose: V,
      children: [(0, a.jsxs)(`div`, {
        className: `ui-alpc__card-top`,
        children: [(0, a.jsx)(`span`, {
          className: `ui-alpc__chip`,
          children: Z.from === Z.to ? `Retry` : `Went back`
        }), (0, a.jsx)(`span`, {
          className: `ui-alpc__card-muted`,
          children: Z.l.count > 0 ? `${c(Z.l.count)}×` : `Never`
        }), (0, a.jsx)(`button`, {
          type: `button`,
          className: `ui-alpc__card-close`,
          "aria-label": `Close`,
          onClick: () => V(!0),
          children: (0, a.jsx)(_, {})
        })]
      }), Z.l.label ? (0, a.jsx)(`p`, {
        className: `ui-alpc__card-title`,
        dir: `auto`,
        children: Z.l.label
      }) : null, (0, a.jsxs)(`p`, {
        className: `ui-alpc__card-route`,
        children: [(0, a.jsx)(`span`, {
          dir: `auto`,
          children: Z.from.s.label
        }), (0, a.jsx)(v, {}), (0, a.jsx)(`span`, {
          dir: `auto`,
          children: Z.to.s.label
        })]
      }), Z.l.reasons?.length ? (0, a.jsx)(`ol`, {
        className: `ui-alpc__card-reasons`,
        children: Z.l.reasons.map((e, t) => (0, a.jsxs)(`li`, {
          children: [(0, a.jsxs)(`span`, {
            className: `ui-alpc__card-n`,
            children: [`#`, t + 1]
          }), (0, a.jsx)(`span`, {
            dir: `auto`,
            children: e
          })]
        }, t))
      }) : null]
    }) : null, Q && z ? (0, a.jsxs)(x, {
      anchor: z.el,
      bounds: O,
      label: Q.title,
      focusIn: z.kb,
      onClose: V,
      wide: !0,
      children: [(0, a.jsxs)(`div`, {
        className: `ui-alpc__card-top`,
        children: [(0, a.jsx)(`span`, {
          className: `ui-alpc__chip`,
          children: Q.kind === `log` ? `Log` : `Screenshot`
        }), Q.status && Q.status !== `pending` ? (0, a.jsx)(`span`, {
          className: `ui-alpc__status`,
          "data-status": Q.status === `pass` ? `done` : `failed`,
          children: Q.status === `pass` ? `Pass` : `Fail`
        }) : null, (0, a.jsx)(`button`, {
          type: `button`,
          className: `ui-alpc__card-close`,
          "aria-label": `Close`,
          onClick: () => V(!0),
          children: (0, a.jsx)(_, {})
        })]
      }), (0, a.jsx)(`p`, {
        className: `ui-alpc__card-title`,
        dir: `auto`,
        children: Q.title
      }), Q.meta || Y(Q.step) ? (0, a.jsx)(`p`, {
        className: `ui-alpc__card-muted`,
        dir: `auto`,
        children: [Y(Q.step), Q.meta].filter(Boolean).join(` · `)
      }) : null, (0, a.jsx)(S, {
        a: Q,
        lines: 14
      })]
    }) : null]
  });
}
var ae = `.ui-alpc, .ui-alpc__card{--ui-alpc-card: var(--aui-surface, #ffffff);--ui-alpc-strong: var(--aui-ink, #000000);--ui-alpc-ink: var(--aui-ink, rgba(0, 0, 0, 0.88));--ui-alpc-text: var(--aui-muted, rgba(0, 0, 0, 0.61));--ui-alpc-muted: var(--aui-muted, rgba(0, 0, 0, 0.45));--ui-alpc-faint: rgba(0, 0, 0, 0.27);--ui-alpc-line: var(--aui-border, rgba(0, 0, 0, 0.06));--ui-alpc-tag: rgba(0, 0, 0, 0.04);--ui-alpc-box: #ffffff;--ui-alpc-well: #f8f8f8;--ui-alpc-edge: color-mix(in srgb, var(--ui-alpc-strong) 30%, var(--ui-alpc-card));--ui-alpc-edge-never: color-mix(in srgb, var(--ui-alpc-strong) 16%, var(--ui-alpc-card));--ui-alpc-edge-strong: color-mix(in srgb, var(--ui-alpc-strong) 50%, var(--ui-alpc-card));--ui-alpc-agent: rgba(0, 96, 226, 0.78);--ui-alpc-run-fg: #006dcbf2;--ui-alpc-run-bg: rgba(0, 96, 226, 0.08);--ui-alpc-ok: #1fa855;--ui-alpc-ok-fg: #007d2ee0;--ui-alpc-ok-bg: #00a43319;--ui-alpc-bad: #e5484d;--ui-alpc-bad-fg: #d72400da;--ui-alpc-bad-bg: #f52b0018;--ui-alpc-focus: rgba(0, 96, 226, 0.7);--ui-alpc-shadow: 0 0 0 0.5px var(--aui-border, rgba(0, 0, 0, 0.06)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);--ui-alpc-shadow-on: 0 0 0 0.5px rgba(0, 0, 0, 0.14), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 2px 4px 0 rgba(0, 0, 0, 0.06);--ui-alpc-pop: 0 0 0 0.5px rgba(0, 0, 0, 0.08), 0 12px 28px -10px rgba(0, 0, 0, 0.18), 0 1px 2px rgba(0, 0, 0, 0.05);--ui-alpc-spark: #0090fe;--ui-alpc-mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;--ui-alpc-ease: cubic-bezier(0.32, 0.72, 0.24, 1)}.ui-alpc{position: relative;box-sizing: border-box;display: grid;gap: 24px;width: 100%;padding: 22px 24px 24px;border-radius: calc(var(--aui-radius-lg, 10px) + 4px);background: var(--aui-surface, var(--ui-alpc-card));box-shadow: var(--aui-shadow-card, var(--ui-alpc-shadow));font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);font-size: 13px;line-height: 20px;letter-spacing: -0.15px;color: var(--ui-alpc-text);text-align: left;-webkit-font-smoothing: antialiased}.ui-alpc *, .ui-alpc *::before, .ui-alpc *::after{box-sizing: border-box}.ui-alpc p{margin: 0}.ui-alpc svg{display: block;flex: none}.ui-alpc b{font-weight: 500;color: var(--ui-alpc-strong)}:where(.ui-alpc, .ui-alpc__card) button{margin: 0;padding: 0;border: 0;background: none;font: inherit;letter-spacing: inherit;color: inherit;cursor: pointer;-webkit-tap-highlight-color: transparent}.ui-alpc__head{display: flex;flex-wrap: wrap;align-items: center;gap: 6px 12px;min-width: 0}.ui-alpc__title{display: flex;flex: 1 1 0;align-items: baseline;gap: 8px;min-width: min(160px, 100%)}.ui-alpc__title > b{flex: none;max-width: 100%;overflow: hidden;white-space: nowrap;text-overflow: ellipsis}.ui-alpc__sub{display: inline-flex;align-items: center;gap: 6px;min-width: 0;color: var(--ui-alpc-muted);font-size: 12px;white-space: nowrap}.ui-alpc__sub > span:last-child{min-width: 0;overflow: hidden;text-overflow: ellipsis}.ui-alpc__title{align-items: center}.ui-alpc__sum{display: inline-flex;flex-wrap: wrap;align-items: center;gap: 4px 12px;min-width: 0;max-width: 100%;margin-left: auto;font-size: 12px;line-height: 16px}.ui-alpc__nums{display: inline-flex;gap: 10px;min-width: 0;color: var(--ui-alpc-muted);font-variant-numeric: tabular-nums;white-space: nowrap}.ui-alpc__badge{display: inline-flex;align-items: center;gap: 5px;flex: 0 1 auto;min-width: 0;height: 20px;padding: 0 7px;overflow: hidden;border-radius: 5px;background: var(--ui-alpc-tag);color: var(--ui-alpc-text);font-weight: 500;white-space: nowrap;text-overflow: ellipsis}.ui-alpc__badge[data-state="active"]{background: var(--ui-alpc-run-bg);color: var(--ui-alpc-run-fg)}.ui-alpc__badge[data-state="done"]{background: var(--ui-alpc-ok-bg);color: var(--ui-alpc-ok-fg)}.ui-alpc__badge[data-state="failed"]{background: var(--ui-alpc-bad-bg);color: var(--ui-alpc-bad-fg)}.ui-alpc__pulse{flex: none;width: 6px;height: 6px;border-radius: 50%;background: currentColor;animation: ui-alpc-pulse 1.6s ease-in-out infinite}.ui-alpc__mark{display: grid;grid-template-columns: repeat(3, 3px);grid-auto-rows: 3px;gap: 1.5px;place-content: center;width: 16px;height: 16px;flex: none}.ui-alpc__mark i{border-radius: 0.75px;background: var(--ui-alpc-mark, var(--ui-alpc-agent));opacity: 0}.ui-alpc__mark i[data-on]{opacity: 1}.ui-alpc__mark[data-busy] i{animation: ui-alpc-pixel 1.2s ease-in-out infinite both}.ui-alpc__mark[data-busy] i:not([data-on]){opacity: 0.16}.ui-alpc__track{min-width: 0;margin: -6px;padding: 6px;overflow: hidden}.ui-alpc__canvas{position: relative;direction: ltr}.ui-alpc__empty{padding: 24px 0;font-size: 13px;color: var(--ui-alpc-muted);text-align: center}.ui-alpc__lines{position: absolute;inset: 0;z-index: 1;overflow: visible;pointer-events: none}:is(.ui-alpc__link, .ui-alpc__arc){color: var(--ui-alpc-edge);transition: color 280ms ease, opacity 280ms ease}:is(.ui-alpc__link, .ui-alpc__arc) path{fill: none;stroke: currentColor;stroke-width: 1.5;stroke-linecap: butt;stroke-linejoin: round}:is(.ui-alpc__link, .ui-alpc__arc) > path:first-of-type{stroke-dasharray: 1;animation: ui-alpc-draw 560ms var(--ui-alpc-ease) calc(160ms + var(--ui-alpc-i, 0) * 50ms) backwards}:is(.ui-alpc__link, .ui-alpc__arc) path.ui-alpc__head{fill: currentColor;stroke: none;animation: ui-alpc-fade 240ms ease calc(560ms + var(--ui-alpc-i, 0) * 50ms) backwards}:is(.ui-alpc__link, .ui-alpc__arc)[data-state="never"]{color: var(--ui-alpc-edge-never)}:is(.ui-alpc__link, .ui-alpc__arc)[data-state="never"] > path:first-of-type{stroke-dasharray: 3 4;animation: none}.ui-alpc__canvas[data-focus] .ui-alpc__arc:not([data-lit]){opacity: 0.3}.ui-alpc__canvas[data-focus] .ui-alpc__arc[data-lit]{color: var(--ui-alpc-edge-strong)}.ui-alpc__spark{fill: none;stroke-width: 2;stroke-linecap: round;stroke-linejoin: round}.ui-alpc__step{position: absolute;z-index: 2;container-type: inline-size;display: grid;grid-template-rows: 20px 18px 18px;align-content: start;gap: 4px;height: 92px;padding: 11px 12px 0;overflow: hidden;border-radius: 10px;background: var(--ui-alpc-box);box-shadow: var(--ui-alpc-shadow);color: var(--ui-alpc-ink);text-align: left;transition: box-shadow 200ms ease, opacity 280ms ease, background-color 300ms ease;animation: ui-alpc-in 360ms var(--ui-alpc-ease) calc(60ms + var(--ui-alpc-i, 0) * 60ms) backwards}.ui-alpc__step:hover, .ui-alpc__step[aria-expanded="true"]{box-shadow: var(--ui-alpc-shadow-on)}.ui-alpc__step:focus-visible{outline: 2px solid var(--ui-alpc-focus);outline-offset: 2px}.ui-alpc__step[data-dim]{opacity: 0.45}.ui-alpc__step-top{display: flex;align-items: center;gap: 7px;min-width: 0}.ui-alpc__step-top > .ui-alpc__mark{width: 14px;height: 14px;grid-template-columns: repeat(3, 3px);grid-auto-rows: 3px;gap: 1px}.ui-alpc__step-name{flex: 0 0 auto;max-width: calc(100% - 52px);min-width: 0;overflow: hidden;font-size: 13px;font-weight: 500;line-height: 18px;color: var(--ui-alpc-strong);white-space: nowrap;text-overflow: ellipsis}.ui-alpc__step-model{display: flex;flex: 1 1 0;align-items: center;gap: 5px;min-width: 22px;margin: -3px;padding: 3px;overflow: hidden;color: var(--ui-alpc-muted);font-size: 11px;line-height: 16px}@container (max-width: 168px){.ui-alpc__step-model > span:not(.ui-alpc__tile){display: none}}.ui-alpc__step-model > span:last-child:not(.ui-alpc__tile){min-width: 0;overflow: hidden;white-space: nowrap;text-overflow: ellipsis}.ui-alpc__step-sum{min-width: 0;overflow: hidden;color: var(--ui-alpc-muted);font-size: 12px;line-height: 18px;white-space: nowrap;text-overflow: ellipsis}.ui-alpc__step-meta{display: flex;align-items: center;gap: 6px;min-width: 0;color: var(--ui-alpc-muted);font-size: 11px;line-height: 16px;font-variant-numeric: tabular-nums;white-space: nowrap}.ui-alpc__step-meta > span:first-child{flex: 0 0 auto;max-width: 100%;min-width: 0;overflow: hidden;text-overflow: ellipsis}.ui-alpc__tiles{display: inline-flex;flex: 0 1 auto;flex-wrap: wrap;justify-content: flex-end;min-width: 0;height: 24px;margin: -3px -3px -3px auto;padding: 4px 3px 4px 4px;overflow: hidden}.ui-alpc__tiles::before{content: "";width: 0;height: 16px;margin-bottom: 8px}.ui-alpc__tiles > .ui-alpc__tile{margin-bottom: 8px}.ui-alpc__tiles > .ui-alpc__tile + .ui-alpc__tile{margin-left: -4px}.ui-alpc__tiles > .ui-alpc__tile:nth-child(even){transform: translateY(-0.5px) rotate(4deg)}.ui-alpc__tiles > .ui-alpc__tile:nth-child(odd):not(:first-child){transform: rotate(-3deg)}.ui-alpc__tile > b{font-size: 9px;line-height: 1;color: var(--ui-alpc-text)}.ui-alpc__tile--more{width: auto;min-width: 16px;padding: 0 3px;font-size: 9px;font-weight: 500;color: var(--ui-alpc-text)}.ui-alpc__step[data-status="queued"]{background: var(--ui-alpc-well);box-shadow: 0 0 0 0.5px var(--ui-alpc-line)}.ui-alpc__step[data-status="queued"] :is(.ui-alpc__step-name, .ui-alpc__step-model){color: var(--ui-alpc-muted)}.ui-alpc__step[data-status="queued"] :is(.ui-alpc__mark, .ui-alpc__tile){opacity: 0.45}.ui-alpc__step[data-status="running"]{background: radial-gradient(90% 130% at 0% 0%, color-mix(in srgb, var(--ui-alpc-agent) 14%, transparent), transparent 70%), radial-gradient(70% 120% at 100% 100%, color-mix(in srgb, var(--ui-alpc-agent) 8%, transparent), transparent 70%), var(--ui-alpc-box);box-shadow: var(--ui-alpc-shadow-on), 0 4px 10px -4px rgba(0, 0, 0, 0.1)}.ui-alpc__step[data-status="running"]::after{content: "";position: absolute;inset: 0;border-radius: inherit;background: linear-gradient(100deg, transparent 30%, color-mix(in srgb, var(--ui-alpc-agent) 11%, transparent) 50%, transparent 70%);background-size: 250% 100%;animation: ui-alpc-sheen 1.8s ease-in-out infinite;pointer-events: none}.ui-alpc__step[data-status="failed"]{box-shadow: 0 0 0 1px color-mix(in srgb, var(--ui-alpc-bad) 50%, transparent)}.ui-alpc__bar{position: absolute;left: 11px;right: 11px;bottom: 8px;height: 4px;overflow: hidden;border-radius: 2px;background: color-mix(in srgb, var(--ui-alpc-agent) 10%, transparent)}.ui-alpc__bar > i{position: absolute;inset: 0 auto 0 0;border-radius: inherit;background: linear-gradient(90deg, color-mix(in srgb, var(--ui-alpc-agent) 30%, transparent), color-mix(in srgb, var(--ui-alpc-agent) 75%, transparent));box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--ui-alpc-agent) 60%, transparent);transition: width 600ms var(--ui-alpc-ease)}.ui-alpc__bar > i::before{content: "";position: absolute;inset: 0;background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);background-size: 50% 100%;background-repeat: no-repeat;animation: ui-alpc-shine 1.6s ease-in-out infinite}.ui-alpc__bar > i::after{content: "";position: absolute;top: -2px;right: -1px;bottom: -2px;width: 3px;border-radius: 2px;background: var(--ui-alpc-agent);box-shadow: 0 0 6px 1px color-mix(in srgb, var(--ui-alpc-agent) 70%, transparent)}.ui-alpc__bar[data-sweep] > i{width: 35%;animation: ui-alpc-sweep 1.4s ease-in-out infinite}.ui-alpc__bar[data-sweep] > i::after{display: none}.ui-alpc__icon{flex: none;margin-left: auto;padding-left: 2px;box-sizing: content-box;color: var(--ui-alpc-muted)}.ui-alpc__icon[data-status="queued"]{color: var(--ui-alpc-faint)}.ui-alpc__icon[data-status="failed"]{color: var(--ui-alpc-bad)}.ui-alpc__status{flex: none;padding: 0 6px;border-radius: 5px;background: var(--ui-alpc-tag);color: var(--ui-alpc-text);font-size: 11px;font-weight: 500;line-height: 18px;white-space: nowrap}.ui-alpc__status[data-status="running"]{background: var(--ui-alpc-run-bg);color: var(--ui-alpc-run-fg)}.ui-alpc__status[data-status="done"]{background: var(--ui-alpc-ok-bg);color: var(--ui-alpc-ok-fg)}.ui-alpc__status[data-status="failed"]{background: var(--ui-alpc-bad-bg);color: var(--ui-alpc-bad-fg)}.ui-alpc__status[data-status="queued"]{background: transparent;box-shadow: inset 0 0 0 0.5px var(--ui-alpc-line);color: var(--ui-alpc-muted)}.ui-alpc__tile{display: grid;flex: none;place-items: center;width: 16px;height: 16px;border-radius: 4px;background: var(--ui-alpc-box);box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.08)}.ui-alpc__tile > svg, .ui-alpc__tile > img{width: 10px;height: 10px}.ui-alpc__count{position: absolute;z-index: 3;display: inline-flex;align-items: center;gap: 5px;height: 20px;padding: 0 7px;border-radius: 10px;background: var(--ui-alpc-box);box-shadow: var(--ui-alpc-shadow);color: var(--ui-alpc-text);font-size: 11px;line-height: 16px;white-space: nowrap;transform: translate(-50%, -50%);transition: box-shadow 200ms ease, opacity 280ms ease, color 200ms ease;animation: ui-alpc-chip 300ms var(--ui-alpc-ease) 760ms backwards}.ui-alpc__count:hover, .ui-alpc__count[aria-expanded="true"]{box-shadow: var(--ui-alpc-shadow-on);color: var(--ui-alpc-ink)}.ui-alpc__count:focus-visible{outline: 2px solid var(--ui-alpc-focus);outline-offset: 2px}.ui-alpc__count[data-never]{color: var(--ui-alpc-faint)}.ui-alpc__canvas[data-focus] .ui-alpc__count:not([data-lit]){opacity: 0.35}.ui-alpc__count-label{min-width: 0;overflow: hidden;text-overflow: ellipsis}.ui-alpc__count-n{display: inline-block;flex: none;color: var(--ui-alpc-ink);font-weight: 500;font-variant-numeric: tabular-nums;animation: ui-alpc-tick 420ms var(--ui-alpc-ease)}.ui-alpc__count[data-never] .ui-alpc__count-n{color: inherit}.ui-alpc__arts{display: grid;gap: 12px;min-width: 0;padding-top: 22px;border-top: 0.5px solid var(--ui-alpc-line)}.ui-alpc__arts-head{display: flex;align-items: center;gap: 6px;font-size: 12px;line-height: 16px;font-weight: 500;color: var(--ui-alpc-ink)}.ui-alpc__arts-head > span:last-child{color: var(--ui-alpc-muted);font-weight: 400;font-variant-numeric: tabular-nums}.ui-alpc__arts-grid{display: grid;grid-template-columns: repeat(auto-fit, minmax(118px, 1fr));gap: 10px;margin: 0;padding: 0;list-style: none}.ui-alpc__arts-grid > li{min-width: 0;animation: ui-alpc-in 360ms var(--ui-alpc-ease) calc(300ms + var(--ui-alpc-i, 0) * 50ms) backwards}.ui-alpc__art{display: grid;grid-template-columns: minmax(0, 1fr);gap: 2px;width: 100%;padding: 4px 4px 7px;border-radius: 10px;text-align: left;transition: background-color 160ms ease, opacity 280ms ease}.ui-alpc__art:hover, .ui-alpc__art[aria-expanded="true"]{background: var(--ui-alpc-tag)}.ui-alpc__art:focus-visible{outline: 2px solid var(--ui-alpc-focus);outline-offset: 2px}.ui-alpc__art[data-dim]{opacity: 0.4}.ui-alpc__art-pic{position: relative;display: block;min-width: 0}.ui-alpc__art-badge{position: absolute;top: 6px;right: 6px;background: linear-gradient(var(--ui-alpc-tag), var(--ui-alpc-tag)), var(--ui-alpc-box);box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08)}.ui-alpc__art-badge[data-status="done"]{background: linear-gradient(var(--ui-alpc-ok-bg), var(--ui-alpc-ok-bg)), var(--ui-alpc-box)}.ui-alpc__art-badge[data-status="failed"]{background: linear-gradient(var(--ui-alpc-bad-bg), var(--ui-alpc-bad-bg)), var(--ui-alpc-box)}.ui-alpc__art-foot{display: flex;align-items: center;gap: 6px;min-width: 0;margin-top: 8px;padding: 0 2px}.ui-alpc__art-title{flex: 1 1 auto;min-width: 0;overflow: hidden;color: var(--ui-alpc-ink);font-size: 12px;font-weight: 500;line-height: 18px;white-space: nowrap;text-overflow: ellipsis}.ui-alpc__art-step{min-width: 0;padding: 0 2px;overflow: hidden;color: var(--ui-alpc-muted);font-size: 11px;line-height: 16px;white-space: nowrap;text-overflow: ellipsis}.ui-alpc__thumb{position: relative;display: block;width: 100%;aspect-ratio: 16 / 10;overflow: hidden;border-radius: 8px;background: var(--ui-alpc-well);box-shadow: 0 0 0 0.5px var(--ui-alpc-line)}.ui-alpc__thumb > img{display: block;width: 100%;height: 100%;object-fit: cover;object-position: top}.ui-alpc__thumb--log{display: flex;padding: 12px 12px 0}.ui-alpc__log{display: flex;flex: 1;flex-direction: column;justify-content: flex-end;gap: 1px;min-width: 0;padding: 7px 8px;border-radius: 6px 6px 0 0;background: var(--ui-alpc-box);box-shadow: 0 0 0 0.5px var(--ui-alpc-line), 0 1px 2px rgba(0, 0, 0, 0.04);font-family: var(--ui-alpc-mono);font-size: 8.5px;line-height: 12px;letter-spacing: 0;color: var(--ui-alpc-muted)}.ui-alpc__log > span{overflow: hidden;white-space: pre;text-overflow: ellipsis}.ui-alpc__card .ui-alpc__log > span[data-tone="bad"]{color: var(--ui-alpc-bad-fg)}.ui-alpc__card .ui-alpc__log > span[data-tone="ok"]{color: var(--ui-alpc-ok-fg)}.ui-alpc__thumb[data-pending]{background: linear-gradient(100deg, transparent 30%, color-mix(in srgb, var(--ui-alpc-strong) 5%, transparent) 50%, transparent 70%) var(--ui-alpc-well);background-size: 250% 100%;animation: ui-alpc-sheen 1.6s ease-in-out infinite}.ui-alpc__slot{min-width: 0}.ui-alpc__card{position: fixed;inset: auto;margin: 0;border: 0;overflow: visible;display: grid;gap: 8px;width: min(264px, calc(100vw - 24px));padding: 10px 10px 11px;border-radius: calc(var(--aui-radius-lg, 10px) - 2px);background: var(--aui-overlay, var(--ui-alpc-card));box-shadow: var(--aui-shadow-popover, var(--ui-alpc-pop));color: var(--ui-alpc-text);font-family: var(--aui-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);font-size: 12px;line-height: 16px;letter-spacing: -0.15px;text-align: left;-webkit-font-smoothing: antialiased;animation: ui-alpc-pop 180ms var(--ui-alpc-ease) both}.ui-alpc__card[data-wide]{width: min(360px, calc(100vw - 24px))}.ui-alpc__card:not(:popover-open){display: none}.ui-alpc__card[data-side="above"]{animation-name: ui-alpc-pop-up}.ui-alpc__card *, .ui-alpc__card *::before, .ui-alpc__card *::after{box-sizing: border-box}.ui-alpc__card p{margin: 0}.ui-alpc__card svg{display: block;flex: none}.ui-alpc__card-top{display: flex;align-items: center;gap: 6px;min-width: 0;min-height: 20px}.ui-alpc__card-close{display: grid;place-items: center;flex: none;width: 22px;height: 22px;margin: -2px -4px -2px auto;border-radius: 5px;color: var(--ui-alpc-muted)}.ui-alpc__card-close:hover{background: var(--ui-alpc-tag);color: var(--ui-alpc-ink)}.ui-alpc__card-close:focus-visible{outline: 2px solid var(--ui-alpc-focus);outline-offset: 2px}.ui-alpc__card-title{overflow-wrap: anywhere;font-size: 13px;line-height: 18px;font-weight: 500;color: var(--ui-alpc-strong)}.ui-alpc__card-who{display: flex;align-items: center;gap: 6px;min-width: 0;color: var(--ui-alpc-ink)}.ui-alpc__card-who > span{min-width: 0;overflow: hidden;white-space: nowrap;text-overflow: ellipsis}.ui-alpc__card-text{display: -webkit-box;-webkit-line-clamp: 4;-webkit-box-orient: vertical;overflow: hidden;overflow-wrap: anywhere}.ui-alpc__card-muted{min-width: 0;overflow: hidden;color: var(--ui-alpc-muted);white-space: nowrap;text-overflow: ellipsis}.ui-alpc__card-route{display: flex;align-items: center;gap: 5px;min-width: 0;color: var(--ui-alpc-muted)}.ui-alpc__card-route > span{min-width: 0;overflow: hidden;color: var(--ui-alpc-ink);font-weight: 500;white-space: nowrap;text-overflow: ellipsis}.ui-alpc__chip{flex: none;padding: 1px 6px;border-radius: 5px;background: var(--ui-alpc-tag);color: var(--ui-alpc-text);font-size: 11px;line-height: 16px;white-space: nowrap}.ui-alpc__card-stats{display: grid;grid-template-columns: repeat(3, minmax(0, 1fr));gap: 6px;margin: 0;padding-top: 8px;border-top: 0.5px solid var(--ui-alpc-line)}.ui-alpc__card-stats div{min-width: 0}.ui-alpc__card-stats dt{color: var(--ui-alpc-muted);font-size: 11px;line-height: 14px}.ui-alpc__card-stats dd{margin: 0;overflow: hidden;color: var(--ui-alpc-ink);font-weight: 500;font-variant-numeric: tabular-nums;white-space: nowrap;text-overflow: ellipsis}.ui-alpc__card-list, .ui-alpc__card-reasons{display: grid;gap: 4px;margin: 0;padding: 8px 0 0;border-top: 0.5px solid var(--ui-alpc-line);list-style: none}.ui-alpc__card-list > li{display: flex;align-items: center;gap: 5px;min-width: 0;color: var(--ui-alpc-muted)}.ui-alpc__card-list > li > span[dir]{min-width: 0;overflow: hidden;color: var(--ui-alpc-ink);white-space: nowrap;text-overflow: ellipsis}.ui-alpc__card-reasons > li{display: flex;gap: 8px;min-width: 0;color: var(--ui-alpc-ink)}.ui-alpc__card-reasons > li > span[dir]{min-width: 0;overflow-wrap: anywhere}.ui-alpc__card-reasons .ui-alpc__card-n{margin-left: 0}.ui-alpc__card-tools{display: grid;gap: 4px;margin: 0;padding: 0;list-style: none}.ui-alpc__card-tools > li{display: flex;align-items: center;gap: 6px;min-width: 0;color: var(--ui-alpc-ink)}.ui-alpc__card-tools > li > span[dir]{min-width: 0;overflow: hidden;white-space: nowrap;text-overflow: ellipsis}.ui-alpc__card-n{flex: none;margin-left: auto;color: var(--ui-alpc-muted);font-variant-numeric: tabular-nums}.ui-alpc__card .ui-alpc__thumb{margin-top: 2px}.ui-alpc__card .ui-alpc__thumb--log{aspect-ratio: auto;max-height: 240px}.ui-alpc__card .ui-alpc__log{justify-content: flex-start;font-size: 11px;line-height: 16px;color: var(--ui-alpc-text)}@keyframes ui-alpc-in{from{opacity: 0;transform: scale(0.96)}}@keyframes ui-alpc-fade{from{opacity: 0}}@keyframes ui-alpc-draw{from{stroke-dashoffset: 1}to{stroke-dashoffset: 0}}@keyframes ui-alpc-chip{from{opacity: 0;transform: translate(-50%, -50%) scale(0.85)}}@keyframes ui-alpc-tick{from{opacity: 0;transform: translateY(5px)}}@keyframes ui-alpc-sheen{from{background-position: 150% 0}to{background-position: -50% 0}}@keyframes ui-alpc-shine{from{background-position: -100% 0}to{background-position: 200% 0}}@keyframes ui-alpc-sweep{from{left: -35%}to{left: 100%}}@keyframes ui-alpc-pixel{0%, 100%{opacity: 1}50%{opacity: 0.2}}@keyframes ui-alpc-pulse{0%, 100%{opacity: 1}50%{opacity: 0.35}}@keyframes ui-alpc-pop{from{opacity: 0;transform: translateY(-3px) scale(0.98)}}@keyframes ui-alpc-pop-up{from{opacity: 0;transform: translateY(3px) scale(0.98)}}@media (prefers-reduced-motion: reduce){.ui-alpc *, .ui-alpc *::before, .ui-alpc *::after, .ui-alpc__card{animation: none !important;transition: none !important}.ui-alpc__sparks{display: none}}:where(.dark, [data-theme="dark"]) .ui-alpc, :where(.dark, [data-theme="dark"]) .ui-alpc__card{--ui-alpc-card: var(--aui-surface, #1c1c1e);--ui-alpc-strong: var(--aui-ink, #ffffff);--ui-alpc-ink: var(--aui-ink, rgba(255, 255, 255, 0.9));--ui-alpc-text: var(--aui-muted, rgba(255, 255, 255, 0.62));--ui-alpc-muted: var(--aui-muted, rgba(255, 255, 255, 0.46));--ui-alpc-faint: rgba(255, 255, 255, 0.28);--ui-alpc-line: var(--aui-border, rgba(255, 255, 255, 0.08));--ui-alpc-tag: rgba(255, 255, 255, 0.07);--ui-alpc-box: #2c2c2f;--ui-alpc-well: #242427;--ui-alpc-edge: color-mix(in srgb, var(--ui-alpc-strong) 32%, var(--ui-alpc-card));--ui-alpc-edge-never: color-mix(in srgb, var(--ui-alpc-strong) 18%, var(--ui-alpc-card));--ui-alpc-edge-strong: color-mix(in srgb, var(--ui-alpc-strong) 56%, var(--ui-alpc-card));--ui-alpc-agent: rgba(77, 141, 255, 0.85);--ui-alpc-run-fg: #7fb0ff;--ui-alpc-run-bg: rgba(77, 141, 255, 0.14);--ui-alpc-ok: #46c878;--ui-alpc-ok-fg: #6fd398;--ui-alpc-ok-bg: rgba(70, 200, 120, 0.14);--ui-alpc-bad: #ff6369;--ui-alpc-bad-fg: #ff8f8a;--ui-alpc-bad-bg: rgba(255, 90, 80, 0.16);--ui-alpc-focus: rgba(77, 141, 255, 0.8);--ui-alpc-spark: #4d8dff;--ui-alpc-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.08), 0 1px 2px rgba(0, 0, 0, 0.4);--ui-alpc-shadow-on: 0 0 0 0.5px rgba(255, 255, 255, 0.2), 0 1px 3px rgba(0, 0, 0, 0.5);--ui-alpc-pop: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 12px 28px -10px rgba(0, 0, 0, 0.6)}:where(.dark, [data-theme="dark"]) .ui-alpc__tile{box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.14), 0 1px 2px rgba(0, 0, 0, 0.4)}`;
export { D as ApprovedAgentLoop };
