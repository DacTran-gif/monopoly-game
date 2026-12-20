// Tài liệu tham chiếu cho bàn cờ 3D Cờ Tỷ Phú Việt Nam.
// Viết cho môi trường bản mẫu: các biến BB_SPIN, BB_TILT, BB_ANIM là góc xoay, góc nghiêng và chuỗi transition của bàn cờ.
// Khi chuyển sang dự án, viết lại bằng TypeScript và React, giữ nguyên tỷ lệ và màu. Xem README.md.

    const shade = (hex, f) => {
      const n = parseInt(hex.slice(1), 16);
      const m = v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
      return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(m).map(x => x.toString(16).padStart(2, '0')).join('');
    };
    const q = v => (Math.round(v * 100) / 100);
    const px = v => typeof v === 'number' ? q(v) + 'px' : v;
    const F = 'position: absolute; box-sizing: border-box;';
    const EDGE = 'box-shadow: inset 0 0 0 0.6px rgba(40,25,10,0.32);';
    const part = (x, y, w, d, z0, faces) => ({ style: `position: absolute; left: ${px(x)}; top: ${px(y)}; width: ${q(w)}px; height: ${q(d)}px; transform-style: preserve-3d; transform: translateZ(${q(z0)}px); pointer-events: none`, faces: faces.map(x => ({ s: x.s, t: x.t || '' })) });
    const winLayers = (wall, floor, across, dirRows, dirCols) => {
      if (!floor) return '';
      const glass = shade(wall, -0.55), frame = shade(wall, -0.08);
      const a = q(floor * 0.3), b = q(floor * 0.7), cw = q(Math.max(2.4, across)), cg = q(Math.max(1.6, across * 0.62));
      return `repeating-linear-gradient(${dirCols}, ${frame} 0 ${q(cw - cg)}px, transparent ${q(cw - cg)}px ${cw}px), repeating-linear-gradient(${dirRows}, transparent 0 ${a}px, ${glass} ${a}px ${b}px, transparent ${b}px ${q(floor)}px), `;
    };
    const box = (x, y, w, d, h, z0, wall, top, floor, radius) => {
      const r = radius ? `border-radius: ${radius};` : '';
      const faces = [{ s: `${F} ${r} ${h > 0.6 ? EDGE : ''} left: 0; top: 0; width: ${q(w)}px; height: ${q(d)}px; transform: translateZ(${q(h)}px); background: linear-gradient(135deg, ${shade(top, 0.14)}, ${top} 60%, ${shade(top, -0.08)})` }];
      if (h > 0.6) {
        const ac = floor ? floor * 0.55 : 0;
        const vg = (c, dir) => `linear-gradient(${dir}, ${shade(c, -0.22)}, ${c} 35%, ${shade(c, 0.05)})`;
        faces.push(
          { s: `${F} ${EDGE} left: 0; top: 0; width: ${q(w)}px; height: ${q(h)}px; transform-origin: 50% 0; transform: rotateX(90deg); background: ${winLayers(shade(wall, -0.3), floor, ac, 'to bottom', 'to right')}${vg(shade(wall, -0.3), 'to bottom')}` },
          { s: `${F} ${EDGE} left: 0; top: ${q(d)}px; width: ${q(w)}px; height: ${q(h)}px; transform-origin: 50% 0; transform: rotateX(90deg); background: ${winLayers(shade(wall, 0.06), floor, ac, 'to bottom', 'to right')}${vg(shade(wall, 0.06), 'to bottom')}` },
          { s: `${F} ${EDGE} left: 0; top: 0; width: ${q(h)}px; height: ${q(d)}px; transform-origin: 0 50%; transform: rotateY(-90deg); background: ${winLayers(shade(wall, -0.42), floor, ac, 'to right', 'to bottom')}${vg(shade(wall, -0.42), 'to right')}` },
          { s: `${F} ${EDGE} left: ${q(w)}px; top: 0; width: ${q(h)}px; height: ${q(d)}px; transform-origin: 0 50%; transform: rotateY(-90deg); background: ${winLayers(shade(wall, -0.12), floor, ac, 'to right', 'to bottom')}${vg(shade(wall, -0.12), 'to right')}` }
        );
      }
      return part(x, y, w, d, z0, faces);
    };
    const flat = (x, y, w, d, z0, bg, radius) => part(x, y, w, d, z0, [{ s: `${F} ${radius ? 'border-radius: ' + radius + ';' : ''} left: 0; top: 0; width: ${q(w)}px; height: ${q(d)}px; background: ${bg}` }]);
    const contact = (x, y, w, d) => flat(x - w * 0.14, y - d * 0.1, w * 1.28, d * 1.3, 0.3, 'radial-gradient(closest-side, rgba(40,25,10,0.34), rgba(40,25,10,0.12) 60%, transparent)', '50%');
    const front = (x, y, w, h, z0, bg) => part(x, y, w, 0.01, z0, [{ s: `${F} left: 0; top: 0; width: ${q(w)}px; height: ${q(h)}px; transform-origin: 50% 0; transform: rotateX(90deg); border-radius: 1px; background: ${bg}; box-shadow: inset 0 0 0 0.6px rgba(0,0,0,0.35)` }]);
    const gable = (x, y, w, d, z0, rh, roof, gw, o, ends) => {
      const e = o * 0.35, Rn = d / 2 + o, run1 = Rn * 0.42, run2 = Rn - run1, T = rh + e, rise1 = T * 0.26, rise2 = T - rise1;
      const L1 = Math.hypot(run1, rise1), L2 = Math.hypot(run2, rise2);
      const a1 = Math.atan2(rise1, run1) * 180 / Math.PI, a2 = Math.atan2(rise2, run2) * 180 / Math.PI;
      const W = w + 2 * o, t = q(Math.max(1.4, W / 18));
      const tiles = base => `repeating-linear-gradient(to right, rgba(30,15,5,0.22) 0 0.6px, transparent 0.6px ${t}px), linear-gradient(to bottom, ${shade(base, 0.08)}, ${base} 55%, ${shade(base, -0.12)})`;
      const nb = shade(roof, -0.24), sb = shade(roof, 0.02), trim = shade(roof, -0.45);
      const zw = -e + rise1 * Math.min(1, o / run1), ym = run1 - o;
      const gz = Math.max(0.01, rh);
      const pct = (zz, yy) => `${q(Math.max(0, zz) / gz * 100)}% ${q(yy / d * 100)}%`;
      const clip = `polygon(0 0, ${pct(zw, 0)}, ${pct(-e + rise1, Math.max(0, ym))}, ${pct(rh, d / 2)}, ${pct(-e + rise1, d - Math.max(0, ym))}, ${pct(zw, d)}, 0 100%)`;
      const faces = [
        { s: `${F} left: 0; top: ${q(-o)}px; width: ${q(W)}px; height: ${q(L1)}px; transform-origin: 50% 0; transform: translateZ(${q(-e)}px) rotateX(${q(a1)}deg); background: ${tiles(nb)}; border-top: 1px solid ${trim}` },
        { s: `${F} left: 0; top: ${q(-o + run1)}px; width: ${q(W)}px; height: ${q(L2 + 0.4)}px; transform-origin: 50% 0; transform: translateZ(${q(-e + rise1)}px) rotateX(${q(a2)}deg); background: ${tiles(nb)}` },
        { s: `${F} left: 0; top: ${q(d + o - L1)}px; width: ${q(W)}px; height: ${q(L1)}px; transform-origin: 50% 100%; transform: translateZ(${q(-e)}px) rotateX(${q(-a1)}deg); background: ${tiles(sb)}; border-bottom: 1px solid ${trim}` },
        { s: `${F} left: 0; top: ${q(d + o - run1 - L2 - 0.4)}px; width: ${q(W)}px; height: ${q(L2 + 0.4)}px; transform-origin: 50% 100%; transform: translateZ(${q(-e + rise1)}px) rotateX(${q(-a2)}deg); background: ${tiles(sb)}` },
        { s: `${F} left: ${q(o)}px; top: 0; width: ${q(gz)}px; height: ${q(d)}px; transform-origin: 0 50%; transform: rotateY(-90deg); clip-path: ${clip}; background: ${shade(gw, -0.42)}` },
        { s: `${F} left: ${q(o + w)}px; top: 0; width: ${q(gz)}px; height: ${q(d)}px; transform-origin: 0 50%; transform: rotateY(-90deg); clip-path: ${clip}; background: ${shade(gw, -0.14)}` }
      ];
      const out = [part(x - o, y, W, d, z0, faces)];
      const rc = Math.max(1.2, d * 0.07);
      out.push(box(x - o * 0.7, y + d / 2 - rc / 2, w + o * 1.4, rc, rc, z0 + rh - rc * 0.45, trim, shade(roof, -0.3), 0));
      if (ends) {
        const s = rc * 1.5;
        out.push(box(x - o * 0.85, y + d / 2 - s / 2, s, s, s * 1.5, z0 + rh - rc * 0.2, ends, shade(ends, 0.2), 0));
        out.push(box(x + w + o * 0.85 - s, y + d / 2 - s / 2, s, s, s * 1.5, z0 + rh - rc * 0.2, ends, shade(ends, 0.2), 0));
      }
      return out;
    };
    const sprite = (xc, yc, w, h, z0, extraRot, layers) => ({
      style: `position: absolute; left: ${px(xc)}; top: ${px(yc)}; width: ${q(w)}px; height: ${q(h)}px; transform-origin: 50% 100%; transform: translate(-50%,-100%) translateZ(${q(z0)}px) rotateZ(${q(-(BB_SPIN + extraRot))}deg) rotateX(${q(-BB_TILT)}deg); transition: ${BB_ANIM}; pointer-events: none`,
      faces: layers.map(x => ({ s: x.s, t: x.t || '' }))
    });
    const tree = (xc, yc, s, rot, kind) => {
      const L = [];
      if (kind === 'palm') {
        L.push({ s: `${F} left: 46%; top: 30%; width: 8%; height: 70%; border-radius: 2px; background: linear-gradient(to right, #6b4a2e, #9a7148, #5a3a1e)` });
        L.push({ s: `${F} left: -6%; top: 0; width: 112%; height: 46%; background: radial-gradient(ellipse at 50% 70%, #8fc062 0 14%, transparent 15%), conic-gradient(from 200deg at 50% 70%, transparent 0 10deg, #4f8a3a 10deg 34deg, transparent 34deg 52deg, #5f9a44 52deg 76deg, transparent 76deg 96deg, #4f8a3a 96deg 120deg, transparent 120deg 140deg, #5f9a44 140deg 164deg, transparent 164deg)` });
      } else {
        L.push({ s: `${F} left: 44%; top: 58%; width: 12%; height: 42%; border-radius: 2px; background: linear-gradient(to right, #6b4a2e, #9a7148, #5a3a1e)` });
        L.push({ s: `${F} left: 4%; top: 18%; width: 56%; height: 50%; border-radius: 50%; background: radial-gradient(circle at 35% 32%, #a6d27a, #5e9a42 55%, #3a6a2a)` });
        L.push({ s: `${F} left: 40%; top: 14%; width: 56%; height: 52%; border-radius: 50%; background: radial-gradient(circle at 35% 32%, #9ccc70, #558f3c 55%, #34622a)` });
        L.push({ s: `${F} left: 18%; top: 0; width: 60%; height: 52%; border-radius: 50%; background: radial-gradient(circle at 38% 30%, #b4dc86, #66a248 55%, #3d702c)` });
      }
      return [flat(xc - s * 0.32, yc - s * 0.14, s * 0.64, s * 0.28, 0.25, 'radial-gradient(closest-side, rgba(40,25,10,0.3), transparent)', '50%'), sprite(xc, yc, s * 0.8, s, 0, rot, L)];
    };
    const flag = (f, owner, rot) => [
      box(f * 0.03, f * 0.82, f * 0.03, f * 0.03, f * 0.62, 0, '#5a3a1e', '#5a3a1e', 0),
      part(f * 0.06, f * 0.835, f * 0.24, 0.01, f * 0.46, [{ s: `${F} left: 0; top: 0; width: ${q(f * 0.24)}px; height: ${q(f * 0.14)}px; transform-origin: 50% 0; transform: rotateX(90deg); border-radius: 0 2px 2px 0; background: linear-gradient(to right, ${shade(owner, -0.15)}, ${owner} 40%, ${shade(owner, 0.2)}); box-shadow: inset 0 0 0 0.6px rgba(0,0,0,0.3)` }])
    ];
    const village = (reg, f, owner, rot) => {
      const P = [];
      if (reg === 'bac') {
        const w = f * 0.78, d = f * 0.44, h = f * 0.27, x = f * 0.06, y = f * 0.22;
        P.push(contact(x, y, w, d), box(x, y, w, d, h, 0, '#ddbd74', '#ddbd74', 0));
        P.push(front(x + w * 0.42, y + d + 0.4, w * 0.16, h * 0.8, 0, 'linear-gradient(to right, #5a2f1a 48%, #3a1c0e 50%, #5a2f1a 52%)'));
        P.push(front(x + w * 0.13, y + d + 0.4, w * 0.15, h * 0.36, h * 0.32, 'repeating-linear-gradient(to right, #3d2a1a 0 1px, #7a5a3a 1px 2px)'));
        P.push(front(x + w * 0.72, y + d + 0.4, w * 0.15, h * 0.36, h * 0.32, 'repeating-linear-gradient(to right, #3d2a1a 0 1px, #7a5a3a 1px 2px)'));
        P.push(...gable(x, y, w, d, h, f * 0.26, '#a8472d', '#ddbd74', f * 0.08, '#8a3520'));
        P.push(...tree(f * 0.92, f * 0.42, f * 0.46, rot, 'round'));
      } else if (reg === 'trung') {
        const w = f * 0.76, d = f * 0.46, h = f * 0.27, x = f * 0.06, y = f * 0.2;
        P.push(contact(x, y, w, d), box(x, y, w, d, h, 0, '#82593a', '#82593a', 0));
        P.push(front(x + w * 0.28, y + d + 0.4, w * 0.44, h * 0.82, 0, 'repeating-linear-gradient(to right, #3a2314 0 1.2px, #6a4428 1.2px 2.6px)'));
        P.push(...gable(x, y, w, d, h, f * 0.3, '#625a52', '#82593a', f * 0.09, '#c9a24a'));
        P.push(...tree(f * 0.92, f * 0.4, f * 0.46, rot, 'round'));
      } else if (reg === 'nam') {
        const w = f * 0.86, d = f * 0.38, h = f * 0.27, x = (f - w) / 2, y = f * 0.14, ph = h * 0.86;
        P.push(contact(x, y, w, d + f * 0.17), box(x, y, w, d, h, 0, '#f3ebd9', '#f3ebd9', 0));
        P.push(front(x + w * 0.41, y + d + 0.4, w * 0.18, h * 0.8, 0, 'repeating-linear-gradient(to bottom, #3c6e66 0 2px, #2a524b 2px 2.6px)'));
        P.push(front(x + w * 0.14, y + d + 0.4, w * 0.14, h * 0.36, h * 0.32, '#3c6e66'));
        P.push(front(x + w * 0.72, y + d + 0.4, w * 0.14, h * 0.36, h * 0.32, '#3c6e66'));
        P.push(...gable(x, y, w, d, h, f * 0.2, '#c4693f', '#f3ebd9', f * 0.07));
        P.push(box(x + w * 0.04, y + d + f * 0.13, f * 0.03, f * 0.03, ph, 0, '#6b4a2e', '#6b4a2e', 0));
        P.push(box(x + w * 0.93, y + d + f * 0.13, f * 0.03, f * 0.03, ph, 0, '#6b4a2e', '#6b4a2e', 0));
        P.push(box(x - f * 0.01, y + d, w + f * 0.02, f * 0.17, f * 0.018, ph, '#c4693f', '#c4693f', 0));
      } else {
        const w = f * 0.64, d = f * 0.4, x = f * 0.06, y = f * 0.18, ph = f * 0.16, h = f * 0.18, p = f * 0.035;
        P.push(flat(-f * 0.02, f * 0.64, f * 1.04, f * 0.34, 0.4, 'repeating-linear-gradient(to right, rgba(255,255,255,0.18) 0 1px, transparent 1px 7px), linear-gradient(to bottom, #8cc0cc, #5f9db0)', '3px'));
        P.push(contact(x, y, w, d));
        [[x, y], [x + w - p, y], [x, y + d - p], [x + w - p, y + d - p]].forEach(([a, b]) => P.push(box(a, b, p, p, ph, 0, '#6b4a2e', '#6b4a2e', 0)));
        P.push(box(x, y, w, d, h, ph, '#bf9157', '#bf9157', 0));
        P.push(front(x + w * 0.4, y + d + 0.4, w * 0.2, h * 0.8, ph, '#5a3a1e'));
        P.push(...gable(x, y, w, d, ph + h, f * 0.26, '#a08a4c', '#bf9157', f * 0.09));
        P.push(...tree(f * 0.9, f * 0.5, f * 0.78, rot, 'palm'));
      }
      if (owner) P.push(...flag(f, owner, rot));
      return P;
    };
    const town = (n, f, owner) => {
      const P = [], fl = f * 0.2, wall = shade(owner, 0.42), top = shade(owner, -0.1);
      const tube = (x, floors, w) => {
        P.push(contact(x, f * 0.14, w, f * 0.64), box(x, f * 0.14, w, f * 0.64, fl * floors, 0, wall, top, fl));
        P.push(box(x - f * 0.01, f * 0.14 - f * 0.01, w + f * 0.02, f * 0.66, f * 0.025, fl * floors, shade(owner, -0.2), shade(owner, -0.05), 0));
        P.push(front(x + w * 0.3, f * 0.78 + 0.4, w * 0.4, fl * 0.8, 0, 'linear-gradient(to bottom, #6a5a48, #3a2a20)'));
        for (let k = 1; k < floors; k++) P.push(box(x + w * 0.1, f * 0.78, w * 0.8, f * 0.05, f * 0.03, fl * k, '#f7f1e3', '#f7f1e3', 0));
      };
      if (n <= 2) tube((f - f * 0.44) / 2, n + 2, f * 0.44);
      else { tube(f * 0.07, n + 1, f * 0.41); tube(f * 0.52, n + 2, f * 0.41); }
      return P;
    };
    const hotel = (f, owner) => {
      const H = f * 2.1;
      return [
        contact(f * 0.1, f * 0.1, f * 0.8, f * 0.8),
        box(f * 0.1, f * 0.1, f * 0.8, f * 0.8, f * 0.16, 0, owner, shade(owner, 0.2), 0),
        box(f * 0.15, f * 0.15, f * 0.7, f * 0.7, H, f * 0.16, '#8fb8d4', '#e8b33b', f * 0.13),
        box(f * 0.27, f * 0.27, f * 0.46, f * 0.46, f * 0.1, f * 0.16 + H, '#e8b33b', '#f3cf6a', 0),
        box(f * 0.47, f * 0.47, f * 0.06, f * 0.06, f * 0.26, f * 0.26 + H, '#c9a24a', '#f3cf6a', 0)
      ];
    };
    const beachHut = (f, owner, rot) => {
      const w = f * 0.56, d = f * 0.36, h = f * 0.16, x = f * 0.08, y = f * 0.16;
      const P = [flat(-f * 0.02, f * 0.58, f * 1.04, f * 0.4, 0.4, 'radial-gradient(circle at 30% 40%, rgba(255,255,255,0.35) 0 1px, transparent 1.5px) 0 0 / 6px 6px, linear-gradient(to bottom, #efdba6, #e2c98a)', '3px'), contact(x, y, w, d), box(x, y, w, d, h, 0, owner ? shade(owner, 0.35) : '#f2dfb2', '#f2dfb2', 0), ...gable(x, y, w, d, h, f * 0.22, '#a08a4c', '#f2dfb2', f * 0.09)];
      P.push(...tree(f * 0.86, f * 0.44, f * 0.74, rot, 'palm'));
      if (owner) P.push(...flag(f, owner, rot));
      return P;
    };
    const tower = (f, owner) => [
      contact(f * 0.2, f * 0.16, f * 0.6, f * 0.6),
      box(f * 0.2, f * 0.16, f * 0.6, f * 0.6, f * 0.14, 0, owner || '#6b7a88', owner || '#6b7a88', 0),
      box(f * 0.24, f * 0.2, f * 0.52, f * 0.52, f * 1.6, f * 0.14, '#a9c2d4', '#4a5666', f * 0.12),
      box(f * 0.34, f * 0.3, f * 0.32, f * 0.32, f * 0.08, f * 1.74, '#4a5666', '#6b7a88', 0)
    ];
    const landmark = (kind, g, rot) => {
      const P = [];
      const water = (x, y, w, d, r) => flat(x, y, w, d, 0.4, 'repeating-linear-gradient(to right, rgba(255,255,255,0.2) 0 1px, transparent 1px 8px), radial-gradient(ellipse at 40% 35%, #9fd0dc, #5f9db0 70%)', r || '4px');
      if (kind === 'benthanh') {
        P.push(contact(g * 0.12, g * 0.4, g * 0.76, g * 0.34));
        P.push(box(g * 0.12, g * 0.4, g * 0.76, g * 0.34, g * 0.16, 0, '#f1e7d0', '#c4693f', g * 0.08));
        P.push(...gable(g * 0.12, g * 0.4, g * 0.24, g * 0.34, g * 0.16, g * 0.07, '#c4693f', '#f1e7d0', g * 0.02));
        P.push(...gable(g * 0.64, g * 0.4, g * 0.24, g * 0.34, g * 0.16, g * 0.07, '#c4693f', '#f1e7d0', g * 0.02));
        P.push(box(g * 0.39, g * 0.42, g * 0.22, g * 0.22, g * 0.62, g * 0.16, '#f1e7d0', '#f1e7d0', 0));
        P.push(front(g * 0.43, g * 0.64 + 0.4, g * 0.14, g * 0.14, g * 0.6, 'radial-gradient(circle, #2a1a12 0 6%, #fffaf0 8% 36%, #2a1a12 38% 46%, #fffaf0 48%)'));
        P.push(...gable(g * 0.39, g * 0.42, g * 0.22, g * 0.22, g * 0.78, g * 0.14, '#6f6156', '#f1e7d0', g * 0.03));
      } else if (kind === 'hoian') {
        P.push(water(0, g * 0.2, g, g * 0.62));
        P.push(box(g * 0.2, g * 0.38, g * 0.08, g * 0.26, g * 0.12, 0, '#a59888', '#a59888', 0));
        P.push(box(g * 0.72, g * 0.38, g * 0.08, g * 0.26, g * 0.12, 0, '#a59888', '#a59888', 0));
        P.push(box(g * 0.12, g * 0.36, g * 0.76, g * 0.3, g * 0.04, g * 0.12, '#8a5a3c', '#8a5a3c', 0));
        P.push(box(g * 0.2, g * 0.4, g * 0.6, g * 0.22, g * 0.14, g * 0.16, '#e6c56e', '#e6c56e', 0));
        P.push(front(g * 0.44, g * 0.62 + 0.4, g * 0.12, g * 0.11, g * 0.16, '#5a2f1a'));
        P.push(...gable(g * 0.2, g * 0.4, g * 0.6, g * 0.22, g * 0.3, g * 0.14, '#8a3b24', '#e6c56e', g * 0.06, '#6a2a18'));
        P.push(...tree(g * 0.08, g * 0.18, g * 0.36, rot, 'round'));
      } else if (kind === 'hue') {
        P.push(contact(g * 0.05, g * 0.3, g * 0.9, g * 0.42));
        P.push(box(g * 0.05, g * 0.3, g * 0.9, g * 0.42, g * 0.2, 0, '#93503f', '#a85a46', 0));
        P.push(front(g * 0.43, g * 0.72 + 0.4, g * 0.14, g * 0.14, 0, 'radial-gradient(ellipse at 50% 100%, #1a0c08 60%, transparent 61%) 0 0 / 100% 200%, #2a1612'));
        P.push(front(g * 0.2, g * 0.72 + 0.4, g * 0.1, g * 0.11, 0, '#2a1612'));
        P.push(front(g * 0.7, g * 0.72 + 0.4, g * 0.1, g * 0.11, 0, '#2a1612'));
        P.push(box(g * 0.18, g * 0.36, g * 0.64, g * 0.3, g * 0.09, g * 0.2, '#b23c2f', '#b23c2f', 0));
        P.push(...gable(g * 0.18, g * 0.36, g * 0.64, g * 0.3, g * 0.29, g * 0.1, '#e2b43c', '#b23c2f', g * 0.06, '#c9a24a'));
        P.push(box(g * 0.32, g * 0.42, g * 0.36, g * 0.18, g * 0.07, g * 0.39, '#b23c2f', '#b23c2f', 0));
        P.push(...gable(g * 0.32, g * 0.42, g * 0.36, g * 0.18, g * 0.46, g * 0.08, '#e2b43c', '#b23c2f', g * 0.05, '#c9a24a'));
      } else if (kind === 'nguyenhue') {
        P.push(flat(0, g * 0.64, g, g * 0.34, 0.4, 'repeating-linear-gradient(to right, rgba(120,100,80,0.18) 0 0.6px, transparent 0.6px 6px), repeating-linear-gradient(to bottom, rgba(120,100,80,0.18) 0 0.6px, transparent 0.6px 6px), #ddd4c2', '3px'));
        P.push(contact(g * 0.06, g * 0.28, g * 0.88, g * 0.34));
        P.push(box(g * 0.06, g * 0.3, g * 0.88, g * 0.3, g * 0.2, 0, '#f2d272', '#f2d272', g * 0.1));
        P.push(...gable(g * 0.06, g * 0.3, g * 0.3, g * 0.3, g * 0.2, g * 0.1, '#b8432b', '#f2d272', g * 0.03));
        P.push(...gable(g * 0.64, g * 0.3, g * 0.3, g * 0.3, g * 0.2, g * 0.1, '#b8432b', '#f2d272', g * 0.03));
        P.push(box(g * 0.36, g * 0.28, g * 0.28, g * 0.34, g * 0.24, 0, '#f7df92', '#f7df92', g * 0.12));
        P.push(...gable(g * 0.36, g * 0.28, g * 0.28, g * 0.34, g * 0.24, g * 0.08, '#b8432b', '#f7df92', g * 0.02));
        P.push(box(g * 0.45, g * 0.4, g * 0.1, g * 0.1, g * 0.3, g * 0.24, '#f7df92', '#f7df92', 0));
        P.push(...gable(g * 0.45, g * 0.4, g * 0.1, g * 0.1, g * 0.54, g * 0.08, '#5f6b64', '#f7df92', g * 0.015));
        P.push(...tree(g * 0.12, g * 0.82, g * 0.3, rot, 'round'), ...tree(g * 0.88, g * 0.82, g * 0.3, rot, 'round'));
      } else {
        P.push(water(g * 0.02, g * 0.1, g * 0.96, g * 0.86, '50%'));
        P.push(flat(g * 0.28, g * 0.34, g * 0.44, g * 0.4, 0.8, 'radial-gradient(circle at 40% 35%, #8dbb62, #5f8f40)', '45%'));
        P.push(box(g * 0.37, g * 0.42, g * 0.26, g * 0.24, g * 0.13, 0.8, '#ddd4c2', '#ddd4c2', 0));
        P.push(front(g * 0.45, g * 0.66 + 0.4, g * 0.1, g * 0.08, 0.8, '#3a2e26'));
        P.push(box(g * 0.4, g * 0.445, g * 0.2, g * 0.19, g * 0.11, g * 0.14, '#ddd4c2', '#ddd4c2', 0));
        P.push(box(g * 0.43, g * 0.47, g * 0.14, g * 0.14, g * 0.1, g * 0.25, '#ddd4c2', '#ddd4c2', 0));
        P.push(...gable(g * 0.43, g * 0.47, g * 0.14, g * 0.14, g * 0.35, g * 0.07, '#5f6b64', '#ddd4c2', g * 0.025, '#8a8070'));
        P.push(...tree(g * 0.34, g * 0.44, g * 0.24, rot, 'round'));
      }
      return P;
    };
    const pawnSprite = (xc, yc, color, uu) => {
      const s = uu * 0.54;
      const L = [
        { s: `${F} left: 14%; top: 80%; width: 72%; height: 18%; border-radius: 50%; background: radial-gradient(ellipse at 40% 30%, ${shade(color, 0.35)}, ${color} 55%, ${shade(color, -0.4)}); box-shadow: 0 1px 0 ${shade(color, -0.5)}` },
        { s: `${F} left: 28%; top: 30%; width: 44%; height: 58%; clip-path: polygon(30% 0, 70% 0, 100% 100%, 0 100%); background: linear-gradient(to right, ${shade(color, -0.35)}, ${shade(color, 0.3)} 35%, ${color} 60%, ${shade(color, -0.45)})` },
        { s: `${F} left: 26%; top: 30%; width: 48%; height: 9%; border-radius: 50%; background: linear-gradient(to right, ${shade(color, -0.3)}, ${shade(color, 0.35)} 40%, ${shade(color, -0.4)})` },
        { s: `${F} left: 25%; top: 0; width: 50%; height: 36%; border-radius: 50%; background: radial-gradient(circle at 36% 30%, #ffffff 0 6%, ${shade(color, 0.45)} 18%, ${color} 55%, ${shade(color, -0.45)})` }
      ];
      return [flat(`calc(${xc}% - ${q(s * 0.36)}px)`, `calc(${yc}% - ${q(s * 0.18)}px)`, s * 0.72, s * 0.36, 0.3, 'radial-gradient(closest-side, rgba(30,20,10,0.38), transparent)', '50%'), sprite(`${xc}%`, `${yc}%`, s * 0.7, s * 1.15, 0, 0, L)];
    };
    const lanternPost = (f, rot) => {
      const P = [contact(f * 0.12, f * 0.3, f * 0.6, f * 0.4)];
      P.push(flat(f * 0.12, f * 0.44, f * 0.2, f * 0.2, 0.5, 'radial-gradient(circle at 40% 35%, #c9b27a, #a88f58)', '50%'));
      P.push(box(f * 0.15, f * 0.51, f * 0.05, f * 0.05, f * 1.12, 0, '#8a6a3c', '#a88050', 0));
      P.push(box(f * 0.15, f * 0.52, f * 0.5, f * 0.035, f * 0.035, f * 1.06, '#8a6a3c', '#a88050', 0));
      const lw = f * 0.46, lh = f * 0.62, fz = q(lh * 0.34);
      P.push(sprite(f * 0.6, f * 0.535, lw, lh, f * 1.06 - lh, rot, [
        { s: `${F} left: 48%; top: 0; width: 4%; height: 12%; background: #5a3a1e` },
        { s: `${F} left: 30%; top: 10%; width: 40%; height: 8%; border-radius: 2px; background: linear-gradient(to right, #b8862e, #f3cf6a 45%, #9a6e22)` },
        { s: `${F} left: 6%; top: 16%; width: 88%; height: 58%; border-radius: 50%; background: repeating-linear-gradient(to right, transparent 0 14%, rgba(80,10,5,0.28) 14% 16%), radial-gradient(ellipse at 38% 32%, #ff8a6a, #d32f22 50%, #8e1810); box-shadow: 0 0 ${q(f * 0.12)}px rgba(255,120,60,0.55)` },
        { s: `${F} left: 6%; top: 16%; width: 88%; height: 58%; display: flex; align-items: center; justify-content: center; font: 800 ${fz}px 'Be Vietnam Pro', sans-serif; color: #f6d77a; text-shadow: 0 1px 0 #6e140f`, t: '?' },
        { s: `${F} left: 30%; top: 72%; width: 40%; height: 8%; border-radius: 2px; background: linear-gradient(to right, #b8862e, #f3cf6a 45%, #9a6e22)` },
        { s: `${F} left: 44%; top: 80%; width: 12%; height: 20%; border-radius: 0 0 40% 40%; background: linear-gradient(to bottom, #e8b33b, #c0392b)` }
      ]));
      return P;
    };
    const chest = (f, rot) => {
      const P = [contact(f * 0.14, f * 0.3, f * 0.72, f * 0.44)];
      const gold = '#e2b43c';
      P.push(box(f * 0.14, f * 0.3, f * 0.72, f * 0.44, f * 0.26, 0, '#8a5a3c', '#8a5a3c', 0));
      P.push(box(f * 0.12, f * 0.28, f * 0.76, f * 0.48, f * 0.12, f * 0.26, '#6e4428', '#9a6a44', 0));
      P.push(box(f * 0.29, f * 0.27, f * 0.07, f * 0.5, f * 0.39, 0, gold, '#f3cf6a', 0));
      P.push(box(f * 0.64, f * 0.27, f * 0.07, f * 0.5, f * 0.39, 0, gold, '#f3cf6a', 0));
      P.push(front(f * 0.44, f * 0.77 + 0.4, f * 0.12, f * 0.14, f * 0.18, 'radial-gradient(circle at 50% 45%, #2a1a12 0 14%, transparent 16%), linear-gradient(135deg, #f6dc8a, #c9952e)'));
      const cw = f * 0.5, ch = f * 0.34, coin = 'radial-gradient(circle at 36% 30%, #fff3c2, #f3cf6a 35%, #c9952e 70%, #9a6e22)';
      P.push(sprite(f * 0.5, f * 0.52, cw, ch, f * 0.44, rot, [
        { s: `${F} left: 8%; top: 30%; width: 44%; height: 64%; border-radius: 50%; background: ${coin}; box-shadow: 0 0 ${q(f * 0.1)}px rgba(255,210,90,0.6)` },
        { s: `${F} left: 8%; top: 30%; width: 44%; height: 64%; display: flex; align-items: center; justify-content: center; font: 800 ${q(ch * 0.36)}px 'Be Vietnam Pro', sans-serif; color: #9a6e22`, t: 'đ' },
        { s: `${F} left: 52%; top: 0; width: 38%; height: 54%; border-radius: 50%; background: ${coin}; box-shadow: 0 0 ${q(f * 0.08)}px rgba(255,210,90,0.5)` }
      ]));
      return P;
    };
    const sign = (x, y, w, h, z0, bg, text, fs, color) => part(x, y, w, 0.01, z0, [{ s: `${F} left: 0; top: ${q(-h)}px; width: ${q(w)}px; height: ${q(h)}px; transform-origin: 50% 100%; transform: rotateX(-90deg); display: flex; align-items: center; justify-content: center; white-space: nowrap; border-radius: 2px; background: ${bg}; box-shadow: inset 0 0 0 0.8px rgba(0,0,0,0.3); font: 800 ${q(fs)}px 'Be Vietnam Pro', sans-serif; letter-spacing: 0.04em; color: ${color}`, t: text }]);
    const villageGate = (g, rot) => {
      const P = [flat(g * 0.02, g * 0.3, g * 0.96, g * 0.5, 0.4, 'repeating-linear-gradient(to right, rgba(120,100,70,0.18) 0 0.6px, transparent 0.6px 7px), linear-gradient(to bottom, #efe6d2, #ddd0b4)', '4px'), contact(g * 0.08, g * 0.38, g * 0.84, g * 0.2)];
      P.push(box(g * 0.12, g * 0.42, g * 0.11, g * 0.11, g * 0.62, 0, '#efe4cc', '#e8b33b', 0));
      P.push(box(g * 0.77, g * 0.42, g * 0.11, g * 0.11, g * 0.62, 0, '#efe4cc', '#e8b33b', 0));
      P.push(box(g * 0.1, g * 0.405, g * 0.15, g * 0.14, g * 0.05, 0, '#d8cfbd', '#e6dfd0', 0));
      P.push(box(g * 0.75, g * 0.405, g * 0.15, g * 0.14, g * 0.05, 0, '#d8cfbd', '#e6dfd0', 0));
      P.push(box(g * 0.08, g * 0.41, g * 0.84, g * 0.13, g * 0.1, g * 0.58, '#e6d8b8', '#efe4cc', 0));
      P.push(...gable(g * 0.06, g * 0.4, g * 0.88, g * 0.15, g * 0.68, g * 0.11, '#6f5a48', '#e6d8b8', g * 0.07, '#e8b33b'));
      P.push(sign(g * 0.25, g * 0.545, g * 0.5, g * 0.13, g * 0.43, 'linear-gradient(to bottom, #c8392c, #9e2418)', 'XUẤT PHÁT', g * 0.068, '#f6d77a'));
      P.push(...tree(g * 0.04, g * 0.7, g * 0.3, rot, 'round'), ...tree(g * 0.96, g * 0.7, g * 0.3, rot, 'round'));
      return P;
    };
    const jailHouse = (g, rot) => {
      const P = [contact(g * 0.12, g * 0.24, g * 0.8, g * 0.5)];
      const stone = '#c2b9a7', bars = 'repeating-linear-gradient(to right, #2a2622 0 1.2px, #5d574e 1.2px 4px)';
      P.push(box(g * 0.12, g * 0.28, g * 0.62, g * 0.44, g * 0.32, 0, stone, stone, 0));
      P.push(front(g * 0.2, g * 0.72 + 0.4, g * 0.14, g * 0.12, g * 0.14, bars));
      P.push(front(g * 0.52, g * 0.72 + 0.4, g * 0.14, g * 0.12, g * 0.14, bars));
      P.push(front(g * 0.37, g * 0.72 + 0.4, g * 0.12, g * 0.22, 0, 'repeating-linear-gradient(to right, #1e1b18 0 1.4px, #3d3832 1.4px 4px)'));
      P.push(...gable(g * 0.12, g * 0.28, g * 0.62, g * 0.44, g * 0.32, g * 0.14, '#7a5a48', stone, g * 0.05));
      P.push(box(g * 0.72, g * 0.16, g * 0.16, g * 0.16, g * 0.66, 0, '#b0a794', '#b0a794', 0));
      P.push(front(g * 0.76, g * 0.32 + 0.4, g * 0.08, g * 0.08, g * 0.5, '#1e1b18'));
      P.push(...gable(g * 0.72, g * 0.16, g * 0.16, g * 0.16, g * 0.66, g * 0.1, '#7a5a48', '#b0a794', g * 0.03));
      return P;
    };
    const parking = (g, rot) => {
      const P = [flat(0, g * 0.08, g, g * 0.84, 0.4, 'repeating-linear-gradient(to right, transparent 0 31%, rgba(255,255,255,0.9) 31% 33%, transparent 33% 66%, rgba(255,255,255,0.9) 66% 68%, transparent 68%), radial-gradient(ellipse at 40% 30%, #5d6268, #3f4449)', '5px')];
      const car = (x, y, color) => {
        P.push(contact(x, y, g * 0.22, g * 0.36));
        P.push(box(x + g * 0.01, y + g * 0.03, g * 0.2, g * 0.3, g * 0.03, 0, '#1f1f22', '#1f1f22', 0));
        P.push(box(x, y, g * 0.22, g * 0.36, g * 0.08, g * 0.03, color, color, 0));
        P.push(box(x + g * 0.025, y + g * 0.09, g * 0.17, g * 0.17, g * 0.07, g * 0.11, '#bcd6e6', shade(color, 0.1), 0));
      };
      car(g * 0.05, g * 0.3, '#c8323f');
      car(g * 0.73, g * 0.34, '#2f6bd0');
      P.push(box(g * 0.48, g * 0.22, g * 0.04, g * 0.04, g * 0.56, 0, '#7a7f86', '#9aa0a6', 0));
      P.push(sprite(g * 0.5, g * 0.24, g * 0.24, g * 0.24, g * 0.54, rot, [
        { s: `${F} inset: 0; border-radius: 4px; background: linear-gradient(to bottom, #3a78d8, #2456a8); box-shadow: inset 0 0 0 1.5px #fff; display: flex; align-items: center; justify-content: center; font: 800 ${q(g * 0.17)}px 'Be Vietnam Pro', sans-serif; color: #fff`, t: 'P' }
      ]));
      return P;
    };
    const policeBooth = (g, rot) => {
      const P = [contact(g * 0.14, g * 0.28, g * 0.38, g * 0.36)];
      P.push(box(g * 0.16, g * 0.3, g * 0.32, g * 0.32, g * 0.4, 0, '#f3f1ea', '#e6e2d6', 0));
      P.push(box(g * 0.15, g * 0.29, g * 0.34, g * 0.34, g * 0.05, g * 0.26, '#2f6bd0', '#2f6bd0', 0));
      P.push(front(g * 0.21, g * 0.62 + 0.4, g * 0.22, g * 0.1, g * 0.12, 'linear-gradient(135deg, #d6eaf5, #8fb8d4)'));
      P.push(box(g * 0.14, g * 0.28, g * 0.36, g * 0.36, g * 0.04, g * 0.4, '#2a3a5a', '#3a4a6a', 0));
      P.push(sprite(g * 0.32, g * 0.46, g * 0.2, g * 0.1, g * 0.44, rot, [
        { s: `${F} left: 0; top: 0; width: 48%; height: 100%; border-radius: 40%; background: radial-gradient(circle at 40% 35%, #ffb3a8, #e0301e 60%); box-shadow: 0 0 ${q(g * 0.08)}px rgba(255,60,40,0.8)` },
        { s: `${F} left: 52%; top: 0; width: 48%; height: 100%; border-radius: 40%; background: radial-gradient(circle at 40% 35%, #b3d1ff, #1f5fd0 60%); box-shadow: 0 0 ${q(g * 0.08)}px rgba(40,110,255,0.8)` }
      ]));
      P.push(box(g * 0.6, g * 0.56, g * 0.07, g * 0.07, g * 0.24, 0, '#5a5f66', '#7a7f86', 0));
      P.push(flat(g * 0.66, g * 0.575, g * 0.32, g * 0.035, g * 0.2, 'repeating-linear-gradient(to right, #c8323f 0 5px, #fffaf0 5px 10px)', '2px'));
      P.push(sign(g * 0.66, g * 0.61, g * 0.32, g * 0.035, g * 0.165, 'repeating-linear-gradient(to right, #c8323f 0 5px, #fffaf0 5px 10px)', '', 1, '#fff'));
      return P;
    };
    const coinStack = (xc, yc, f, z0, rot) => {
      const coin = (top) => ({ s: `${F} left: 10%; top: ${top}%; width: 80%; height: 22%; border-radius: 50%; background: radial-gradient(ellipse at 40% 35%, #fff3c2, #f3cf6a 40%, #c9952e 75%, #8a6420); box-shadow: 0 1px 0 #8a6420` });
      return [flat(xc - f * 0.12, yc - f * 0.05, f * 0.24, f * 0.1, 0.3, 'radial-gradient(closest-side, rgba(40,25,10,0.3), transparent)', '50%'), sprite(xc, yc, f * 0.22, f * 0.3, z0, rot, [coin(76), coin(62), coin(48), coin(34), { s: `${F} left: 10%; top: 34%; width: 80%; height: 22%; display: flex; align-items: center; justify-content: center; font: 800 ${q(f * 0.06)}px 'Be Vietnam Pro', sans-serif; color: #8a6420`, t: 'đ' }])];
    };
    const taxOffice = (f, rot) => {
      const P = [contact(f * 0.08, f * 0.3, f * 0.84, f * 0.5)];
      const wall = '#f2dfa6', white = '#f7f1e3';
      P.push(box(f * 0.08, f * 0.28, f * 0.84, f * 0.52, f * 0.04, 0, '#d8cfbd', '#e6dfd0', 0));
      P.push(box(f * 0.14, f * 0.3, f * 0.72, f * 0.34, f * 0.3, f * 0.04, wall, wall, f * 0.15));
      [0.17, 0.35, 0.55, 0.73].forEach(x => P.push(box(f * x, f * 0.67, f * 0.05, f * 0.05, f * 0.3, f * 0.04, white, white, 0)));
      P.push(box(f * 0.12, f * 0.3, f * 0.76, f * 0.44, f * 0.05, f * 0.34, white, white, 0));
      P.push(sign(f * 0.32, f * 0.74 + 0.3, f * 0.36, f * 0.05, f * 0.34, '#2f4f8f', 'THUẾ', f * 0.042, '#fff'));
      P.push(...gable(f * 0.12, f * 0.3, f * 0.76, f * 0.44, f * 0.39, f * 0.15, '#b8432b', white, f * 0.04));
      P.push(...coinStack(f * 0.88, f * 0.86, f, 0, rot));
      return P;
    };
    const safeBox = (f, rot) => {
      const P = [contact(f * 0.16, f * 0.3, f * 0.62, f * 0.5)];
      P.push(box(f * 0.16, f * 0.3, f * 0.62, f * 0.5, f * 0.05, 0, '#a07a4a', '#b8905c', 0));
      P.push(box(f * 0.2, f * 0.33, f * 0.54, f * 0.42, f * 0.44, f * 0.05, '#4a5058', '#5d646d', 0));
      P.push(front(f * 0.25, f * 0.75 + 0.4, f * 0.44, f * 0.34, f * 0.1, 'radial-gradient(circle at 50% 46%, #e6e9ed 0 9%, #8a9099 10% 13%, #2f343a 14% 18%, transparent 19%), linear-gradient(135deg, #6a717a, #3a3f45)'));
      P.push(front(f * 0.6, f * 0.75 + 0.7, f * 0.05, f * 0.14, f * 0.2, 'linear-gradient(to right, #c9952e, #f6dc8a, #b8862e)'));
      P.push(...coinStack(f * 0.47, f * 0.54, f, f * 0.49, rot));
      return P;
    };
