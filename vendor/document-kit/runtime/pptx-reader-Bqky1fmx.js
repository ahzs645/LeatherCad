import { t as e } from "./lzw-BWcpU7Cq.js";
import { XMLParser as t } from "fast-xml-parser";
import { unzipSync as n, unzlibSync as r, zlibSync as i } from "fflate";
// src/ream/core/indexed-colors.ts
var a = /* @__PURE__ */ "000000.FFFFFF.FF0000.00FF00.0000FF.FFFF00.FF00FF.00FFFF.000000.FFFFFF.FF0000.00FF00.0000FF.FFFF00.FF00FF.00FFFF.800000.008000.000080.808000.800080.008080.C0C0C0.808080.9999FF.993366.FFFFCC.CCFFFF.660066.FF8080.0066CC.CCCCFF.000080.FF00FF.FFFF00.00FFFF.800080.800000.008080.0000FF.00CCFF.CCFFFF.CCFFCC.FFFF99.99CCFF.FF99CC.CC99FF.FFCC99.3366FF.33CCCC.99CC00.FFCC00.FF9900.FF6600.666699.969696.003366.339966.003300.333300.993300.993366.333399.333333.000000.FFFFFF".split("."), o = /* @__PURE__ */ new Map([
	[0, "General"],
	[1, "0"],
	[2, "0.00"],
	[3, "#,##0"],
	[4, "#,##0.00"],
	[5, "$#,##0_);($#,##0)"],
	[6, "$#,##0_);[Red]($#,##0)"],
	[7, "$#,##0.00_);($#,##0.00)"],
	[8, "$#,##0.00_);[Red]($#,##0.00)"],
	[9, "0%"],
	[10, "0.00%"],
	[11, "0.00E+00"],
	[12, "# ?/?"],
	[13, "# ??/??"],
	[37, "#,##0_);(#,##0)"],
	[38, "#,##0_);[Red](#,##0)"],
	[39, "#,##0.00_);(#,##0.00)"],
	[40, "#,##0.00_);[Red](#,##0.00)"],
	[48, "##0.0E+0"],
	[49, "@"]
]), s = /* @__PURE__ */ new Map([
	[14, "m/d/yyyy"],
	[15, "d-mmm-yy"],
	[16, "d-mmm"],
	[17, "mmm-yy"],
	[18, "h:mm AM/PM"],
	[19, "h:mm:ss AM/PM"],
	[20, "h:mm"],
	[21, "h:mm:ss"],
	[22, "m/d/yyyy h:mm"],
	[45, "mm:ss"],
	[46, "[h]:mm:ss"],
	[47, "mm:ss.0"]
]);
function c(e, t, n, r = !1) {
	if (e.length === 0) return "";
	if (t === 0) return D(e);
	if (t === 49) return e;
	let i = s.get(t);
	if (i !== void 0) return E(e, i, r);
	let a = n.get(t);
	if (a !== void 0 && (te(a) || T(a))) return E(e, a, r);
	let c = a ?? o.get(t);
	return !c || c.trim().toLowerCase() === "general" ? D(e) : ue(e, c);
}
function l(e, t, n) {
	let r = n.get(t) ?? o.get(t);
	if (r === void 0 || !r.includes("[")) return;
	let i = de(r), a = Number(e), s = Number.isFinite(a) ? _(a, i) : 3;
	if (!(s < 0)) return m(i[s] ?? i[0]);
}
var u = /* @__PURE__ */ new Map([
	["black", "000000"],
	["blue", "0000FF"],
	["cyan", "00FFFF"],
	["green", "00FF00"],
	["magenta", "FF00FF"],
	["red", "FF0000"],
	["white", "FFFFFF"],
	["yellow", "FFFF00"]
]), d = /\[([^\]]*)\]/g;
function f(e) {
	return e.slice(0, e.lastIndexOf("]") + 1).matchAll(d);
}
function p(e, t) {
	let n = e.lastIndexOf("]") + 1;
	return e.slice(0, n).replace(d, (e, n) => t(n)) + e.slice(n);
}
function m(e) {
	for (let t of f(e)) {
		let e = t[1].trim().toLowerCase(), n = u.get(e);
		if (n !== void 0) return n;
		let r = /^color\s*(\d+)$/.exec(e);
		if (r) {
			let e = Number(r[1]) - 1;
			if (e >= 0 && e < a.length) return a[e];
		}
	}
}
function h(e) {
	let t = /\[\s*(<=|>=|<>|<|>|=)\s*(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\s*\]/.exec(e);
	if (!t) return;
	let n = Number(t[2]);
	return Number.isFinite(n) ? {
		op: t[1],
		rhs: n
	} : void 0;
}
function g(e, t) {
	switch (t.op) {
		case "<": return e < t.rhs;
		case "<=": return e <= t.rhs;
		case ">": return e > t.rhs;
		case ">=": return e >= t.rhs;
		case "=": return e === t.rhs;
		default: return e !== t.rhs;
	}
}
function _(e, t) {
	let n = Math.min(t.length, 3), r = t.slice(0, n).map(h);
	if (r.some((e) => e !== void 0)) {
		for (let t = 0; t < n; t++) {
			let n = r[t];
			if (n === void 0 || g(e, n)) return t;
		}
		return -1;
	}
	return e > 0 ? 0 : e < 0 ? +(t.length > 1) : t.length > 2 ? 2 : 0;
}
function v(e, t) {
	let n = e * 86400 * 1e3;
	return t ? new Date(Date.UTC(1904, 0, 1) + n) : new Date(Date.UTC(1899, 11, 30) + n);
}
function y(e, t, n, r) {
	let i = r ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
	return Math.round((Date.UTC(e, t, n) - i) / 864e5);
}
var b = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec"
], x = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December"
], S = [
	"Sun",
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat"
], C = [
	"Sunday",
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday"
];
function w(e) {
	return String(e).padStart(2, "0");
}
function ee(e, t) {
	let n = Math.floor(e), r = String(Math.abs(n)).padStart(t, "0");
	return n < 0 ? `-${r}` : r;
}
function T(e) {
	return /\[(?:h+|m+|s+)\]/i.test(e.replace(/"[^"]*"/g, ""));
}
function te(e) {
	let t = p(e.replace(/"[^"]*"/g, ""), () => "");
	return /[dyhs]|m+/i.test(t) && /[dyhs]/i.test(t);
}
function ne(e) {
	let t = [], n = 0;
	for (; n < e.length;) {
		let r = e[n];
		if (r === "\"") {
			let r = "";
			for (n++; n < e.length && e[n] !== "\"";) r += e[n], n++;
			n++, t.push({
				kind: "lit",
				text: r
			});
			continue;
		}
		if (r === "\\" && n + 1 < e.length) {
			t.push({
				kind: "lit",
				text: e[n + 1]
			}), n += 2;
			continue;
		}
		if (r === "[") {
			let r = "";
			for (n++; n < e.length && e[n] !== "]";) r += e[n], n++;
			n++, /^h+$/i.test(r) ? t.push({
				kind: "elapsed-h",
				text: r
			}) : /^m+$/i.test(r) ? t.push({
				kind: "elapsed-m",
				text: r
			}) : /^s+$/i.test(r) && t.push({
				kind: "elapsed-s",
				text: r
			});
			continue;
		}
		if (r === ".") {
			let r = t[t.length - 1], i = /^\.(0+)/.exec(e.substring(n));
			if (i && (r?.kind === "s" || r?.kind === "elapsed-s")) {
				t.push({
					kind: "subsec",
					text: i[1]
				}), n += i[0].length;
				continue;
			}
		}
		let i = r.toLowerCase();
		if (i === "y" || i === "m" || i === "d" || i === "h" || i === "s") {
			let a = r;
			for (n++; n < e.length && e[n].toLowerCase() === i;) a += e[n], n++;
			i === "y" ? t.push({
				kind: "y",
				text: a
			}) : i === "d" ? t.push({
				kind: "d",
				text: a
			}) : i === "h" ? t.push({
				kind: "h",
				text: a
			}) : i === "s" ? t.push({
				kind: "s",
				text: a
			}) : t.push({
				kind: "m",
				text: a
			});
		} else if (e.startsWith("AM/PM", n) || e.startsWith("A/P", n)) {
			let r = e.startsWith("AM/PM", n) ? 5 : 3;
			t.push({
				kind: "ampm",
				text: e.substring(n, n + r)
			}), n += r;
		} else t.push({
			kind: "lit",
			text: r
		}), n++;
	}
	return t;
}
function re(e) {
	let t = e.map((e) => ({ ...e }));
	for (let e = 0; e < t.length; e++) {
		let n = t[e];
		if (n.kind !== "m") continue;
		let r = e - 1;
		for (; r >= 0 && t[r].kind === "lit";) r--;
		let i = e + 1;
		for (; i < t.length && t[i].kind === "lit";) i++;
		let a = r >= 0 ? t[r].kind : void 0, o = a === "h" || a === "elapsed-h", s = i < t.length && t[i].kind === "s";
		o || s || (t[e] = {
			kind: "M",
			text: n.text
		});
	}
	return t;
}
function E(e, t, n) {
	let r = Number(e);
	if (!Number.isFinite(r)) return e;
	t = de(t)[0] ?? t;
	let i = re(ne(t)), a = i.find((e) => e.kind === "subsec")?.text.length ?? 0, o = 10 ** a, s = a > 0 ? Math.round(r * 86400 * o) / o : r * 86400, c = v(a > 0 ? s / 86400 : r, n), l = c.getUTCFullYear(), u = c.getUTCMonth() + 1, d = c.getUTCDate(), f = c.getUTCDay(), p = c.getUTCHours(), m = c.getUTCMinutes(), h = c.getUTCSeconds(), g = i.some((e) => e.kind === "ampm") ? p % 12 == 0 ? 12 : p % 12 : p, _ = (e) => {
		let t = e[0] === "A", n = e.length <= 3;
		return p < 12 ? n ? t ? "A" : "a" : t ? "AM" : "am" : n ? t ? "P" : "p" : t ? "PM" : "pm";
	}, y = "";
	for (let e of i) switch (e.kind) {
		case "lit":
			y += e.text;
			break;
		case "y":
			y += e.text.length <= 2 ? w(l % 100) : String(l).padStart(4, "0");
			break;
		case "M": {
			let t = e.text.length;
			y += t === 5 ? x[u - 1][0] : t === 4 ? x[u - 1] : t === 3 ? b[u - 1] : t === 2 ? w(u) : String(u);
			break;
		}
		case "d": {
			let t = e.text.length;
			y += t >= 4 ? C[f] : t === 3 ? S[f] : t === 2 ? w(d) : String(d);
			break;
		}
		case "h":
			y += e.text.length >= 2 ? w(g) : String(g);
			break;
		case "elapsed-h":
			y += ee(s / 3600, e.text.length);
			break;
		case "elapsed-m":
			y += ee(s / 60, e.text.length);
			break;
		case "elapsed-s":
			y += ee(s, e.text.length);
			break;
		case "subsec": {
			let e = Math.min(a, 100), t = (s - Math.floor(s)).toFixed(e);
			y += t.substring(1) + "0".repeat(a - e);
			break;
		}
		case "m":
			y += e.text.length >= 2 ? w(m) : String(m);
			break;
		case "s":
			y += e.text.length >= 2 ? w(h) : String(h);
			break;
		case "ampm": y += _(e.text);
	}
	return y;
}
function D(e) {
	let t = Number(e);
	return Number.isFinite(t) ? ie(String(t)) : e;
}
function ie(e) {
	let t = /^(-?[\d.]+)e([+-]?)(\d+)$/i.exec(e);
	return t ? `${t[1]}E${t[2] === "-" ? "-" : "+"}${t[3].padStart(2, "0")}` : e;
}
var ae = 11;
function oe(e, t) {
	let n = Number(e);
	if (!Number.isFinite(n)) return D(e);
	let r;
	for (let e of se(n, ae)) {
		if (t(e)) return e;
		r ??= e;
	}
	return r ?? D(e);
}
function* se(e, t, n = !1) {
	if (e === 0 || !Number.isFinite(e)) {
		yield e === 0 ? "0" : String(e);
		return;
	}
	let r = e < 0 ? "-" : "", i = t - (n ? r.length : 0), { digits: a, exponent: o } = O(e), s = a.length;
	for (; s > 1 && a[s - 1] === "0";) s--;
	let c = Math.max(0, s - 1 - o), l = k(a, o, c);
	l.length <= i && (yield r + l);
	let u = [];
	if (o < i) {
		let e = Math.min(c, i - Math.max(o, 0) - 2);
		for (let t = Math.max(0, e); t >= 0; t--) {
			let e = ce(k(a, o, t));
			e.length <= i && u.push({
				text: e,
				place: -le(e),
				plain: !0
			});
		}
	}
	let d = (e) => `E${e < 0 ? "-" : "+"}${String(Math.abs(e)).padStart(2, "0")}`;
	for (let e = Math.max(0, i - d(o).length - 2); e >= 0; e--) {
		let t = o, n = k(a, 0, e);
		n.length > 1 && n[1] !== "." && (t += 1, n = k("1", 0, e));
		let r = ce(n), s = r + d(t);
		s.length <= i && u.push({
			text: s,
			place: t - le(r),
			plain: !1
		});
	}
	let f = o >= -4;
	u.sort((e, t) => e.place - t.place || (e.plain === t.plain ? 0 : e.plain === f ? -1 : 1));
	let p = new Set(l.length <= i ? [l] : []);
	for (let e of u) p.has(e.text) || (p.add(e.text), yield r + e.text);
}
function ce(e) {
	if (!e.includes(".")) return e;
	let t = e.length;
	for (; e[t - 1] === "0";) t--;
	return e.slice(0, e[t - 1] === "." ? t - 1 : t);
}
var le = (e) => {
	let t = e.indexOf(".");
	return t < 0 ? 0 : e.length - t - 1;
};
function ue(e, t) {
	let n = Number(e), r = de(t);
	if (!Number.isFinite(n)) {
		let t = r[3];
		return t === void 0 ? e : t.replace(/@/g, e);
	}
	let i = _(n, r);
	return i < 0 ? D(e) : Te(n, r[i] ?? r[0], i === 1 && h(r[0] ?? "") === void 0);
}
function de(e) {
	let t = [], n = "", r = !1, i = 0;
	for (let a = 0; a < e.length; a++) {
		let o = e[a];
		if (o === "\"") r = !r, n += o;
		else {
			if (!r) {
				if (o === "[") i++;
				else if (o === "]") i = Math.max(0, i - 1);
				else if (o === "\\" && a + 1 < e.length) {
					n += o + e[a + 1], a++;
					continue;
				} else if (o === ";" && i === 0) {
					t.push(n), n = "";
					continue;
				}
			}
			n += o;
		}
	}
	return t.push(n), t;
}
function fe(e) {
	let t = 0;
	for (let n of e) (n === "0" || n === "#" || n === "?") && t++;
	return t;
}
function O(e) {
	let [t, n] = Math.abs(e).toExponential(14).split("e");
	return {
		digits: t.replace(".", ""),
		exponent: Number(n)
	};
}
function k(e, t, n) {
	let r = t + 1 + n, i;
	i = r >= e.length ? e + "0".repeat(r - e.length) : r < 0 ? "" : e[r] >= "5" ? pe(e.slice(0, r)) : e.slice(0, r);
	let a = i.replace(/^0+/, "").padStart(n + 1, "0"), o = a.slice(0, a.length - n);
	return n > 0 ? `${o}.${a.slice(o.length)}` : o;
}
function pe(e) {
	let t = e.length - 1;
	for (; t >= 0 && e[t] === "9";) t--;
	return t < 0 ? `1${"0".repeat(e.length)}` : `${e.slice(0, t)}${String(Number(e[t]) + 1)}${"0".repeat(e.length - t - 1)}`;
}
function me(e, t) {
	if (!Number.isFinite(e)) return String(e);
	let { digits: n, exponent: r } = O(e), i = k(n, r, t);
	return e < 0 && /[1-9]/.test(i) ? `-${i}` : i;
}
function he(e, t, n) {
	let r = be(t) ? null : /^(.*?)([eE])([+-])(.*)$/.exec(t);
	if (!r) return t;
	let i = r[1], a = r[2], o = r[3], s = r[4], c = i.indexOf("."), l = Math.max(1, fe(c >= 0 ? i.slice(0, c) : i)), u = c >= 0 ? fe(i.slice(c + 1)) : 0, d = 0, f = k("0", 0, u);
	if (e !== 0) {
		let { digits: t, exponent: n } = O(e);
		d = n - (n % l + l) % l, f = k(t, n - d, u), f.split(".")[0].length > l && (d += l, f = k(t, n - d, u));
	}
	let p = fe(s) || 2, m = String(Math.abs(d)).padStart(p, "0");
	return `${e < 0 && !n ? "-" : ""}${f}${a}${d < 0 ? "-" : o === "+" ? "+" : ""}${m}`;
}
function ge(e) {
	return p(e, (e) => {
		let t = /^\$([^-]*)(?:-.*)?$/.exec(e)?.[1]?.replace(/"/g, "") ?? "";
		return t.length > 0 ? `"${t}"` : "";
	});
}
var A = (e) => e === "0" || e === "#" || e === "?", _e = (e) => e !== void 0 && e >= "0" && e <= "9", ve = (e) => e !== void 0 && /\s/.test(e), ye = (e) => e === 10 || e === 13 || e === 8232 || e === 8233;
function be(e) {
	for (let t = 0; t < e.length; t++) if (ye(e.charCodeAt(t))) return !0;
	return !1;
}
function xe(e) {
	let t = e.length, n = -1;
	for (let r = 0; r < e.length; r++) ye(e.charCodeAt(r)) && (t = Math.min(t, r), n = r);
	for (let r = 0; r < t;) {
		if (!A(e[r])) {
			r++;
			continue;
		}
		let t = r;
		for (; A(e[t]);) t++;
		let i = t;
		for (; ve(e[i]);) i++;
		if (e[i] === "/") {
			let a = i + 1;
			for (; ve(e[a]);) a++;
			let o = a, s = A(e[a]) ? A : _e;
			for (; s(e[o]);) o++;
			if (o > a && n < o) return {
				head: e.slice(0, r),
				num: e.slice(r, t),
				den: e.slice(a, o),
				tail: e.slice(o)
			};
		}
		r = t;
	}
}
function Se(e) {
	let t = e.length;
	for (; t > 0 && !A(e[t - 1]);) t--;
	if (t === 0) return;
	let n = t - 1;
	for (; n > 0 && A(e[n - 1]);) n--;
	return {
		at: n,
		after: e.slice(t)
	};
}
function Ce(e, t, n) {
	let r = xe(t);
	if (!r) return;
	let { head: i, den: a, tail: o } = r, s = Se(i), c = s !== void 0, l = Oe(i.substring(0, s ? s.at : i.length)), u = s ? Oe(s.after) : " ", d = Math.abs(e), f = c ? Math.floor(d) : 0, p = d - f, m = /^\d+$/.test(a) ? Number(a) : void 0, h = m ?? 10 ** a.length - 1;
	if (!Number.isFinite(h) || h < 1) return;
	let g, _;
	m === void 0 ? [g, _] = we(p, h) : (_ = m, g = Math.round(p * m));
	let v = [];
	if (c) {
		let e = f;
		_ > 0 && g >= _ && (e += Math.floor(g / _), g %= _), (e !== 0 || g === 0) && v.push(String(e));
	}
	g === 0 && c || v.push(`${g}/${_}`);
	let y = e < 0 && !n ? "-" : "", b = u.length > 0 ? u : " ";
	return `${l}${y}${v.join(b)}${Oe(o)}`;
}
function we(e, t) {
	if (e === 0) return [0, 1];
	let [n, r] = [0, 1], [i, a] = [1, 0], o = e;
	for (let e = 0; e < 64; e++) {
		let e = Math.floor(o), s = e * i + n, c = e * a + r;
		if (c > t) break;
		[n, r] = [i, a], [i, a] = [s, c];
		let l = o - e;
		if (l < 1e-12) break;
		o = 1 / l;
	}
	return a === 0 ? [Math.round(e * t), t] : [i, a];
}
function Te(e, t, n) {
	let r = ge(t);
	if (r.trim().toLowerCase() === "general") return D(String(n ? Math.abs(e) : e));
	let i = Ce(e, r, n);
	if (i !== void 0) return i;
	if (/[eE][+-]/.test(r)) return he(e, r, n);
	let a = r.includes("%"), o = Math.abs(e);
	a && (o *= 100);
	let { intFormat: s, decFormat: c, literalPrefix: l, literalSuffix: u, scaleCommas: d } = De(r);
	d > 0 && (o /= 1e3 ** d);
	let f = [...c].filter((e) => e === "0" || e === "#" || e === "?"), p = f.length, [m, h] = me(o, p).split("."), g = /,(?=\d)/.test(s) || /[0#?],[0#?]/.test(s), _ = [...s].filter((e) => e === "0" || e === "#" || e === "?"), v = m === "0" && !s.includes("0") ? "" : m, y = "", b = "";
	for (let e = 0; e < _.length - v.length; e++) _[e] === "0" ? y += "0" : _[e] === "?" && (b += " ");
	let x = y + v, S = b + (g ? Ee(x) : x);
	if (p > 0) {
		let e = h ?? "".padEnd(p, "0");
		e.length < p && (e = e.padEnd(p, "0"));
		let t = e.substring(0, p);
		for (let e = t.length - 1; e >= 0 && t[e] === "0"; e--) if (f[e] === "#") t = t.substring(0, e);
		else if (f[e] === "?") t = `${t.substring(0, e)} ${t.substring(e + 1)}`;
		else break;
		t.length > 0 ? S += "." + t : c.includes("0") && (S += "." + e);
	}
	let C = "";
	return e < 0 && !n && (C = "-"), `${l}${C}${S}${a ? "%" : ""}${u}`;
}
function Ee(e) {
	let t = (t) => t >= 0 && /\w/.test(e[t]), n = "", r = 0;
	for (let i = 0; i < e.length;) {
		if (!_e(e[i])) {
			i++;
			continue;
		}
		let a = i;
		for (; _e(e[a]);) a++;
		for (let o = i; o < a; o++) (a - o) % 3 == 0 && t(o - 1) && (n += `${e.slice(r, o)},`, r = o);
		i = a;
	}
	return n + e.slice(r);
}
function De(e) {
	let t = -1, n = -1;
	for (let r = 0; r < e.length; r++) {
		let i = e[r];
		(i === "0" || i === "#" || i === "?") && (t < 0 && (t = r), n = r);
	}
	if (t < 0) return {
		literalPrefix: Oe(e),
		intFormat: "",
		decFormat: "",
		literalSuffix: "",
		scaleCommas: 0
	};
	let r = Oe(e.substring(0, t)), i = e.substring(n + 1), a = /^,+/.exec(i)?.[0]?.length ?? 0, o = Oe(i.substring(a)), s = e.substring(t, n + 1), c = s.indexOf(".");
	return {
		literalPrefix: r,
		intFormat: c >= 0 ? s.substring(0, c) : s,
		decFormat: c >= 0 ? s.substring(c + 1) : "",
		literalSuffix: o,
		scaleCommas: a
	};
}
function Oe(e) {
	let t = "";
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		if (r === "\"") for (n++; n < e.length && e[n] !== "\"";) t += e[n], n++;
		else r === "\\" && n + 1 < e.length ? (t += e[n + 1], n++) : r === "_" && n + 1 < e.length ? (t += " ", n++) : r === "*" && n + 1 < e.length ? n++ : r !== "%" && (t += r);
	}
	return t;
}
// src/ream/core/ir/features.ts
var j = {
	text: "text",
	tables: "tables",
	tablesNested: "tables.nested",
	cellFormatting: "cellFormatting",
	lists: "lists",
	sections: "sections",
	headersFooters: "headersFooters",
	images: "images",
	imagesJp2: "images.jp2",
	hyperlinks: "hyperlinks",
	shapes: "shapes",
	smartArt: "shapes.smartArt",
	charts: "charts",
	math: "math",
	rtl: "rtl",
	trackedChanges: "trackedChanges",
	hyphenation: "hyphenation",
	fontsEmbedding: "fonts.embedding",
	fontsSubstitution: "fonts.substitution",
	pdfA: "pdf.archival",
	pdfTagged: "pdf.tagged",
	pdfSignatures: "pdf.signatures"
};
// src/ream/core/ir/units.ts
function M(e) {
	return e;
}
var ke = 1 / 20;
function Ae(e) {
	return e * ke;
}
function je(e) {
	return e / 2;
}
function Me(e) {
	return e / 8;
}
function N(e) {
	return e / 12700;
}
function Ne(e) {
	return e * .75;
}
function Pe(e) {
	return e * 72;
}
function Fe(e) {
	return e / 25.4 * 72;
}
// src/ream/core/ir/resources.ts
var Ie = 16777619;
function Le(e) {
	let t = 2166136261, n = 3421674724;
	for (let r of e) t = Math.imul(t ^ r, Ie), n = Math.imul(n ^ r, Ie);
	return `${(t >>> 0).toString(16).padStart(8, "0")}${(n >>> 0).toString(16).padStart(8, "0")}`;
}
function Re(e, t) {
	if (e.length !== t.length) return !1;
	for (let n = 0; n < e.length; n++) if (e[n] !== t[n]) return !1;
	return !0;
}
var ze = class {
	byId = /* @__PURE__ */ new Map();
	put(e) {
		let t = `r-${Le(e)}-${e.length}`;
		for (let n = 0;; n++) {
			let r = n === 0 ? t : `${t}~${n}`, i = this.byId.get(r);
			if (i === void 0) return this.byId.set(r, e), r;
			if (Re(i, e)) return r;
		}
	}
	get(e) {
		return this.byId.get(e);
	}
	has(e) {
		return this.byId.has(e);
	}
	ids() {
		return [...this.byId.keys()];
	}
	get size() {
		return this.byId.size;
	}
}, Be = /* @__PURE__ */ new Map([
	[9, "S"],
	[10, "B"],
	[11, "S"],
	[12, "WS"],
	[13, "B"],
	[28, "B"],
	[29, "B"],
	[30, "B"],
	[31, "S"],
	[32, "WS"],
	[133, "B"],
	[160, "CS"],
	[171, "ON"],
	[187, "ON"],
	[8234, "LRE"],
	[8235, "RLE"],
	[8236, "PDF"],
	[8237, "LRO"],
	[8238, "RLO"],
	[8294, "LRI"],
	[8295, "RLI"],
	[8296, "FSI"],
	[8297, "PDI"],
	[1564, "AL"],
	[8232, "WS"],
	[8233, "B"]
]), Ve = [
	{
		lo: 0,
		hi: 8,
		cls: "BN"
	},
	{
		lo: 14,
		hi: 27,
		cls: "BN"
	},
	{
		lo: 33,
		hi: 34,
		cls: "ON"
	},
	{
		lo: 35,
		hi: 37,
		cls: "ET"
	},
	{
		lo: 38,
		hi: 42,
		cls: "ON"
	},
	{
		lo: 43,
		hi: 43,
		cls: "ES"
	},
	{
		lo: 44,
		hi: 44,
		cls: "CS"
	},
	{
		lo: 45,
		hi: 45,
		cls: "ES"
	},
	{
		lo: 46,
		hi: 47,
		cls: "CS"
	},
	{
		lo: 48,
		hi: 57,
		cls: "EN"
	},
	{
		lo: 58,
		hi: 58,
		cls: "CS"
	},
	{
		lo: 59,
		hi: 64,
		cls: "ON"
	},
	{
		lo: 65,
		hi: 90,
		cls: "L"
	},
	{
		lo: 91,
		hi: 96,
		cls: "ON"
	},
	{
		lo: 97,
		hi: 122,
		cls: "L"
	},
	{
		lo: 123,
		hi: 126,
		cls: "ON"
	},
	{
		lo: 161,
		hi: 169,
		cls: "ON"
	},
	{
		lo: 170,
		hi: 170,
		cls: "L"
	},
	{
		lo: 172,
		hi: 175,
		cls: "ON"
	},
	{
		lo: 176,
		hi: 177,
		cls: "ET"
	},
	{
		lo: 178,
		hi: 179,
		cls: "EN"
	},
	{
		lo: 180,
		hi: 180,
		cls: "ON"
	},
	{
		lo: 181,
		hi: 181,
		cls: "L"
	},
	{
		lo: 182,
		hi: 185,
		cls: "ON"
	},
	{
		lo: 186,
		hi: 186,
		cls: "L"
	},
	{
		lo: 188,
		hi: 191,
		cls: "ON"
	},
	{
		lo: 192,
		hi: 696,
		cls: "L"
	},
	{
		lo: 768,
		hi: 879,
		cls: "NSM"
	},
	{
		lo: 880,
		hi: 1417,
		cls: "L"
	},
	{
		lo: 1425,
		hi: 1469,
		cls: "NSM"
	},
	{
		lo: 1470,
		hi: 1470,
		cls: "R"
	},
	{
		lo: 1471,
		hi: 1471,
		cls: "NSM"
	},
	{
		lo: 1472,
		hi: 1472,
		cls: "R"
	},
	{
		lo: 1473,
		hi: 1474,
		cls: "NSM"
	},
	{
		lo: 1475,
		hi: 1475,
		cls: "R"
	},
	{
		lo: 1476,
		hi: 1477,
		cls: "NSM"
	},
	{
		lo: 1478,
		hi: 1478,
		cls: "R"
	},
	{
		lo: 1479,
		hi: 1479,
		cls: "NSM"
	},
	{
		lo: 1488,
		hi: 1514,
		cls: "R"
	},
	{
		lo: 1519,
		hi: 1524,
		cls: "R"
	},
	{
		lo: 1536,
		hi: 1541,
		cls: "AN"
	},
	{
		lo: 1542,
		hi: 1544,
		cls: "AL"
	},
	{
		lo: 1545,
		hi: 1546,
		cls: "ET"
	},
	{
		lo: 1547,
		hi: 1547,
		cls: "AL"
	},
	{
		lo: 1548,
		hi: 1548,
		cls: "CS"
	},
	{
		lo: 1549,
		hi: 1549,
		cls: "AL"
	},
	{
		lo: 1550,
		hi: 1551,
		cls: "ON"
	},
	{
		lo: 1552,
		hi: 1562,
		cls: "NSM"
	},
	{
		lo: 1563,
		hi: 1563,
		cls: "AL"
	},
	{
		lo: 1565,
		hi: 1610,
		cls: "AL"
	},
	{
		lo: 1611,
		hi: 1631,
		cls: "NSM"
	},
	{
		lo: 1632,
		hi: 1641,
		cls: "AN"
	},
	{
		lo: 1642,
		hi: 1642,
		cls: "ET"
	},
	{
		lo: 1643,
		hi: 1644,
		cls: "AN"
	},
	{
		lo: 1645,
		hi: 1645,
		cls: "AL"
	},
	{
		lo: 1646,
		hi: 1647,
		cls: "AL"
	},
	{
		lo: 1648,
		hi: 1648,
		cls: "NSM"
	},
	{
		lo: 1649,
		hi: 1749,
		cls: "AL"
	},
	{
		lo: 1750,
		hi: 1756,
		cls: "NSM"
	},
	{
		lo: 1757,
		hi: 1757,
		cls: "AN"
	},
	{
		lo: 1758,
		hi: 1764,
		cls: "NSM"
	},
	{
		lo: 1765,
		hi: 1766,
		cls: "AL"
	},
	{
		lo: 1767,
		hi: 1768,
		cls: "NSM"
	},
	{
		lo: 1769,
		hi: 1769,
		cls: "ON"
	},
	{
		lo: 1770,
		hi: 1773,
		cls: "NSM"
	},
	{
		lo: 1774,
		hi: 1775,
		cls: "AL"
	},
	{
		lo: 1776,
		hi: 1785,
		cls: "EN"
	},
	{
		lo: 1786,
		hi: 1791,
		cls: "AL"
	},
	{
		lo: 1792,
		hi: 1871,
		cls: "AL"
	},
	{
		lo: 1872,
		hi: 1919,
		cls: "AL"
	},
	{
		lo: 1920,
		hi: 1983,
		cls: "AL"
	},
	{
		lo: 1984,
		hi: 2047,
		cls: "R"
	},
	{
		lo: 2048,
		hi: 2207,
		cls: "L"
	},
	{
		lo: 2208,
		hi: 2303,
		cls: "AL"
	},
	{
		lo: 64285,
		hi: 64335,
		cls: "R"
	},
	{
		lo: 64336,
		hi: 64975,
		cls: "AL"
	},
	{
		lo: 65008,
		hi: 65023,
		cls: "AL"
	},
	{
		lo: 65136,
		hi: 65279,
		cls: "AL"
	},
	{
		lo: 8208,
		hi: 8231,
		cls: "ON"
	},
	{
		lo: 8240,
		hi: 8286,
		cls: "ON"
	}
];
function He(e) {
	let t = Be.get(e);
	if (t !== void 0) return t;
	for (let t of Ve) if (e >= t.lo && e <= t.hi) return t.cls;
	return "L";
}
// src/ream/core/bidi/algorithm.ts
var Ue = 125;
function We(e, t) {
	let n = 1;
	for (let r = t + 1; r < e.length; r++) {
		let t = e[r];
		if (t === "LRI" || t === "RLI" || t === "FSI") n++;
		else if (t === "PDI" && (n--, n === 0)) return r;
	}
	return e.length;
}
function Ge(e, t, n) {
	for (let r = t; r < n; r++) {
		let t = e[r];
		if (t === "LRI" || t === "RLI" || t === "FSI") r = We(e, r);
		else {
			if (t === "L") return 0;
			if (t === "R" || t === "AL") return 1;
		}
	}
	return 0;
}
function Ke(e, t) {
	let n = e.length, r = Array(n);
	for (let t = 0; t < n; t++) r[t] = He(e[t]);
	let i = t === "ltr" ? 0 : t === "rtl" ? 1 : Ge(r, 0, n), a = r.slice(), o = Array(n).fill(i), s = [{
		level: i,
		override: "neutral",
		isolate: !1
	}], c = 0, l = 0, u = 0, d = (e) => e % 2 == 0 ? e + 1 : e + 2, f = (e) => e % 2 == 0 ? e + 2 : e + 1, p = () => s[s.length - 1];
	for (let e = 0; e < n; e++) {
		let t = a[e];
		switch (t) {
			case "RLE":
			case "LRE":
			case "RLO":
			case "LRO": {
				let n = t === "RLE" || t === "RLO" ? d(p().level) : f(p().level);
				o[e] = p().level, a[e] = "BN", n <= Ue && c === 0 && l === 0 ? s.push({
					level: n,
					override: t === "RLO" ? "R" : t === "LRO" ? "L" : "neutral",
					isolate: !1
				}) : c === 0 && l++;
				break;
			}
			case "RLI":
			case "LRI":
			case "FSI": {
				let n = p().override;
				o[e] = p().level, n !== "neutral" && (a[e] = n);
				let r = t === "RLI";
				if (t === "FSI") {
					let t = We(a, e);
					r = Ge(a, e + 1, t) === 1;
				}
				let i = r ? d(p().level) : f(p().level);
				i <= Ue && c === 0 && l === 0 ? (u++, s.push({
					level: i,
					override: "neutral",
					isolate: !0
				})) : c++;
				break;
			}
			case "PDI": {
				if (c > 0) c--;
				else if (u > 0) {
					for (l = 0; !p().isolate;) s.pop();
					s.pop(), u--;
				}
				let t = p().override;
				o[e] = p().level, t !== "neutral" && (a[e] = t);
				break;
			}
			case "PDF":
				o[e] = p().level, a[e] = "BN", c > 0 || (l > 0 ? l-- : !p().isolate && s.length >= 2 && s.pop());
				break;
			case "B":
				o[e] = i;
				break;
			default: {
				let t = p().override;
				o[e] = p().level, t !== "neutral" && (a[e] = t);
				break;
			}
		}
	}
	let m = Je(a, o, i);
	for (let t of m) Qe(a, t), rt(a, o, t, e), at(a, o, t);
	return ot(r, a, o, i), {
		levels: o,
		paragraphLevel: i,
		types: a
	};
}
function qe(e) {
	return e === "BN" || e === "RLE" || e === "LRE" || e === "RLO" || e === "LRO" || e === "PDF";
}
function Je(e, t, n) {
	let r = e.length, i = [], a = [], o = -1;
	for (let n = 0; n < r; n++) qe(e[n]) || (a.length === 0 ? (a = [n], o = t[n]) : t[n] === o ? a.push(n) : (i.push(a), a = [n], o = t[n]));
	a.length > 0 && i.push(a);
	let s = /* @__PURE__ */ new Map();
	for (let e = 0; e < i.length; e++) s.set(i[e][0], e);
	let c = Array(i.length).fill(!1), l = [];
	for (let a = 0; a < i.length; a++) {
		if (c[a]) continue;
		let o = i[a][0];
		if (e[o] === "PDI" && Ye(e, o)) continue;
		let u = [], d = a;
		for (;;) {
			c[d] = !0, u.push(...i[d]);
			let t = i[d][i[d].length - 1], n = e[t];
			if (n === "LRI" || n === "RLI" || n === "FSI") {
				let n = We(e, t);
				if (n < r) {
					let e = s.get(n);
					if (e !== void 0 && !c[e]) {
						d = e;
						continue;
					}
				}
			}
			break;
		}
		let f = t[u[0]], p = Xe(e, t, u[0], n), m = u[u.length - 1], h = e[m], g;
		g = h === "LRI" || h === "RLI" || h === "FSI" ? n : Ze(e, t, m, n);
		let _ = Math.max(f, p) % 2 == 0 ? "L" : "R", v = Math.max(f, g) % 2 == 0 ? "L" : "R";
		l.push({
			indices: u,
			sos: _,
			eos: v
		});
	}
	return l;
}
function Ye(e, t) {
	let n = 1;
	for (let r = t - 1; r >= 0; r--) {
		let t = e[r];
		if (t === "PDI") n++;
		else if ((t === "LRI" || t === "RLI" || t === "FSI") && (n--, n === 0)) return !0;
	}
	return !1;
}
function Xe(e, t, n, r) {
	for (let r = n - 1; r >= 0; r--) if (!qe(e[r])) return t[r];
	return r;
}
function Ze(e, t, n, r) {
	for (let r = n + 1; r < e.length; r++) if (!qe(e[r])) return t[r];
	return r;
}
function Qe(e, t) {
	let n = t.indices, r = (e) => e === "LRI" || e === "RLI" || e === "FSI" || e === "PDI", i = t.sos;
	for (let t of n) e[t] === "NSM" && (e[t] = r(i) ? "ON" : i), i = e[t];
	let a = t.sos;
	for (let t of n) {
		let n = e[t];
		n === "R" || n === "L" || n === "AL" ? a = n : n === "EN" && a === "AL" && (e[t] = "AN");
	}
	for (let t of n) e[t] === "AL" && (e[t] = "R");
	for (let t = 1; t < n.length - 1; t++) {
		let r = n[t], i = e[r], a = e[n[t - 1]], o = e[n[t + 1]];
		i === "ES" && a === "EN" && o === "EN" || i === "CS" && a === "EN" && o === "EN" ? e[r] = "EN" : i === "CS" && a === "AN" && o === "AN" && (e[r] = "AN");
	}
	for (let r = 0; r < n.length; r++) {
		if (e[n[r]] !== "ET") continue;
		let i = r;
		for (; i < n.length && e[n[i]] === "ET";) i++;
		let a = r > 0 ? e[n[r - 1]] : t.sos, o = i < n.length ? e[n[i]] : t.eos;
		if (a === "EN" || o === "EN") for (let t = r; t < i; t++) e[n[t]] = "EN";
		r = i - 1;
	}
	for (let t of n) {
		let n = e[t];
		(n === "ES" || n === "ET" || n === "CS") && (e[t] = "ON");
	}
	a = t.sos;
	for (let t of n) {
		let n = e[t];
		n === "R" || n === "L" ? a = n : n === "EN" && a === "L" && (e[t] = "L");
	}
}
var $e = /* @__PURE__ */ new Map([
	[40, 41],
	[91, 93],
	[123, 125],
	[8261, 8262],
	[8317, 8318],
	[8333, 8334],
	[8968, 8969],
	[8970, 8971],
	[9001, 9002],
	[10214, 10215],
	[10216, 10217],
	[10218, 10219],
	[10220, 10221],
	[10222, 10223],
	[10627, 10628],
	[10629, 10630],
	[10631, 10632],
	[10633, 10634],
	[10635, 10636],
	[10637, 10638],
	[10639, 10640],
	[10641, 10642],
	[10643, 10644],
	[10645, 10646],
	[10647, 10648],
	[12296, 12297],
	[12298, 12299],
	[12300, 12301],
	[12302, 12303],
	[12304, 12305],
	[12308, 12309],
	[12310, 12311],
	[12312, 12313],
	[12314, 12315],
	[65288, 65289],
	[65339, 65341],
	[65371, 65373],
	[65375, 65376],
	[65378, 65379]
]);
function et(e) {
	return e === 9001 ? 12296 : e === 9002 ? 12297 : e;
}
var tt = /* @__PURE__ */ new Set();
for (let e of $e.values()) tt.add(et(e));
function nt(e, t, n, r) {
	let i = n.indices;
	if (i.length === 0) return;
	let a = t[i[0]] % 2 == 0 ? "L" : "R", o = a === "L" ? "R" : "L", s = [], c = [];
	for (let t = 0; t < i.length; t++) {
		if (e[i[t]] !== "ON") continue;
		let n = et(r[i[t]]), a = $e.get(n);
		if (a !== void 0) {
			if (s.length === 63) break;
			s.push({
				close: et(a),
				pos: t
			});
		} else if (tt.has(n)) {
			for (let e = s.length - 1; e >= 0; e--) if (s[e].close === n) {
				c.push({
					open: s[e].pos,
					close: t
				}), s.length = e;
				break;
			}
		}
	}
	c.sort((e, t) => e.open - t.open);
	for (let { open: t, close: r } of c) {
		let s = !1, c = !1;
		for (let n = t + 1; n < r; n++) {
			let t = it(e[i[n]]);
			if (t === a) {
				s = !0;
				break;
			}
			t === o && (c = !0);
		}
		let l = null;
		if (s) l = a;
		else if (c) {
			let r = "other";
			for (let n = t - 1; n >= 0; n--) {
				let t = it(e[i[n]]);
				if (t !== "other") {
					r = t;
					break;
				}
			}
			r === "other" && (r = it(n.sos)), l = r === o ? o : a;
		}
		l && (e[i[t]] = l, e[i[r]] = l);
	}
}
function rt(e, t, n, r) {
	let i = n.indices, a = (e) => e === "B" || e === "S" || e === "WS" || e === "ON" || e === "LRI" || e === "RLI" || e === "FSI" || e === "PDI";
	nt(e, t, n, r);
	let o = 0;
	for (; o < i.length;) {
		if (!a(e[i[o]])) {
			o++;
			continue;
		}
		let r = o;
		for (; r < i.length && a(e[i[r]]);) r++;
		let s = it(o > 0 ? e[i[o - 1]] : n.sos), c = it(r < i.length ? e[i[r]] : n.eos), l;
		l = s === c && (s === "L" || s === "R") ? s : t[i[o]] % 2 == 0 ? "L" : "R";
		for (let t = o; t < r; t++) e[i[t]] = l;
		o = r;
	}
}
function it(e) {
	return e === "L" ? "L" : e === "R" || e === "EN" || e === "AN" ? "R" : "other";
}
function at(e, t, n) {
	for (let r of n.indices) {
		let n = e[r], i = t[r];
		i % 2 == 0 ? n === "R" ? t[r] = i + 1 : (n === "AN" || n === "EN") && (t[r] = i + 2) : (n === "L" || n === "EN" || n === "AN") && (t[r] = i + 1);
	}
}
function ot(e, t, n, r) {
	let i = n.length, a = (e) => e === "WS" || e === "LRI" || e === "RLI" || e === "FSI" || e === "PDI" || qe(e), o = 0;
	for (; o < i;) {
		let t = e[o];
		if (t === "B" || t === "S") {
			n[o] = r;
			let t = o - 1;
			for (; t >= 0 && a(e[t]);) n[t] = r, t--;
		}
		o++;
	}
	let s = i - 1;
	for (; s >= 0 && a(e[s]);) n[s] = r, s--;
}
function st(e) {
	let t = e.length, n = Array.from({ length: t }, (e, t) => t);
	if (t === 0) return n;
	let r = 0, i = 126;
	for (let t of e) t > r && (r = t), t % 2 == 1 && t < i && (i = t);
	for (let a = r; a >= i; a--) {
		let r = 0;
		for (; r < t;) {
			if (e[n[r]] < a) {
				r++;
				continue;
			}
			let i = r;
			for (; i < t && e[n[i]] >= a;) i++;
			let o = r, s = i - 1;
			for (; o < s;) {
				let e = n[o];
				n[o] = n[s], n[s] = e, o++, s--;
			}
			r = i;
		}
	}
	return n;
}
// src/ream/core/bidi/index.ts
function ct(e, t = "auto") {
	let n = [];
	for (let t of e) n.push(t.codePointAt(0));
	let { levels: r, paragraphLevel: i } = Ke(n, t);
	return {
		levels: r,
		codePoints: n,
		paragraphLevel: i
	};
}
function lt(e) {
	for (let t of e) {
		let e = t.codePointAt(0);
		if (e >= 1424 && e <= 2303 || e >= 64285 && e <= 65023 || e >= 65136 && e <= 65279) return !0;
	}
	return !1;
}
function ut(e) {
	for (let t of e) {
		let e = He(t.codePointAt(0));
		if (e === "L") return "ltr";
		if (e === "R" || e === "AL") return "rtl";
	}
}
function dt(e) {
	return [...e].reverse().join("");
}
// src/ream/core/opc/xml-entities.ts
var ft = 65536, pt = 1048576, mt = /<!DOCTYPE\s[^[>]*(?:\[[\s\S]*?\]\s*)?>/y, ht = /<!ENTITY\s+([^\s%<>&;]+)\s+(?:"([^"]*)"|'([^']*)')\s*>/g, gt = /&([^\s;&<>]+);/g, _t = /* @__PURE__ */ new Set([
	"lt",
	"gt",
	"amp",
	"apos",
	"quot"
]);
function vt(e) {
	let t = -1, n;
	for (let r = e.indexOf("<!DOCTYPE"); r >= 0; r = e.indexOf("<!DOCTYPE", r + 1)) if (/\s/.test(e[r + 9] ?? "")) {
		if (t < r + 10 && (t = yt(e, r + 10)), t < 0) return null;
		if (!(e[t] === "[" && (n ??= bt(e), n < t))) return mt.lastIndex = r, mt.exec(e);
	}
	return null;
}
function yt(e, t) {
	for (let n = t; n < e.length; n++) if (e[n] === "[" || e[n] === ">") return n;
	return -1;
}
function bt(e) {
	let t = -1;
	for (let n of e.matchAll(/\]\s*>/g)) t = n.index;
	return t;
}
function xt(e) {
	return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function St(e, t, n) {
	if (!e.includes("&")) return e.length > t ? void 0 : e;
	let r = "", i = 0;
	for (let a of e.matchAll(gt)) {
		let o = a[1] ?? "";
		if (r += e.slice(i, a.index), i = a.index + a[0].length, r += _t.has(o) || o.startsWith("#") ? a[0] : n(o), r.length > t) return;
	}
	return r += e.slice(i), r.length > t ? void 0 : r;
}
function Ct(e) {
	let t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Set(), r = (i) => {
		let a = t.get(i);
		if (a !== void 0) return a;
		if (n.has(i)) return "";
		let o = e.get(i);
		if (o === void 0) return "";
		n.add(i);
		let s = St(o, ft, r) ?? "";
		return n.delete(i), t.set(i, s), s;
	};
	return r;
}
function wt(e) {
	if (!e.includes("<!DOCTYPE")) return e;
	let t = vt(e);
	if (!t) return e;
	let n = /* @__PURE__ */ new Map();
	for (let e of t[0].matchAll(ht)) {
		let t = e[1];
		t === void 0 || t.startsWith("%") || _t.has(t) || n.has(t) || n.set(t, e[2] ?? e[3] ?? "");
	}
	let r = e.slice(0, t.index) + e.slice(t.index + t[0].length);
	if (!r.includes("&")) return r;
	let i = Ct(n);
	return St(r, pt, (e) => xt(i(e))) ?? St(r, pt, () => "") ?? r;
}
// src/ream/core/opc/alternate-content.ts
var Tt = 8, Et = /<(?:[A-Za-z_][\w.-]*:)?AlternateContent(?=[\s/>])/g;
function Dt(e, t, n) {
	let r = e.indexOf(">", t);
	if (r < 0) return;
	if (e[r - 1] === "/") return {
		inner: "",
		end: r + 1
	};
	let i = RegExp(`<(?:[A-Za-z_][\\w.-]*:)?${n}(?=[\\s/>])`, "g"), a = RegExp(`</(?:[A-Za-z_][\\w.-]*:)?${n}\\s*>`, "g"), o = 1, s = r + 1;
	for (; o > 0;) {
		a.lastIndex = s;
		let t = a.exec(e);
		if (!t) return;
		i.lastIndex = s;
		for (let n = i.exec(e); n && n.index < t.index; n = i.exec(e)) e[e.indexOf(">", n.index) - 1] !== "/" && o++;
		if (o--, s = t.index + t[0].length, o === 0) return {
			inner: e.slice(r + 1, t.index),
			end: s
		};
	}
}
function Ot(e) {
	let t = (/* @__PURE__ */ RegExp("<(?:[A-Za-z_][\\w.-]*:)?Fallback(?=[\\s/>])")).exec(e);
	return t ? Dt(e, t.index, "Fallback")?.inner ?? "" : "";
}
function kt(e) {
	let t = e;
	for (let e = 0; e < Tt; e++) {
		if (!t.includes("AlternateContent")) return t;
		let e = 0, n = "";
		Et.lastIndex = 0;
		for (let r = Et.exec(t); r; r = Et.exec(t)) {
			let i = Dt(t, r.index, "AlternateContent");
			if (!i) break;
			n += t.slice(e, r.index) + Ot(i.inner), e = i.end, Et.lastIndex = e;
		}
		t = n + t.slice(e);
	}
	return t;
}
// src/ream/core/bmp.ts
var At = 14, jt = 12, Mt = 40, Nt = 4e7, Pt = 0, Ft = 1, It = 2, Lt = 3, Rt = 6;
function zt(e) {
	return e.length >= At && e[0] === 66 && e[1] === 77;
}
function Bt(e) {
	let t = Ht(e, 0);
	if (!t) return;
	let n = At + t.headerBytes + t.maskBytes + t.paletteBytes, r = new Uint8Array(At + e.length), i = new DataView(r.buffer);
	return r[0] = 66, r[1] = 77, i.setUint32(2, r.length, !0), i.setUint32(10, n, !0), r.set(e, At), r;
}
function Vt(e) {
	if (!zt(e)) throw Error("BMP: not a bitmap");
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = Ht(e, At);
	if (!n) throw Error("BMP: unreadable header");
	let { width: r, height: i, topDown: a, bitCount: o, compression: s } = n;
	if (r <= 0 || i <= 0) throw Error("BMP: empty bitmap");
	if (r * i > Nt) throw Error("BMP: image too large");
	if (s === 4 || s === 5) throw Error("BMP: embedded JPEG/PNG bitmaps are not supported");
	let c = t.getUint32(10, !0), l = At + n.headerBytes + n.maskBytes + n.paletteBytes, u = c >= l && c < e.length ? c : l, d = Ut(e, At + n.headerBytes, n), f = r * i, p = new Uint8Array(f * 3), m = (e) => a ? e : i - 1 - e;
	if (s === Ft || s === It) {
		let t = Jt(e.subarray(u), r, i, s === It);
		for (let e = 0; e < i; e++) for (let n = 0; n < r; n++) {
			let i = (m(e) * r + n) * 3, a = (t[e * r + n] ?? 0) * 3;
			p[i] = d[a] ?? 0, p[i + 1] = d[a + 1] ?? 0, p[i + 2] = d[a + 2] ?? 0;
		}
		return {
			width: r,
			height: i,
			data: p,
			...qt(n)
		};
	}
	let h = ((r * o + 31) / 32 | 0) * 4, g = n.alphaMask === 0 ? void 0 : new Uint8Array(f), _ = {
		r: Gt(n.redMask),
		g: Gt(n.greenMask),
		b: Gt(n.blueMask),
		a: Gt(n.alphaMask)
	};
	for (let t = 0; t < i; t++) {
		let i = u + t * h;
		if (i + h > e.length + h) break;
		for (let a = 0; a < r; a++) {
			let s = (m(t) * r + a) * 3;
			if (o <= 8) {
				let t = Wt(e, i, a, o) * 3;
				p[s] = d[t] ?? 0, p[s + 1] = d[t + 1] ?? 0, p[s + 2] = d[t + 2] ?? 0;
				continue;
			}
			if (o === 24) {
				let t = i + a * 3;
				p[s] = e[t + 2] ?? 0, p[s + 1] = e[t + 1] ?? 0, p[s + 2] = e[t] ?? 0;
				continue;
			}
			let c = o === 16 ? (e[i + a * 2] ?? 0) | (e[i + a * 2 + 1] ?? 0) << 8 : ((e[i + a * 4] ?? 0) | (e[i + a * 4 + 1] ?? 0) << 8 | (e[i + a * 4 + 2] ?? 0) << 16 | (e[i + a * 4 + 3] ?? 0) << 24) >>> 0;
			p[s] = Kt(c, n.redMask, _.r), p[s + 1] = Kt(c, n.greenMask, _.g), p[s + 2] = Kt(c, n.blueMask, _.b), g && (g[m(t) * r + a] = Kt(c, n.alphaMask, _.a));
		}
	}
	let v = g?.every((e) => e === 0) ?? !0;
	return {
		width: r,
		height: i,
		data: p,
		...g && !v ? { alpha: g } : {},
		...qt(n)
	};
}
function Ht(e, t) {
	if (e.length < t + 4) return;
	let n = new DataView(e.buffer, e.byteOffset, e.byteLength), r = n.getUint32(t, !0), i = r === jt;
	if (!i && r < Mt || e.length < t + r) return;
	let a = i ? n.getInt16(t + 4, !0) : n.getInt32(t + 4, !0), o = i ? n.getInt16(t + 6, !0) : n.getInt32(t + 8, !0), s = i ? n.getUint16(t + 6, !0) : n.getUint16(t + 12, !0), c = i ? n.getUint16(t + 8, !0) : n.getUint16(t + 14, !0), l = i ? Pt : n.getUint32(t + 16, !0);
	if (s !== 1 || ![
		1,
		2,
		4,
		8,
		16,
		24,
		32
	].includes(c) || l > 6 || a <= 0 || o === 0) return;
	let u = i ? 0 : n.getUint32(t + 32, !0), d = r >= 52, f = !d && (l === Lt || l === Rt) ? l === Rt ? 16 : 12 : 0, p = d ? t + 40 : t + r, m = l === Lt || l === Rt || d, h = (t) => m && e.length >= p + (t + 1) * 4 ? n.getUint32(p + t * 4, !0) : 0, g = c === 16 ? [
		31744,
		992,
		31
	] : [
		16711680,
		65280,
		255
	], _ = h(0) || g[0], v = h(1) || g[1], y = h(2) || g[2], b = r >= 56 && e.length >= p + 16 ? n.getUint32(p + 12, !0) : 0, x = i ? 3 : 4;
	return {
		headerBytes: r,
		maskBytes: f,
		paletteBytes: (c <= 8 ? u || 1 << c : 0) * x,
		paletteEntryBytes: x,
		width: a,
		height: Math.abs(o),
		topDown: o < 0,
		bitCount: c,
		compression: l,
		redMask: _,
		greenMask: v,
		blueMask: y,
		alphaMask: b,
		pxPerMeterX: i ? 0 : n.getInt32(t + 24, !0),
		pxPerMeterY: i ? 0 : n.getInt32(t + 28, !0)
	};
}
function Ut(e, t, n) {
	let r = n.paletteBytes / n.paletteEntryBytes, i = new Uint8Array(r * 3);
	for (let a = 0; a < r; a++) {
		let r = t + a * n.paletteEntryBytes;
		i[a * 3] = e[r + 2] ?? 0, i[a * 3 + 1] = e[r + 1] ?? 0, i[a * 3 + 2] = e[r] ?? 0;
	}
	return i;
}
function Wt(e, t, n, r) {
	if (r === 8) return e[t + n] ?? 0;
	let i = 8 / r;
	return (e[t + (n / i | 0)] ?? 0) >> 8 - r * (n % i + 1) & (1 << r) - 1;
}
function Gt(e) {
	if (e === 0) return 0;
	let t = 0;
	for (; !(e >>> t & 1);) t++;
	return t;
}
function Kt(e, t, n) {
	if (t === 0) return 0;
	let r = (t >>> n).toString(2).length, i = (e & t) >>> n, a = (1 << r) - 1;
	return a === 0 ? 0 : Math.round(i * 255 / a);
}
function qt(e) {
	return e.pxPerMeterX <= 0 || e.pxPerMeterY <= 0 ? {} : {
		dpiX: e.pxPerMeterX * .0254,
		dpiY: e.pxPerMeterY * .0254
	};
}
function Jt(e, t, n, r) {
	let i = new Uint8Array(t * n), a = 0, o = 0, s = 0, c = (e) => {
		a < t && o < n && (i[o * t + a] = e), a++;
	};
	for (; s + 1 < e.length && o < n;) {
		let t = e[s], n = e[s + 1];
		if (s += 2, t > 0) {
			for (let e = 0; e < t; e++) c(r ? e % 2 == 0 ? n >> 4 : n & 15 : n);
			continue;
		}
		if (n === 0) {
			a = 0, o++;
			continue;
		}
		if (n === 1) break;
		if (n === 2) {
			a += e[s] ?? 0, o += e[s + 1] ?? 0, s += 2;
			continue;
		}
		let i = r ? (n + 1) / 2 | 0 : n;
		for (let t = 0; t < n; t++) {
			let n = e[s + (r ? t / 2 | 0 : t)] ?? 0;
			c(r ? t % 2 == 0 ? n >> 4 : n & 15 : n);
		}
		s += i + i % 2;
	}
	return i;
}
// src/ream/core/png-encode.ts
var Yt = {
	gray: 0,
	rgb: 2,
	"gray-alpha": 4,
	rgba: 6
}, Xt = {
	gray: 1,
	rgb: 3,
	"gray-alpha": 2,
	rgba: 4
}, Zt = Uint8Array.from([
	137,
	80,
	78,
	71,
	13,
	10,
	26,
	10
]);
function Qt(e, t, n, r) {
	let a = e * Xt[n], o = new Uint8Array(t * (a + 1));
	for (let e = 0; e < t; e++) {
		let t = e * (a + 1);
		o[t] = 0, o.set(r.subarray(e * a, e * a + a), t + 1);
	}
	let s = i(o), c = /* @__PURE__ */ new Uint8Array(13);
	return en(c, 0, e), en(c, 4, t), c[8] = 8, c[9] = Yt[n], c[10] = 0, c[11] = 0, c[12] = 0, tn([
		Zt,
		$t("IHDR", c),
		$t("IDAT", s),
		$t("IEND", /* @__PURE__ */ new Uint8Array())
	]);
}
function $t(e, t) {
	let n = Uint8Array.from([
		e.charCodeAt(0),
		e.charCodeAt(1),
		e.charCodeAt(2),
		e.charCodeAt(3)
	]), r = new Uint8Array(12 + t.length);
	en(r, 0, t.length), r.set(n, 4), r.set(t, 8);
	let i = new Uint8Array(4 + t.length);
	return i.set(n, 0), i.set(t, 4), en(r, 8 + t.length, rn(i)), r;
}
function en(e, t, n) {
	e[t] = n >>> 24 & 255, e[t + 1] = n >>> 16 & 255, e[t + 2] = n >>> 8 & 255, e[t + 3] = n & 255;
}
function tn(e) {
	let t = 0;
	for (let n of e) t += n.length;
	let n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
var nn;
function rn(e) {
	if (!nn) {
		nn = /* @__PURE__ */ new Uint32Array(256);
		for (let e = 0; e < 256; e++) {
			let t = e;
			for (let e = 0; e < 8; e++) t = t & 1 ? 3988292384 ^ t >>> 1 : t >>> 1;
			nn[e] = t >>> 0;
		}
	}
	let t = 4294967295;
	for (let n of e) t = nn[(t ^ n) & 255] ^ t >>> 8;
	return (t ^ 4294967295) >>> 0;
}
// src/ream/core/tiff.ts
var an = 4e7, P = {
	width: 256,
	height: 257,
	bitsPerSample: 258,
	compression: 259,
	photometric: 262,
	fillOrder: 266,
	stripOffsets: 273,
	samplesPerPixel: 277,
	rowsPerStrip: 278,
	stripByteCounts: 279,
	planarConfig: 284,
	predictor: 317,
	colorMap: 320,
	tileWidth: 322,
	tileLength: 323,
	tileOffsets: 324,
	tileByteCounts: 325,
	extraSamples: 338,
	sampleFormat: 339
};
function on(e) {
	if (e.length < 8) return !1;
	let t = e[0] === 73 && e[1] === 73, n = e[0] === 77 && e[1] === 77;
	return !t && !n ? !1 : (t ? e[2] | e[3] << 8 : e[2] << 8 | e[3]) == 42;
}
function sn(e) {
	if (!on(e)) throw Error("TIFF: not a TIFF file");
	let t = e[0] === 73, n = new ln(e, t), r = n.readIfd(n.u32(4)), i = un(r, P.width, 0), a = un(r, P.height, 0);
	if (i <= 0 || a <= 0) throw Error("TIFF: no image dimensions");
	if (i * a > an) throw Error("TIFF: image too large to decode");
	let o = un(r, P.samplesPerPixel, 1), s = dn(r, P.bitsPerSample, [1]), c = s[0] ?? 1;
	if (s.some((e) => e !== c)) throw Error("TIFF: mixed sample depths");
	if (![
		1,
		2,
		4,
		8,
		16
	].includes(c)) throw Error(`TIFF: ${String(c)}-bit samples`);
	if (un(r, P.planarConfig, 1) !== 1) throw Error("TIFF: planar separation");
	if (dn(r, P.sampleFormat, [1]).some((e) => e !== 1 && e !== 2)) throw Error("TIFF: non-integer samples");
	let l = un(r, P.photometric, o >= 3 ? 2 : 1), u = un(r, P.compression, 1), d = un(r, P.predictor, 1);
	if (d !== 1 && d !== 2) throw Error("TIFF: floating-point predictor");
	let f = fn(r, i, a), p = Math.ceil(f.blockWidth * o * c / 8), m = new Uint8Array(i * a * o * (c === 16 ? 2 : 1)), h = i * o * (c === 16 ? 2 : 1), g = p * f.blockHeight;
	for (let n of f.blocks) {
		let r = n.byteCount > 0 ? n.byteCount : g, s = hn(pn(e.subarray(n.offset, n.offset + r), u, g), d, p, o, c, t);
		for (let e = 0; e < f.blockHeight; e++) {
			let t = n.y + e;
			if (t >= a) break;
			let r = e * p;
			if (r >= s.length) break;
			let l = gn(s.subarray(r, r + p), c, f.blockWidth * o), u = Math.min(l.length, (i - n.x) * o * (c === 16 ? 2 : 1));
			m.set(l.subarray(0, u), t * h + n.x * o * (c === 16 ? 2 : 1));
		}
	}
	return vn(c === 16 ? _n(m, t) : m, {
		width: i,
		height: a,
		samples: o,
		bits: c,
		photometric: l,
		palette: dn(r, P.colorMap, []),
		extra: dn(r, P.extraSamples, [])
	});
}
var cn = /* @__PURE__ */ new Map([
	[1, 1],
	[2, 1],
	[3, 2],
	[4, 4],
	[5, 8],
	[6, 1],
	[7, 1],
	[8, 2],
	[9, 4],
	[10, 8],
	[11, 4],
	[12, 8]
]), ln = class {
	b;
	le;
	constructor(e, t) {
		this.b = e, this.le = t;
	}
	u16(e) {
		if (e + 2 > this.b.length) throw Error("TIFF: truncated");
		return this.le ? this.b[e] | this.b[e + 1] << 8 : this.b[e] << 8 | this.b[e + 1];
	}
	u32(e) {
		if (e + 4 > this.b.length) throw Error("TIFF: truncated");
		return this.le ? (this.b[e] | this.b[e + 1] << 8 | this.b[e + 2] << 16) + this.b[e + 3] * 16777216 : (this.b[e + 3] | this.b[e + 2] << 8 | this.b[e + 1] << 16) + this.b[e] * 16777216;
	}
	readIfd(e) {
		let t = this.u16(e), n = /* @__PURE__ */ new Map();
		for (let r = 0; r < t; r++) {
			let t = e + 2 + r * 12, i = this.u16(t), a = this.u16(t + 2), o = this.u32(t + 4), s = cn.get(a) ?? 0;
			if (s === 0 || o > 1e6) continue;
			let c = s * o <= 4 ? t + 8 : this.u32(t + 8);
			n.set(i, {
				type: a,
				count: o,
				values: this.readValues(a, o, c)
			});
		}
		return n;
	}
	readValues(e, t, n) {
		let r = cn.get(e) ?? 1, i = [];
		for (let a = 0; a < t; a++) {
			let t = n + a * r;
			if (t + r > this.b.length) break;
			switch (e) {
				case 1:
				case 2:
				case 6:
				case 7:
					i.push(this.b[t]);
					break;
				case 3:
					i.push(this.u16(t));
					break;
				case 8: {
					let e = this.u16(t);
					i.push(e > 32767 ? e - 65536 : e);
					break;
				}
				case 4:
					i.push(this.u32(t));
					break;
				case 9: {
					let e = this.u32(t);
					i.push(e > 2147483647 ? e - 4294967296 : e);
					break;
				}
				case 5:
				case 10: {
					let e = this.u32(t + 4);
					i.push(e === 0 ? 0 : this.u32(t) / e);
					break;
				}
				default: i.push(0);
			}
		}
		return i;
	}
};
function un(e, t, n) {
	return e.get(t)?.values[0] ?? n;
}
function dn(e, t, n) {
	let r = e.get(t);
	return r && r.values.length > 0 ? r.values : n;
}
function fn(e, t, n) {
	let r = un(e, P.tileWidth, 0), i = un(e, P.tileLength, 0);
	if (r > 0 && i > 0) {
		let n = dn(e, P.tileOffsets, []), a = dn(e, P.tileByteCounts, []), o = Math.ceil(t / r);
		return {
			blocks: n.map((e, t) => ({
				offset: e,
				byteCount: a[t] ?? 0,
				x: t % o * r,
				y: Math.floor(t / o) * i
			})),
			blockWidth: r,
			blockHeight: i
		};
	}
	let a = un(e, P.rowsPerStrip, n) || n, o = dn(e, P.stripOffsets, []), s = dn(e, P.stripByteCounts, []);
	if (o.length === 0) throw Error("TIFF: no image data");
	return {
		blocks: o.map((e, t) => ({
			offset: e,
			byteCount: s[t] ?? 0,
			x: 0,
			y: t * a
		})),
		blockWidth: t,
		blockHeight: a
	};
}
function pn(t, n, i) {
	switch (n) {
		case 1: return t;
		case 5: return e(t, { limit: i });
		case 8:
		case 32946: try {
			return r(t);
		} catch {
			throw Error("TIFF: corrupt Deflate strip");
		}
		case 32773: return mn(t, i);
		default: throw Error(`TIFF: compression ${String(n)}`);
	}
}
function mn(e, t) {
	let n = new Uint8Array(t), r = 0;
	for (let i = 0; i < e.length && r < t;) {
		let a = e[i++];
		if (a !== 128) {
			if (a < 128) {
				let o = Math.min(a + 1, e.length - i, t - r);
				n.set(e.subarray(i, i + o), r), i += a + 1, r += o;
			} else {
				let o = e[i++] ?? 0, s = Math.min(257 - a, t - r);
				n.fill(o, r, r + s), r += s;
			}
		}
	}
	return n.subarray(0, r);
}
function hn(e, t, n, r, i, a) {
	if (t !== 2 || n <= 0 || i !== 8 && i !== 16) return e;
	let o = e.slice(), s = Math.floor(o.length / n);
	if (i === 8) {
		for (let e = 0; e < s; e++) {
			let t = e * n;
			for (let e = r; e < n; e++) o[t + e] = o[t + e] + o[t + e - r] & 255;
		}
		return o;
	}
	let c = r * 2, l = +!!a, u = +!a;
	for (let e = 0; e < s; e++) {
		let t = e * n;
		for (let e = c; e + 1 < n; e += 2) {
			let n = o[t + e - c + l] << 8 | o[t + e - c + u], r = (o[t + e + l] << 8 | o[t + e + u]) + n & 65535;
			o[t + e + l] = r >> 8, o[t + e + u] = r & 255;
		}
	}
	return o;
}
function gn(e, t, n) {
	if (t >= 8) return e;
	let r = new Uint8Array(n), i = (1 << t) - 1;
	for (let a = 0; a < n; a++) {
		let n = a * t, o = e[n >> 3] ?? 0, s = 8 - t - (n & 7);
		r[a] = Math.round((o >> s & i) * 255 / i);
	}
	return r;
}
function _n(e, t) {
	let n = new Uint8Array(e.length >> 1), r = +!!t;
	for (let t = 0; t < n.length; t++) n[t] = e[t * 2 + r];
	return n;
}
function vn(e, t) {
	let n = t.width * t.height, { photometric: r, samples: i } = t;
	if (r === 3) {
		let r = new Uint8Array(n * 3), a = t.palette.length / 3;
		for (let o = 0; o < n; o++) {
			let n = e[o * i] ?? 0, s = t.bits < 8 ? Math.round(n * ((1 << t.bits) - 1) / 255) : n;
			r[o * 3] = (t.palette[s] ?? 0) >> 8, r[o * 3 + 1] = (t.palette[a + s] ?? 0) >> 8, r[o * 3 + 2] = (t.palette[a * 2 + s] ?? 0) >> 8;
		}
		return {
			width: t.width,
			height: t.height,
			channels: 3,
			data: r
		};
	}
	let a = r === 5 ? 4 : r === 2 ? 3 : 1;
	if (i < a) throw Error("TIFF: too few samples for its colour");
	let o = t.extra.length > 0 && i > a ? a : -1, s = i === a ? e.subarray(0, n * a) : new Uint8Array(n * a), c = o >= 0 ? new Uint8Array(n) : void 0;
	if (i !== a) for (let t = 0; t < n; t++) {
		for (let n = 0; n < a; n++) s[t * a + n] = e[t * i + n] ?? 0;
		c && (c[t] = e[t * i + o] ?? 255);
	}
	if (r === 0) for (let e = 0; e < s.length; e++) s[e] = 255 - s[e];
	return {
		width: t.width,
		height: t.height,
		channels: a === 4 ? 4 : a === 3 ? 3 : 1,
		data: s,
		...c ? { alpha: c } : {}
	};
}
// src/ream/core/images.ts
function yn(e) {
	return e.length >= 3 && e[0] === 255 && e[1] === 216 && e[2] === 255 ? "jpeg" : e.length >= 8 && e[0] === 137 && e[1] === 80 && e[2] === 78 && e[3] === 71 && e[4] === 13 && e[5] === 10 && e[6] === 26 && e[7] === 10 ? "png" : e.length >= 12 && e[0] === 0 && e[1] === 0 && e[2] === 0 && e[3] === 12 && e[4] === 106 && e[5] === 80 && e[6] === 32 && e[7] === 32 && e[8] === 13 && e[9] === 10 && e[10] === 135 && e[11] === 10 || e.length >= 4 && e[0] === 255 && e[1] === 79 && e[2] === 255 && e[3] === 81 ? "jpeg2000" : e.length >= 6 && e[0] === 71 && e[1] === 73 && e[2] === 70 && e[3] === 56 && (e[4] === 55 || e[4] === 57) && e[5] === 97 ? "gif" : on(e) ? "tiff" : zt(e) ? "bmp" : null;
}
function bn(e, t) {
	let n;
	try {
		n = Sn(e);
	} catch {
		return;
	}
	if (n.filter !== "FlateDecode" || n.bitsPerComponent !== 8) return;
	let i = [
		0,
		2,
		4
	].map((e) => Number.parseInt(t.slice(e, e + 2), 16));
	if (i.some((e) => !Number.isFinite(e))) return;
	let a = n.colorSpace === "DeviceGray" && !n.palette, o = xn(r(n.data), n.palette), s = n.smaskData ? r(n.smaskData) : void 0, { widthPx: c, heightPx: l } = n, u = a ? 1 : 3;
	if (o.length < c * l * u) return;
	let d = new Uint8Array(c * l * 4);
	for (let e = 0; e < c * l; e++) {
		let t = a ? o[e] : o[e * 3], n = a ? o[e] : o[e * 3 + 1], r = a ? o[e] : o[e * 3 + 2];
		d[e * 4] = t, d[e * 4 + 1] = n, d[e * 4 + 2] = r, d[e * 4 + 3] = t === i[0] && n === i[1] && r === i[2] ? 0 : s?.[e] ?? 255;
	}
	return Qt(c, l, "rgba", d);
}
function xn(e, t) {
	if (!t) return e;
	let n = new Uint8Array(e.length * 3);
	for (let r = 0; r < e.length; r++) n.set(t.subarray(e[r] * 3, e[r] * 3 + 3), r * 3);
	return n;
}
function Sn(e, t = {}) {
	let n = yn(e);
	if (n === "jpeg") return On(e);
	if (n === "png") return Rn(e, t);
	if (n === "jpeg2000") return Cn(e);
	if (n === "gif") return jn(e, t);
	if (n === "tiff") return Mn(e, t);
	if (n === "bmp") return Nn(e, t);
	throw Error("Unsupported image format");
}
function Cn(e) {
	let { width: t, height: n } = En(e);
	return {
		format: "jpeg2000",
		mimeType: "image/jp2",
		widthPx: t,
		heightPx: n,
		filter: "JPXDecode",
		data: e
	};
}
function wn(e, t) {
	return e[t] * 16777216 + (e[t + 1] << 16) + (e[t + 2] << 8) + e[t + 3];
}
var Tn = (e, t) => String.fromCharCode(e[t], e[t + 1], e[t + 2], e[t + 3]);
function En(e) {
	if (e[0] === 255 && e[1] === 79) return Dn(e, 2);
	let t = 0;
	for (; t + 8 <= e.length;) {
		let n = wn(e, t), r = Tn(e, t + 4), i = t + 8;
		n === 1 && (n = wn(e, t + 12), i = t + 16);
		let a = n === 0 ? e.length : t + n;
		if (r === "jp2h") {
			let t = i;
			for (; t + 8 <= a;) {
				let n = wn(e, t);
				if (Tn(e, t + 4) === "ihdr") return {
					height: wn(e, t + 8),
					width: wn(e, t + 12)
				};
				if (n === 0) break;
				t += n;
			}
		}
		if (n === 0) break;
		t = a;
	}
	for (let t = 0; t + 22 < e.length; t++) if (e[t] === 255 && e[t + 1] === 81) return Dn(e, t);
	throw Error("JPEG 2000: no ihdr/SIZ found");
}
function Dn(e, t) {
	let n = wn(e, t + 6), r = wn(e, t + 10), i = wn(e, t + 14), a = wn(e, t + 18), o = n - i, s = r - a;
	if (o <= 0 || s <= 0) throw Error("JPEG 2000: invalid SIZ dimensions");
	return {
		width: o,
		height: s
	};
}
function On(e) {
	let t = An(e), n = kn(e);
	return {
		format: "jpeg",
		mimeType: "image/jpeg",
		widthPx: t.width,
		heightPx: t.height,
		colorSpace: t.numComponents === 1 ? "DeviceGray" : "DeviceRGB",
		bitsPerComponent: t.precision,
		filter: "DCTDecode",
		data: e,
		...n ?? {}
	};
}
function kn(e) {
	if (e.length < 20 || e[2] !== 255 || e[3] !== 224 || e[6] !== 74 || e[7] !== 70 || e[8] !== 73 || e[9] !== 70) return;
	let t = e[13], n = e[14] << 8 | e[15], r = e[16] << 8 | e[17];
	if (!(n <= 0 || r <= 0)) {
		if (t === 1) return {
			dpiX: n,
			dpiY: r
		};
		if (t === 2) return {
			dpiX: n * 2.54,
			dpiY: r * 2.54
		};
	}
}
function An(e) {
	if (e.length < 4 || e[0] !== 255 || e[1] !== 216) throw Error("Not a JPEG (missing SOI)");
	let t = 2;
	for (; t + 9 < e.length;) {
		if (e[t] !== 255) {
			t++;
			continue;
		}
		let n = e[t + 1];
		for (; n === 255;) t++, n = e[t + 1];
		if (n === 1 || n >= 208 && n <= 217) {
			t += 2;
			continue;
		}
		if (n >= 192 && n <= 207 && n !== 196 && n !== 200 && n !== 204) return {
			precision: e[t + 4],
			height: e[t + 5] << 8 | e[t + 6],
			width: e[t + 7] << 8 | e[t + 8],
			numComponents: e[t + 9]
		};
		let r = e[t + 2] << 8 | e[t + 3];
		t += 2 + r;
	}
	throw Error("JPEG SOFn marker not found");
}
function jn(e, t = {}) {
	let n = Fn(e), r = new Uint8Array(n.width * n.height * 3), a = n.transparentIndex === void 0 ? void 0 : new Uint8Array(n.width * n.height);
	for (let e = 0; e < n.indices.length; e++) {
		let t = n.indices[e], i = t * 3;
		r[e * 3] = n.palette[i] ?? 0, r[e * 3 + 1] = n.palette[i + 1] ?? 0, r[e * 3 + 2] = n.palette[i + 2] ?? 0, a && (a[e] = t === n.transparentIndex ? 0 : 255);
	}
	if (a && t.flattenAlpha) for (let e = 0; e < a.length; e++) a[e] === 0 && (r[e * 3] = 255, r[e * 3 + 1] = 255, r[e * 3 + 2] = 255);
	return {
		format: "gif",
		mimeType: "image/gif",
		widthPx: n.width,
		heightPx: n.height,
		colorSpace: "DeviceRGB",
		bitsPerComponent: 8,
		filter: "FlateDecode",
		data: i(r),
		...a && !t.flattenAlpha ? { smaskData: i(a) } : {}
	};
}
function Mn(e, t = {}) {
	let n = sn(e), r = n.channels === 4 ? 3 : n.channels, a = n.channels === 4 ? Pn(n.data) : n.data.slice(), o = n.alpha;
	if (o && t.flattenAlpha) for (let e = 0; e < o.length; e++) {
		if (o[e] === 255) continue;
		let t = o[e] / 255;
		for (let n = 0; n < r; n++) {
			let i = e * r + n;
			a[i] = Math.round(a[i] * t + 255 * (1 - t));
		}
	}
	return {
		format: "tiff",
		mimeType: "image/tiff",
		widthPx: n.width,
		heightPx: n.height,
		colorSpace: r === 3 ? "DeviceRGB" : "DeviceGray",
		bitsPerComponent: 8,
		filter: "FlateDecode",
		data: i(a),
		...o && !t.flattenAlpha ? { smaskData: i(o.slice()) } : {}
	};
}
function Nn(e, t = {}) {
	let n = Vt(e), r = n.data.slice(), a = n.alpha;
	if (a && t.flattenAlpha) for (let e = 0; e < a.length; e++) {
		if (a[e] === 255) continue;
		let t = a[e] / 255;
		for (let n = 0; n < 3; n++) {
			let i = e * 3 + n;
			r[i] = Math.round(r[i] * t + 255 * (1 - t));
		}
	}
	return {
		format: "bmp",
		mimeType: "image/bmp",
		widthPx: n.width,
		heightPx: n.height,
		colorSpace: "DeviceRGB",
		bitsPerComponent: 8,
		filter: "FlateDecode",
		data: i(r),
		...a && !t.flattenAlpha ? { smaskData: i(a.slice()) } : {},
		...n.dpiX !== void 0 && n.dpiY !== void 0 ? {
			dpiX: n.dpiX,
			dpiY: n.dpiY
		} : {}
	};
}
function Pn(e) {
	let t = new Uint8Array(e.length / 4 * 3);
	for (let n = 0; n * 4 + 3 < e.length; n++) {
		let r = 255 - e[n * 4 + 3];
		t[n * 3] = (255 - e[n * 4]) * r / 255, t[n * 3 + 1] = (255 - e[n * 4 + 1]) * r / 255, t[n * 3 + 2] = (255 - e[n * 4 + 2]) * r / 255;
	}
	return t;
}
function Fn(e) {
	let t = (t) => (e[t] ?? 0) | (e[t + 1] ?? 0) << 8, n = t(6), r = t(8), i = e[10] ?? 0, a = 13, o = /* @__PURE__ */ new Uint8Array();
	if (i & 128) {
		let t = 3 * (1 << (i & 7) + 1);
		o = e.subarray(a, a + t), a += t;
	}
	let s;
	for (; a < e.length;) {
		let i = e[a];
		if (i === 33) {
			let t = e[a + 1];
			for (a += 2, t === 249 && e[a + 1] & 1 && (s = e[a + 4]); a < e.length && e[a] !== 0;) a += e[a] + 1;
			a++;
			continue;
		}
		if (i !== 44) break;
		let c = t(a + 5) || n, l = t(a + 7) || r, u = e[a + 9];
		a += 10;
		let d = o;
		if (u & 128) {
			let t = 3 * (1 << (u & 7) + 1);
			d = e.subarray(a, a + t), a += t;
		}
		let f = e[a];
		a++;
		let p = [];
		for (; a < e.length && e[a] !== 0;) {
			let t = e[a];
			p.push(e.subarray(a + 1, a + 1 + t)), a += t + 1;
		}
		let m = In(Xn(p), f, c * l);
		return {
			width: c,
			height: l,
			indices: u & 64 ? Ln(m, c, l) : m,
			palette: d,
			...s === void 0 ? {} : { transparentIndex: s }
		};
	}
	throw Error("GIF holds no image");
}
function In(e, t, n) {
	let r = 1 << t, i = r + 1, a = new Uint8Array(n), o = 0, s = /* @__PURE__ */ new Int32Array(4096), c = /* @__PURE__ */ new Uint8Array(4096), l = /* @__PURE__ */ new Int32Array(4096), u = () => {
		s = /* @__PURE__ */ new Int32Array(4096), c = /* @__PURE__ */ new Uint8Array(4096), l = /* @__PURE__ */ new Int32Array(4096);
		for (let e = 0; e < r; e++) s[e] = -1, c[e] = e, l[e] = 1;
	};
	u();
	let d = i + 1, f = t + 1, p = -1, m = 0, h = 0, g = /* @__PURE__ */ new Uint8Array(4096);
	for (let n = 0; n < e.length || h >= f;) {
		for (; h < f && n < e.length;) m |= (e[n] & 255) << h, h += 8, n++;
		if (h < f) break;
		let _ = m & (1 << f) - 1;
		if (m >>>= f, h -= f, _ === r) {
			u(), d = i + 1, f = t + 1, p = -1;
			continue;
		}
		if (_ === i) break;
		let v = _;
		if (_ >= d) {
			if (p < 0) break;
			v = p;
		}
		let y = 0;
		for (; v >= 0 && y < 4096;) g[y] = c[v], y++, v = s[v];
		_ >= d && (g[y++] = g[y - 2] ?? 0);
		for (let e = y - 1; e >= 0 && o < a.length; e--) a[o++] = g[e];
		if (p >= 0 && d < 4096 && (s[d] = p, c[d] = g[y - 1], l[d] = (l[p] ?? 1) + 1, d++, d === 1 << f && f < 12 && f++), p = _ < d ? _ : p, o >= a.length) break;
	}
	return a;
}
function Ln(e, t, n) {
	let r = new Uint8Array(e.length), i = [
		[0, 8],
		[4, 8],
		[2, 4],
		[1, 2]
	], a = 0;
	for (let [o, s] of i) for (let i = o; i < n; i += s) r.set(e.subarray(a * t, (a + 1) * t), i * t), a++;
	return r;
}
function Rn(e, t = {}) {
	let n = zn(e);
	t.flattenAlpha && n.smaskRaw && (n = Wn(n));
	let r = t.keepPalette && n.palette && n.indices ? {
		palette: n.palette,
		indices: n.indices
	} : void 0;
	return {
		format: "png",
		mimeType: "image/png",
		widthPx: n.width,
		heightPx: n.height,
		colorSpace: n.colorSpace,
		bitsPerComponent: n.bitsPerComponent,
		filter: "FlateDecode",
		data: i(r ? r.indices : n.raw),
		...r ? { palette: r.palette } : {},
		...n.smaskRaw ? { smaskData: i(n.smaskRaw) } : {},
		...n.dpiX !== void 0 && n.dpiY !== void 0 ? {
			dpiX: n.dpiX,
			dpiY: n.dpiY
		} : {}
	};
}
function zn(e) {
	let t = 0, n = 0, i = 0, a = 0, o = 0, s, c, l = {}, u = [], d = 8;
	for (; d + 12 <= e.length;) {
		let r = Jn(e, d), f = Yn(e, d + 4), p = d + 8;
		if (f === "IHDR") t = Jn(e, p), n = Jn(e, p + 4), i = e[p + 8], a = e[p + 9], o = e[p + 12];
		else if (f === "PLTE") s = e.subarray(p, p + r);
		else if (f === "tRNS") c = e.subarray(p, p + r);
		else if (f === "pHYs") {
			let t = Jn(e, p), n = Jn(e, p + 4);
			e[p + 8] === 1 && t > 0 && n > 0 && (l = {
				dpiX: t * .0254,
				dpiY: n * .0254
			});
		} else if (f === "IDAT") u.push(e.subarray(p, p + r));
		else if (f === "IEND") break;
		d = p + r + 4;
	}
	if (t === 0 || n === 0) throw Error("PNG: missing IHDR");
	if (u.length === 0) throw Error("PNG: no IDAT");
	if (![
		1,
		2,
		4,
		8,
		16
	].includes(i)) throw Error(`PNG: bit depth ${i} not supported`);
	let f = Kn(a);
	if (f === 0) throw Error(`PNG color type ${a} not supported`);
	let p = Bn(r(Xn(u)), t, n, f, i, o === 1, a !== 3);
	return {
		...Gn(t, n, a, p, s, c),
		...l
	};
}
function Bn(e, t, n, r, i, a, o) {
	let s = new Uint8Array(t * n * r), c = a ? Vn : [{
		xStart: 0,
		yStart: 0,
		xStep: 1,
		yStep: 1
	}], l = (1 << Math.min(i, 8)) - 1, u = Math.max(1, Math.ceil(r * i / 8)), d = 0;
	for (let a of c) {
		let c = Math.ceil((t - a.xStart) / a.xStep), f = Math.ceil((n - a.yStart) / a.yStep);
		if (c <= 0 || f <= 0) continue;
		let p = Math.ceil(c * r * i / 8), m = null;
		for (let n = 0; n < f; n++) {
			if (d + 1 + p > e.length) throw Error("PNG: truncated image data");
			let f = e[d], h = Hn(e, d + 1, p, u, f, m);
			d += 1 + p;
			let g = a.yStart + n * a.yStep;
			for (let e = 0; e < c; e++) {
				let n = a.xStart + e * a.xStep, c = (g * t + n) * r;
				for (let t = 0; t < r; t++) {
					let n = Un(h, e * r + t, i);
					s[c + t] = o && i < 8 ? Math.round(n * 255 / l) : n;
				}
			}
			m = h;
		}
	}
	return s;
}
var Vn = [
	{
		xStart: 0,
		yStart: 0,
		xStep: 8,
		yStep: 8
	},
	{
		xStart: 4,
		yStart: 0,
		xStep: 8,
		yStep: 8
	},
	{
		xStart: 0,
		yStart: 4,
		xStep: 4,
		yStep: 8
	},
	{
		xStart: 2,
		yStart: 0,
		xStep: 4,
		yStep: 4
	},
	{
		xStart: 0,
		yStart: 2,
		xStep: 2,
		yStep: 4
	},
	{
		xStart: 1,
		yStart: 0,
		xStep: 2,
		yStep: 2
	},
	{
		xStart: 0,
		yStart: 1,
		xStep: 1,
		yStep: 2
	}
];
function Hn(e, t, n, r, i, a) {
	let o = new Uint8Array(n);
	for (let s = 0; s < n; s++) {
		let n = e[t + s], c = s < r ? 0 : o[s - r], l = a ? a[s] : 0, u = !a || s < r ? 0 : a[s - r], d;
		switch (i) {
			case 0:
				d = n;
				break;
			case 1:
				d = n + c;
				break;
			case 2:
				d = n + l;
				break;
			case 3:
				d = n + Math.floor((c + l) / 2);
				break;
			case 4:
				d = n + qn(c, l, u);
				break;
			default: throw Error(`PNG: unknown filter type ${i}`);
		}
		o[s] = d & 255;
	}
	return o;
}
function Un(e, t, n) {
	if (n === 8) return e[t];
	if (n === 16) return e[t * 2];
	let r = 8 / n;
	return (e[Math.floor(t / r)] ?? 0) >> 8 - n * (t % r + 1) & (1 << n) - 1;
}
function Wn(e) {
	let t = e.smaskRaw;
	if (!t) return e;
	let n = e.colorSpace === "DeviceRGB" ? 3 : 1, r = e.width * e.height, i = new Uint8Array(r * n);
	for (let a = 0; a < r; a++) {
		let r = t[a] / 255;
		for (let t = 0; t < n; t++) {
			let o = e.raw[a * n + t];
			i[a * n + t] = Math.round(o * r + 255 * (1 - r));
		}
	}
	return {
		width: e.width,
		height: e.height,
		raw: i,
		colorSpace: e.colorSpace,
		bitsPerComponent: e.bitsPerComponent
	};
}
function Gn(e, t, n, r, i, a) {
	let o = e * t;
	if (n === 0) return {
		width: e,
		height: t,
		raw: r,
		colorSpace: "DeviceGray",
		bitsPerComponent: 8
	};
	if (n === 3) {
		if (!i || i.length < 3) throw Error("PNG: palette image without PLTE");
		let n = Math.min(256, Math.floor(i.length / 3)), s = new Uint8Array(o * 3), c = new Uint8Array(o), l = a && a.length > 0 ? new Uint8Array(o) : void 0;
		for (let e = 0; e < o; e++) {
			let t = r[e];
			c[e] = t < n ? t : 0;
			let o = c[e] * 3;
			s[e * 3] = i[o], s[e * 3 + 1] = i[o + 1], s[e * 3 + 2] = i[o + 2], l && (l[e] = a[t] ?? 255);
		}
		return {
			width: e,
			height: t,
			raw: s,
			colorSpace: "DeviceRGB",
			bitsPerComponent: 8,
			palette: i.subarray(0, n * 3),
			indices: c,
			...l ? { smaskRaw: l } : {}
		};
	}
	if (n === 2) return {
		width: e,
		height: t,
		raw: r,
		colorSpace: "DeviceRGB",
		bitsPerComponent: 8
	};
	if (n === 4) {
		let n = new Uint8Array(o), i = new Uint8Array(o);
		for (let e = 0; e < o; e++) n[e] = r[e * 2], i[e] = r[e * 2 + 1];
		return {
			width: e,
			height: t,
			raw: n,
			colorSpace: "DeviceGray",
			bitsPerComponent: 8,
			smaskRaw: i
		};
	}
	if (n === 6) {
		let n = new Uint8Array(o * 3), i = new Uint8Array(o);
		for (let e = 0; e < o; e++) n[e * 3] = r[e * 4], n[e * 3 + 1] = r[e * 4 + 1], n[e * 3 + 2] = r[e * 4 + 2], i[e] = r[e * 4 + 3];
		return {
			width: e,
			height: t,
			raw: n,
			colorSpace: "DeviceRGB",
			bitsPerComponent: 8,
			smaskRaw: i
		};
	}
	throw Error(`PNG color type ${n} not supported`);
}
function Kn(e) {
	return e === 0 ? 1 : e === 2 ? 3 : e === 3 ? 1 : e === 4 ? 2 : e === 6 ? 4 : 0;
}
function qn(e, t, n) {
	let r = e + t - n, i = Math.abs(r - e), a = Math.abs(r - t), o = Math.abs(r - n);
	return i <= a && i <= o ? e : a <= o ? t : n;
}
function Jn(e, t) {
	return e[t] * 16777216 + (e[t + 1] << 16 | e[t + 2] << 8 | e[t + 3]);
}
function Yn(e, t) {
	return String.fromCharCode(e[t], e[t + 1], e[t + 2], e[t + 3]);
}
function Xn(e) {
	let t = 0;
	for (let n of e) t += n.length;
	let n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
// src/ream/core/opc/relationships.ts
var Zn = new TextDecoder("utf-8"), Qn = new t({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	parseAttributeValue: !1,
	trimValues: !1,
	removeNSPrefix: !0,
	isArray: (e) => e === "Relationship"
});
function $n(e) {
	let t = Zn.decode(e), n = Qn.parse(t).Relationships?.Relationship;
	return n ? n.map((e) => ({
		id: er(e, "Id"),
		type: er(e, "Type"),
		target: er(e, "Target"),
		targetMode: e["@_TargetMode"] === "External" ? "External" : "Internal"
	})) : [];
}
function er(e, t) {
	let n = e[`@_${t}`];
	if (n === void 0) throw Error(`Relationship missing required attribute: ${t}`);
	return n;
}
// src/ream/core/opc/relationship-types.ts
var tr = ["http://schemas.openxmlformats.org/officeDocument/2006/relationships/", "http://purl.oclc.org/ooxml/officeDocument/relationships/"];
function nr(e, t) {
	return tr.some((n) => e === n + t);
}
// src/ream/core/opc/package.ts
var rr = "_rels/.rels", ir = 1048576, ar = class e {
	parts;
	rootRelationships;
	constructor(e, t) {
		this.parts = e, this.rootRelationships = t;
	}
	relsCache = /* @__PURE__ */ new Map();
	folded;
	static open(t, n = {}) {
		if (t.length >= 4 && t[0] === 208 && t[1] === 207 && t[2] === 17 && t[3] === 224) throw Error("OLE compound file: a password-protected (encrypted) OOXML document or a legacy binary .doc/.xls — re-save as an unencrypted .docx/.xlsx");
		let r = n.maxArchiveBytes ?? 128 * ir, i = n.maxEntryBytes ?? 256 * ir, a = n.maxTotalBytes ?? 512 * ir, o = n.maxEntries ?? 65536;
		if (t.byteLength > r) throw Error(`OPC archive too large: ${t.byteLength} bytes (limit ${r}); refusing to unzip`);
		let s = 0, c = 0, l, u = lr(t, { filter: (e) => ++c > o ? (l ??= `more than ${o} entries`, !1) : e.originalSize === 4294967295 ? !0 : e.originalSize > i ? (l ??= `entry "${e.name}" declares ${e.originalSize} bytes (limit ${i})`, !1) : (s += e.originalSize, s > a ? (l ??= `total uncompressed size exceeds ${a} bytes`, !1) : !0) });
		if (l) throw Error(`OPC archive rejected (zip-bomb guard): ${l}`);
		let d = /* @__PURE__ */ new Map();
		for (let [e, t] of Object.entries(u)) d.set(or(e), t);
		let f = d.get(rr);
		if (!f) throw Error(`OPC package missing ${rr}`);
		return new e(d, $n(f));
	}
	getPart(e) {
		let t = or(e);
		return this.parts.get(t) ?? this.foldedParts().get(t.toLowerCase());
	}
	foldedParts() {
		if (!this.folded) {
			let e = /* @__PURE__ */ new Map();
			for (let [t, n] of this.parts) {
				let r = t.toLowerCase();
				e.has(r) || e.set(r, n);
			}
			this.folded = e;
		}
		return this.folded;
	}
	requirePart(e) {
		let t = this.getPart(e);
		if (!t) throw Error(`OPC part not found: ${e}`);
		return t;
	}
	listParts() {
		return [...this.parts.keys()];
	}
	getPartRelationships(e) {
		let t = or(e), n = this.relsCache.get(t);
		if (n) return n;
		let r = t.lastIndexOf("/"), i = r >= 0 ? t.substring(0, r) : "", a = r >= 0 ? t.substring(r + 1) : t, o = i.length > 0 ? `${i}/_rels/${a}.rels` : `_rels/${a}.rels`, s = this.getPart(o), c = s ? $n(s) : [];
		return this.relsCache.set(t, c), c;
	}
	resolveRelatedPart(e, t) {
		if (t.targetMode !== "Internal") return;
		let n = sr(`/${or(e)}`, t.target), r = this.getPart(n);
		if (r) return {
			path: n,
			data: r
		};
	}
	getMainDocumentPath() {
		let e = this.rootRelationships.filter((e) => nr(e.type, "officeDocument") && e.targetMode === "Internal");
		if (e.length === 0) throw Error("OPC package has no officeDocument relationship");
		if (e.length > 1) throw Error(`OPC package has multiple officeDocument relationships (${e.length})`);
		return sr("/", e[0].target);
	}
	getMainDocument() {
		let e = this.getMainDocumentPath();
		return {
			path: e,
			data: this.requirePart(e)
		};
	}
};
function or(e) {
	let t = e.includes("\\") ? e.replace(/\\/g, "/") : e;
	return t.startsWith("/") ? t.slice(1) : t;
}
function sr(e, t) {
	return t.startsWith("/") ? or(t) : or(cr(`${e.endsWith("/") ? e : e.substring(0, e.lastIndexOf("/") + 1)}${t}`));
}
function cr(e) {
	let t = e.split("/"), n = [];
	for (let e of t) e === "." || e === "" ? n.length === 0 && n.push("") : e === ".." ? n.length > 1 && n.pop() : n.push(e);
	return n.join("/");
}
function lr(e, t) {
	try {
		return n(e, t);
	} catch (e) {
		throw Error(`invalid zip data: ${e instanceof Error ? e.message : String(e)}`);
	}
}
// src/ream/core/opc/core-properties.ts
var ur = new TextDecoder("utf-8"), dr = new t({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	textNodeName: "#text",
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1
});
function fr(e) {
	let t = dr.parse(ur.decode(e)), n = t["cp:coreProperties"] ?? t.coreProperties;
	if (!n) return {};
	let r = {}, i = pr(n["dc:title"] ?? n.title);
	i && (r.title = i);
	let a = pr(n["dc:subject"] ?? n.subject);
	a && (r.subject = a);
	let o = pr(n["dc:creator"] ?? n.creator);
	o && (r.creator = o);
	let s = pr(n["cp:keywords"] ?? n.keywords);
	s && (r.keywords = s);
	let c = pr(n["dc:description"] ?? n.description);
	c && (r.description = c);
	let l = pr(n["cp:lastModifiedBy"] ?? n.lastModifiedBy);
	l && (r.lastModifiedBy = l);
	let u = mr(pr(n["dcterms:created"] ?? n.created));
	u && (r.created = u);
	let d = mr(pr(n["dcterms:modified"] ?? n.modified));
	return d && (r.modified = d), r;
}
function pr(e) {
	if (e != null) {
		if (typeof e == "string") return e.length > 0 ? e : void 0;
		if (typeof e == "number") return String(e);
		if (typeof e == "object") {
			let t = e["#text"];
			if (typeof t == "string" && t.length > 0) return t;
			if (typeof t == "number") return String(t);
		}
	}
}
function mr(e) {
	if (!e) return;
	let t = new Date(e);
	return Number.isFinite(t.getTime()) ? t : void 0;
}
// src/ream/core/bytes.ts
function hr(e) {
	let t = "";
	for (let n of e) t += String.fromCharCode(n);
	return btoa(t);
}
function gr(e, t) {
	let n = _r(e);
	if (n === void 0) return br(e, t);
	let r = t.toLowerCase(), i = r.endsWith("/");
	return n.some((e) => {
		let t = e.replace(/\\/g, "/").replace(/^\//u, "").toLowerCase();
		return i ? t.startsWith(r) : t === r;
	});
}
function _r(e) {
	if (e.length < 22) return;
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = Math.max(0, e.length - 22 - 65535), r = -1;
	for (let i = e.length - 22; i >= n; i--) if (t.getUint32(i, !0) === 101010256) {
		r = i;
		break;
	}
	if (r < 0) return;
	let i = t.getUint16(r + 10, !0), a = t.getUint32(r + 16, !0);
	if (i === 65535 || a === 4294967295) {
		let n = r - 20;
		if (n < 0 || t.getUint32(n, !0) !== 117853008) return;
		let o = Number(t.getBigUint64(n + 8, !0));
		if (o + 56 > e.length || t.getUint32(o, !0) !== 101075792) return;
		i = Number(t.getBigUint64(o + 32, !0)), a = Number(t.getBigUint64(o + 48, !0));
	}
	let o = [], s = a;
	for (let n = 0; n < i; n++) {
		if (s + 46 > e.length || t.getUint32(s, !0) !== 33639248) return;
		let n = t.getUint16(s + 28, !0);
		if (s + 46 + n > e.length) return;
		o.push(yr(e.subarray(s + 46, s + 46 + n))), s += 46 + n + t.getUint16(s + 30, !0) + t.getUint16(s + 32, !0);
	}
	return o;
}
var vr = new TextDecoder();
function yr(e) {
	return vr.decode(e);
}
function br(e, t) {
	return xr(e, t) ? !0 : t.includes("/") && xr(e, t.replace(/\//g, "\\"));
}
function xr(e, t) {
	let n = new TextEncoder().encode(t);
	outer: for (let t = 0; t + n.length <= e.length; t++) {
		for (let r = 0; r < n.length; r++) if (e[t + r] !== n[r]) continue outer;
		return !0;
	}
	return !1;
}
// src/ream/core/po-helpers.ts
var Sr = ":@", Cr = "#text";
function F(e) {
	if (e && typeof e == "object") {
		for (let t of Object.keys(e)) if (t !== Sr && t !== Cr) return t;
	}
}
function I(e, t) {
	return F(e) === t;
}
function L(e) {
	let t = F(e);
	if (!t || !e) return [];
	let n = e[t];
	return Array.isArray(n) ? n : [];
}
function wr(e, t) {
	return L(e).filter((e) => I(e, t));
}
function Tr(e, t) {
	return L(e).find((e) => I(e, t));
}
function R(e, t) {
	if (!e || typeof e != "object") return;
	let n = e[Sr];
	if (!n || typeof n != "object") return;
	let r = n, i = r[`@_w:${t}`] ?? r[`@_r:${t}`] ?? r[`@_m:${t}`] ?? r[`@_xml:${t}`] ?? r[`@_${t}`];
	return typeof i == "string" ? i : void 0;
}
function Er(e, t) {
	if (!e || typeof e != "object") return;
	let n = e[Sr];
	if (n && typeof n == "object") {
		for (let [e, r] of Object.entries(n)) if (e.startsWith("@_") && e.slice(2).split(":").pop() === t && typeof r == "string") return r;
	}
}
function z(e, t) {
	let n = F(e);
	return n !== void 0 && (n === t || n.split(":").pop() === t);
}
function B(e, t) {
	let n = R(e, t);
	if (n === void 0) return;
	let r = Number(n);
	return Number.isFinite(r) ? r : Or(n);
}
var Dr = /* @__PURE__ */ new Map([
	["pt", 20],
	["pc", 240],
	["pi", 240],
	["in", 1440],
	["cm", 1440 / 2.54],
	["mm", 144 / 2.54]
]);
function Or(e) {
	let t = /^\s*(-?[0-9]+(?:\.[0-9]+)?)(pt|pc|pi|in|cm|mm)\s*$/iu.exec(e);
	if (!t) return;
	let n = Dr.get(t[2].toLowerCase());
	return n === void 0 ? void 0 : Number(t[1]) * n;
}
function V(e) {
	return R(e, "val");
}
function kr(e) {
	if (!e) return;
	let t = R(e, "val");
	return t === void 0 || t !== "false" && t !== "0" && t !== "off";
}
function H(e) {
	if (!e) return "";
	let t = L(e), n = "";
	for (let e of t) if (e && typeof e == "object" && Cr in e) {
		let t = e[Cr];
		typeof t == "string" ? n += t : typeof t == "number" && (n += String(t));
	}
	return n;
}
function Ar(e, t) {
	let n = e, r;
	for (let e of t) {
		if (r = n.find((t) => I(t, e)), !r) return;
		n = L(r);
	}
	return r;
}
function U(e, t) {
	if (e) for (let n of L(e)) {
		if (I(n, t)) return n;
		let e = U(n, t);
		if (e) return e;
	}
}
// src/ream/core/drawingml/theme-parser.ts
var jr = new TextDecoder("utf-8"), Mr = new t({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	preserveOrder: !0,
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1
}), Nr = /* @__PURE__ */ new Set([
	"dk1",
	"lt1",
	"dk2",
	"lt2",
	"accent1",
	"accent2",
	"accent3",
	"accent4",
	"accent5",
	"accent6",
	"hlink",
	"folHlink"
]);
function Pr(e) {
	let t = Ar(Mr.parse(jr.decode(e)), [
		"a:theme",
		"a:themeElements",
		"a:fontScheme"
	]), n = (e) => {
		let n = t ? L(t).find((t) => I(t, e)) : void 0, r = (e) => {
			let t = n ? L(n).find((t) => I(t, e)) : void 0, r = t ? R(t, "typeface")?.trim() : void 0;
			return r === void 0 || r === "" ? void 0 : r;
		}, [i, a, o] = [
			r("a:latin"),
			r("a:ea"),
			r("a:cs")
		];
		return {
			...i === void 0 ? {} : { latin: i },
			...a === void 0 ? {} : { ea: a },
			...o === void 0 ? {} : { cs: o }
		};
	};
	return {
		major: n("a:majorFont"),
		minor: n("a:minorFont")
	};
}
var Fr = /* @__PURE__ */ new Map([
	["+mj-lt", ["major", "latin"]],
	["+mn-lt", ["minor", "latin"]],
	["+mj-ea", ["major", "ea"]],
	["+mn-ea", ["minor", "ea"]],
	["+mj-cs", ["major", "cs"]],
	["+mn-cs", ["minor", "cs"]]
]);
function Ir(e, t) {
	if (e === void 0 || !e.startsWith("+")) return e;
	let n = Fr.get(e.toLowerCase());
	if (!n || !t) return;
	let [r, i] = n;
	return t[r][i];
}
function Lr(e) {
	let t = /* @__PURE__ */ new Map(), n = Ar(Mr.parse(jr.decode(e)), [
		"a:theme",
		"a:themeElements",
		"a:clrScheme"
	]);
	if (!n) return t;
	for (let e of L(n)) {
		let n = F(e);
		if (!n || !n.startsWith("a:")) continue;
		let r = n.slice(2);
		if (!Nr.has(r)) continue;
		let i = Wr(e);
		i && t.set(r, i);
	}
	return t;
}
function Rr(e) {
	let t = Ar(Mr.parse(jr.decode(e)), [
		"a:theme",
		"a:themeElements",
		"a:fmtScheme",
		"a:lnStyleLst"
	]);
	if (!t) return [];
	let n = [];
	for (let e of L(t)) {
		if (!I(e, "a:ln")) continue;
		let t = Number(R(e, "w") ?? "");
		n.push(Number.isFinite(t) && t > 0 ? t / Ur : .75);
	}
	return n;
}
function zr(e) {
	let t = Ar(Mr.parse(jr.decode(e)), [
		"a:theme",
		"a:themeElements",
		"a:fmtScheme",
		"a:fillStyleLst"
	]);
	return t ? Br(t) : [];
}
function Br(e) {
	return L(e).filter((e) => {
		let t = F(e);
		return t !== void 0 && t !== "#text";
	});
}
function Vr(e) {
	let t = Ar(Mr.parse(jr.decode(e)), [
		"a:theme",
		"a:themeElements",
		"a:fmtScheme",
		"a:bgFillStyleLst"
	]);
	return t ? Br(t) : [];
}
function Hr(e) {
	let t = Ar(Mr.parse(jr.decode(e)), [
		"a:theme",
		"a:themeElements",
		"a:fmtScheme",
		"a:effectStyleLst"
	]);
	return t ? Br(t) : [];
}
var Ur = 12700;
function Wr(e) {
	for (let t of L(e)) if (I(t, "a:srgbClr")) {
		let e = R(t, "val");
		if (e) return e.toUpperCase();
	} else if (I(t, "a:sysClr")) {
		let e = R(t, "lastClr");
		if (e) return e.toUpperCase();
	}
}
function Gr(e, t, n, r) {
	let i = {
		readFill: n,
		fonts: r.themeFonts
	}, a = {
		...r.family ? { family: r.family } : {},
		sizePt: 10,
		colorHex: t({ scheme: "tx1" }) ?? "000000",
		...qr(W(e.chartSpace, "c:txPr"), i)
	}, o = {
		...a,
		bold: a.bold ?? !0
	}, s = (e) => ({
		...o,
		...Kr(e, i)
	}), c = (e) => ({
		...a,
		...qr(W(e, "c:txPr"), i)
	});
	return {
		title: s(e.title),
		legend: c(e.legend),
		catAxis: c(e.catAxis),
		valAxis: c(e.valAxis),
		secondaryValAxis: c(e.secondaryValAxis ?? e.valAxis),
		catAxisTitle: s(W(e.catAxis, "c:title")),
		valAxisTitle: s(W(e.valAxis, "c:title")),
		secondaryValAxisTitle: s(W(e.secondaryValAxis, "c:title")),
		dataLabels: c(e.dataLabels)
	};
}
function Kr(e, t) {
	if (!e) return {};
	let n = W(W(e, "c:tx"), "c:rich"), r = n ? L(n).filter((e) => I(e, "a:p")).flatMap((e) => L(e)).find((e) => I(e, "a:r")) : void 0;
	return {
		...qr(W(e, "c:txPr"), t),
		...qr(n, t),
		...Jr(W(r, "a:rPr"), t)
	};
}
function qr(e, t) {
	return Jr(W(W(e ? L(e).find((e) => I(e, "a:p")) : void 0, "a:pPr"), "a:defRPr"), t);
}
function Jr(e, t) {
	if (!e) return {};
	let n = Number(R(e, "sz") ?? NaN), r = Yr(R(e, "b")), i = Yr(R(e, "i")), a = R(W(e, "a:latin"), "typeface")?.trim(), o = a ? Ir(a, t.fonts) : void 0, s = W(e, "a:solidFill"), c = s ? t.readFill(s) : void 0;
	return {
		...o ? { family: o } : {},
		...Number.isFinite(n) && n >= 100 ? { sizePt: n / 100 } : {},
		...r === void 0 ? {} : { bold: r },
		...i === void 0 ? {} : { italic: i },
		...c ? { colorHex: c } : {}
	};
}
function Yr(e) {
	if (e === "1" || e === "true") return !0;
	if (e === "0" || e === "false") return !1;
}
function W(e, t) {
	return e ? L(e).find((e) => I(e, t)) : void 0;
}
// src/ream/core/drawingml/colors.ts
function Xr(e) {
	return e < 0 ? 0 : e > 1 ? 1 : e;
}
function Zr(e, t, n) {
	let r = Math.max(e, t, n), i = Math.min(e, t, n), a = (r + i) / 2, o = r - i;
	if (o === 0) return [
		0,
		0,
		a
	];
	let s = o / (1 - Math.abs(2 * a - 1)), c;
	return c = r === e ? (t - n) / o % 6 : r === t ? (n - e) / o + 2 : (e - t) / o + 4, c *= 60, c < 0 && (c += 360), [
		c,
		s,
		a
	];
}
function Qr(e, t, n) {
	let r = (1 - Math.abs(2 * n - 1)) * t, i = r * (1 - Math.abs(e / 60 % 2 - 1)), a = n - r / 2, o = 0, s = 0, c = 0;
	return e < 60 ? [o, s, c] = [
		r,
		i,
		0
	] : e < 120 ? [o, s, c] = [
		i,
		r,
		0
	] : e < 180 ? [o, s, c] = [
		0,
		r,
		i
	] : e < 240 ? [o, s, c] = [
		0,
		i,
		r
	] : e < 300 ? [o, s, c] = [
		i,
		0,
		r
	] : [o, s, c] = [
		r,
		0,
		i
	], [
		o + a,
		s + a,
		c + a
	];
}
function $r(e) {
	return e <= .04045 ? e / 12.92 : ((e + .055) / 1.055) ** 2.4;
}
function ei(e) {
	let t = Xr(e);
	return t <= .0031308 ? t * 12.92 : 1.055 * t ** (1 / 2.4) - .055;
}
function ti(e, t) {
	if (t.length === 0) return e;
	let n = parseInt(e, 16), r = (n >> 16 & 255) / 255, i = (n >> 8 & 255) / 255, a = (n & 255) / 255;
	for (let e of t) if (e.kind === "shade") r = ei($r(r) * e.val), i = ei($r(i) * e.val), a = ei($r(a) * e.val);
	else if (e.kind === "tint") r = ei($r(r) * e.val + (1 - e.val)), i = ei($r(i) * e.val + (1 - e.val)), a = ei($r(a) * e.val + (1 - e.val));
	else if (e.kind === "gamma" || e.kind === "invGamma") {
		let t = e.kind === "gamma" ? ei : $r;
		[r, i, a] = [
			t(r),
			t(i),
			t(a)
		];
	} else if (e.kind === "lumMod" || e.kind === "lumOff") {
		let [t, n, o] = Zr(r, i, a), s = e.kind === "lumMod" ? o * e.val : Xr(o + e.val);
		[r, i, a] = Qr(t, n, s);
	} else if (e.kind === "hueMod") {
		let [t, n, o] = Zr(r, i, a);
		[r, i, a] = Qr((t * e.val % 360 + 360) % 360, n, o);
	} else if (e.kind === "hueOff") {
		let [t, n, o] = Zr(r, i, a);
		[r, i, a] = Qr(((t + e.val) % 360 + 360) % 360, n, o);
	} else if (e.kind === "satOff") {
		let [t, n, o] = Zr(r, i, a);
		[r, i, a] = Qr(t, Xr(n + e.val), o);
	} else if (e.kind === "alpha") r = r * e.val + (1 - e.val), i = i * e.val + (1 - e.val), a = a * e.val + (1 - e.val);
	else {
		let [t, n, o] = Zr(r, i, a);
		[r, i, a] = Qr(t, Xr(n * e.val), o);
	}
	let o = (e) => Math.round(Xr(e) * 255).toString(16).padStart(2, "0");
	return (o(r) + o(i) + o(a)).toUpperCase();
}
var ni = /* @__PURE__ */ new Map([
	["dk1", "000000"],
	["lt1", "FFFFFF"],
	["dk2", "44546A"],
	["lt2", "E7E6E6"],
	["accent1", "4472C4"],
	["accent2", "ED7D31"],
	["accent3", "A5A5A5"],
	["accent4", "FFC000"],
	["accent5", "5B9BD5"],
	["accent6", "70AD47"],
	["hlink", "0563C1"],
	["folHlink", "954F72"]
]), ri = /* @__PURE__ */ new Map([
	["dk1", "000000"],
	["lt1", "FFFFFF"],
	["dk2", "0E2841"],
	["lt2", "E8E8E8"],
	["accent1", "156082"],
	["accent2", "E97132"],
	["accent3", "196B24"],
	["accent4", "0F9ED5"],
	["accent5", "A02B93"],
	["accent6", "4EA72E"],
	["hlink", "467886"],
	["folHlink", "96607D"]
]), ii = {
	tx1: "dk1",
	bg1: "lt1",
	tx2: "dk2",
	bg2: "lt2"
};
function ai(e, t = ii) {
	return t[e] ?? e;
}
function oi(e, t = ii) {
	return (n) => {
		let r = "srgb" in n ? n.srgb.toUpperCase() : e.get(ai(n.scheme, t));
		if (r !== void 0) return n.mods && n.mods.length > 0 ? ti(r, n.mods) : r;
	};
}
function si(e, t) {
	return (n) => "scheme" in n && n.scheme === "phClr" ? ti(t, n.mods ?? []) : e(n);
}
var ci = oi(ni), li = /* @__PURE__ */ new Map([
	["black", "000000"],
	["white", "FFFFFF"],
	["gray", "808080"],
	["grey", "808080"],
	["darkgray", "A9A9A9"],
	["lightgray", "D3D3D3"],
	["red", "FF0000"],
	["green", "008000"],
	["blue", "0000FF"],
	["yellow", "FFFF00"],
	["cyan", "00FFFF"],
	["magenta", "FF00FF"],
	["dkgray", "A9A9A9"],
	["ltgray", "D3D3D3"]
]);
function ui(e) {
	let t = [];
	for (let n of L(e)) {
		for (let e of [
			"lumMod",
			"lumOff",
			"shade",
			"tint",
			"alpha",
			"satMod",
			"hueMod",
			"satOff"
		]) if (I(n, `a:${e}`)) {
			let r = B(n, "val");
			r !== void 0 && t.push({
				kind: e,
				val: r / 1e5
			});
		}
		if (I(n, "a:gamma") && t.push({
			kind: "gamma",
			val: 0
		}), I(n, "a:invGamma") && t.push({
			kind: "invGamma",
			val: 0
		}), I(n, "a:hueOff")) {
			let e = B(n, "val");
			e !== void 0 && t.push({
				kind: "hueOff",
				val: e / 6e4
			});
		}
	}
	return t;
}
var di = /* @__PURE__ */ new Map([
	["window", "FFFFFF"],
	["windowText", "000000"],
	["windowFrame", "000000"],
	["btnText", "000000"],
	["btnFace", "F0F0F0"],
	["highlight", "0078D7"],
	["highlightText", "FFFFFF"]
]);
function G(e, t) {
	if (I(e, "a:sysClr")) {
		let t = R(e, "lastClr"), n = t && /^[0-9A-Fa-f]{6}$/.test(t) ? t.toUpperCase() : di.get(R(e, "val") ?? ""), r = ui(e);
		return n !== void 0 && r.length > 0 ? ti(n, r) : n;
	}
	if (I(e, "a:prstClr")) {
		let t = li.get((R(e, "val") ?? "").toLowerCase());
		if (t === void 0) return;
		let n = ui(e);
		return n.length > 0 ? ti(t, n) : t;
	}
	let n = I(e, "a:srgbClr");
	if (!n && !I(e, "a:schemeClr")) return;
	let r = R(e, "val");
	if (!r) return;
	let i = ui(e), a = n ? { srgb: r } : { scheme: r };
	return t(i.length > 0 ? {
		...a,
		mods: i
	} : a);
}
// src/ream/core/drawingml/chart-parser.ts
var fi = new TextDecoder("utf-8"), pi = new t({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	preserveOrder: !0,
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1
}), mi = {
	"c:barChart": "bar",
	"c:bar3DChart": "bar",
	"c:lineChart": "line",
	"c:line3DChart": "line",
	"c:pieChart": "pie",
	"c:pie3DChart": "pie",
	"c:doughnutChart": "pie",
	"c:areaChart": "area",
	"c:area3DChart": "area",
	"c:scatterChart": "scatter"
}, hi = 1048576;
function gi(e) {
	return Math.max(1, Math.floor(hi / Math.max(1, e)));
}
function _i(e, t, n, r) {
	let i = pi.parse(fi.decode(e)), a = Ar(i, ["c:chartSpace", "c:chart"]);
	if (!a) return null;
	let o = L(a).find((e) => I(e, "c:plotArea"));
	if (!o) return null;
	let s = L(o).filter((e) => (F(e) ?? "") in mi), c = s[0], l = c ? mi[F(c)] ?? "unknown" : "unknown", u = (e) => L(e).filter((e) => I(e, "c:axId")).map((e) => R(e, "val") ?? ""), d = new Set(c ? u(c) : []), f = gi(s.reduce((e, t) => e + L(t).filter((e) => I(e, "c:ser")).length, 0)), p = [], m = [], h;
	for (let e of s) {
		let n = mi[F(e)] ?? "unknown", r = u(e).filter((e) => !d.has(e)), i = r.length > 0;
		for (let r of L(e).filter((e) => I(e, "c:ser"))) p.push(r), m.push({
			...yi(r, t, f),
			...n === l ? {} : { type: n },
			...i ? { secondaryAxis: !0 } : {}
		});
		i && m.length > 0 && (h ??= r.find((e) => L(o).some((t) => I(t, "c:valAx") && L(t).some((t) => I(t, "c:axId") && R(t, "val") === e))));
	}
	let g = h ? L(o).find((e) => I(e, "c:valAx") && L(e).some((e) => I(e, "c:axId") && R(e, "val") === h)) : void 0, _ = g !== void 0 && L(g).some((e) => I(e, "c:delete") && R(e, "val") === "1"), v = g && !_ ? L(g).find((e) => I(e, "c:title")) : void 0, y = v ? Mi(v) || "Axis Title" : void 0, b = [], x, S;
	for (let e of p) {
		let t = L(e).find((e) => I(e, "c:cat"));
		if (t) {
			let e = la(t, f);
			b = e ? e.categories : ca(t, f), S = e?.groups, x ??= na(t);
			break;
		}
	}
	let C = c ? V(L(c).find((e) => I(e, "c:scatterStyle"))) : void 0, w = ha.has(C ?? "") ? C : void 0, ee = c && I(c, "c:lineChart") ? V(L(c).find((e) => I(e, "c:marker"))) === "1" : !1, T = c ? V(L(c).find((e) => I(e, "c:barDir"))) : void 0, te = c ? V(L(c).find((e) => I(e, "c:grouping"))) : void 0, ne = c ? I(c, "c:doughnutChart") : !1, re = L(a).find((e) => I(e, "c:view3D")), E = (e, t) => {
		let n = Number(V(re ? L(re).find((t) => I(t, e)) : void 0));
		return Number.isFinite(n) ? n : t;
	}, D = c && I(c, "c:pie3DChart") ? {
		rotX: E("c:rotX", 0),
		rotY: E("c:rotY", 0)
	} : void 0, ie = c && I(c, "c:bar3DChart") ? Number(V(L(c).find((e) => I(e, "c:gapDepth"))) ?? NaN) : NaN, ae = c && I(c, "c:bar3DChart") ? {
		rotX: Math.min(90, Math.max(-90, E("c:rotX", 0))),
		rotY: (E("c:rotY", 0) % 360 + 360) % 360,
		depthPercent: Math.min(2e3, Math.max(20, E("c:depthPercent", 100))),
		gapDepth: Number.isFinite(ie) ? Math.min(500, Math.max(0, ie)) : 150
	} : void 0, oe = ae ? Wi(L(a).find((e) => I(e, "c:floor")), t) : void 0, se = ae ? Wi(L(a).find((e) => I(e, "c:backWall")), t) : void 0, ce = ae ? Wi(L(a).find((e) => I(e, "c:sideWall")), t) : void 0, le = Ci(o), ue = c && (I(c, "c:pieChart") || I(c, "c:doughnutChart")) ? Number(V(L(c).find((e) => I(e, "c:firstSliceAng")))) : NaN, de = Number.isFinite(ue) ? ue : void 0, fe = c ? ta(c) : !1, O = Zi(c, c ? L(c).find((e) => I(e, "c:ser")) : void 0), k = L(o).find((e) => I(e, "c:catAx")), pe = L(o).find((e) => I(e, "c:valAx")), me = (...e) => L(o).find((t) => (I(t, "c:catAx") || I(t, "c:valAx") || I(t, "c:dateAx")) && t !== g && e.includes(V(L(t).find((e) => I(e, "c:axPos"))) ?? "")), he = me("b", "t") ?? k, ge = me("l", "r") ?? pe, A = l === "scatter", _e = A ? ge : L(o).find((e) => I(e, "c:valAx") && e !== g), ve = A ? he : k ?? L(o).find((e) => I(e, "c:dateAx")), ye = Gi(ve), be = Gi(_e), xe = (e) => Gi(e) ? { none: !0 } : qi(e, t), Se = xe(he), Ce = xe(ge), we = qi(g, t), Te = Ki(_e, t), Ee = A ? Ki(he, t) : void 0, De = A ? Ii(he) : Fi(o, "c:catAx"), Oe = A ? Ii(ge) : Fi(o, "c:valAx"), j = A ? Hi(ge, "c:min") : Vi(o, "c:min"), M = A ? Hi(ge, "c:max") : Vi(o, "c:max"), ke = A ? Bi(ge) : zi(o), Ae = A ? Hi(he, "c:min") : void 0, je = A ? Hi(he, "c:max") : void 0, Me = A ? Bi(he) : void 0, N = A ? Yi(he) : void 0, Ne = Ri(k) === "maxMin", Pe = Li(k), Fe = Li(pe), Ie = k ? V(L(k).find((e) => I(e, "c:tickLblPos"))) : void 0, Le = Ie === "low" || Ie === "high" || Ie === "none" ? Ie : void 0, Re = i.find((e) => I(e, "c:chartSpace")), ze = L(Re).find((e) => I(e, "c:spPr")), Be = ze ? L(ze).find((e) => I(e, "a:ln")) : void 0, Ve = qi(Re, t), He = ze ? Oi(ze, t) : "FFFFFF", Ue = ze ? Di(ze, n) : void 0, We = L(o).find((e) => I(e, "c:spPr")), Ge = We ? Oi(We, t) : void 0, Ke = qi(o, t), qe = ze ? Be ? Oi(Be, t) : void 0 : "D9D9D9", Je = A ? Yi(ge) : Ji(o), Ye = L(a).find((e) => I(e, "c:legend")), Xe = Ye ? V(L(Ye).find((e) => I(e, "c:legendPos"))) : void 0, Ze = p[0], Qe = r ? Gr({
		...Re ? { chartSpace: Re } : {},
		...vi("title", L(a).find((e) => I(e, "c:title"))),
		...vi("legend", Ye),
		...vi("catAxis", ve),
		...vi("valAxis", _e),
		...vi("secondaryValAxis", g),
		...vi("dataLabels", (Ze ? L(Ze).find((e) => I(e, "c:dLbls")) : void 0) ?? (c ? L(c).find((e) => I(e, "c:dLbls")) : void 0))
	}, t, (e) => ji(e, t), r) : void 0, $e = Ni(a, m), et = L(o).flatMap((e) => L(e)).find((e) => I(e, "c:gapWidth")), tt = et ? V(et) : void 0, nt = tt === void 0 ? NaN : Number(tt), rt = L(o).flatMap((e) => L(e)).find((e) => I(e, "c:overlap")), it = rt ? V(rt) : void 0, at = it === void 0 ? NaN : Number(it);
	return {
		type: l,
		...$e ? { title: $e } : {},
		...Qe ? { text: Qe } : {},
		...Number.isFinite(nt) && nt >= 0 ? { gapPercent: nt } : {},
		...Number.isFinite(at) && at !== 0 ? { overlapPercent: Math.min(100, Math.max(-100, at)) } : {},
		categories: b,
		...x ? { categoriesRef: x } : {},
		...S && S.length > 0 ? { categoryGroups: S } : {},
		series: m,
		hasLegend: Ye !== void 0,
		...ua(Xe) ? { legendPos: Xe } : {},
		...T === "col" || T === "bar" ? { barDir: T } : {},
		...da(te) ? { grouping: te } : {},
		...ne ? { doughnut: !0 } : {},
		...D ? { pie3D: D } : {},
		...ae ? { bar3D: ae } : {},
		...oe ? { floor: oe } : {},
		...se ? { backWall: se } : {},
		...ce ? { sideWall: ce } : {},
		...le ? { plotBox: le } : {},
		...de ? { firstSliceAngle: de } : {},
		...fe ? { showValues: !0 } : {},
		...O ? { dataLabels: O } : {},
		...De ? { catAxisTitle: De } : {},
		...Ne ? { catAxisReversed: Ne } : {},
		...Pe === void 0 ? {} : { catAxisCrosses: Pe },
		...Fe === void 0 ? {} : { valAxisCrosses: Fe },
		...Le ? { catTickLabelPos: Le } : {},
		...Oe ? { valAxisTitle: Oe } : {},
		...y ? { secondaryValAxisTitle: y } : {},
		...w ? { scatterStyle: w } : {},
		...ee ? { lineMarkers: !0 } : {},
		...Se ? { catAxisLine: Se } : {},
		...Ce ? { valAxisLine: Ce } : {},
		...we ? { secondaryValAxisLine: we } : {},
		...Te ? { gridLine: Te } : {},
		...Ee ? { xGridLine: Ee } : {},
		...ye ? { catAxisDeleted: !0 } : {},
		...be ? { valAxisDeleted: !0 } : {},
		...j === void 0 ? {} : { valAxisMin: j },
		...M === void 0 ? {} : { valAxisMax: M },
		...ke === void 0 ? {} : { valAxisMajorUnit: ke },
		...Ae === void 0 ? {} : { xAxisMin: Ae },
		...je === void 0 ? {} : { xAxisMax: je },
		...Me === void 0 ? {} : { xAxisMajorUnit: Me },
		...N ? { xNumberFormat: N } : {},
		...He ? { frameFillHex: He } : {},
		...Ue ? { frameFillImage: Ue } : {},
		...qe ? { frameLineHex: qe } : {},
		...Ve?.widthPt === void 0 ? {} : { frameLineWidthPt: Ve.widthPt },
		...Ve?.dash ? { frameLineDash: Ve.dash } : {},
		...Ge ? { plotFillHex: Ge } : {},
		...Ke && Ke.none !== !0 ? { plotLine: Ke } : {},
		...Je ? { numberFormat: Je } : {}
	};
}
function vi(e, t) {
	return t ? { [e]: t } : {};
}
function yi(e, t, n) {
	let r = L(e).find((e) => I(e, "c:val")) ?? L(e).find((e) => I(e, "c:yVal")), i = r ? sa(r, n) : [], a = L(e).find((e) => I(e, "c:xVal")), o = a ? sa(a, n) : void 0, s = Si(e), c = ki(L(e).find((e) => I(e, "c:spPr")), t), l = Ei(e, t), u = Ti(e), d = wi(e), f = L(e).filter((e) => I(e, "c:dPt")).flatMap((e) => {
		let t = wi(e), n = B(L(e).find((e) => I(e, "c:idx")), "val");
		return t !== void 0 && n !== void 0 ? [{
			idx: n,
			percent: t
		}] : [];
	}), p = ea(e), m = xi(e), h = qi(e, t), g = r ? na(r) : void 0, _ = na(L(e).find((e) => I(e, "c:tx")));
	return {
		values: i,
		...g ? { valuesRef: g } : {},
		..._ ? { nameRef: _ } : {},
		...o && o.length > 0 ? { xValues: o } : {},
		...s ? { name: s } : {},
		...c ? { colorHex: c } : {},
		...l.length > 0 ? { pointColors: l } : {},
		...u.length > 0 ? { pointLabels: u } : {},
		...d ? { explosion: d } : {},
		...f.length > 0 ? { pointExplosions: f } : {},
		...p.length > 0 ? { pointLabelPlacements: p } : {},
		...m ? { marker: m } : {},
		...h ? { line: h } : {}
	};
}
var bi = /* @__PURE__ */ new Set([
	"circle",
	"dash",
	"diamond",
	"dot",
	"none",
	"plus",
	"square",
	"star",
	"triangle",
	"x"
]);
function xi(e) {
	let t = L(e).find((e) => I(e, "c:marker"));
	if (!t) return;
	let n = V(L(t).find((e) => I(e, "c:symbol")));
	if (!n || !bi.has(n)) return;
	let r = B(L(t).find((e) => I(e, "c:size")), "val");
	return {
		symbol: n,
		...r !== void 0 && r > 0 ? { sizePt: r } : {}
	};
}
function Si(e) {
	let t = L(e).find((e) => I(e, "c:tx"));
	if (!t) return;
	let n = L(t).find((e) => I(e, "c:v"));
	return n ? H(n) || void 0 : ra(t)[0]?.v || void 0;
}
function Ci(e) {
	let t = L(e).find((e) => I(e, "c:layout")), n = t ? L(t).find((e) => I(e, "c:manualLayout")) : void 0;
	if (!n) return;
	let r = L(n), i = (e) => V(r.find((t) => I(t, e)));
	if (i("c:xMode") !== "edge" || i("c:yMode") !== "edge") return;
	let [a, o, s, c] = [
		"c:x",
		"c:y",
		"c:w",
		"c:h"
	].map((e) => Number(i(e)));
	if ([
		a,
		o,
		s,
		c
	].every((e) => e !== void 0 && Number.isFinite(e)) && !(s <= 0 || c <= 0)) return {
		x: a,
		y: o,
		w: s,
		h: c,
		...i("c:layoutTarget") === "inner" ? { inner: !0 } : {}
	};
}
function wi(e) {
	let t = Number(V(L(e).find((e) => I(e, "c:explosion"))));
	return Number.isFinite(t) && t >= 0 ? Math.min(t, 400) : void 0;
}
function Ti(e) {
	let t = L(e).find((e) => I(e, "c:dLbls"));
	if (!t) return [];
	let n = [];
	for (let e of L(t)) {
		if (!I(e, "c:dLbl")) continue;
		let t = L(e).find((e) => I(e, "c:idx")), r = L(e).find((e) => I(e, "c:tx"));
		if (!r) continue;
		let i = Mi(r).trim();
		i.length !== 0 && n.push({
			idx: t ? B(t, "val") ?? 0 : 0,
			text: i
		});
	}
	return n;
}
function Ei(e, t) {
	let n = [];
	for (let r of L(e)) {
		if (!I(r, "c:dPt")) continue;
		let e = L(r).find((e) => I(e, "c:idx")), i = e ? B(e, "val") ?? 0 : 0, a = ki(L(r).find((e) => I(e, "c:spPr")), t);
		a && n.push({
			idx: i,
			colorHex: a
		});
	}
	return n;
}
function Di(e, t) {
	let n = L(e).find((e) => I(e, "a:blipFill")), r = n ? L(n).find((e) => I(e, "a:blip")) : void 0, i = r ? R(r, "embed") : void 0, a = i === void 0 ? void 0 : t?.(i);
	if (a === void 0 || !n) return;
	let o = L(n).some((e) => I(e, "a:tile"));
	return {
		resource: a,
		...o ? { tiled: o } : {}
	};
}
function Oi(e, t) {
	if (!e) return;
	let n = L(e).find((e) => I(e, "a:solidFill"));
	return n ? ji(n, t) : void 0;
}
function ki(e, t) {
	if (!e) return;
	let n = L(e).find((e) => I(e, "a:solidFill")), r = n ? ji(n, t) : void 0;
	if (r) return r;
	let i = L(e).find((e) => I(e, "a:gradFill")), a = i ? L(i).filter((e) => I(e, "a:gsLst")).flatMap((e) => L(e)).find((e) => I(e, "a:gs")) : void 0, o = a ? ji(a, t) : void 0;
	if (o) return o;
	let s = L(e).find((e) => I(e, "a:ln")), c = s ? L(s).find((e) => I(e, "a:solidFill")) : void 0;
	return c ? ji(c, t) : void 0;
}
var Ai = [
	"a:srgbClr",
	"a:schemeClr",
	"a:sysClr",
	"a:prstClr"
];
function ji(e, t) {
	for (let n of L(e)) if (Ai.some((e) => I(n, e)) && R(n, "val")) return G(n, t);
}
function Mi(e) {
	let t = "", n = (e) => {
		for (let r of L(e)) I(r, "a:t") ? t += H(r) : n(r);
	};
	return n(e), t;
}
function Ni(e, t) {
	let n = L(e).find((e) => I(e, "c:title"));
	if (!n) return;
	let r = Mi(n) || Pi(n);
	if (r) return r;
	if (V(L(e).find((e) => I(e, "c:autoTitleDeleted"))) !== "1") return (t.length === 1 ? t[0]?.name : void 0) ?? "Chart Title";
}
function Pi(e) {
	let t = L(e).find((e) => I(e, "c:tx")), n = t ? L(t).find((e) => I(e, "c:strRef")) : void 0;
	if (!n) return;
	let r = ca(n, hi).filter((e) => e.length > 0);
	return r.length > 0 ? r.join(" ") : void 0;
}
function Fi(e, t) {
	return Ii(L(e).find((e) => I(e, t)));
}
function Ii(e) {
	let t = e ? L(e).find((e) => I(e, "c:title")) : void 0;
	if (t) return Mi(t) || Pi(t) || "Axis Title";
}
function Li(e) {
	if (!e) return;
	let t = L(e).find((e) => I(e, "c:crossesAt")), n = t ? Number(R(t, "val")) : NaN;
	if (Number.isFinite(n)) return n;
	let r = V(L(e).find((e) => I(e, "c:crosses")));
	return r === "min" || r === "max" ? r : void 0;
}
function Ri(e) {
	let t = e ? L(e).find((e) => I(e, "c:scaling")) : void 0;
	return t ? V(L(t).find((e) => I(e, "c:orientation"))) : void 0;
}
function zi(e) {
	return Bi(L(e).find((e) => I(e, "c:valAx")));
}
function Bi(e) {
	let t = e ? L(e).find((e) => I(e, "c:majorUnit")) : void 0, n = t ? Number(R(t, "val")) : NaN;
	return Number.isFinite(n) && n > 0 ? n : void 0;
}
function Vi(e, t) {
	return Hi(L(e).find((e) => I(e, "c:valAx")), t);
}
function Hi(e, t) {
	let n = e ? L(e).find((e) => I(e, "c:scaling")) : void 0, r = n ? L(n).find((e) => I(e, t)) : void 0, i = r ? Number(R(r, "val")) : NaN;
	return Number.isFinite(i) ? i : void 0;
}
var Ui = /* @__PURE__ */ new Set([
	"solid",
	"dot",
	"dash",
	"dashDot",
	"lgDash",
	"lgDashDot",
	"sysDash",
	"sysDot"
]);
function Wi(e, t) {
	let n = e ? L(e).find((e) => I(e, "c:spPr")) : void 0;
	if (!n) return;
	let r = Oi(n, t), i = qi(e, t);
	return {
		...r ? { fillHex: r } : {},
		...i ? { line: i } : {}
	};
}
function Gi(e) {
	let t = e ? V(L(e).find((e) => I(e, "c:delete"))) : void 0;
	return t === "1" || t === "true";
}
function Ki(e, t) {
	let n = e ? L(e).find((e) => I(e, "c:majorGridlines")) : void 0;
	return n ? qi(n, t) : { none: !0 };
}
function qi(e, t) {
	let n = e ? L(e).find((e) => I(e, "c:spPr")) : void 0, r = n ? L(n).find((e) => I(e, "a:ln")) : void 0;
	if (!r) return;
	if (L(r).some((e) => I(e, "a:noFill"))) return { none: !0 };
	let i = L(r).find((e) => I(e, "a:solidFill")), a = i ? ji(i, t) : void 0, o = Number(R(r, "w")), s = Number.isFinite(o) && o > 0 ? o / 12700 : void 0, c = L(r).find((e) => I(e, "a:prstDash")), l = c ? R(c, "val") : void 0, u = l !== void 0 && Ui.has(l) ? l : void 0;
	if (a || s !== void 0 || u) return {
		...a ? { colorHex: a } : {},
		...s === void 0 ? {} : { widthPt: s },
		...u ? { dash: u } : {}
	};
}
function Ji(e) {
	return Yi(L(e).find((e) => I(e, "c:valAx")));
}
function Yi(e) {
	let t = e ? L(e).find((e) => I(e, "c:numFmt")) : void 0, n = t ? R(t, "formatCode") : void 0;
	if (n !== void 0 && n.trim().length !== 0) return n.trim().toLowerCase() === "general" ? void 0 : n;
}
function Xi(e) {
	if (!e) return !1;
	let t = V(L(e).find((e) => I(e, "c:showVal")));
	return t === "1" || t === "true";
}
function Zi(e, t) {
	let n = (e) => e ? L(e).find((e) => I(e, "c:dLbls")) : void 0, r = n(e), i = n(t);
	if (!r && !i) return;
	let a = (e) => {
		if (!e) return {};
		let t = L(e), n = V(t.find((e) => I(e, "c:delete")));
		if (n === "1" || n === "true") return {
			showVal: !1,
			showCatName: !1,
			showSerName: !1,
			showPercent: !1
		};
		let r = (e) => {
			let n = V(t.find((t) => I(t, e)));
			return n === void 0 ? {} : { [e.slice(2)]: n === "1" || n === "true" };
		}, i = t.find((e) => I(e, "c:separator")), a = t.find((e) => I(e, "c:numFmt")), o = a ? R(a, "formatCode") : void 0, s = a ? R(a, "sourceLinked") : void 0, c = $i(t);
		return {
			...r("c:showVal"),
			...r("c:showCatName"),
			...r("c:showSerName"),
			...r("c:showPercent"),
			...r("c:showLeaderLines"),
			...c ? { position: c } : {},
			...i ? { separator: H(i) } : {},
			...o && o.trim() !== "" && o.trim().toLowerCase() !== "general" && s !== "1" ? { numberFormat: o } : {}
		};
	};
	return {
		...a(r),
		...a(i)
	};
}
var Qi = /* @__PURE__ */ new Set([
	"bestFit",
	"b",
	"ctr",
	"inBase",
	"inEnd",
	"l",
	"outEnd",
	"r",
	"t"
]);
function $i(e) {
	let t = V(e.find((e) => I(e, "c:dLblPos")));
	return t !== void 0 && Qi.has(t) ? t : void 0;
}
function ea(e) {
	let t = L(e).find((e) => I(e, "c:dLbls"));
	if (!t) return [];
	let n = [];
	for (let e of L(t)) {
		if (!I(e, "c:dLbl")) continue;
		let t = L(e), r = B(t.find((e) => I(e, "c:idx")), "val") ?? 0, i = $i(t), a = t.find((e) => I(e, "c:layout")), o = a ? L(a).find((e) => I(e, "c:manualLayout")) : void 0, s = (e) => {
			let t = Number(V(o ? L(o).find((t) => I(t, e)) : void 0));
			return Number.isFinite(t) ? t : void 0;
		}, c = s("c:x"), l = s("c:y"), u = (e) => V(o ? L(o).find((t) => I(t, e)) : void 0), d = u("c:xMode") === "edge" && u("c:yMode") === "edge";
		(i !== void 0 || c !== void 0 || l !== void 0) && n.push({
			idx: r,
			...i ? { position: i } : {},
			...c === void 0 ? {} : { x: c },
			...l === void 0 ? {} : { y: l },
			...d ? { edge: !0 } : {}
		});
	}
	return n;
}
function ta(e) {
	if (Xi(L(e).find((e) => I(e, "c:dLbls")))) return !0;
	for (let t of L(e)) if (I(t, "c:ser") && Xi(L(t).find((e) => I(e, "c:dLbls")))) return !0;
	return !1;
}
function na(e) {
	if (!e) return;
	let t = U(e, "c:f"), n = t ? H(t).trim() : "";
	return n.length > 0 ? n : void 0;
}
function ra(e) {
	let t = U(e, "c:numCache") ?? U(e, "c:strCache");
	if (!t) return [];
	let n = [];
	for (let e of L(t)) {
		if (!I(e, "c:pt")) continue;
		let t = B(e, "idx") ?? 0, r = L(e).find((e) => I(e, "c:v"));
		n.push({
			idx: t,
			v: r ? H(r) : ""
		});
	}
	return n;
}
function ia(e) {
	let t = U(e, "c:numCache") ?? U(e, "c:strCache"), n = t ? L(t).find((e) => I(e, "c:ptCount")) : void 0;
	return n ? B(n, "val") ?? 0 : 0;
}
var aa = (e) => Number.isInteger(e) && e >= 0;
function oa(e, t, n) {
	let r = aa(e) ? e : 0;
	for (let e of t) aa(e) && (r = Math.max(r, e + 1));
	return Math.min(r, n);
}
function sa(e, t) {
	let n = ra(e), r = oa(ia(e), n.map((e) => e.idx), t), i = Array(r).fill(0);
	for (let e of n) {
		let t = Number(e.v);
		Number.isFinite(t) && aa(e.idx) && e.idx < r && (i[e.idx] = t);
	}
	return i;
}
function ca(e, t) {
	let n = ra(e), r = oa(ia(e), n.map((e) => e.idx), t), i = Array(r).fill("");
	for (let e of n) aa(e.idx) && e.idx < r && (i[e.idx] = e.v);
	return i;
}
function la(e, t) {
	let n = U(e, "c:multiLvlStrCache");
	if (!n) return;
	let r = B(L(n).find((e) => I(e, "c:ptCount")) ?? n, "val") ?? 0, [i, ...a] = L(n).filter((e) => I(e, "c:lvl")).map((e) => L(e).filter((e) => I(e, "c:pt")).map((e) => {
		let t = L(e).find((e) => I(e, "c:v"));
		return {
			start: B(e, "idx") ?? 0,
			label: t ? H(t) : ""
		};
	}));
	if (!i) return;
	let o = oa(r, i.map((e) => e.start), t), s = Array(o).fill(""), c = (e) => aa(e.start) && e.start < o;
	for (let e of i) c(e) && (s[e.start] = e.label);
	return {
		categories: s,
		groups: a.map((e) => e.filter(c).sort((e, t) => e.start - t.start))
	};
}
function ua(e) {
	return e === "r" || e === "l" || e === "t" || e === "b";
}
function da(e) {
	return e === "clustered" || e === "stacked" || e === "percentStacked" || e === "standard";
}
function fa(e, t) {
	let n = pi.parse(new TextDecoder().decode(e)).find((e) => {
		let t = Object.keys(e).find((e) => e !== ":@" && e !== "#text");
		return t !== void 0 && t.endsWith("colorStyle");
	});
	if (!n) return [];
	let r = [];
	for (let e of L(n)) {
		let n = G(e, t);
		n !== void 0 && r.push(n);
	}
	return r;
}
function pa(e, t, n, r) {
	for (let i of t.getPartRelationships(n)) {
		if (i.type !== ga) continue;
		let a = t.resolveRelatedPart(n, i);
		if (!a) continue;
		let o = fa(a.data, r);
		if (o.length > 0) return {
			...e,
			seriesColorCycle: o
		};
	}
	let i = ma.map((e) => r({ scheme: e }));
	return i.every((e) => e !== void 0) ? {
		...e,
		seriesColorCycle: i
	} : e;
}
var ma = [
	"accent1",
	"accent2",
	"accent3",
	"accent4",
	"accent5",
	"accent6"
], ha = /* @__PURE__ */ new Set([
	"none",
	"line",
	"lineMarker",
	"marker",
	"smooth",
	"smoothMarker"
]), ga = "http://schemas.microsoft.com/office/2011/relationships/chartColorStyle", _a = class {
	byLabel = /* @__PURE__ */ new Map();
	constructor(e) {
		let t = Ca(e, "dgm:colorsDef");
		for (let e of t ? L(t) : []) {
			if (!I(e, "dgm:styleLbl")) continue;
			let t = R(e, "name");
			if (t === void 0) continue;
			let n = L(e);
			this.byLabel.set(t, {
				...va(n, "dgm:fillClrLst", "fill"),
				...va(n, "dgm:linClrLst", "line"),
				...va(n, "dgm:txFillClrLst", "txFill")
			});
		}
	}
	fill(e, t) {
		return ba(this.pick(e, "fill", t));
	}
	knows(e) {
		return e !== void 0 && this.byLabel.has(e);
	}
	line(e, t) {
		let n = ba(this.pick(e, "line", t));
		return n === void 0 ? void 0 : `<a:ln>${n}</a:ln>`;
	}
	textFill(e, t) {
		return ba(this.pick(e, "txFill", t));
	}
	pick(e, t, n) {
		let r = (e === void 0 ? void 0 : this.byLabel.get(e)?.[t])?.colors ?? [];
		if (r.length !== 0) return r[(n % r.length + r.length) % r.length];
	}
};
function va(e, t, n) {
	let r = e.find((e) => I(e, t)), i = r ? L(r).filter((e) => F(e)?.endsWith("Clr") === !0) : [];
	return i.length === 0 ? {} : { [n]: {
		meth: R(r, "meth") ?? "repeat",
		colors: i
	} };
}
function ya(e) {
	let t = L(e), n = t.find((e) => I(e, "a:solidFill") || I(e, "a:noFill") || I(e, "a:gradFill")), r = (e) => L(e).find((e) => F(e)?.endsWith("Clr") === !0), i = I(n, "a:noFill") ? "<a:noFill/>" : I(n, "a:solidFill") ? ba(r(n)) : void 0, a = t.find((e) => I(e, "a:ln")), o = ba(r(a ? L(a).find((e) => I(e, "a:solidFill")) : void 0)), s = R(a, "w"), c = a === void 0 ? void 0 : `<a:ln${s === void 0 ? "" : ` w="${Sa(s)}"`}>${o ?? ""}</a:ln>`;
	return {
		...i === void 0 ? {} : { fill: i },
		...c === void 0 ? {} : { line: c }
	};
}
function ba(e) {
	let t = e === void 0 ? "" : xa(e);
	return t === "" ? void 0 : `<a:solidFill>${t}</a:solidFill>`;
}
function xa(e) {
	let t = F(e);
	if (t === void 0) return "";
	let n = R(e, "val"), r = L(e).map((e) => {
		let t = F(e), n = R(e, "val");
		return t === void 0 || n === void 0 ? "" : `<${t} val="${Sa(n)}"/>`;
	}).join("");
	return `${n === void 0 ? `<${t}>` : `<${t} val="${Sa(n)}">`}${r}</${t}>`;
}
function Sa(e) {
	return e.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/"/gu, "&quot;");
}
function Ca(e, t) {
	for (let n of e) {
		if (I(n, t)) return n;
		let e = Ca(L(n), t);
		if (e) return e;
	}
}
// src/ream/core/drawingml/diagram/data-model.ts
var wa = class {
	byId = /* @__PURE__ */ new Map();
	kids = /* @__PURE__ */ new Map();
	root;
	background;
	constructor(e) {
		let t = Da(e, "dgm:dataModel");
		this.background = t ? L(t).find((e) => I(e, "dgm:bg")) : void 0;
		let n = t ? L(t).find((e) => I(e, "dgm:ptLst")) : void 0;
		for (let e of n ? L(n) : []) {
			if (!I(e, "dgm:pt")) continue;
			let t = R(e, "modelId");
			if (t === void 0) continue;
			let n = L(e);
			this.byId.set(t, {
				id: t,
				type: R(e, "type") ?? "node",
				...Ta(n, "dgm:t", "text"),
				...Ta(n, "dgm:spPr", "spPr"),
				...Ta(n, "dgm:prSet", "prSet")
			});
		}
		let r = t ? L(t).find((e) => I(e, "dgm:cxnLst")) : void 0;
		for (let e of r ? L(r) : []) {
			if (!I(e, "dgm:cxn") || (R(e, "type") ?? "parOf") !== "parOf") continue;
			let t = R(e, "srcId"), n = R(e, "destId");
			if (t === void 0 || n === void 0) continue;
			let r = this.kids.get(t) ?? [];
			r.push({
				parent: t,
				child: n,
				ord: Number(R(e, "srcOrd") ?? "0"),
				...Ea("sibTransId", R(e, "sibTransId")),
				...Ea("parTransId", R(e, "parTransId"))
			}), this.kids.set(t, r);
		}
		for (let e of this.kids.values()) e.sort((e, t) => e.ord - t.ord);
		this.root = [...this.byId.values()].find((e) => e.type === "doc");
	}
	point(e) {
		return this.byId.get(e);
	}
	children(e, t = "node") {
		let n = [];
		for (let r of this.kids.get(e) ?? []) {
			let e = t === "node" ? r.child : t === "sibTrans" ? r.sibTransId : r.parTransId, i = e === void 0 ? void 0 : this.byId.get(e);
			i && (t !== "node" || i.type !== "parTrans" && i.type !== "sibTrans") && n.push(i);
		}
		return n;
	}
	get depth() {
		let e = (t, n) => {
			if (n.has(t)) return 0;
			n.add(t);
			let r = 0;
			for (let i of this.children(t, "node")) r = Math.max(r, e(i.id, n));
			return r + 1;
		};
		return this.root ? e(this.root.id, /* @__PURE__ */ new Set()) - 1 : 0;
	}
	static textOf(e) {
		if (!e?.text) return "";
		let t = [];
		for (let n of L(e.text)) {
			if (!I(n, "a:p")) continue;
			let e = "";
			for (let r of L(n)) I(r, "a:br") ? (t.push(e), e = "") : I(r, "a:r") && (e += H(L(r).find((e) => I(e, "a:t"))));
			t.push(e);
		}
		return t.join("\n");
	}
};
function Ta(e, t, n) {
	let r = e.find((e) => I(e, t));
	return r ? { [n]: r } : {};
}
function Ea(e, t) {
	return t === void 0 || t === "" ? {} : { [e]: t };
}
function Da(e, t) {
	for (let n of e) {
		if (I(n, t)) return n;
		let e = Da(L(n), t);
		if (e) return e;
	}
}
// src/ream/core/drawingml/diagram/layout-engine.ts
function Oa(e, t, n, r) {
	let i = To(e, "dgm:layoutDef"), a = i ? To(L(i), "dgm:layoutNode") : void 0;
	if (!a || !t.root) return [];
	let o = _o(a, {
		maxDepth: t.depth,
		data: t,
		root: t.root
	});
	return o.alg !== "snake" && o.alg !== "lin" && o.alg !== "composite" && o.alg !== "cycle" && o.alg !== "hier" ? [] : ka(o, t.root, {
		x: 0,
		y: 0,
		cx: n,
		cy: r
	}, t, 0);
}
function ka(e, t, n, r, i) {
	if (e.alg === "composite") return Va(e, t, n, r, i);
	if (e.alg === "hier") return Aa(e, t, n, r);
	if (e.alg === "cycle") return Ga(e, t, n, r);
	if (e.alg === "lin" || e.alg === "snake") return qa(e, t, n, r);
	if (e.alg === "sp") {
		let a = Fa(e, t, r).spPr;
		return e.shapeType === void 0 ? [] : [{
			point: {
				id: `${t.id}/${e.name}`,
				type: "node",
				...a === void 0 ? {} : { spPr: a }
			},
			shapeType: e.shapeType,
			...Pa(e),
			index: i,
			...n
		}];
	}
	return e.alg === "tx" ? [{
		point: Fa(e, t, r),
		shapeType: e.shapeType ?? "rect",
		...Pa(e),
		index: i,
		...n
	}] : [];
}
function Aa(e, t, n, r) {
	let i = ja(e.constrs), a = Ma(e), o = (e) => {
		let t = r.children(e.id, "node").map(o), n = t.length === 0 ? 0 : t.reduce((e, t) => e + t.units, 0) + i.sibSp * (t.length - 1);
		return {
			point: e,
			kids: t,
			units: Math.max(1, n),
			spread: n
		};
	}, s = r.children(t.id, "node").map(o);
	if (s.length === 0) return [];
	let c = s.reduce((e, t) => e + t.units, 0) + i.sibSp * (s.length - 1), l = (e) => 1 + e.kids.reduce((e, t) => Math.max(e, l(t)), 0), u = s.reduce((e, t) => Math.max(e, l(t)), 0), d = u * i.aspect + (u - 1) * i.sp;
	if (c <= 0 || d <= 0) return [];
	let f = Math.min(n.cx / c, n.cy / d), p = [], m = n.y + (n.cy - d * f) / 2, h = (e, t, n) => {
		p.push({
			point: e.point,
			shapeType: a?.shapeType ?? "rect",
			styleLbl: `node${Math.min(n, 4)}`,
			...a === void 0 ? {} : Na(a),
			index: n,
			x: t + (e.units * f - f) / 2,
			y: m + n * (i.aspect + i.sp) * f,
			cx: f,
			cy: i.aspect * f
		});
		let r = t + (e.units - e.spread) * f / 2;
		for (let t of e.kids) h(t, r, n + 1), r += (t.units + i.sibSp) * f;
	}, g = n.x + (n.cx - c * f) / 2;
	for (let e of s) h(e, g, 0), g += (e.units + i.sibSp) * f;
	return p;
}
function ja(e) {
	let t = .5, n = .21, r = .21;
	for (let i of e) i.refType === "w" && (i.type === "h" && i.refForName !== void 0 && (t = i.fact), i.type === "sp" && (n = i.fact), i.type === "sibSp" && (r = i.fact));
	return {
		aspect: t,
		sp: n,
		sibSp: r
	};
}
function Ma(e) {
	let t = (e) => {
		for (let n of e) {
			if (n.kind === "node" && n.alg === "tx") return n;
			let e = t(n.children);
			if (e) return e;
		}
	};
	return t(e.children);
}
function Na(e) {
	let t = e.algParams.get("txAnchorVert"), n = e.algParams.get("parTxLTRAlign");
	return {
		...t !== void 0 && t !== "" ? { anchor: t } : {},
		...n !== void 0 && n !== "" ? { align: n } : {}
	};
}
function Pa(e) {
	let t = oo(e.constrs, void 0, "primFontSz"), n = e.algParams.get("txAnchorVert"), r = e.algParams.get("parTxLTRAlign");
	return {
		...e.styleLbl === void 0 ? {} : { styleLbl: e.styleLbl },
		...co("fontSizePt", t),
		...so(e) ? { bulleted: !0 } : {},
		...e.hideGeom === !0 ? { hideGeom: !0 } : {},
		...n !== void 0 && n !== "" ? { anchor: n } : {},
		...r !== void 0 && r !== "" ? { align: r } : {},
		...e.shapeRotation === void 0 ? {} : { rotation60k: e.shapeRotation * 6e4 }
	};
}
function Fa(e, t, n) {
	return e.presOfPath ? Ia(e.presOfPath, t, n) : e.presOfAxis === "desOrSelf" ? za(t, n) : e.presOfAxis === "des" ? to(t, n.children(t.id, "node")) : t;
}
function Ia(e, t, n) {
	let r = [t];
	if (e.axis.forEach((t, i) => {
		let a = t === "ch" ? r.flatMap((e) => n.children(e.id, "node")) : t === "des" ? r.flatMap((e) => La(e, n)) : t === "self" ? r : [], o = Math.max(0, (e.st[i] ?? 1) - 1), s = e.cnt[i] ?? 0;
		r = a.slice(o, s === 0 ? a.length : o + s);
	}), r.length === 1) return r[0];
	let i = r.flatMap((e) => e.text ? L(e.text) : []), a = `${t.id}/${e.axis.join(".")}`;
	return i.length === 0 ? {
		id: a,
		type: "node"
	} : {
		id: a,
		type: "node",
		text: { "dgm:t": i }
	};
}
function La(e, t) {
	let n = [], r = (e) => {
		for (let i of t.children(e, "node")) n.push(i), r(i.id);
	};
	return r(e.id), n;
}
function Ra(e) {
	if (!e) return;
	let t = (R(e, "axis") ?? "").split(/\s+/u).filter((e) => e !== ""), n = (t) => (R(e, t) ?? "").split(/\s+/u).filter((e) => e !== "").map((e) => Number(e)), r = n("st"), i = n("cnt");
	if (t.length !== 0 && (t.length !== 1 || r.length !== 0 || i.length !== 0) && t.every((e) => e === "ch" || e === "des" || e === "self")) return {
		axis: t,
		st: r,
		cnt: i
	};
}
function za(e, t) {
	let n = e.text ? [...L(e.text)] : [], r = (e) => {
		for (let i of t.children(e, "node")) i.text && n.push(...L(i.text)), r(i.id);
	};
	return r(e.id), n.length === 0 ? e : {
		...e,
		text: { "dgm:t": n }
	};
}
function Ba(e, t) {
	let n = Number(e.algParams.get("ar") ?? "");
	if (!Number.isFinite(n) || n <= 0 || t.cx <= 0 || t.cy <= 0) return t;
	let r = Math.min(t.cx, t.cy * n), i = Math.min(t.cy, t.cx / n);
	return {
		x: t.x + (t.cx - r) / 2,
		y: t.y + (t.cy - i) / 2,
		cx: r,
		cy: i
	};
}
function Va(e, t, n, r, i, a = []) {
	let o = io(e);
	n = Ba(e, n);
	let s = (t) => {
		let r = /* @__PURE__ */ new Map();
		return o.map((i) => {
			let o = Wa(e.constrs, i.name, n, r, t, a);
			return r.set(i.name, o), o;
		});
	}, c = s(0);
	if (o.every((e) => Ha(a, e.name) !== void 0)) {
		let e = s(1).reduce((e, t) => Math.max(e, t.y - n.y + t.cy), 0);
		e > 0 && (c = s(n.cy / e));
	}
	let l = [];
	return o.forEach((e, n) => {
		let a = c[n];
		a && l.push(...ka(e, t, a, r, i));
	}), l;
}
function Ha(e, t) {
	for (let n of e) if (n.type === "h" && n.forName === t && n.refType === "primFontSz" && n.op === void 0) return n.fact;
}
function Ua(e) {
	return e.some((e) => e.type === "ctrX" || e.type === "ctrY" || e.type === "r" || e.type === "b" || (e.type === "l" || e.type === "t") && e.refType !== void 0 && e.refForName === void 0);
}
function Wa(e, t, n, r, i = 0, a = []) {
	let o = n.cx, s = n.cy, c, l, u = (e) => {
		let a = e.refForName === void 0 ? n : e.refForName === t ? {
			cx: o,
			cy: s
		} : r.get(e.refForName) ?? n;
		return (e.refType === "w" ? a.cx : e.refType === "h" ? a.cy : e.refType === "primFontSz" ? i : 0) * e.fact;
	}, d = [...a, ...e].filter((e) => e.forName === t);
	for (let e of d) {
		let t = u(e);
		switch (e.type) {
			case "w":
				o = e.op === "lte" ? Math.min(o, t) : t;
				break;
			case "h":
				s = e.op === "lte" ? Math.min(s, t) : t;
				break;
			case "l":
				c = n.x + t;
				break;
			case "r":
				c = n.x + t - o;
				break;
			case "t":
				l = n.y + t;
				break;
			case "b":
				l = n.y + t - s;
				break;
			case "ctrX":
				c = n.x + t - o / 2;
				break;
			case "ctrY": l = n.y + t - s / 2;
		}
	}
	return {
		x: c ?? n.x,
		y: l ?? n.y,
		cx: o,
		cy: s
	};
}
function Ga(e, t, n, r) {
	let i = io(e), a = e.algParams.get("ctrShpMap") === "fNode" ? i[0] : void 0, o = i[i.length - 1], s = r.children(t.id, "node"), c = a ? s[0] : void 0, l = c ? r.children(c.id, "node") : s;
	if (l.length === 0 || !o) return [];
	let u = l.length, d = Number(e.algParams.get("stAng") ?? "0"), f = Number(e.algParams.get("spanAng") ?? "360"), p = f / (Math.abs(f) >= 359.5 ? u : Math.max(1, u - 1)), m = ao(e.constrs, o.name, "w"), h = Ka(e.constrs, o.name), g = Math.sin(Math.PI / Math.max(2, u)), _ = Math.min(n.cx, n.cy), v = m !== void 0 && m < .99 ? {
		cx: n.cx * m,
		cy: n.cy * (ao(e.constrs, o.name, "h") ?? m)
	} : {
		cx: _ * g / (1 + h + g),
		cy: _ * g / (1 + h + g)
	}, y = Math.min((n.cx - v.cx) / 2, (n.cy - v.cy) / 2), b = n.x + n.cx / 2, x = n.y + n.cy / 2, S = [];
	return c && a && S.push(...$a(e, a.name, c, r, {
		x: b - v.cx / 2,
		y: x - v.cy / 2,
		cx: v.cx,
		cy: v.cy
	}, a.shapeType ?? "rect", 0)), l.forEach((t, n) => {
		let i = (d + n * p) * Math.PI / 180, a = b + y * Math.sin(i) - v.cx / 2, s = x - y * Math.cos(i) - v.cy / 2;
		S.push(...$a(e, o.name, t, r, {
			x: a,
			y: s,
			cx: v.cx,
			cy: v.cy
		}, o.shapeType ?? "rect", n));
	}), S;
}
function Ka(e, t) {
	for (let n of e) if (n.type === "sibSp" && (n.refForName === t || n.refForName === void 0)) return n.fact;
	return .5;
}
function qa(e, t, n, r) {
	let i = r.children(t.id, "node");
	if (i.length === 0) return [];
	let a = mo(e.children) ?? "node", o = fo(e.constrs, a), s = ho(e.children) ?? "rect", c = po(e), l = io(e), u = Ya(e), d = i.length, f = c ? 1 : e.alg === "snake" ? no(d, n.cx, n.cy, o.aspect, o.gap) : d, p = Math.ceil(d / f), m = n.cx / (f + Math.max(0, f - 1) * o.gap), h = m * o.gap, g = n.cy / (p + Math.max(0, p - 1) * o.gap), _ = g * o.gap, v = [];
	return i.forEach((t, i) => {
		let o = c ? Math.floor(i / p) : i % f, y = c ? i % p : Math.floor(i / f), b = c ? p : Math.min(f, d - y * f), x = b * m + Math.max(0, b - 1) * h, S = c ? 0 : (n.cx - x) / 2, C = {
			x: n.x + S + o * (m + h),
			y: n.y + y * (g + _),
			cx: m,
			cy: g
		};
		v.push(...l.length > 1 ? Xa(e, l, t, r, C, s, i, c) : $a(e, a, t, r, C, s, i));
		let w = c ? y === p - 1 : o === b - 1;
		u && !w && v.push(Ja(u, t, {
			x: c ? C.x : C.x + m,
			y: c ? C.y + g : C.y,
			cx: c ? m : h,
			cy: c ? _ : g
		}, c));
	}), v;
}
function Ja(e, t, n, r) {
	let { cx: i, cy: a } = n;
	for (let t of e.constrs) t.forName === void 0 && t.refType !== void 0 && (t.type === "h" && t.refType === "w" && (a = Math.min(n.cy, n.cx * t.fact)), t.type === "w" && t.refType === "h" && (i = Math.min(n.cx, n.cy * t.fact)));
	return {
		point: {
			id: `${t.id}/${e.name}`,
			type: "node"
		},
		shapeType: e.shapeType === "conn" || e.shapeType === void 0 ? r ? "downArrow" : "rightArrow" : e.shapeType,
		...Pa(e),
		...e.styleLbl === void 0 ? { styleLbl: "sibTrans2D1" } : {},
		index: 0,
		x: n.x + (n.cx - i) / 2,
		y: n.y + (n.cy - a) / 2,
		cx: i,
		cy: a
	};
}
function Ya(e) {
	for (let t of e.children) if (t.kind === "forEach") {
		for (let e of t.children) if (e.kind === "forEach" && e.ptType === "sibTrans") {
			for (let t of e.children) if (t.kind === "node" && t.shapeType !== void 0 && t.hideGeom !== !0) return t;
		}
	}
}
function Xa(e, t, n, r, i, a, o, s) {
	let c = t.map((t) => Qa(e, t) ?? 0), l = c.reduce((e, t) => e + Math.max(0, t), 0), u = c.map((e) => l > 0 ? Math.max(0, e) / l : 1 / t.length), d = [], f = s ? i.y : i.x;
	return t.forEach((t, c) => {
		let l = (s ? i.cy : i.cx) * (u[c] ?? 0);
		if (l > 0 && (t.alg !== "sp" || t.shapeType !== void 0)) {
			let c = {
				x: s ? i.x : f,
				y: s ? f : i.y,
				cx: s ? i.cx : l,
				cy: s ? l : i.cy
			};
			d.push(...$a(e, t.name, n, r, c, t.shapeType ?? a, o));
		}
		f += l;
	}), d;
}
function Za(e, t, n) {
	let r = io(t);
	if (r.length < 2) return;
	let i = r.map((n) => ao(t.constrs, n.name, "w") ?? ao(e.constrs, n.name, "w"));
	if (i.some((e) => e === void 0) || i.reduce((e, t) => e + (t ?? 0), 0) > .999) return;
	let a = [], o = 0;
	return r.forEach((e, t) => {
		let r = n * (i[t] ?? 0);
		a.push({
			box: e,
			x: o,
			cx: r
		}), o += r;
	}), a;
}
function Qa(e, t) {
	let n = uo(e, t.name) ?? ao(e.constrs, t.name, "h");
	if (n !== void 0) return n;
	for (let n of io(t)) {
		let t = uo(e, n.name) ?? ao(e.constrs, n.name, "h");
		if (t !== void 0) return t;
	}
}
function $a(e, t, n, r, i, a, o) {
	let s = ro(e.children, t), c = (s ? io(s) : []).filter((e) => e.alg !== "sp" || e.hideGeom !== !0), l = (t, n) => t === void 0 ? void 0 : oo(t.constrs, void 0, n) ?? oo(s?.constrs ?? [], t.name, n) ?? oo(e.constrs, t.name, n), u = c.length === 1 ? c[0] : s, d = () => [{
		point: u === void 0 ? n : Fa(u, n, r),
		shapeType: u?.shapeType ?? a,
		...u?.styleLbl === void 0 ? {} : { styleLbl: u.styleLbl },
		...co("fontSizePt", l(u, "primFontSz")),
		...u !== void 0 && so(u) ? { bulleted: !0 } : {},
		...u?.hideGeom === !0 ? { hideGeom: !0 } : {},
		...u === void 0 ? {} : Na(u),
		index: o,
		...i
	}];
	if (s?.alg === "composite" && c.length > 0 && Ua(s.constrs)) return Va(s, n, i, r, o, e.constrs);
	let f = s ? Za(e, s, i.cx) : void 0;
	if (s && f) {
		let t = [];
		for (let { box: s, x: c, cx: l } of f) (s.alg !== "sp" || s.hideGeom !== !0) && t.push(...$a(e, s.name, n, r, {
			...i,
			x: i.x + c,
			cx: l
		}, s.shapeType ?? a, o));
		if (t.length > 0) return t;
	}
	if (!s || c.length < 2) return d();
	let p = c.map((e) => ao(s.constrs, e.name, "w")), m = p.some((e) => e !== void 0 && e < .99), h = p.reduce((e, t) => e + (t ?? 0), 0);
	if (c.length > 2 && !(m && p.every((e) => e !== void 0) && Math.abs(h - 1) < .02)) return d();
	let g = r.children(n.id, "node"), _ = eo(m ? p : c.map((t) => ao(s.constrs, t.name, "h") ?? uo(e, t.name))), v = c.length === 2 ? lo(c[0], m ? i.cx * (_[0] ?? 1) : i.cx) : void 0;
	!m && v !== void 0 && (_[0] = Math.min(i.cy * (_[0] ?? .5), v) / i.cy, _[1] = 1 - _[0]);
	let y = [], b = m ? i.x : i.y;
	return c.forEach((e, t) => {
		let s = (m ? i.cx : i.cy) * (_[t] ?? .5), c = e.alg === "sp" && e.shapeType === void 0;
		s > 0 && !c && !(e.needsChildren && g.length === 0) && y.push({
			point: e.alg === "sp" ? {
				id: `${n.id}/${e.name}`,
				type: "node"
			} : e.presOfAxis === void 0 ? t === 0 ? n : to(n, g) : Fa(e, n, r),
			shapeType: t === 0 ? a : e.shapeType ?? "rect",
			...e.styleLbl === void 0 ? {} : { styleLbl: e.styleLbl },
			...co("fontSizePt", l(e, t === 0 ? "primFontSz" : "secFontSz")),
			...so(e) ? { bulleted: !0 } : {},
			...e.hideGeom === !0 ? { hideGeom: !0 } : {},
			...Na(e),
			index: o,
			x: m ? b : i.x,
			y: m ? i.y : b,
			cx: m ? s : i.cx,
			cy: m ? i.cy : s
		}), b += s;
	}), y.length > 0 ? y : d();
}
function eo(e) {
	let t = e.reduce((e, t) => e + (t ?? 0), 0);
	if (t > 1.001) return e.map((e) => (e ?? 0) / t);
	let n = e.filter((e) => e === void 0).length, r = Math.max(0, 1 - t) / Math.max(1, n);
	return e.map((e) => e ?? r);
}
function to(e, t) {
	let n = t.flatMap((e) => e.text ? L(e.text) : []);
	return n.length === 0 ? {
		id: `${e.id}/des`,
		type: "node"
	} : {
		id: `${e.id}/des`,
		type: "node",
		text: { "dgm:t": n }
	};
}
function no(e, t, n, r, i) {
	if (e <= 1) return 1;
	let a = e, o = Infinity;
	for (let s = 1; s <= e; s++) {
		let c = Math.ceil(e / s), l = t / (s + Math.max(0, s - 1) * i), u = n / (c + Math.max(0, c - 1) * i), d = Math.abs(Math.log(u / l / (r || 1)));
		d < o - 1e-9 && (o = d, a = s);
	}
	return a;
}
function ro(e, t) {
	for (let n of e) if (n.kind === "node") {
		if (n.name === t) return n;
		let e = ro(n.children, t);
		if (e) return e;
	} else {
		let e = ro(n.children, t);
		if (e) return e;
	}
}
function io(e) {
	let t = [];
	for (let n of e.children) if (n.kind === "node") t.push(n);
	else for (let e of n.children) e.kind === "node" && t.push(e);
	return t;
}
function ao(e, t, n) {
	for (let r of e) if (r.type === n && r.forName === t && r.refType === n && r.refForName === void 0) return r.fact;
}
function oo(e, t, n) {
	for (let r of e) if (r.type === n && r.forName === t) {
		if (r.val !== void 0) return r.val;
		if (r.refType === "primFontSz" && r.refForName !== void 0) {
			let t = oo(e, r.refForName, "primFontSz");
			if (t !== void 0) return t * (r.fact || 1);
		}
	}
	return n === "secFontSz" ? oo(e, t, "primFontSz") : void 0;
}
function so(e) {
	return Number(e.algParams.get("stBulletLvl") ?? "0") >= 1;
}
function co(e, t) {
	return t === void 0 ? {} : { [e]: t };
}
function lo(e, t) {
	for (let n of e?.constrs ?? []) if (n.type === "h" && n.refType === "w" && n.op === "lte") return t * n.fact;
}
function uo(e, t) {
	for (let n of e.constrs) if (n.type === "h" && n.forName === t && n.refType === "primFontSz") return n.fact;
}
function fo(e, t) {
	let n = .6, r = .1;
	for (let i of e) i.forName === t && i.type === "h" && i.refType === "w" && (n = i.fact), i.type === "w" && i.refForName === t && i.forName !== t && (r = i.fact);
	return {
		aspect: n,
		gap: r
	};
}
function po(e) {
	if (e.algParams.get("flowDir") === "col") return !0;
	let t = e.algParams.get("linDir");
	return t === "fromT" || t === "fromB";
}
function mo(e) {
	for (let t of e) {
		if (t.kind === "node") return t.name;
		let e = mo(t.children);
		if (e !== void 0) return e;
	}
}
function ho(e) {
	for (let t of e) {
		if (t.kind === "node") return t.shapeType ?? ho(t.children);
		let e = ho(t.children);
		if (e !== void 0) return e;
	}
}
function go(e, t) {
	let n = [], r = /* @__PURE__ */ new Set();
	for (let i of e) {
		if (!I(i, "dgm:choose")) {
			n.push(i);
			continue;
		}
		let e = L(i), a = e.find((e) => I(e, "dgm:if") && vo(e, t)) ?? e.find((e) => I(e, "dgm:else")) ?? e[0], o = a !== void 0 && I(a, "dgm:if") && xo(a), s = go(L(a), t);
		for (let e of s.flat) n.push(e), (o || s.guarded.has(e)) && r.add(e);
	}
	return {
		flat: n,
		guarded: r
	};
}
function _o(e, t) {
	let { flat: n, guarded: r } = go(L(e), t), i = n.find((e) => I(e, "dgm:alg")), a = n.find((e) => I(e, "dgm:shape")), o = n.find((e) => I(e, "dgm:constrLst")), s = /* @__PURE__ */ new Map();
	for (let e of i ? L(i) : []) {
		let t = R(e, "type"), n = R(e, "val");
		t !== void 0 && n !== void 0 && s.set(t, n);
	}
	let c = a ? R(a, "type") : void 0, l = R(e, "styleLbl"), u = n.find((e) => I(e, "dgm:presOf")), d = R(u, "axis"), f = Ra(u), p = a ? Number(R(a, "rot") ?? "") : NaN;
	return {
		kind: "node",
		name: R(e, "name") ?? "",
		...l !== void 0 && l !== "" ? { styleLbl: l } : {},
		needsChildren: !1,
		alg: wo(i),
		algParams: s,
		...c !== void 0 && c !== "" ? { shapeType: c } : {},
		...a !== void 0 && R(a, "hideGeom") === "1" ? { hideGeom: !0 } : {},
		...Number.isFinite(p) && p !== 0 ? { shapeRotation: p } : {},
		...d !== void 0 && d !== "" ? { presOfAxis: d } : {},
		...f ? { presOfPath: f } : {},
		constrs: Co(o),
		children: n.flatMap((e) => So(e, t, r.has(e)))
	};
}
function vo(e, t) {
	let n = R(e, "func"), r = (R(e, "axis") ?? "").split(/\s+/u).filter((e) => e !== "");
	return n === "maxDepth" ? bo(t.maxDepth, e, "gte") : n === "cnt" && r.length > 1 ? bo(yo(r, e, t), e, "gte") : !0;
}
function yo(e, t, n) {
	let r = (e) => (R(t, e) ?? "").split(/\s+/u).map((e) => Number(e)), i = r("st"), a = r("cnt"), o = (R(t, "ptType") ?? "").split(/\s+/u), s = [n.root];
	return e.forEach((e, t) => {
		if (e !== "ch" && e !== "des" || (o[t] === "node" || o[t] === void 0 ? "node" : void 0) === void 0) {
			s = [];
			return;
		}
		let r = s.flatMap((e) => n.data.children(e.id, "node")), c = Math.max(0, (i[t] ?? 1) - 1), l = a[t], u = l === void 0 || l === 0 ? r.length : l;
		s = r.slice(c, c + u);
	}), s.length;
}
function bo(e, t, n) {
	let r = Number(R(t, "val") ?? "0"), i = R(t, "op") ?? n;
	return i === "gte" ? e >= r : i === "gt" ? e > r : i === "lte" ? e <= r : i === "lt" ? e < r : i === "neq" ? e !== r : e === r;
}
function xo(e) {
	return R(e, "func") === "cnt" && R(e, "axis") === "ch" && R(e, "ptType") === "node" && (R(e, "op") ?? "gte") === "gte" && Number(R(e, "val") ?? "1") >= 1;
}
function So(e, t, n = !1) {
	if (I(e, "dgm:layoutNode")) return [{
		..._o(e, t),
		needsChildren: n
	}];
	if (I(e, "dgm:forEach")) {
		let r = go(L(e), t);
		return [{
			kind: "forEach",
			axis: R(e, "axis") ?? "",
			ptType: R(e, "ptType") ?? "",
			children: r.flat.flatMap((e) => So(e, t, n || r.guarded.has(e)))
		}];
	}
	return [];
}
function Co(e) {
	let t = [];
	for (let n of e ? L(e) : []) {
		if (!I(n, "dgm:constr")) continue;
		let e = R(n, "type");
		if (e === void 0) continue;
		let r = R(n, "forName"), i = R(n, "op"), a = R(n, "refType"), o = R(n, "refForName"), s = R(n, "val");
		t.push({
			type: e,
			...r === void 0 ? {} : { forName: r },
			...i === void 0 ? {} : { op: i },
			...a === void 0 ? {} : { refType: a },
			...o === void 0 ? {} : { refForName: o },
			fact: Number(R(n, "fact") ?? "1"),
			...s === void 0 ? {} : { val: Number(s) }
		});
	}
	return t;
}
function wo(e) {
	let t = e ? R(e, "type") : void 0;
	return t === "hierRoot" || t === "hierChild" ? "hier" : t === "snake" || t === "lin" || t === "sp" || t === "tx" || t === "composite" || t === "cycle" ? t : "other";
}
function To(e, t) {
	return e.find((e) => I(e, t) || F(e) === t);
}
// src/ream/core/drawingml/diagram/to-drawing.ts
var Eo = "xmlns:dsp=\"http://schemas.microsoft.com/office/drawing/2008/diagram\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\"";
function Do(e, t, n, r) {
	let i = ya(r).fill, a = i === void 0 ? "" : `<dsp:sp><dsp:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${K(t.cx)}" cy="${K(t.cy)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${i}<a:ln><a:noFill/></a:ln></dsp:spPr><dsp:txBody><a:bodyPr/><a:lstStyle/><a:p/></dsp:txBody></dsp:sp>`, o = e.map((e) => {
		let t = `<a:off x="${K(e.x)}" y="${K(e.y)}"/><a:ext cx="${K(e.cx)}" cy="${K(e.cy)}"/>`, r = ya(e.point.spPr), i = e.hideGeom === !0 ? "<a:noFill/><a:ln><a:noFill/></a:ln>" : (r.fill ?? n?.fill(e.styleLbl, e.index) ?? (n?.knows(e.styleLbl) === !0 ? "<a:noFill/>" : "<a:solidFill><a:schemeClr val=\"accent1\"/></a:solidFill>")) + (r.line ?? n?.line(e.styleLbl, e.index) ?? ""), a = n?.textFill(e.styleLbl, e.index);
		return `<dsp:sp><dsp:spPr><a:xfrm${e.rotation60k === void 0 ? "" : ` rot="${K(e.rotation60k)}"`}>${t}</a:xfrm><a:prstGeom prst="${Ao(e.shapeType)}"><a:avLst/></a:prstGeom>${i}</dsp:spPr><dsp:style><a:fontRef idx="minor"><a:schemeClr val="lt1"/></a:fontRef></dsp:style><dsp:txBody>${Oo(e, a)}</dsp:txBody></dsp:sp>`;
	}).join("");
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<dsp:drawing ${Eo}><dsp:spTree>${`<dsp:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${K(t.cx)}" cy="${K(t.cy)}"/><a:chOff x="0" y="0"/><a:chExt cx="${K(t.cx)}" cy="${K(t.cy)}"/></a:xfrm></dsp:grpSpPr>`}${a}${o}</dsp:spTree></dsp:drawing>`;
}
function Oo(e, t) {
	let n = [];
	for (let r of e.point.text ? L(e.point.text) : []) {
		if (!I(r, "a:p")) continue;
		let i = "";
		for (let n of L(r)) {
			if (I(n, "a:br")) {
				i += "<a:br/>";
				continue;
			}
			if (!I(n, "a:r")) continue;
			let r = H(L(n).find((e) => I(e, "a:t")));
			if (r !== "") {
				let a = L(n).find((e) => I(e, "a:rPr")), o = R(a, "sz"), s = o === void 0 ? e.fontSizePt === void 0 ? "" : ` sz="${Math.round(e.fontSizePt * 100)}"` : ` sz="${Ao(o)}"`, c = [
					"b",
					"i",
					"u"
				].map((e) => {
					let t = R(a, e);
					return t === void 0 ? "" : ` ${e}="${Ao(t)}"`;
				}).join(""), l = t === void 0 ? `<a:rPr lang="en-US"${s}${c}/>` : `<a:rPr lang="en-US"${s}${c}>${t}</a:rPr>`;
				i += `<a:r>${l}<a:t>${Ao(r)}</a:t></a:r>`;
			}
		}
		i !== "" && n.push(`<a:p>${ko(e, r)}${i}</a:p>`);
	}
	let r = `<a:bodyPr anchor="${e.anchor === void 0 ? "ctr" : Ao(e.anchor)}"${e.bulleted === !0 ? " anchorCtr=\"0\"" : ""}><a:normAutofit/></a:bodyPr><a:lstStyle/>`;
	return n.length > 0 ? r + n.join("") : `${r}<a:p/>`;
}
function ko(e, t) {
	let n = L(t).find((e) => I(e, "a:pPr")), r = L(n).find((e) => I(e, "a:buNone") || I(e, "a:buChar") || I(e, "a:buAutoNum")), i = r === void 0 ? e.bulleted === !0 : !I(r, "a:buNone"), a = R(n, "algn") ?? e.align ?? (i ? "l" : "ctr");
	if (!i) return `<a:pPr algn="${Ao(a)}"/>`;
	let o = R(n, "marL") ?? "171450", s = R(n, "indent") ?? "-171450", c = r !== void 0 && I(r, "a:buChar") ? R(r, "char") : void 0;
	return `<a:pPr algn="${Ao(a)}" marL="${Ao(o)}" indent="${Ao(s)}"><a:buChar char="${Ao(c ?? "•")}"/></a:pPr>`;
}
var K = (e) => Math.round(e);
function Ao(e) {
	return e.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;");
}
// src/ream/core/drawingml/diagram/run.ts
function jo(e, t) {
	for (let n of t(e)) {
		let e = U(n, "dsp:spTree");
		if (e && L(e).some((e) => I(e, "dsp:sp"))) return e;
	}
}
function Mo(e, t, n) {
	if (!e.layout) return;
	let r = new wa(n(e.data)), i = Oa(n(e.layout), r, t.cx, t.cy);
	if (i.length === 0) return;
	let a = Do(i, t, e.colors ? new _a(n(e.colors)) : void 0, r.background);
	for (let e of n(new TextEncoder().encode(a))) {
		let t = U(e, "dsp:spTree");
		if (t) return t;
	}
}
// src/ream/core/font/binary-reader.ts
var q = class {
	data;
	offset;
	constructor(e, t = 0) {
		this.data = e, this.offset = t;
	}
	seek(e) {
		this.offset = e;
	}
	skip(e) {
		this.offset += e;
	}
	u8() {
		return this.data[this.offset++];
	}
	u16() {
		let e = this.data, t = this.offset;
		return this.offset += 2, e[t] << 8 | e[t + 1];
	}
	i16() {
		let e = this.u16();
		return e >= 32768 ? e - 65536 : e;
	}
	u32() {
		let e = this.data, t = this.offset;
		return this.offset += 4, e[t] * 16777216 + (e[t + 1] << 16 | e[t + 2] << 8 | e[t + 3]);
	}
	i32() {
		let e = this.u32();
		return e >= 2147483648 ? e - 4294967296 : e;
	}
	tag() {
		let e = this.data, t = this.offset;
		return this.offset += 4, String.fromCharCode(e[t], e[t + 1], e[t + 2], e[t + 3]);
	}
}, No = /* @__PURE__ */ new Set([
	1570,
	1571,
	1572,
	1573,
	1575,
	1577,
	1583,
	1584,
	1585,
	1586,
	1608,
	1649,
	1650,
	1651,
	1653,
	1654,
	1655,
	1672,
	1673,
	1674,
	1675,
	1676,
	1677,
	1678,
	1679,
	1680,
	1681,
	1682,
	1683,
	1684,
	1685,
	1686,
	1687,
	1688,
	1689,
	1728,
	1731,
	1732,
	1733,
	1734,
	1735,
	1736,
	1737,
	1738,
	1739,
	1741,
	1743,
	1746,
	1747,
	1749,
	1774,
	1775
]);
function Po(e) {
	return e >= 1552 && e <= 1562 || e >= 1611 && e <= 1631 || e === 1648 || e >= 1750 && e <= 1756 || e >= 1759 && e <= 1764 || e === 1767 || e === 1768 || e >= 1770 && e <= 1773;
}
function Fo(e) {
	return e === 1600 || e === 8205 ? "C" : e === 8204 ? "U" : Po(e) ? "T" : No.has(e) ? "R" : e >= 1568 && e <= 1610 || e >= 1646 && e <= 1747 || e === 1791 ? "D" : "U";
}
var Io = (e) => e === "R" || e === "D" || e === "C", Lo = (e) => e === "L" || e === "D" || e === "C";
function Ro(e) {
	let t = e.map(Fo), n = Array(e.length).fill("isol"), r = Array(e.length).fill(-1), i = Array(e.length).fill(-1), a = -1;
	for (let n = 0; n < e.length; n++) r[n] = a, t[n] !== "T" && (a = n);
	let o = -1;
	for (let n = e.length - 1; n >= 0; n--) i[n] = o, t[n] !== "T" && (o = n);
	for (let a = 0; a < e.length; a++) {
		let e = t[a];
		if (e === "U" || e === "T") continue;
		let o = r[a], s = i[a], c = Io(e) && o >= 0 && Lo(t[o]), l = Lo(e) && s >= 0 && Io(t[s]);
		n[a] = c && l ? "medi" : c ? "fina" : l ? "init" : "isol";
	}
	return n;
}
// src/ream/core/font/opentype-layout.ts
var zo = {
	init: /* @__PURE__ */ new Map(),
	medi: /* @__PURE__ */ new Map(),
	fina: /* @__PURE__ */ new Map()
};
function Bo(e, t) {
	if (!t) return /* @__PURE__ */ new Map();
	try {
		let n = Go(e, t, ["liga", "clig"]), r = /* @__PURE__ */ new Map();
		for (let t of n) Ko(e, t, (t, n) => {
			t === 4 && qo(e, n, r);
		});
		return r;
	} catch {
		return /* @__PURE__ */ new Map();
	}
}
function Vo(e, t) {
	if (!t) return /* @__PURE__ */ new Map();
	try {
		let n = Go(e, t, ["kern"]), r = /* @__PURE__ */ new Map();
		for (let t of n) Ko(e, t, (t, n) => {
			if (t === 2 && Yo(e, n, r), t === 9) {
				let t = new q(e, n);
				if (t.u16() !== 1) return;
				let i = t.u16(), a = t.u32();
				i === 2 && Yo(e, n + a, r);
			}
		});
		return r;
	} catch {
		return /* @__PURE__ */ new Map();
	}
}
function Ho(e, t) {
	if (!t) return /* @__PURE__ */ new Map();
	try {
		let n = /* @__PURE__ */ new Map(), r = new q(e, t.offset);
		if (r.u16() !== 0) return n;
		let i = r.u16(), a = t.offset + 4;
		for (let t = 0; t < i; t++) {
			let t = new q(e, a);
			t.u16();
			let r = t.u16(), i = t.u16();
			if ((i & 15) == 1 && !(i >> 8)) {
				let e = t.u16();
				t.skip(6);
				for (let r = 0; r < e; r++) {
					let e = t.u16(), r = t.u16(), i = t.i16(), a = `${e},${r}`;
					i !== 0 && !n.has(a) && n.set(a, i);
				}
			}
			if (r < 6) break;
			a += r;
		}
		return n;
	} catch {
		return /* @__PURE__ */ new Map();
	}
}
function Uo(e, t) {
	if (!t) return zo;
	try {
		let n = (n) => {
			let r = /* @__PURE__ */ new Map();
			for (let i of Go(e, t, [n])) Ko(e, i, (t, n) => {
				t === 1 && Wo(e, n, r);
			});
			return r;
		}, r = {
			init: n("init"),
			medi: n("medi"),
			fina: n("fina")
		};
		return r.init.size === 0 && r.medi.size === 0 && r.fina.size === 0 ? zo : r;
	} catch {
		return zo;
	}
}
function Wo(e, t, n) {
	let r = new q(e, t), i = r.u16(), a = ts(e, t + r.u16());
	if (i === 1) {
		let e = r.u16(), t = e >= 32768 ? e - 65536 : e;
		for (let e of a) n.set(e, e + t & 65535);
	} else if (i === 2) {
		let e = r.u16();
		for (let t = 0; t < e; t++) {
			let e = r.u16();
			t < a.length && n.set(a[t], e);
		}
	}
}
function Go(e, t, n) {
	let r = t.offset, i = new q(e, r);
	i.u16(), i.u16(), i.u16();
	let a = i.u16(), o = i.u16(), s = r + a, c = /* @__PURE__ */ new Set();
	{
		let t = new q(e, s), r = t.u16();
		for (let i = 0; i < r; i++) {
			let r = t.tag(), i = t.u16();
			if (n.includes(r)) {
				let t = new q(e, s + i);
				t.u16();
				let n = t.u16();
				for (let e = 0; e < n; e++) c.add(t.u16());
			}
		}
	}
	let l = r + o, u = new q(e, l), d = u.u16(), f = [];
	for (let e = 0; e < d; e++) {
		let e = u.u16();
		f.push(l + e);
	}
	let p = [], m = /* @__PURE__ */ new Set();
	for (let e of c) {
		let t = f[e];
		t !== void 0 && !m.has(t) && (m.add(t), p.push(t));
	}
	return p;
}
function Ko(e, t, n) {
	let r = new q(e, t), i = r.u16();
	r.u16();
	let a = r.u16();
	for (let e = 0; e < a; e++) n(i, t + r.u16());
}
function qo(e, t, n) {
	let r = new q(e, t);
	if (r.u16() !== 1) return;
	let i = r.u16(), a = r.u16(), o = Array(a);
	for (let e = 0; e < a; e++) o[e] = r.u16();
	let s = ts(e, t + i);
	for (let r = 0; r < a; r++) {
		let i = s[r];
		i !== void 0 && Jo(e, t + o[r], i, n);
	}
}
function Jo(e, t, n, r) {
	let i = new q(e, t), a = i.u16(), o = Array(a);
	for (let e = 0; e < a; e++) o[e] = i.u16();
	for (let i = 0; i < a; i++) {
		let a = new q(e, t + o[i]), s = a.u16(), c = a.u16(), l = [n];
		for (let e = 1; e < c; e++) l.push(a.u16());
		r.set(l.join(","), s);
	}
}
function Yo(e, t, n) {
	let r = new q(e, t).u16();
	r === 1 ? Xo(e, t, n) : r === 2 && Zo(e, t, n);
}
function Xo(e, t, n) {
	let r = new q(e, t);
	r.u16();
	let i = r.u16(), a = r.u16(), o = r.u16(), s = r.u16(), c = Array(s);
	for (let e = 0; e < s; e++) c[e] = r.u16();
	let l = Qo(a), u = Qo(o), d = ts(e, t + i);
	for (let r = 0; r < s; r++) {
		let i = d[r];
		if (i === void 0) continue;
		let s = new q(e, t + c[r]), f = s.u16();
		for (let e = 0; e < f; e++) {
			let e = s.u16(), t = $o(s, a);
			s.skip(l - es(a));
			let r = $o(s, o);
			s.skip(u - es(o));
			let c = t === 0 ? r : t;
			c !== 0 && n.set(`${i},${e}`, c);
		}
	}
}
function Zo(e, t, n) {
	let r = new q(e, t);
	r.u16();
	let i = r.u16(), a = r.u16(), o = r.u16(), s = r.u16(), c = r.u16(), l = r.u16(), u = r.u16(), d = Qo(a), f = Qo(o), p = d + f, m = ts(e, t + i), h = ns(e, t + s), g = ns(e, t + c), _ = r.offset;
	for (let t = 0; t < l; t++) for (let r = 0; r < u; r++) {
		let i = new q(e, _ + (t * u + r) * p), s = $o(i, a);
		i.skip(d - es(a));
		let c = $o(i, o);
		i.skip(f - es(o));
		let l = s === 0 ? c : s;
		if (l === 0) continue;
		let v = rs(m, h, t), y = rs(void 0, g, r);
		for (let e of v) for (let t of y) n.set(`${e},${t}`, l);
	}
}
function Qo(e) {
	let t = e, n = 0;
	for (; t;) n += t & 1, t >>>= 1;
	return n * 2;
}
function $o(e, t) {
	return t & 1 && e.i16(), t & 2 && e.i16(), t & 4 ? e.i16() : 0;
}
function es(e) {
	let t = 0;
	return e & 1 && (t += 2), e & 2 && (t += 2), e & 4 && (t += 2), t;
}
function ts(e, t) {
	let n = new q(e, t), r = n.u16();
	if (r === 1) {
		let e = n.u16(), t = Array(e);
		for (let r = 0; r < e; r++) t[r] = n.u16();
		return t;
	}
	if (r === 2) {
		let e = n.u16(), t = [];
		for (let r = 0; r < e; r++) {
			let e = n.u16(), r = n.u16();
			n.u16();
			for (let n = e; n <= r; n++) t.push(n);
		}
		return t;
	}
	return [];
}
function ns(e, t) {
	let n = new q(e, t), r = n.u16(), i = /* @__PURE__ */ new Map();
	if (r === 1) {
		let e = n.u16(), t = n.u16();
		for (let r = 0; r < t; r++) {
			let t = n.u16();
			t !== 0 && i.set(e + r, t);
		}
	} else if (r === 2) {
		let e = n.u16();
		for (let t = 0; t < e; t++) {
			let e = n.u16(), t = n.u16(), r = n.u16();
			if (r !== 0) for (let n = e; n <= t; n++) i.set(n, r);
		}
	}
	return i;
}
function rs(e, t, n) {
	if (e) {
		let r = [];
		for (let i of e) (t.get(i) ?? 0) === n && r.push(i);
		return r;
	}
	let r = [];
	for (let [e, i] of t) i === n && r.push(e);
	return r;
}
function is(e, t, n, r, i, a = zo) {
	let o = [];
	for (let t of e) o.push(t.codePointAt(0));
	let s = o.map(t);
	if (a.init.size + a.medi.size + a.fina.size > 0) {
		let e = Ro(o);
		for (let t = 0; t < s.length; t++) {
			let n = (e[t] === "init" ? a.init : e[t] === "medi" ? a.medi : e[t] === "fina" ? a.fina : void 0)?.get(s[t]);
			n !== void 0 && (s[t] = n);
		}
	}
	let c = [], l = 0;
	for (; l < s.length;) {
		let e = 1, t = s[l], n = Math.min(4, s.length - l);
		for (let i = 2; i <= n; i++) {
			let n = s.slice(l, l + i).join(","), a = r.get(n);
			a !== void 0 && i > e && (e = i, t = a);
		}
		c.push(t), l += e;
	}
	let u = Array(c.length);
	for (let e = 0; e < c.length; e++) {
		let t = c[e];
		u[e] = n[t] ?? 0;
	}
	for (let e = 1; e < c.length; e++) {
		let t = i.get(`${c[e - 1]},${c[e]}`);
		t !== void 0 && t !== 0 && (u[e - 1] += t);
	}
	return {
		gids: c,
		advances: u
	};
}
// src/ream/core/font/ttf-parser.ts
var as = 65536, os = 1330926671, ss = 1953658213;
function cs(e) {
	let t = new q(e), n = t.u32();
	if (n !== as && n !== os && n !== ss) throw Error(`Not a TrueType or OpenType font (sfntVersion=0x${n.toString(16).padStart(8, "0")})`);
	let r = t.u16();
	t.skip(6);
	let i = /* @__PURE__ */ new Map();
	for (let e = 0; e < r; e++) {
		let e = t.tag();
		t.u32();
		let n = t.u32(), r = t.u32();
		i.set(e, {
			offset: n,
			length: r
		});
	}
	let a = (e) => {
		let t = i.get(e);
		if (!t) throw Error(`TTF missing required table: ${e}`);
		return t;
	}, o = a("head");
	t.seek(o.offset + 18);
	let s = t.u16();
	t.skip(16);
	let c = t.i16(), l = t.i16(), u = t.i16(), d = t.i16();
	t.skip(6);
	let f = t.i16();
	if (f !== 0 && f !== 1) throw Error(`Invalid head.indexToLocFormat: ${f}`);
	let p = f, m = a("hhea");
	t.seek(m.offset + 4);
	let h = t.i16(), g = t.i16(), _ = t.i16();
	t.skip(24);
	let v = t.u16(), y = a("maxp");
	t.seek(y.offset + 4);
	let b = t.u16(), x = a("hmtx");
	t.seek(x.offset);
	let S = Array(b), C = 0, w = Math.min(v, b);
	for (let e = 0; e < w; e++) C = t.u16(), t.skip(2), S[e] = C;
	for (let e = w; e < b; e++) S[e] = C;
	let ee = fs(e, a("cmap").offset), T = (e) => e === us && ee(ds) || ee(e), te = hs(e, a("name").offset), ne = 0, re = !1, E = i.get("post");
	E && (t.seek(E.offset), t.skip(4), ne = t.i32() / 65536, t.skip(4), re = t.u32() !== 0);
	let D = 0, ie = 0, ae = !1, oe = 400, se = h, ce = g, le = _, ue = Math.abs(h), de = Math.abs(g), fe = !1, O = i.get("OS/2");
	if (O) {
		t.seek(O.offset);
		let e = t.u16();
		t.skip(2), oe = t.u16(), t.seek(O.offset + 62);
		let n = t.u16();
		ae = !!(n & 1), fe = !!(n & 128), O.length >= 78 && (t.seek(O.offset + 68), se = t.i16(), ce = t.i16(), le = t.i16(), ue = t.u16(), de = t.u16()), e >= 2 && O.length >= 90 && (t.seek(O.offset + 86), ie = t.i16(), D = t.i16());
	}
	D === 0 && (D = Math.round(h * .7)), ie === 0 && (ie = Math.round(h * .5));
	let k = 0;
	re && (k |= 1), k |= 32, (ae || ne !== 0) && (k |= 64);
	let pe = oe > 500 ? 120 : 80, me = ls(e, i, b, p), he = Bo(e, i.get("GSUB")), ge = Vo(e, i.get("GPOS")), A = ge.size > 0 ? ge : Ho(e, i.get("kern")), _e = Uo(e, i.get("GSUB"));
	return {
		raw: e,
		sfntVersion: n,
		tables: i,
		postScriptName: te,
		unitsPerEm: s,
		fontBBox: [
			c,
			l,
			u,
			d
		],
		ascender: h,
		descender: g,
		lineGap: _,
		capHeight: D,
		xHeight: ie,
		vmetrics: {
			typoAscent: se,
			typoDescent: ce,
			typoLineGap: le,
			winAscent: ue,
			winDescent: de,
			useTypoMetrics: fe
		},
		italicAngle: ne,
		stemV: pe,
		flags: k,
		numGlyphs: b,
		indexToLocFormat: p,
		glyphOffsets: me,
		advanceWidths: S,
		glyphForCodepoint: T,
		ligatures: he,
		kerning: A,
		joiningForms: _e
	};
}
function ls(e, t, n, r) {
	let i = t.get("loca");
	if (!i) return [];
	let a = new q(e, i.offset), o = Array(n + 1);
	if (r === 0) for (let e = 0; e <= n; e++) o[e] = a.u16() * 2;
	else for (let e = 0; e <= n; e++) o[e] = a.u32();
	return o;
}
var us = 8209, ds = 45;
function fs(e, t) {
	let n = new q(e, t);
	n.u16();
	let r = n.u16(), i = [];
	for (let a = 0; a < r; a++) {
		let r = n.u16(), a = n.u16(), o = t + n.u32(), s = new q(e, o).u16();
		i.push({
			platform: r,
			encoding: a,
			absoluteOffset: o,
			format: s
		});
	}
	let a = [
		{
			platform: 3,
			encoding: 10
		},
		{
			platform: 0,
			encoding: 4
		},
		{
			platform: 0,
			encoding: 6
		},
		{
			platform: 3,
			encoding: 1
		},
		{
			platform: 0,
			encoding: 3
		},
		{
			platform: 0,
			encoding: 1
		},
		{
			platform: 0,
			encoding: 0
		}
	], o;
	for (let e of a) if (o = i.find((t) => t.platform === e.platform && t.encoding === e.encoding), o) break;
	if (o ||= i[0], !o) return () => 0;
	if (o.format === 4) return ps(e, o.absoluteOffset);
	if (o.format === 12) return ms(e, o.absoluteOffset);
	throw Error(`Unsupported cmap subtable format: ${o.format}`);
}
function ps(e, t) {
	let n = new q(e, t);
	n.u16(), n.u16(), n.u16();
	let r = n.u16() >> 1;
	n.skip(6);
	let i = new Uint16Array(r);
	for (let e = 0; e < r; e++) i[e] = n.u16();
	n.u16();
	let a = new Uint16Array(r);
	for (let e = 0; e < r; e++) a[e] = n.u16();
	let o = new Int16Array(r);
	for (let e = 0; e < r; e++) o[e] = n.i16();
	let s = n.offset, c = new Uint16Array(r);
	for (let e = 0; e < r; e++) c[e] = n.u16();
	return (t) => {
		if (t > 65535) return 0;
		let n = -1;
		for (let e = 0; e < r; e++) if (i[e] >= t) {
			n = e;
			break;
		}
		if (n < 0 || a[n] > t) return 0;
		if (c[n] === 0) return t + o[n] & 65535;
		let l = new q(e, s + n * 2 + c[n] + (t - a[n]) * 2).u16();
		return l === 0 ? 0 : l + o[n] & 65535;
	};
}
function ms(e, t) {
	let n = new q(e, t);
	n.u16(), n.u16(), n.u32(), n.u32();
	let r = n.u32(), i = new Uint32Array(r), a = new Uint32Array(r), o = new Uint32Array(r);
	for (let e = 0; e < r; e++) i[e] = n.u32(), a[e] = n.u32(), o[e] = n.u32();
	return (e) => {
		let t = 0, n = r - 1;
		for (; t <= n;) {
			let r = t + n >>> 1;
			if (e < i[r]) n = r - 1;
			else if (e > a[r]) t = r + 1;
			else return o[r] + (e - i[r]);
		}
		return 0;
	};
}
function hs(e, t) {
	let n = new q(e, t);
	n.u16();
	let r = n.u16(), i = t + n.u16(), a = [];
	for (let e = 0; e < r; e++) a.push({
		platform: n.u16(),
		encoding: n.u16(),
		language: n.u16(),
		nameId: n.u16(),
		length: n.u16(),
		stringOffset: n.u16()
	});
	let o = [
		(e) => e.platform === 3 && e.encoding === 1 && e.language === 1033,
		(e) => e.platform === 3 && e.encoding === 1,
		(e) => e.platform === 1 && e.encoding === 0 && e.language === 0,
		(e) => e.platform === 0,
		() => !0
	];
	for (let t of o) {
		let n = a.find((e) => e.nameId === 6 && t(e));
		if (n) return gs(e, i + n.stringOffset, n.length, n.platform);
	}
	throw Error("TTF name table missing PostScript name (nameID 6)");
}
function gs(e, t, n, r) {
	let i = e.subarray(t, t + n);
	return r === 1 ? new TextDecoder("macintosh", { fatal: !1 }).decode(i) : new TextDecoder("utf-16be", { fatal: !1 }).decode(i);
}
// src/ream/core/font/font-registry.ts
function _s(e, t, n) {
	return (t && n ? [
		"boldItalic",
		"bold",
		"italic",
		"regular"
	] : t ? ["bold", "regular"] : n ? ["italic", "regular"] : ["regular"]).find(e);
}
var vs = class e {
	fonts;
	constructor(e) {
		this.fonts = e;
	}
	static fromBytes(t) {
		let n = /* @__PURE__ */ new Map();
		return n.set("regular", cs(t.regular)), t.bold && n.set("bold", cs(t.bold)), t.italic && n.set("italic", cs(t.italic)), t.boldItalic && n.set("boldItalic", cs(t.boldItalic)), new e(n);
	}
	resolveByStyle(e, t) {
		let n = _s((e) => this.fonts.has(e), e, t), r = n ? this.fonts.get(n) : void 0;
		if (!n || !r) throw Error("FontRegistry has no regular font");
		return {
			variant: n,
			parsed: r
		};
	}
	entries() {
		return this.fonts.entries();
	}
	hasVariant(e) {
		return this.fonts.has(e);
	}
}, ys = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/font", bs = [
	["p:regular", "regular"],
	["p:bold", "bold"],
	["p:italic", "italic"],
	["p:boldItalic", "boldItalic"]
], xs = /* @__PURE__ */ new Set([
	65536,
	131073,
	131074
]);
function Ss(e) {
	if (ws(e)) return {
		kind: "font",
		bytes: e
	};
	if (e.length < 82) return { kind: "unreadable" };
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = t.getUint32(0, !0), r = t.getUint32(8, !0), i = t.getUint32(12, !0);
	if (n !== e.length || !xs.has(r)) return { kind: "unreadable" };
	if (i & 268435460) return { kind: "compressed" };
	let a = 82;
	for (let n = 0; n < 4; n++) {
		if (a + 2 > e.length) return { kind: "unreadable" };
		a += 2 + t.getUint16(a, !0) + 2;
	}
	if (r !== 65536) {
		if (a + 2 > e.length) return { kind: "unreadable" };
		a += 2 + t.getUint16(a, !0), a = e.length - t.getUint32(4, !0);
	}
	let o = e.subarray(a);
	return ws(o) ? {
		kind: "font",
		bytes: o
	} : { kind: "unreadable" };
}
function Cs(e, t, n, r) {
	let i = /* @__PURE__ */ new Map(), a = n ? L(n).find((e) => I(e, "p:embeddedFontLst")) : void 0;
	if (!a) return i;
	let o = new Map(e.getPartRelationships(t).map((e) => [e.id, e]));
	for (let n of L(a).filter((e) => I(e, "p:embeddedFont"))) {
		let a = {}, s = !1;
		for (let [r, i] of bs) {
			let c = L(n).find((e) => I(e, r)), l = c ? R(c, "r:id") : void 0, u = l === void 0 ? void 0 : o.get(l);
			if (!u || u.type !== ys) continue;
			let d = e.resolveRelatedPart(t, u);
			if (!d) continue;
			let f = Ss(d.data);
			f.kind === "compressed" && (s = !0), f.kind === "font" && (a[i] = f.bytes);
		}
		let c = L(n).find((e) => I(e, "p:font")), l = (c ? R(c, "typeface") : void 0)?.trim() ?? "";
		if (a.regular) try {
			i.set(l.toLowerCase(), vs.fromBytes({
				...a,
				regular: a.regular
			}));
			continue;
		} catch {}
		s && r({
			feature: "font",
			detail: `the deck embeds ${l || "a font"}, packed with MicroType Express (EOT TTEMBED_TTCOMPRESSED); it renders in a substitute`,
			severity: "substituted"
		});
	}
	return i;
}
function ws(e) {
	if (e.length < 4) return !1;
	let t = (e[0] << 24 | e[1] << 16 | e[2] << 8 | e[3]) >>> 0;
	return t === 65536 || t === 1330926671 || t === 1953658213 || t === 1953784678;
}
// src/ream/pptx/preset-table-styles.ts
var Ts = /* @__PURE__ */ new Map([
	["{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}", "<a:tblStyle styleId=\"{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}\" styleName=\"Medium Style 2 - Accent 1\"><a:wholeTbl><a:tcTxStyle><a:fontRef idx=\"minor\"><a:prstClr val=\"black\"/></a:fontRef><a:schemeClr val=\"dk1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:left><a:right><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:right><a:top><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val=\"accent1\"><a:tint val=\"20000\"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val=\"accent1\"><a:tint val=\"40000\"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band2H><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val=\"accent1\"><a:tint val=\"40000\"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:band2V><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2V><a:lastCol><a:tcTxStyle b=\"on\"><a:fontRef idx=\"minor\"><a:prstClr val=\"black\"/></a:fontRef><a:schemeClr val=\"lt1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val=\"accent1\"/></a:solidFill></a:fill></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b=\"on\"><a:fontRef idx=\"minor\"><a:prstClr val=\"black\"/></a:fontRef><a:schemeClr val=\"lt1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val=\"accent1\"/></a:solidFill></a:fill></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b=\"on\"><a:fontRef idx=\"minor\"><a:prstClr val=\"black\"/></a:fontRef><a:schemeClr val=\"lt1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:top><a:ln w=\"38100\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val=\"accent1\"/></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b=\"on\"><a:fontRef idx=\"minor\"><a:prstClr val=\"black\"/></a:fontRef><a:schemeClr val=\"lt1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:bottom><a:ln w=\"38100\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:solidFill><a:schemeClr val=\"accent1\"/></a:solidFill></a:fill></a:tcStyle></a:firstRow></a:tblStyle>"],
	["{073A0DAA-6AF3-43AB-8588-CEC1D06C72B9}", "<a:tblStyle styleId=\"{073A0DAA-6AF3-43AB-8588-CEC1D06C72B9}\" styleName=\"Medium Style 2\"><a:wholeTbl><a:tcTxStyle><a:fontRef idx=\"minor\"><a:prstClr val=\"black\"/></a:fontRef><a:schemeClr val=\"dk1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:left><a:right><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:right><a:top><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:insideV></a:tcBdr><a:fill><a:solidFill><a:schemeClr val=\"dk1\"><a:tint val=\"20000\"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:wholeTbl><a:band1H><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val=\"dk1\"><a:tint val=\"40000\"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1H><a:band2H><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2H><a:band1V><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val=\"dk1\"><a:tint val=\"40000\"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:band1V><a:band2V><a:tcStyle><a:tcBdr/></a:tcStyle></a:band2V><a:lastCol><a:tcTxStyle b=\"on\"><a:fontRef idx=\"minor\"><a:prstClr val=\"black\"/></a:fontRef><a:schemeClr val=\"lt1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val=\"dk1\"/></a:solidFill></a:fill></a:tcStyle></a:lastCol><a:firstCol><a:tcTxStyle b=\"on\"><a:fontRef idx=\"minor\"><a:prstClr val=\"black\"/></a:fontRef><a:schemeClr val=\"lt1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr/><a:fill><a:solidFill><a:schemeClr val=\"dk1\"/></a:solidFill></a:fill></a:tcStyle></a:firstCol><a:lastRow><a:tcTxStyle b=\"on\"><a:fontRef idx=\"minor\"><a:prstClr val=\"black\"/></a:fontRef><a:schemeClr val=\"lt1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:top><a:ln w=\"38100\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:top></a:tcBdr><a:fill><a:solidFill><a:schemeClr val=\"dk1\"/></a:solidFill></a:fill></a:tcStyle></a:lastRow><a:firstRow><a:tcTxStyle b=\"on\"><a:fontRef idx=\"minor\"><a:prstClr val=\"black\"/></a:fontRef><a:schemeClr val=\"lt1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:bottom><a:ln w=\"38100\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"lt1\"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:solidFill><a:schemeClr val=\"dk1\"/></a:solidFill></a:fill></a:tcStyle></a:firstRow></a:tblStyle>"],
	["{5940675A-B579-460E-94D1-54222C63F5DA}", "<a:tblStyle styleId=\"{5940675A-B579-460E-94D1-54222C63F5DA}\" styleName=\"No Style, Table Grid\"><a:wholeTbl><a:tcTxStyle><a:fontRef idx=\"minor\"><a:scrgbClr r=\"0\" g=\"0\" b=\"0\"/></a:fontRef><a:schemeClr val=\"tx1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill></a:ln></a:left><a:right><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill></a:ln></a:right><a:top><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln w=\"12700\" cmpd=\"sng\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl></a:tblStyle>"],
	["{2D5ABB26-0587-4C30-8999-92F81FD0307C}", "<a:tblStyle styleId=\"{2D5ABB26-0587-4C30-8999-92F81FD0307C}\" styleName=\"No Style, No Grid\"><a:wholeTbl><a:tcTxStyle><a:fontRef idx=\"minor\"><a:scrgbClr r=\"0\" g=\"0\" b=\"0\"/></a:fontRef><a:schemeClr val=\"tx1\"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln><a:noFill/></a:ln></a:top><a:bottom><a:ln><a:noFill/></a:ln></a:bottom><a:insideH><a:ln><a:noFill/></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl></a:tblStyle>"]
]), Es = /* @__PURE__ */ new Map();
function Ds(e, t) {
	let n = Es.get(e);
	if (n !== void 0 || Es.has(e)) return n;
	let r = Ts.get(e), i = r ? t(r).find((t) => I(t, "a:tblStyle") && R(t, "styleId") === e) : void 0;
	return Es.set(e, i), i;
}
// src/ream/core/style-cascade/types.ts
var Os = {
	bold: !1,
	italic: !1,
	underline: "none",
	strike: !1,
	caps: !1,
	smallCaps: !1,
	fontSizePt: je(22),
	colorHex: "000000",
	fontFamily: {},
	verticalAlign: "baseline",
	rtl: !1
}, ks = {
	alignment: "left",
	spacingBefore: Ae(0),
	spacingAfter: Ae(0),
	spacingLine: Ae(240),
	spacingLineRule: "auto",
	indentLeft: Ae(0),
	indentRight: Ae(0),
	indentFirstLine: Ae(0),
	pageBreakBefore: !1,
	keepNext: !1,
	keepLines: !1,
	widowControl: !0,
	contextualSpacing: !1,
	tabs: [],
	bidi: !1
}, As = {
	defaultRunProperties: {},
	defaultParagraphProperties: {},
	styles: /* @__PURE__ */ new Map()
}, js = /* @__PURE__ */ new WeakMap();
function Ms(e, t, n) {
	let r = js.get(n);
	r || (r = /* @__PURE__ */ new WeakMap(), js.set(n, r));
	let i = r.get(e);
	i || (i = /* @__PURE__ */ new WeakMap(), r.set(e, i));
	let a = i.get(t);
	if (a) return a;
	let o = Ns(e, t, n);
	return i.set(t, o), o;
}
function Ns(e, t, n) {
	let r = Bs(Os, n.defaultRunProperties);
	t.inheritedRun && (r = Bs(r, t.inheritedRun));
	let i = t.styleId ?? Rs(n);
	if (i) {
		let e = zs(i, n);
		r = Bs(r, e.rPr);
	}
	if (e.styleId) {
		let t = zs(e.styleId, n);
		r = Bs(r, t.rPr);
	}
	return Bs(r, e);
}
var Ps = /* @__PURE__ */ new WeakMap();
function Fs(e, t) {
	let n = Ps.get(t);
	n || (n = /* @__PURE__ */ new WeakMap(), Ps.set(t, n));
	let r = n.get(e);
	if (r) return r;
	let i = Is(e, t);
	return n.set(e, i), i;
}
function Is(e, t) {
	let n = Vs(ks, t.defaultParagraphProperties);
	(e.tableStyle ?? e.inheritedRun) && (n = Vs(n, {
		...e.tableStyle,
		...e.inheritedRun ? { runProperties: e.inheritedRun } : {}
	}));
	let r = e.styleId ?? Rs(t);
	if (r) {
		let e = zs(r, t);
		n = Vs(n, e.pPr);
	}
	return Vs(n, e);
}
var Ls = /* @__PURE__ */ new WeakMap();
function Rs(e) {
	let t = Ls.get(e);
	if (t !== void 0) return t ?? void 0;
	let n = null;
	for (let t of e.styles.values()) t.type === "paragraph" && t.isDefault && (n = t.id);
	return Ls.set(e, n), n ?? void 0;
}
function zs(e, t) {
	let n = [], r = /* @__PURE__ */ new Set(), i = e;
	for (; i && !r.has(i);) {
		r.add(i);
		let e = t.styles.get(i);
		if (!e) break;
		n.unshift({
			rPr: e.runProperties,
			pPr: e.paragraphProperties
		}), i = e.basedOn;
	}
	let a = {}, o = {};
	for (let e of n) a = Hs(a, e.rPr), o = Ws(o, e.pPr);
	return {
		rPr: a,
		pPr: o
	};
}
function Bs(e, t) {
	let n = t.lang ?? e.lang;
	return {
		bold: t.bold ?? e.bold,
		italic: t.italic ?? e.italic,
		underline: t.underline ?? e.underline,
		...t.underlineColorHex ?? e.underlineColorHex ? { underlineColorHex: t.underlineColorHex ?? e.underlineColorHex } : {},
		strike: t.strike ?? e.strike,
		caps: t.caps ?? e.caps,
		smallCaps: t.smallCaps ?? e.smallCaps,
		fontSizePt: t.fontSizePt ?? e.fontSizePt,
		colorHex: t.colorHex ?? e.colorHex,
		fontFamily: Us(e.fontFamily, t.fontFamily),
		verticalAlign: t.verticalAlign ?? e.verticalAlign,
		rtl: t.rtl ?? e.rtl,
		...n === void 0 ? {} : { lang: n },
		...(t.shadingColorHex ?? e.shadingColorHex) === void 0 ? {} : { shadingColorHex: t.shadingColorHex ?? e.shadingColorHex },
		...(t.textOutline ?? e.textOutline) === void 0 ? {} : { textOutline: t.textOutline ?? e.textOutline },
		...(t.letterSpacingPt ?? e.letterSpacingPt) === void 0 ? {} : { letterSpacingPt: t.letterSpacingPt ?? e.letterSpacingPt },
		...(t.widthScale ?? e.widthScale) === void 0 ? {} : { widthScale: t.widthScale ?? e.widthScale },
		...(t.kerningMinPt ?? e.kerningMinPt) === void 0 ? {} : { kerningMinPt: t.kerningMinPt ?? e.kerningMinPt },
		...(t.ligatures ?? e.ligatures) === void 0 ? {} : { ligatures: t.ligatures ?? e.ligatures }
	};
}
function Vs(e, t) {
	let n = t.outlineLevel ?? e.outlineLevel, r = t.styleId ?? e.styleId, i = t.numbering ?? (t.numberingLevel !== void 0 && e.numbering !== void 0 ? {
		...e.numbering,
		ilvl: t.numberingLevel
	} : e.numbering), a = t.runProperties ?? e.runProperties, o = t.frame ?? e.frame, s = t.sectionBreak ?? e.sectionBreak, c = t.textDirection ?? e.textDirection, l = t.snapToGrid ?? e.snapToGrid, u = t.spacingBeforeAuto ?? (t.spacingBefore === void 0 ? e.spacingBeforeAuto : void 0);
	return {
		alignment: t.alignment ?? e.alignment,
		spacingBefore: t.spacingBeforeAuto ?? t.spacingBefore ?? e.spacingBefore,
		spacingAfter: t.spacingAfterAuto ?? t.spacingAfter ?? e.spacingAfter,
		spacingLine: t.spacingLine ?? e.spacingLine,
		spacingLineRule: t.spacingLineRule ?? e.spacingLineRule,
		indentLeft: t.indentLeft ?? e.indentLeft,
		indentRight: t.indentRight ?? e.indentRight,
		indentFirstLine: t.indentFirstLine ?? e.indentFirstLine,
		pageBreakBefore: t.pageBreakBefore ?? e.pageBreakBefore,
		keepNext: t.keepNext ?? e.keepNext,
		keepLines: t.keepLines ?? e.keepLines,
		widowControl: t.widowControl ?? e.widowControl,
		contextualSpacing: t.contextualSpacing ?? e.contextualSpacing,
		tabs: t.tabs ?? e.tabs,
		bidi: t.bidi ?? e.bidi,
		...t.borders ?? e.borders ? { borders: t.borders ?? e.borders } : {},
		...t.shading ?? e.shading ? { shading: t.shading ?? e.shading } : {},
		...n === void 0 ? {} : { outlineLevel: n },
		...r === void 0 ? {} : { styleId: r },
		...i === void 0 ? {} : { numbering: i },
		...a === void 0 ? {} : { runProperties: a },
		...o === void 0 ? {} : { frame: o },
		...s === void 0 ? {} : { sectionBreak: s },
		...c === void 0 ? {} : { textDirection: c },
		...l === void 0 ? {} : { snapToGrid: l },
		...u === void 0 ? {} : { spacingBeforeAuto: u }
	};
}
function Hs(e, t) {
	let n = Gs(e, t), r = Us(e.fontFamily, t.fontFamily);
	return r === void 0 || r === n.fontFamily ? n : {
		...n,
		fontFamily: r
	};
}
function Us(e, t) {
	if (t === void 0) return e;
	if (e === void 0) return t;
	let n = t.ascii ?? e.ascii, r = t.hAnsi ?? e.hAnsi, i = t.eastAsia ?? e.eastAsia, a = t.cs ?? e.cs;
	return n === t.ascii && r === t.hAnsi && i === t.eastAsia && a === t.cs ? t : {
		...n === void 0 ? {} : { ascii: n },
		...r === void 0 ? {} : { hAnsi: r },
		...i === void 0 ? {} : { eastAsia: i },
		...a === void 0 ? {} : { cs: a }
	};
}
function Ws(e, t) {
	let n = Gs(e, t);
	return t.numbering === void 0 && t.numberingLevel !== void 0 && e.numbering !== void 0 ? {
		...n,
		numbering: {
			...e.numbering,
			ilvl: t.numberingLevel
		}
	} : n;
}
function Gs(e, t) {
	let n = { ...e };
	for (let e of Object.keys(t)) {
		let r = t[e];
		r !== void 0 && (n[e] = r);
	}
	return n;
}
function Ks(e, t) {
	let n = js.get(As);
	n || (n = /* @__PURE__ */ new WeakMap(), js.set(As, n));
	let r = n.get(e);
	r || (r = /* @__PURE__ */ new WeakMap(), n.set(e, r)), r.has(t) || r.set(t, e);
}
function qs(e) {
	let t = Ps.get(As);
	t || (t = /* @__PURE__ */ new WeakMap(), Ps.set(As, t)), t.has(e) || t.set(e, e);
}
var Js = /* @__PURE__ */ new WeakMap();
function Ys(e, t) {
	let n = Js.get(t);
	n || (n = /* @__PURE__ */ new WeakMap(), Js.set(t, n));
	let r = n, i = (e) => {
		let n = r.get(e);
		if (n) return n;
		let i = {
			...Fs(e, t),
			runProperties: Ms(e.runProperties ?? {}, e, t)
		};
		return r.set(e, i), i;
	}, a = (e) => {
		for (let n of e.runs) n.properties = Ms(n.properties, e.properties, t);
		e.properties = i(e.properties), qs(e.properties);
		for (let t of e.runs) Ks(t.properties, e.properties);
	}, o = (e) => {
		if (e.kind === "paragraph") a(e.paragraph);
		else if (e.kind === "table") {
			for (let t of e.table.rows) for (let e of t.cells) for (let t of e.content) o(t);
			for (let t of e.table.overlay?.drawings ?? []) o(t);
		} else if (e.kind === "shape") {
			let t = (e) => {
				for (let t of e.text?.content ?? []) o(t);
				for (let n of e.children ?? []) t(n.shape);
			};
			t(e.shape), s(e.shape);
		} else e.kind === "image" ? s(e.image) : s(e.chart);
	}, s = (e) => {
		e.float === void 0 && (e.paragraphProperties = i(e.paragraphProperties));
	};
	for (let t of e) o(t);
	return e;
}
function Xs(e, t) {
	for (let n of e.values()) Ys(n, t);
	return e;
}
// src/ream/core/vector.ts
var J = class {
	segments = [];
	moveTo(e, t) {
		return this.segments.push({
			op: "move",
			x: e,
			y: t
		}), this;
	}
	lineTo(e, t) {
		return this.segments.push({
			op: "line",
			x: e,
			y: t
		}), this;
	}
	cubicTo(e, t, n, r, i, a) {
		return this.segments.push({
			op: "cubic",
			x1: e,
			y1: t,
			x2: n,
			y2: r,
			x: i,
			y: a
		}), this;
	}
	append(e) {
		for (let t of e) this.segments.push(t);
		return this;
	}
	close() {
		return this.segments.push({ op: "close" }), this;
	}
	build(e) {
		return {
			segments: this.segments.slice(),
			...e ? { fillRule: e } : {}
		};
	}
};
function Zs(e, t) {
	return [
		e[0],
		-e[1],
		e[2],
		-e[3],
		e[4],
		t - e[5]
	];
}
function Qs(e, t) {
	let n = [];
	for (let r of e) r.op === "move" ? n.push(`M ${t(r.x)} ${t(r.y)}`) : r.op === "line" ? n.push(`L ${t(r.x)} ${t(r.y)}`) : r.op === "cubic" ? n.push(`C ${t(r.x1)} ${t(r.y1)} ${t(r.x2)} ${t(r.y2)} ${t(r.x)} ${t(r.y)}`) : n.push("Z");
	return n.join(" ");
}
// src/ream/core/metafile/symbol-fonts.ts
var $s = .5522847498307936;
function ec(e, t) {
	let n = t === void 0 ? void 0 : cc.get(rc(t));
	if (!n || e.length === 0) return;
	let r = [];
	for (let t of e) {
		let e = t.codePointAt(0) ?? 0, i = e >= 61440 && e <= 61695 ? e - 61440 : e, a = n.get(i);
		if (a === void 0) return;
		r.push(a);
	}
	return r;
}
function tc(e, t, n, r) {
	let i = new J(), a = r / 2, [o, s] = [t + a, n + a];
	if (e === "circle") {
		let e = a * $s;
		return i.moveTo(o, n).cubicTo(o + e, n, t + r, s - e, t + r, s).cubicTo(t + r, s + e, o + e, n + r, o, n + r).cubicTo(o - e, n + r, t, s + e, t, s).cubicTo(t, s - e, o - e, n, o, n).close().build();
	}
	return e === "diamond" ? i.moveTo(o, n).lineTo(t + r, s).lineTo(o, n + r).lineTo(t, s).close().build() : i.moveTo(t, n).lineTo(t + r, n).lineTo(t + r, n + r).lineTo(t, n + r).close().build();
}
function nc(e, t) {
	let n = t === void 0 ? void 0 : lc.get(rc(t));
	if (!n) return e;
	let r = "";
	for (let t of e) {
		let e = t.codePointAt(0) ?? 0, i = e >= 61440 && e <= 61695 ? e - 61440 : e;
		r += n.get(i) ?? t;
	}
	return r;
}
function rc(e) {
	return e.trim().toLowerCase();
}
var ic = /* @__PURE__ */ new Map([
	[108, "●"],
	[109, "❍"],
	[110, "■"],
	[111, "□"],
	[112, "❑"],
	[113, "❒"],
	[114, "▪"],
	[115, "▪"],
	[116, "▫"],
	[117, "◆"],
	[118, "❖"],
	[119, "◇"],
	[120, "✗"],
	[159, "•"],
	[167, "▪"],
	[252, "✔"],
	[253, "✘"],
	[254, "☑"],
	[255, "☒"]
]), ac = /* @__PURE__ */ new Map([
	[103, "■"],
	[108, "■"],
	[110, "●"],
	[111, "○"],
	[112, "□"],
	[114, "◆"],
	[115, "▲"],
	[116, "▼"],
	[161, "●"]
]), oc = /* @__PURE__ */ new Map([
	[97, "α"],
	[98, "β"],
	[99, "χ"],
	[100, "δ"],
	[101, "ε"],
	[102, "φ"],
	[103, "γ"],
	[104, "η"],
	[108, "λ"],
	[109, "μ"],
	[112, "π"],
	[114, "ρ"],
	[115, "σ"],
	[116, "τ"],
	[119, "ω"],
	[183, "•"],
	[215, "×"],
	[177, "±"],
	[163, "≤"],
	[179, "≥"],
	[185, "≠"],
	[187, "≈"]
]), sc = /* @__PURE__ */ new Map([
	[108, "circle"],
	[110, "square"],
	[111, "square"],
	[114, "square"],
	[115, "square"],
	[117, "diamond"],
	[119, "diamond"]
]), cc = /* @__PURE__ */ new Map([
	["wingdings", sc],
	["wingdings 2", sc],
	["wingdings 3", sc],
	["webdings", /* @__PURE__ */ new Map([
		[103, "square"],
		[108, "square"],
		[110, "circle"]
	])],
	["monotype sorts", sc],
	["zapfdingbats", sc]
]), lc = /* @__PURE__ */ new Map([
	["wingdings", ic],
	["wingdings 2", ic],
	["wingdings 3", ic],
	["webdings", ac],
	["symbol", oc],
	["monotype sorts", ic],
	["zapfdingbats", ic]
]), uc = (e) => e === "1" || e === "true" || e === "on", dc = [
	"p:nvSpPr",
	"p:nvPicPr",
	"p:nvGraphicFramePr",
	"p:nvCxnSpPr"
];
function fc(e) {
	let t = L(e).find((e) => dc.some((t) => I(e, t))), n = t ? L(t).find((e) => I(e, "p:nvPr")) : void 0, r = n ? L(n).find((e) => I(e, "p:ph")) : void 0;
	if (!r) return;
	let i = R(r, "type"), a = R(r, "idx");
	return {
		...i === void 0 ? {} : { type: i },
		...a === void 0 ? {} : { idx: a }
	};
}
function pc(e) {
	if (!e) return;
	let t = L(e).find((e) => I(e, "a:off")), n = L(e).find((e) => I(e, "a:ext")), r = n ? B(n, "cx") : void 0, i = n ? B(n, "cy") : void 0;
	if (!(r === void 0 || i === void 0 || r < 0 || i < 0) && (r !== 0 || i !== 0)) return {
		x: (t ? B(t, "x") : void 0) ?? 0,
		y: (t ? B(t, "y") : void 0) ?? 0,
		cx: r,
		cy: i
	};
}
function mc(e) {
	return pc(e ? L(e).find((e) => I(e, "a:xfrm")) : void 0);
}
function hc(e, t, n) {
	if (!e) return {};
	let r = B(e, "sz"), i = R(e, "u"), a = _c(e, t), o = L(e).find((e) => I(e, "a:latin")), s = Ir(o ? R(o, "typeface")?.trim() : void 0, n), c = (t) => {
		let n = R(e, t);
		return n === void 0 ? void 0 : uc(n);
	}, [l, u] = [c("b"), c("i")];
	return {
		...l === void 0 ? {} : { bold: l },
		...u === void 0 ? {} : { italic: u },
		...i === void 0 ? {} : { underline: i === "none" ? "none" : "single" },
		...r === void 0 ? {} : { fontSizePt: M(r / 100) },
		...a ? { colorHex: a } : {},
		...s ? { fontFamily: {
			ascii: s,
			hAnsi: s
		} } : {},
		...gc(R(e, "cap"))
	};
}
function gc(e) {
	return e === "all" ? { caps: !0 } : e === "small" ? { smallCaps: !0 } : e === "none" ? {
		caps: !1,
		smallCaps: !1
	} : {};
}
function _c(e, t) {
	let n = L(e).find((e) => I(e, "a:solidFill"));
	if (n) for (let e of L(n)) {
		let n = G(e, t);
		if (n) return n;
	}
	else return vc(e, t);
}
function vc(e, t) {
	let n = L(e).find((e) => I(e, "a:gradFill")), r = n ? L(n).find((e) => I(e, "a:gsLst")) : void 0, i = r ? L(r).filter((e) => I(e, "a:gs")) : [], a;
	for (let e of i) {
		let t = Math.abs((B(e, "pos") ?? 0) - 5e4);
		(!a || t < a.at) && (a = {
			at: t,
			node: e
		});
	}
	if (a) for (let e of L(a.node)) {
		let n = G(e, t);
		if (n) return n;
	}
}
// src/ream/pptx/placeholder-cascade.ts
function yc(e, t) {
	if (!e) return;
	let n = (t) => L(e).find((e) => I(e, t)), r = B(n("a:buSzPct"), "val"), i = B(n("a:buSzPts"), "val"), a = n("a:buClr"), o = a && t ? L(a).map((e) => G(e, t)).find((e) => e !== void 0) : void 0, s = {
		...r === void 0 ? {} : { sizePct: r / 1e5 },
		...i === void 0 ? {} : { sizePts: i / 100 },
		...o === void 0 ? {} : { colorHex: o }
	}, c = n("a:buChar"), l = n("a:buAutoNum"), u = L(e).some((e) => I(e, "a:buNone")) ? { kind: "none" } : c ? {
		kind: "char",
		char: nc(R(c, "char") ?? "•", R(n("a:buFont"), "typeface"))
	} : l ? {
		kind: "autoNum",
		type: R(l, "type") ?? "arabicPeriod",
		startAt: B(l, "startAt") ?? 1
	} : void 0, d = {
		...s,
		...u
	};
	return Object.keys(d).length > 0 ? d : void 0;
}
function bc(e) {
	return e === "title" || e === "ctrTitle" ? "title" : e === void 0 || e === "body" || e === "subTitle" || e === "obj" ? "body" : "other";
}
function xc(e, t, n, r = [], i) {
	let a = Pc(e, "p:sldLayout", n, i), o = t ? Pc(t, "p:sldMaster", n, i) : [], s = t ? Ic(t, n, i) : {
		title: [],
		body: [],
		other: []
	}, c = (e, t) => {
		let n = [Ec(r, t)];
		e && n.push(Ec(s[bc(e.type)], t), Ec(Fc(o, e)?.levels ?? [], t), Ec(Fc(a, e)?.levels ?? [], t));
		let i = n.reduce(Dc, Sc);
		return i.spacingPct === void 0 ? i : Tc(i);
	};
	return {
		geometryFor(e) {
			return Fc(a, e)?.box ?? Fc(o, e)?.box;
		},
		defaultsFor(e, t) {
			return c(e, t).run;
		},
		paragraphDefaultsFor(e, t) {
			return c(e, t).paragraph;
		},
		bulletFor(e, t) {
			return c(e, t).bullet;
		},
		anchorFor(e) {
			return Fc(a, e)?.anchor ?? Fc(o, e)?.anchor;
		},
		shapePropsFor(e) {
			return [Fc(a, e)?.spPr, Fc(o, e)?.spPr].filter((e) => e !== void 0);
		}
	};
}
var Sc = {
	run: {},
	paragraph: {}
};
function Cc(e, t) {
	if (e !== void 0 && t !== void 0) return M(e * t * wc);
}
var wc = 1.2;
function Tc(e) {
	let t = e.run.fontSizePt, n = Cc(e.spacingPct?.before, t), r = Cc(e.spacingPct?.after, t);
	return n === void 0 && r === void 0 ? e : {
		...e,
		paragraph: {
			...e.paragraph,
			...n === void 0 ? {} : { spacingBefore: n },
			...r === void 0 ? {} : { spacingAfter: r }
		}
	};
}
function Ec(e, t) {
	return e.length === 0 ? Sc : e[Math.min(Math.max(t, 0), e.length - 1)] ?? Sc;
}
function Dc(e, t) {
	let n = e.bullet || t.bullet ? {
		...e.bullet,
		...t.bullet
	} : void 0, r = e.spacingPct || t.spacingPct ? {
		...e.spacingPct,
		...t.spacingPct
	} : void 0;
	return {
		run: {
			...e.run,
			...t.run
		},
		paragraph: {
			...e.paragraph,
			...t.paragraph
		},
		...n ? { bullet: n } : {},
		...r ? { spacingPct: r } : {}
	};
}
function Oc(e, t, n) {
	if (!e) return [];
	let r = [];
	for (let i = 1; i <= 9; i++) {
		let a = L(e).find((e) => I(e, `a:lvl${String(i)}pPr`)), o = a ? L(a).find((e) => I(e, "a:defRPr")) : void 0, s = yc(a, t), c = Mc(a);
		r.push({
			run: hc(o, t, n),
			paragraph: Ac(a),
			...s ? { bullet: s } : {},
			...c ? { spacingPct: c } : {}
		});
	}
	return r;
}
var kc = {
	l: "left",
	ctr: "center",
	r: "right",
	just: "both",
	dist: "distribute"
};
function Ac(e) {
	if (!e) return {};
	let t = R(e, "algn"), n = B(e, "marL"), r = B(e, "indent");
	return {
		...t !== void 0 && kc[t] ? { alignment: kc[t] } : {},
		...n === void 0 ? {} : { indentLeft: N(n) },
		...r === void 0 ? {} : { indentFirstLine: N(r) },
		...Nc(e, "a:spcBef", "spacingBefore"),
		...Nc(e, "a:spcAft", "spacingAfter"),
		...jc(e)
	};
}
function jc(e) {
	let t = e ? L(e).find((e) => I(e, "a:lnSpc")) : void 0;
	if (!t) return {};
	let n = B(L(t).find((e) => I(e, "a:spcPct")), "val");
	if (n !== void 0 && n > 0) return {
		spacingLine: M(n / 1e5 * 12),
		spacingLineRule: "auto"
	};
	let r = B(L(t).find((e) => I(e, "a:spcPts")), "val");
	return r !== void 0 && r > 0 ? {
		spacingLine: M(r / 100),
		spacingLineRule: "exact"
	} : {};
}
function Mc(e) {
	let t = (t) => {
		let n = e ? L(e).find((e) => I(e, t)) : void 0, r = n ? L(n).find((e) => I(e, "a:spcPct")) : void 0, i = r ? B(r, "val") : void 0;
		return i === void 0 || i < 0 ? void 0 : i / 1e5;
	}, [n, r] = [t("a:spcBef"), t("a:spcAft")];
	if (n !== void 0 || r !== void 0) return {
		...n === void 0 ? {} : { before: n },
		...r === void 0 ? {} : { after: r }
	};
}
function Nc(e, t, n) {
	let r = L(e).find((e) => I(e, t)), i = r ? L(r).find((e) => I(e, "a:spcPts")) : void 0, a = i ? B(i, "val") : void 0;
	return a === void 0 ? {} : { [n]: M(a / 100) };
}
function Pc(e, t, n, r) {
	let i = e.find((e) => I(e, t)), a = i ? L(i).find((e) => I(e, "p:cSld")) : void 0, o = a ? L(a).find((e) => I(e, "p:spTree")) : void 0;
	if (!o) return [];
	let s = [];
	for (let e of L(o)) {
		if (!I(e, "p:sp")) continue;
		let t = fc(e);
		if (!t) continue;
		let i = L(e).find((e) => I(e, "p:spPr")), a = mc(i), o = L(e).find((e) => I(e, "p:txBody")), c = o ? L(o).find((e) => I(e, "a:lstStyle")) : void 0, l = o ? L(o).find((e) => I(e, "a:bodyPr")) : void 0, u = l ? R(l, "anchor") : void 0, d = u === "ctr" || u === "b" || u === "t" ? u : void 0;
		s.push({
			ref: t,
			...a ? { box: a } : {},
			...i ? { spPr: i } : {},
			levels: Oc(c, n, r),
			...d ? { anchor: d } : {}
		});
	}
	return s;
}
function Fc(e, t) {
	if (t.idx !== void 0) {
		let n = e.find((e) => e.ref.idx === t.idx);
		if (n) return n;
	}
	let n = e.find((e) => e.ref.type === t.type);
	if (n) return n;
	let r = bc(t.type);
	return e.find((e) => bc(e.ref.type) === r);
}
function Ic(e, t, n) {
	let r = e.find((e) => I(e, "p:sldMaster")), i = r ? L(r).find((e) => I(e, "p:txStyles")) : void 0, a = (e) => Oc(i ? L(i).find((t) => I(t, e)) : void 0, t, n);
	return {
		title: a("p:titleStyle"),
		body: a("p:bodyStyle"),
		other: a("p:otherStyle")
	};
}
// src/ream/pptx/ole-preview.ts
var Lc = new TextDecoder("utf-8"), Rc = new t({
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	parseAttributeValue: !1,
	parseTagValue: !1,
	removeNSPrefix: !0
}), zc = /^_x0000_s/u;
function Bc(e) {
	let t = /* @__PURE__ */ new Map();
	return Hc(Rc.parse(Lc.decode(e)), t), t;
}
function Vc(e) {
	return e.replace(zc, "");
}
function Hc(e, t) {
	if (typeof e != "object" || !e) return;
	if (Array.isArray(e)) {
		for (let n of e) Hc(n, t);
		return;
	}
	let n = e, r = n.shape;
	if (r !== void 0) for (let e of Array.isArray(r) ? r : [r]) Uc(e, t);
	for (let e of Object.values(n)) Hc(e, t);
}
function Uc(e, t) {
	if (typeof e != "object" || !e) return;
	let n = e, r = n["@_id"], i = n.imagedata;
	if (typeof r != "string" || i === void 0) return;
	let a = Array.isArray(i) ? i[0] : i;
	if (typeof a != "object" || !a) return;
	let o = a, s = o["@_relid"] ?? o["@_id"];
	typeof s == "string" && t.set(Vc(r), s);
}
// src/ream/core/drawingml/text-warp.ts
var Y = (e) => Math.abs(2 * e - 1), Wc = (e, t) => ({
	top: e,
	bottom: e + (1 - t)
}), Gc = /* @__PURE__ */ new Map([
	["textPlain", {
		defaultAdj: 0,
		at: () => ({
			top: 0,
			bottom: 1
		})
	}],
	["textStop", {
		defaultAdj: 12500,
		at: (e, t) => {
			let n = t * Math.max(0, (Y(e) - .375) / .625);
			return {
				top: n,
				bottom: 1 - n
			};
		}
	}],
	["textTriangle", {
		defaultAdj: 5e4,
		at: (e, t) => ({
			top: t * Y(e),
			bottom: 1
		})
	}],
	["textTriangleInverted", {
		defaultAdj: 5e4,
		at: (e, t) => ({
			top: 0,
			bottom: 1 - t * Y(e)
		})
	}],
	["textChevron", {
		defaultAdj: 25e3,
		at: (e, t) => Wc(t * Y(e), t)
	}],
	["textChevronInverted", {
		defaultAdj: 25e3,
		at: (e, t) => Wc(t * (1 - Y(e)), t)
	}],
	["textCanUp", {
		defaultAdj: 14e3,
		at: (e, t) => Wc(t * Y(e) ** 4, t)
	}],
	["textCanDown", {
		defaultAdj: 14e3,
		at: (e, t) => Wc(t * (1 - Y(e) ** 4), t)
	}],
	["textWave1", {
		defaultAdj: 6250,
		at: (e, t) => Wc(t * (1 - Math.sin(2 * Math.PI * e)), 2 * t)
	}],
	["textWave2", {
		defaultAdj: 6250,
		at: (e, t) => Wc(t * (1 + Math.sin(2 * Math.PI * e)), 2 * t)
	}],
	["textDoubleWave1", {
		defaultAdj: 6250,
		at: (e, t) => Wc(t * (1 - Math.sin(4 * Math.PI * e)), 2 * t)
	}],
	["textWave4", {
		defaultAdj: 6250,
		at: (e, t) => Wc(t * (1 + Math.sin(4 * Math.PI * e)), 2 * t)
	}],
	["textInflate", {
		defaultAdj: 13600,
		at: (e, t) => {
			let n = t * Y(e) ** 2;
			return {
				top: n,
				bottom: 1 - n
			};
		}
	}],
	["textDeflate", {
		defaultAdj: 37500,
		at: (e, t) => {
			let n = t * (1 - Y(e) ** 2.23);
			return {
				top: n,
				bottom: 1 - n
			};
		}
	}],
	["textInflateTop", {
		defaultAdj: 31800,
		at: (e, t) => ({
			top: t * Y(e) ** 2,
			bottom: 1
		})
	}],
	["textDeflateTop", {
		defaultAdj: 47e3,
		at: (e, t) => ({
			top: t * (1 - Y(e) ** 2),
			bottom: 1
		})
	}],
	["textInflateBottom", {
		defaultAdj: 31800,
		at: (e, t) => ({
			top: 0,
			bottom: 1 - t * Y(e) ** 2
		})
	}],
	["textDeflateBottom", {
		defaultAdj: 47e3,
		at: (e, t) => ({
			top: 0,
			bottom: 1 - t * (1 - Y(e) ** 2)
		})
	}],
	["textDeflateInflate", {
		defaultAdj: 19800,
		at: (e, t) => ({
			top: 0,
			bottom: .268 + t * Y(e) ** 2
		})
	}],
	["textDeflateInflateDeflate", {
		defaultAdj: 4600,
		at: (e, t) => ({
			top: 0,
			bottom: .258 + t * Y(e) ** 2
		})
	}],
	["textFadeRight", {
		defaultAdj: 33333,
		at: (e, t) => ({
			top: t * e,
			bottom: 1 - t * e
		})
	}],
	["textFadeLeft", {
		defaultAdj: 33333,
		at: (e, t) => ({
			top: t * (1 - e),
			bottom: 1 - t * (1 - e)
		})
	}],
	["textFadeUp", {
		defaultAdj: 1e5,
		at: (e, t) => ({
			top: t * Y(e) ** 2,
			bottom: 1
		})
	}],
	["textFadeDown", {
		defaultAdj: 1e5,
		at: (e, t) => ({
			top: 0,
			bottom: 1 - t * Y(e) ** 2
		})
	}],
	["textSlantUp", {
		defaultAdj: 55500,
		at: (e, t) => Wc(t * (1 - e), t)
	}],
	["textSlantDown", {
		defaultAdj: 44400,
		at: (e, t) => Wc(t * e, t)
	}],
	["textCascadeUp", {
		defaultAdj: 55500,
		at: (e, t) => ({
			top: .138 * (1 - e),
			bottom: 1 - t + t * (1 - e)
		})
	}],
	["textCascadeDown", {
		defaultAdj: 55500,
		at: (e, t) => ({
			top: .138 * e,
			bottom: 1 - t + t * e
		})
	}],
	["textCurveUp", {
		defaultAdj: 45600,
		at: (e, t) => qc(1 - e, t)
	}],
	["textCurveDown", {
		defaultAdj: 45600,
		at: (e, t) => qc(e, t)
	}]
]), Kc = /* @__PURE__ */ new Map([["textRingInside", {
	clockwise: !0,
	headOut: !0
}], ["textRingOutside", {
	clockwise: !1,
	headOut: !1
}]]);
function qc(e, t) {
	let n = 1 - .24 * (2 * e - 1) ** 2;
	return {
		top: n - (.758 - t * e ** 1.7),
		bottom: n
	};
}
function Jc(e) {
	return Gc.has(e) || Kc.has(e);
}
function Yc(e, t, n, r) {
	let i = (t + n / 2 - e.srcX) / e.srcWidth, a = (r - e.srcTop) / e.srcHeight, o = Kc.get(e.preset);
	return o ? Qc(e, o, i, a, t) : Zc(e, i, a, t, n);
}
function Xc(e, t, n, r, i, a) {
	let o = 0;
	for (let e of t.advances) o += e;
	let s = o > 0 ? r / o : i, c = [], l = n;
	for (let n = 0; n < t.gids.length; n++) {
		let r = (t.advances[n] ?? 0) * s, o = Yc(e, l + (t.xOffsets?.[n] ?? 0) * s, r, a);
		if (l += r, !o) continue;
		let u = (t.yOffsets?.[n] ?? 0) * i;
		c.push({
			gid: t.gids[n],
			index: n,
			matrix: [
				o[0],
				o[1],
				o[2],
				o[3],
				o[4] + o[2] * u,
				o[5] + o[3] * u
			]
		});
	}
	return c;
}
function Zc(e, t, n, r, i) {
	let a = $c(e.preset, t, e.adjust);
	if (!a) return;
	let o = a.bottom - a.top;
	if (!(o > 0)) return;
	let s = e.boxWidth / e.srcWidth, c = o * e.boxHeight / e.srcHeight, l = .004, u = Math.max(0, t - l), d = Math.min(1, t + l), f = (t) => {
		let r = $c(e.preset, t, e.adjust);
		return r ? r.top + n * (r.bottom - r.top) : void 0;
	}, p = f(u), m = f(d), h = p !== void 0 && m !== void 0 && d > u ? (m - p) * e.boxHeight / ((d - u) * e.boxWidth) : 0, g = e.boxX + (r - e.srcX) / e.srcWidth * e.boxWidth, _ = a.top + n * o, v = e.boxY + _ * e.boxHeight - h * i * s / 2;
	return [
		s,
		h * s,
		0,
		-c,
		g,
		v
	];
}
function Qc(e, t, n, r, i) {
	let a = e.boxWidth / 2, o = e.boxHeight / 2;
	if (!(a > 0 && o > 0 && e.srcWidth > 0 && e.srcHeight > 0)) return;
	let s = (i - e.srcX) / e.srcWidth, c = t.clockwise ? -1 : 1, l = Math.PI + c * 2 * Math.PI * s, u = Math.cos(l), d = Math.sin(l), f = -c * a * d, p = -c * o * u, m = Math.hypot(f, p);
	if (!(m > 0)) return;
	let h = f / m, g = p / m, _ = -c * -g, v = -c * h, y = t.headOut ? -1 : 1, b = .6599999999999999 * o, x = 2 * Math.PI * m / e.srcWidth, S = b / e.srcHeight, C = (t.headOut ? r : 1 - r) * b;
	return [
		x * h,
		x * g,
		S * y * _,
		S * y * v,
		e.boxX + a + a * u + _ * C,
		e.boxY + o - o * d + v * C
	];
}
function $c(e, t, n) {
	let r = Gc.get(e);
	if (!r) return;
	let i = (n ?? r.defaultAdj) / 1e5;
	return r.at(Math.min(1, Math.max(0, t)), i);
}
// src/ream/core/arc-to-bezier.ts
function el(e, t, n, r, i) {
	return [e + n * Math.cos(i), t + r * Math.sin(i)];
}
function X(e, t, n, r, i, a) {
	let o = [];
	if (!(n > 0) || !(r > 0) || a === 0 || !Number.isFinite(a)) return o;
	let s = Math.max(1, Math.ceil(Math.abs(a) / (Math.PI / 2 + 1e-9))), c = a / s, l = 4 / 3 * Math.tan(c / 4), u = i;
	for (let i = 0; i < s; i++) {
		let i = u + c, a = Math.cos(u), s = Math.sin(u), d = Math.cos(i), f = Math.sin(i);
		o.push({
			op: "cubic",
			x1: e + n * a - l * n * s,
			y1: t + r * s + l * r * a,
			x2: e + n * d + l * n * f,
			y2: t + r * f - l * r * d,
			x: e + n * d,
			y: t + r * f
		}), u = i;
	}
	return o;
}
function tl(e, t) {
	let n = e / 2, r = t / 2, i = n, a = r, o = el(i, a, n, r, 0);
	return new J().moveTo(o[0], o[1]).append(X(i, a, n, r, 0, 2 * Math.PI)).close().build().segments;
}
function nl(e, t, n) {
	let r = Math.max(0, Math.min(n, Math.min(e, t) / 2)), i = new J();
	if (r === 0) return i.moveTo(0, 0).lineTo(e, 0).lineTo(e, t).lineTo(0, t).close().build().segments;
	let a = Math.PI / 2;
	return i.moveTo(r, 0), i.lineTo(e - r, 0), i.append(X(e - r, r, r, r, -a, a)), i.lineTo(e, t - r), i.append(X(e - r, t - r, r, r, 0, a)), i.lineTo(r, t), i.append(X(r, t - r, r, r, a, a)), i.lineTo(0, r), i.append(X(r, r, r, r, Math.PI, a)), i.close(), i.build().segments;
}
// src/ream/core/drawingml/preset-geometry.ts
function rl(e, t) {
	return new J().moveTo(0, 0).lineTo(e, 0).lineTo(e, t).lineTo(0, t).close().build().segments;
}
function il(e, t) {
	return { segments: rl(e, t) };
}
function Z(e) {
	let t = new J();
	return e.forEach(([e, n], r) => r === 0 ? t.moveTo(e, n) : t.lineTo(e, n)), t.close().build();
}
var Q = (e, t, n) => Math.max(t, Math.min(n, e)), $ = (e, t, n) => (e.get(t) ?? n) / 1e5;
function al(e, t, n, r) {
	switch (e) {
		case "rect": return [il(t, n)];
		case "roundRect": return [{ segments: nl(t, n, $(r, "adj", 16667) * Math.min(t, n)) }];
		case "ellipse": return [{ segments: tl(t, n) }];
		case "triangle": {
			let e = Q($(r, "adj", 5e4), 0, 1) * t;
			return [Z([
				[0, 0],
				[t, 0],
				[e, n]
			])];
		}
		case "rtTriangle": return [Z([
			[0, 0],
			[t, 0],
			[0, n]
		])];
		case "diamond": return [Z([
			[t / 2, 0],
			[t, n / 2],
			[t / 2, n],
			[0, n / 2]
		])];
		case "parallelogram": {
			let e = Q($(r, "adj", 25e3) * t, 0, t);
			return [Z([
				[0, 0],
				[t - e, 0],
				[t, n],
				[e, n]
			])];
		}
		case "trapezoid": {
			let e = Q($(r, "adj", 25e3) * t, 0, t / 2);
			return [Z([
				[0, 0],
				[t, 0],
				[t - e, n],
				[e, n]
			])];
		}
		case "pentagon": return [hl(t, n, 5)];
		case "heptagon": return [hl(t, n, 7)];
		case "octagon": return [hl(t, n, 8, Math.PI / 8)];
		case "decagon": return [hl(t, n, 10, Math.PI / 10)];
		case "dodecagon": return [hl(t, n, 12, Math.PI / 12)];
		case "donut": {
			let e = Q($(r, "adj", 25e3), 0, .5) * Math.min(t, n), i = new J().append(tl(t, n)), [a, o] = [t / 2 - e, n / 2 - e];
			return a > 0 && o > 0 && (i.moveTo(t / 2 + a, n / 2).append(X(t / 2, n / 2, a, o, 0, 2 * Math.PI)), i.close()), [i.build("evenodd")];
		}
		case "frame": {
			let e = Q($(r, "adj", 12500), 0, .5) * Math.min(t, n);
			return [new J().moveTo(0, 0).lineTo(t, 0).lineTo(t, n).lineTo(0, n).close().moveTo(e, e).lineTo(t - e, e).lineTo(t - e, n - e).lineTo(e, n - e).close().build("evenodd")];
		}
		case "diagStripe": {
			let e = Q($(r, "adj", 5e4), 0, 1);
			return [Z([
				[0, n - n * e],
				[t * e, n],
				[t, n],
				[0, 0]
			])];
		}
		case "teardrop": {
			let e = Q($(r, "adj", 1e5), 0, 2), [i, a] = [t / 2, n / 2];
			return [new J().moveTo(i, n).append(X(i, a, i, a, Math.PI / 2, 3 * Math.PI / 2)).lineTo(t * (.5 + e / 2), n * (.5 + e / 2)).close().build()];
		}
		case "can": return pl(t, n, Q($(r, "adj", 25e3), 0, .5) * n / 2);
		case "halfFrame": {
			let e = Math.min(t, n), i = Q($(r, "adj2", 33333), 0, 1) * e, a = Q($(r, "adj1", 33333), 0, 1) * e, o = t - (n === 0 ? 0 : a * t / n), s = n - (t === 0 ? 0 : i * n / t);
			return [Z([
				[0, 0],
				[0, n],
				[t, n],
				[o, n - a],
				[i, n - a],
				[i, n - s]
			])];
		}
		case "bevel": {
			let e = Q($(r, "adj", 12500), 0, .5) * Math.min(t, n), i = (e) => Z(e);
			return [
				i([
					[0, n],
					[t, n],
					[t - e, n - e],
					[e, n - e]
				]),
				i([
					[0, n],
					[e, n - e],
					[e, e],
					[0, 0]
				]),
				i([
					[t, 0],
					[0, 0],
					[e, e],
					[t - e, e]
				]),
				i([
					[t, 0],
					[t - e, e],
					[t - e, n - e],
					[t, n]
				]),
				Z([
					[e, e],
					[t - e, e],
					[t - e, n - e],
					[e, n - e]
				])
			];
		}
		case "plaque": {
			let e = Q($(r, "adj", 16667), 0, .5) * Math.min(t, n);
			return [new J().moveTo(e, 0).lineTo(t - e, 0).append(X(t, 0, e, e, Math.PI, -Math.PI / 2)).lineTo(t, n - e).append(X(t, n, e, e, 3 * Math.PI / 2, -Math.PI / 2)).lineTo(e, n).append(X(0, n, e, e, 0, -Math.PI / 2)).lineTo(0, e).append(X(0, 0, e, e, Math.PI / 2, -Math.PI / 2)).close().build()];
		}
		case "hexagon": {
			let e = Q($(r, "adj", 25e3) * t, 0, t / 2);
			return [Z([
				[e, 0],
				[t - e, 0],
				[t, n / 2],
				[t - e, n],
				[e, n],
				[0, n / 2]
			])];
		}
		case "round1Rect":
		case "round2SameRect":
		case "round2DiagRect":
		case "snip1Rect":
		case "snip2SameRect":
		case "snip2DiagRect":
		case "snipRoundRect": return [ll(e, t, n, r)];
		case "star4":
		case "star5":
		case "star6":
		case "star7":
		case "star8":
		case "star10":
		case "star12":
		case "star16":
		case "star24":
		case "star32": {
			let i = dl.get(e);
			return i ? [fl(t, n, i, r)] : null;
		}
		case "line":
		case "straightConnector1": return [new J().moveTo(0, n).lineTo(t, 0).build()];
		case "bentConnector2": return [new J().moveTo(0, n).lineTo(t, n).lineTo(t, 0).build()];
		case "bentConnector3": {
			let e = Q($(r, "adj1", 5e4), 0, 1) * t;
			return [new J().moveTo(0, n).lineTo(e, n).lineTo(e, 0).lineTo(t, 0).build()];
		}
		case "rightArrow": return [gl(t, n, r, "right")];
		case "leftArrow": return [gl(t, n, r, "left")];
		case "upArrow": return [gl(t, n, r, "up")];
		case "downArrow": return [gl(t, n, r, "down")];
		case "leftRightArrow": {
			let e = Math.min(t, n), i = Q($(r, "adj1", 5e4), 0, 1) * e, a = Q($(r, "adj2", 5e4), 0, 1) * e, [o, s] = [(n - i) / 2, (n + i) / 2];
			return [Z([
				[0, n / 2],
				[a, n],
				[a, s],
				[t - a, s],
				[t - a, n],
				[t, n / 2],
				[t - a, 0],
				[t - a, o],
				[a, o],
				[a, 0]
			])];
		}
		case "notchedRightArrow": {
			let e = Math.min(t, n), i = Q($(r, "adj1", 5e4), 0, 1) * e, a = Q($(r, "adj2", 5e4), 0, 1) * e, [o, s] = [(n - i) / 2, (n + i) / 2], c = Math.min(a, t / 2);
			return [Z([
				[0, o],
				[t - a, o],
				[t - a, 0],
				[t, n / 2],
				[t - a, n],
				[t - a, s],
				[0, s],
				[c, n / 2]
			])];
		}
		case "stripedRightArrow": {
			let e = Math.min(t, n), i = Q($(r, "adj1", 5e4), 0, 1) * e, a = Q($(r, "adj2", 5e4), 0, 1) * e, [o, s] = [(n - i) / 2, (n + i) / 2], c = e / 12;
			return [
				Z([
					[0, o],
					[c, o],
					[c, s],
					[0, s]
				]),
				Z([
					[c * 2, o],
					[c * 4, o],
					[c * 4, s],
					[c * 2, s]
				]),
				Z([
					[c * 5, o],
					[t - a, o],
					[t - a, 0],
					[t, n / 2],
					[t - a, n],
					[t - a, s],
					[c * 5, s]
				])
			];
		}
		case "bentUpArrow": {
			let e = Math.min(t, n), i = Q($(r, "adj2", 25e3), 0, 1) * e, a = Q($(r, "adj3", 25e3), 0, 1) * e * 2, o = Math.min(a, n), s = t - a / 2;
			return [Z([
				[0, 0],
				[s + i / 2, 0],
				[s + i / 2, n - o],
				[t, n - o],
				[s, n],
				[s - a / 2, n - o],
				[s - i / 2, n - o],
				[s - i / 2, i],
				[0, i]
			])];
		}
		case "chevron":
		case "homePlate": {
			let i = Math.min(t, n), a = Math.min(Q($(r, "adj", 5e4), 0, 1) * i, t), o = [
				[0, 0],
				[t - a, 0],
				[t, n / 2],
				[t - a, n],
				[0, n]
			];
			return e === "chevron" && o.push([a, n / 2]), [Z(o)];
		}
		case "corner": {
			let e = Math.min(t, n), i = Q($(r, "adj1", 5e4), 0, 1) * e, a = Q($(r, "adj2", 5e4), 0, 1) * e;
			return [Z([
				[0, 0],
				[t, 0],
				[t, i],
				[a, i],
				[a, n],
				[0, n]
			])];
		}
		case "pieWedge": return [new J().moveTo(0, 0).append(X(t, 0, t, n, Math.PI, -Math.PI / 2)).lineTo(t, 0).close().build()];
		case "pie":
		case "blockArc": {
			let [i, a] = [t / 2, n / 2], o = -((r.get("adj1") ?? 0) / 6e4) * (Math.PI / 180), s = -((r.get("adj2") ?? (e === "pie" ? 162e5 : 108e5)) / 6e4) * (Math.PI / 180) - o;
			s > 0 && (s -= 2 * Math.PI);
			let c = (e, t) => [i + i * t * Math.cos(e), a + a * t * Math.sin(e)], l = new J(), [u, d] = c(o, 1);
			if (l.moveTo(u, d).append(X(i, a, i, a, o, s)), e === "pie") return [l.lineTo(i, a).close().build()];
			let f = 1 - Q($(r, "adj3", 25e3), 0, 1), [p, m] = c(o + s, f);
			return [l.lineTo(p, m).append(X(i, a, i * f, a * f, o + s, -s)).close().build()];
		}
		case "gear6":
		case "gear9": {
			let i = e === "gear6" ? 6 : 9, a = Math.min(t, n), o = Q($(r, "adj1", 15e3), 0, .4) * a, [s, c] = [t / 2, n / 2], l = Math.min(t, n) / 2, u = l - o, d = Math.PI / i / 2.6, f = [];
			for (let e = 0; e < i; e++) {
				let t = e * 2 * Math.PI / i, n = Math.PI / i;
				f.push([s + u * Math.cos(t - n + d), c + u * Math.sin(t - n + d)]), f.push([s + l * Math.cos(t - d), c + l * Math.sin(t - d)]), f.push([s + l * Math.cos(t + d), c + l * Math.sin(t + d)]), f.push([s + u * Math.cos(t + n - d), c + u * Math.sin(t + n - d)]);
			}
			return [Z(f)];
		}
		case "circularArrow":
		case "leftCircularArrow": {
			let i = Math.min(t, n), a = Q($(r, "adj1", 12500), .02, .45) * i, [o, s] = [Math.max(a, t / 2 - a), Math.max(a, n / 2 - a)], [c, l] = [t / 2, n / 2], u = (e) => -(e / 6e4) * (Math.PI / 180), d = u(r.get("adj3") ?? (e === "circularArrow" ? 20457681 : 125e5)), f = u(r.get("adj2") ?? 1142319) - d, p = e === "circularArrow" ? -1 : 1;
			for (; f * p < 0;) f += p * 2 * Math.PI;
			for (; Math.abs(f) > 2 * Math.PI;) f -= p * 2 * Math.PI;
			let m = p * Math.min(Math.abs(f) / 3, .35), h = d + f - m, g = (e, r) => [Q(c + (o + r) * Math.cos(e), 0, t), Q(l + (s + r) * Math.sin(e), 0, n)], _ = new J(), [v, y] = g(d, a / 2);
			_.moveTo(v, y).append(X(c, l, o + a / 2, s + a / 2, d, h - d).map((e) => e.op === "cubic" ? {
				op: "cubic",
				x1: Q(e.x1, 0, t),
				y1: Q(e.y1, 0, n),
				x2: Q(e.x2, 0, t),
				y2: Q(e.y2, 0, n),
				x: Q(e.x, 0, t),
				y: Q(e.y, 0, n)
			} : e));
			let [b, x] = g(h, a), [S, C] = g(d + f, 0), [w, ee] = g(h, -a), [T, te] = g(h, -a / 2);
			return [_.lineTo(b, x).lineTo(S, C).lineTo(w, ee).lineTo(T, te).append(X(c, l, o - a / 2, s - a / 2, h, d - h)).close().build()];
		}
		case "actionButtonBlank": return [{ segments: nl(t, n, Math.min(t, n) * .1) }];
		case "flowChartMerge": return [Z([
			[0, n],
			[t, n],
			[t / 2, 0]
		])];
		case "flowChartExtract": return [Z([
			[0, 0],
			[t, 0],
			[t / 2, n]
		])];
		case "flowChartDelay": return [new J().moveTo(0, 0).lineTo(t / 2, 0).append(X(t / 2, n / 2, t / 2, n / 2, -Math.PI / 2, Math.PI)).lineTo(0, n).close().build()];
		case "flowChartMagneticDisk": return pl(t, n, n / 6);
		case "flowChartMagneticDrum": return ml(t, n, t / 6);
		case "flowChartMagneticTape": {
			let e = n / 8;
			return [{ segments: tl(t, n) }, Z([
				[t / 2, 0],
				[t, 0],
				[t, e],
				[t / 2, e]
			])];
		}
		case "flowChartPunchedTape": {
			let e = n / 5;
			return [new J().moveTo(0, e).cubicTo(t / 4, e * 2, t * 3 / 4, 0, t, e).lineTo(t, n - e).cubicTo(t * 3 / 4, n - e * 2, t / 4, n, 0, n - e).close().build()];
		}
		case "wedgeRoundRectCallout": {
			let e = Q($(r, "adj3", 16667), 0, .5) * Math.min(t, n), i = t / 2 + $(r, "adj1", -20833) * t, a = n / 2 - $(r, "adj2", 62500) * n, [o, s] = [t / 2, n / 2], c = Math.hypot(i - o, a - s) || 1, [l, u] = [(i - o) / c, (a - s) / c], d = Math.min(t, n) / 6;
			return [{ segments: nl(t, n, e) }, Z([
				[o - u * d, s + l * d],
				[o + u * d, s - l * d],
				[i, a]
			])];
		}
		case "leftBracket":
		case "rightBracket":
		case "leftBrace":
		case "rightBrace": {
			let i = e === "leftBrace" || e === "rightBrace", a = Math.min(Q($(r, "adj1", 8333), 0, .5) * n, i ? t / 2 : t), o = e === "rightBracket" || e === "rightBrace", s = (e) => o ? t - e : e, c = i ? a : 0, l = new J().moveTo(s(t), 0).lineTo(s(c + a), 0).lineTo(s(c), a);
			if (i) {
				let e = Q($(r, "adj2", 5e4), 0, 1) * n;
				l.lineTo(s(c), Math.max(a, e - a)).lineTo(s(0), e).lineTo(s(c), Math.min(n - a, e + a));
			}
			return [l.lineTo(s(c), n - a).lineTo(s(c + a), n).lineTo(s(t), n).build()];
		}
		default: return null;
	}
}
function ol(e, t, n) {
	let r = e.pathWidth > 0 ? t / e.pathWidth : 1, i = e.pathHeight > 0 ? n / e.pathHeight : 1, a = (e) => e * r, o = (e) => n - e * i, s = new J(), c = 0, l = 0;
	for (let t of e.commands) switch (t.cmd) {
		case "move":
			s.moveTo(a(t.x), o(t.y)), c = t.x, l = t.y;
			break;
		case "line":
			s.lineTo(a(t.x), o(t.y)), c = t.x, l = t.y;
			break;
		case "cubic":
			s.cubicTo(a(t.x1), o(t.y1), a(t.x2), o(t.y2), a(t.x), o(t.y)), c = t.x, l = t.y;
			break;
		case "quad": {
			let e = c + 2 / 3 * (t.x1 - c), n = l + 2 / 3 * (t.y1 - l), r = t.x + 2 / 3 * (t.x1 - t.x), i = t.y + 2 / 3 * (t.y1 - t.y);
			s.cubicTo(a(e), o(n), a(r), o(i), a(t.x), o(t.y)), c = t.x, l = t.y;
			break;
		}
		case "arc": {
			let e = t.stAng / 6e4 * (Math.PI / 180), n = t.swAng / 6e4 * (Math.PI / 180), u = c - t.wR * Math.cos(e), d = l - t.hR * Math.sin(e);
			s.append(X(a(u), o(d), t.wR * r, t.hR * i, -e, -n)), c = u + t.wR * Math.cos(e + n), l = d + t.hR * Math.sin(e + n);
			break;
		}
		case "close": s.close();
	}
	return [s.build()];
}
var sl = {
	cut: 0,
	round: !1
}, cl = /* @__PURE__ */ new Map([
	["round1Rect", {
		defaults: [16667, 0],
		corners: [
			void 0,
			0,
			void 0,
			void 0
		],
		round: !0
	}],
	["snip1Rect", {
		defaults: [16667, 0],
		corners: [
			void 0,
			0,
			void 0,
			void 0
		],
		round: !1
	}],
	["round2SameRect", {
		defaults: [16667, 0],
		corners: [
			0,
			0,
			1,
			1
		],
		round: !0
	}],
	["snip2SameRect", {
		defaults: [16667, 0],
		corners: [
			0,
			0,
			1,
			1
		],
		round: !1
	}],
	["round2DiagRect", {
		defaults: [16667, 0],
		corners: [
			0,
			1,
			0,
			1
		],
		round: !0
	}],
	["snip2DiagRect", {
		defaults: [16667, 0],
		corners: [
			0,
			1,
			0,
			1
		],
		round: !1
	}],
	["snipRoundRect", {
		defaults: [16667, 16667],
		corners: [
			0,
			1,
			void 0,
			void 0
		],
		round: [!1, !0]
	}]
]);
function ll(e, t, n, r) {
	let i = cl.get(e), a = Math.min(t, n), o = (e) => Q((r.get(e === 0 ? "adj1" : "adj2") ?? (e === 0 ? r.get("adj") : void 0) ?? i.defaults[e]) / 1e5, 0, .5) * a;
	return ul(t, n, i.corners.map((e) => {
		if (e === void 0) return sl;
		let t = typeof i.round == "boolean" ? i.round : i.round[e];
		return {
			cut: o(e),
			round: t
		};
	}));
}
function ul(e, t, [n, r, i, a]) {
	let o = [
		{
			c: n,
			from: [0, t - n.cut],
			to: [n.cut, t],
			centre: [n.cut, t - n.cut],
			start: Math.PI
		},
		{
			c: r,
			from: [e - r.cut, t],
			to: [e, t - r.cut],
			centre: [e - r.cut, t - r.cut],
			start: Math.PI / 2
		},
		{
			c: i,
			from: [e, i.cut],
			to: [e - i.cut, 0],
			centre: [e - i.cut, i.cut],
			start: 0
		},
		{
			c: a,
			from: [a.cut, 0],
			to: [0, a.cut],
			centre: [a.cut, a.cut],
			start: -Math.PI / 2
		}
	], s = new J();
	return o.forEach((e, t) => {
		t === 0 ? s.moveTo(e.from[0], e.from[1]) : s.lineTo(e.from[0], e.from[1]), e.c.cut <= 0 || (e.c.round ? s.append(X(e.centre[0], e.centre[1], e.c.cut, e.c.cut, e.start, -Math.PI / 2)) : s.lineTo(e.to[0], e.to[1]));
	}), s.close().build();
}
var dl = /* @__PURE__ */ new Map([
	["star4", {
		points: 4,
		adj: 12500,
		hf: 1e5,
		vf: 1e5
	}],
	["star5", {
		points: 5,
		adj: 19098,
		hf: 105146,
		vf: 110557
	}],
	["star6", {
		points: 6,
		adj: 28868,
		hf: 115470,
		vf: 1e5
	}],
	["star7", {
		points: 7,
		adj: 34601,
		hf: 102572,
		vf: 105210
	}],
	["star8", {
		points: 8,
		adj: 37500,
		hf: 1e5,
		vf: 1e5
	}],
	["star10", {
		points: 10,
		adj: 42533,
		hf: 105146,
		vf: 1e5
	}],
	["star12", {
		points: 12,
		adj: 37500,
		hf: 1e5,
		vf: 1e5
	}],
	["star16", {
		points: 16,
		adj: 37500,
		hf: 1e5,
		vf: 1e5
	}],
	["star24", {
		points: 24,
		adj: 37500,
		hf: 1e5,
		vf: 1e5
	}],
	["star32", {
		points: 32,
		adj: 37500,
		hf: 1e5,
		vf: 1e5
	}]
]);
function fl(e, t, n, r) {
	let i = Q($(r, "adj", n.adj) * 2, 0, 1), a = n.hf / 1e5, o = n.vf / 1e5, s = [];
	for (let r = 0; r < n.points; r++) {
		let c = -Math.PI / 2 + r * 2 * Math.PI / n.points;
		for (let [r, l] of [[c, 1], [c + Math.PI / n.points, i]]) {
			let n = e / 2 * (1 + a * l * Math.cos(r));
			s.push([n, t - t / 2 * o * (1 + l * Math.sin(r))]);
		}
	}
	return Z(s);
}
function pl(e, t, n) {
	let [r, i] = [e / 2, e / 2];
	return [new J().moveTo(0, n).lineTo(0, t - n).append(X(i, t - n, r, n, Math.PI, -Math.PI)).lineTo(e, n).append(X(i, n, r, n, 0, -Math.PI)).close().build(), new J().moveTo(e, t - n).append(X(i, t - n, r, n, 0, -2 * Math.PI)).close().build()];
}
function ml(e, t, n) {
	let [r, i] = [t / 2, t / 2];
	return [new J().moveTo(e - n, t).lineTo(n, t).append(X(n, i, n, r, Math.PI / 2, Math.PI)).lineTo(e - n, 0).append(X(e - n, i, n, r, -Math.PI / 2, Math.PI)).close().build(), new J().moveTo(e, i).append(X(e - n, i, n, r, 0, 2 * Math.PI)).close().build()];
}
function hl(e, t, n, r = 0) {
	let i = e / 2, a = t / 2, o = e / 2, s = t / 2, c = [];
	for (let e = 0; e < n; e++) {
		let t = Math.PI / 2 + r + e * 2 * Math.PI / n;
		c.push([i + o * Math.cos(t), a + s * Math.sin(t)]);
	}
	return Z(c);
}
function gl(e, t, n, r) {
	let i = Q($(n, "adj1", 5e4), 0, 1), a = Q($(n, "adj2", 5e4), 0, 1), o = Math.min(e, t);
	if (r === "right" || r === "left") {
		let n = (t - o * i) / 2, s = (t + o * i) / 2, c = a * o;
		if (r === "right") {
			let r = e - c;
			return Z([
				[0, n],
				[r, n],
				[r, 0],
				[e, t / 2],
				[r, t],
				[r, s],
				[0, s]
			]);
		}
		let l = c;
		return Z([
			[e, n],
			[l, n],
			[l, 0],
			[0, t / 2],
			[l, t],
			[l, s],
			[e, s]
		]);
	}
	let s = (e - o * i) / 2, c = (e + o * i) / 2, l = a * o;
	if (r === "up") {
		let n = t - l;
		return Z([
			[s, 0],
			[c, 0],
			[c, n],
			[e, n],
			[e / 2, t],
			[0, n],
			[s, n]
		]);
	}
	let u = l;
	return Z([
		[s, t],
		[c, t],
		[c, u],
		[e, u],
		[e / 2, 0],
		[0, u],
		[s, u]
	]);
}
// src/ream/core/drawingml/shape-render.ts
var _l = 12700, vl = 9525, yl = 91440 / _l, bl = 45720 / _l;
function xl(e, t, n) {
	return e.kind === "preset" ? al(e.preset ?? "rect", t, n, e.adjust ?? /* @__PURE__ */ new Map()) ?? [il(t, n)] : e.custom ? ol(e.custom, t, n) : [il(t, n)];
}
function Sl(e) {
	let t = 0, n = 0, r = 0, i = 0;
	for (let a of e.stops) {
		let e = parseInt(a.colorHex, 16);
		Number.isNaN(e) || (t += e >> 16 & 255, n += e >> 8 & 255, r += e & 255, i++);
	}
	if (i === 0) return "000000";
	let a = (e) => Math.round(e / i).toString(16).padStart(2, "0");
	return (a(t) + a(n) + a(r)).toUpperCase();
}
function Cl(e, t) {
	let n = (e) => String(Math.round(e * 1e4) / 1e4), r = t.stops.map((e) => `<stop offset="${n(e.offset)}" stop-color="#${e.colorHex}"/>`).join("");
	if (t.kind === "radial") {
		let i = t.center;
		if (!i) return `<radialGradient id="${e}">${r}</radialGradient>`;
		let a = Math.SQRT2 / 2;
		return `<radialGradient id="${e}" cx="${n(i.x)}" cy="${n(1 - i.y)}" r="${n(a)}">${r}</radialGradient>`;
	}
	let i = -(t.angle ?? 0) * Math.PI / 180, a = Math.cos(i) / 2, o = Math.sin(i) / 2;
	return `<linearGradient id="${e}" x1="${n(.5 - a)}" y1="${n(.5 - o)}" x2="${n(.5 + a)}" y2="${n(.5 + o)}">${r}</linearGradient>`;
}
var wl = {
	sm: 3,
	med: 4.5,
	lg: 6
}, Tl = 1;
function El(e, t, n) {
	if (!t || !t.headEnd && !t.tailEnd || t.fill === "none") return [];
	let r = Dl(e);
	if (r.length < 2) return [];
	let i = [], a = Math.max(n, Tl);
	if (t.headEnd) {
		let e = r[0], n = r[1], o = Ol(t.headEnd, e, n, a);
		o && i.push(o);
	}
	if (t.tailEnd) {
		let e = r[r.length - 1], n = r[r.length - 2], o = Ol(t.tailEnd, e, n, a);
		o && i.push(o);
	}
	return i;
}
function Dl(e) {
	let t = [];
	for (let n of e) for (let e of n.segments) e.op !== "close" && t.push({
		x: e.x,
		y: e.y
	});
	return t;
}
function Ol(e, t, n, r) {
	let i = t.x - n.x, a = t.y - n.y, o = Math.hypot(i, a);
	if (o < 1e-6) return;
	let s = i / o, c = a / o, l = -c, u = s, d = wl[e.length ?? "med"] * r, f = wl[e.width ?? "med"] * r, p = (e, n) => ({
		x: t.x - s * e + l * n,
		y: t.y - c * e + u * n
	}), m = [], h = (e) => {
		m.push({
			op: "move",
			x: e.x,
			y: e.y
		});
	}, g = (e) => {
		m.push({
			op: "line",
			x: e.x,
			y: e.y
		});
	};
	if (e.type === "diamond") h(p(0, 0)), g(p(d / 2, f / 2)), g(p(d, 0)), g(p(d / 2, -f / 2));
	else if (e.type === "oval") {
		let e = f / 2, t = p(d / 2, 0);
		for (let n = 0; n < 8; n++) {
			let r = n / 8 * 2 * Math.PI, i = {
				x: t.x + e * Math.cos(r),
				y: t.y + e * Math.sin(r)
			};
			n === 0 ? h(i) : g(i);
		}
	} else e.type === "stealth" ? (h(p(0, 0)), g(p(d, f / 2)), g(p(d * .6, 0)), g(p(d, -f / 2))) : (h(p(0, 0)), g(p(d, f / 2)), g(p(d, -f / 2)));
	return m.push({ op: "close" }), { segments: m };
}
function kl(e) {
	if (!e || e.fill === "none") return;
	let t = e.width ?? vl / 12700, n = e.customDash?.map((e) => Math.max(.01, e * t)) ?? (e.dash && e.dash !== "solid" ? jl(e.dash, t) : void 0), r = e.cap === "flat" ? "butt" : e.cap, i = e.colorHex ?? "000000";
	return {
		colorHex: e.alpha !== void 0 && e.alpha < 1 ? Al(i, e.alpha) : i,
		widthPt: t,
		...n ? { dash: n } : {},
		...r ? { cap: r } : {}
	};
}
function Al(e, t) {
	let n = parseInt(e, 16);
	if (Number.isNaN(n)) return e;
	let r = Math.max(0, Math.min(1, t));
	return [
		16,
		8,
		0
	].map((e) => Math.round(255 - (255 - (n >> e & 255)) * r).toString(16).padStart(2, "0")).join("").toUpperCase();
}
function jl(e, t) {
	let n = Math.max(t, .1);
	switch (e) {
		case "solid": return;
		case "dot": return [n, 2 * n];
		case "dash": return [4 * n, 3 * n];
		case "dashDot": return [
			4 * n,
			3 * n,
			n,
			3 * n
		];
		case "lgDash": return [8 * n, 3 * n];
		case "lgDashDot": return [
			8 * n,
			3 * n,
			n,
			3 * n
		];
		case "sysDash": return [3 * n, n];
		case "sysDot": return [n, n];
	}
}
function Ml(e, t, n, r, i, a, o) {
	let s = -i / 6e4 * (Math.PI / 180), c = a ? -1 : 1, l = o ? -1 : 1, u = Math.cos(s), d = Math.sin(s), f = c * u, p = c * d, m = -l * d, h = l * u, g = n / 2, _ = r / 2, v = e + g, y = t + _;
	return [
		f,
		p,
		m,
		h,
		v - (f * g + m * _),
		y - (p * g + h * _)
	];
}
// src/ream/word/drawing-parser.ts
var Nl = "http://schemas.microsoft.com/office/word/2010/wordprocessingShape", Pl = ["http://schemas.openxmlformats.org/drawingml/2006/", "http://purl.oclc.org/ooxml/drawingml/"];
function Fl(e, t) {
	return e !== void 0 && Pl.some((n) => e === n + t);
}
var Il = "http://schemas.microsoft.com/office/word/2010/wordprocessingGroup", Ll = "http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas", Rl = {
	pathWidth: 0,
	pathHeight: 0,
	commands: []
}, zl = /* @__PURE__ */ new Set([
	"wps",
	"wpg",
	"wpc"
]);
function Bl(e) {
	if (!I(e, "wp:anchor")) return;
	let t = "none", n;
	for (let r of L(e)) {
		if (I(r, "wp:wrapSquare")) t = "square";
		else if (I(r, "wp:wrapTight")) t = "tight";
		else if (I(r, "wp:wrapThrough")) t = "through";
		else if (I(r, "wp:wrapTopAndBottom")) t = "topAndBottom";
		else continue;
		let e = R(r, "wrapText");
		n = e === "left" || e === "right" || e === "largest" ? e : "bothSides";
	}
	let r = R(e, "behindDoc"), i = (r === "1" || r === "true") && t === "none", a = B(e, "relativeHeight"), o = ql(e, "wp:positionH", [
		"margin",
		"page",
		"column",
		"leftMargin",
		"rightMargin"
	]), s = ql(e, "wp:positionV", [
		"margin",
		"page",
		"paragraph",
		"line",
		"topMargin",
		"bottomMargin"
	]), c = (t) => N(B(e, t) ?? 0), l = {
		topPt: c("distT"),
		bottomPt: c("distB"),
		leftPt: c("distL"),
		rightPt: c("distR")
	}, u = Object.values(l).some((e) => e > 0), d = R(e, "layoutInCell"), f = d !== "0" && d !== "false";
	return {
		wrap: t,
		...n ? { wrapSide: n } : {},
		...f ? {} : { inCell: !1 },
		...i ? { behind: !0 } : {},
		...a === void 0 ? {} : { zOrder: a },
		...u ? { wrapDist: l } : {},
		...o ? { posH: o } : {},
		...s ? { posV: s } : {}
	};
}
var Vl = /* @__PURE__ */ new Set([
	"left",
	"center",
	"right"
]), Hl = /* @__PURE__ */ new Set([
	"top",
	"center",
	"bottom"
]);
function Ul(e) {
	let t = (t, n) => {
		let r = Yl(L(e)).find((e) => I(e, t));
		if (!r) return;
		let i = L(r).find((e) => I(e, n)), a = i ? Number(H(i).trim()) : NaN;
		if (!Number.isFinite(a) || a <= 0) return;
		let o = R(r, "relativeFrom") ?? "margin";
		return {
			pct: a / 1e5,
			from: o
		};
	}, n = t("wp14:sizeRelH", "wp14:pctWidth"), r = t("wp14:sizeRelV", "wp14:pctHeight");
	if (n || r) return {
		...n ? {
			widthPct: n.pct,
			widthFrom: Wl(n.from)
		} : {},
		...r ? {
			heightPct: r.pct,
			heightFrom: Gl(r.from)
		} : {}
	};
}
function Wl(e) {
	return e === "page" ? "page" : e === "leftMargin" || e === "insideMargin" ? "leftMargin" : e === "rightMargin" || e === "outsideMargin" ? "rightMargin" : "margin";
}
function Gl(e) {
	return e === "page" ? "page" : e === "topMargin" || e === "insideMargin" ? "topMargin" : e === "bottomMargin" || e === "outsideMargin" ? "bottomMargin" : "margin";
}
function Kl(e) {
	return L(e).find((e) => F(e) !== void 0);
}
function ql(e, t, n) {
	let r = Yl(L(e)).find((e) => I(e, t));
	if (!r) return;
	let i = R(r, "relativeFrom") ?? "margin", a = n.includes(i) ? i : n[0], o = L(r).find((e) => I(e, "wp:posOffset")), s = o ? Number(H(o).trim()) : NaN, c = L(r).find((e) => I(e, "wp:align")), l = c ? H(c).trim() : "";
	return {
		relativeFrom: a,
		...Number.isFinite(s) ? { offsetPt: N(s) } : {},
		...t === "wp:positionH" && Vl.has(l) ? { align: l } : {},
		...t === "wp:positionV" && Hl.has(l) ? { align: l } : {}
	};
}
function Jl(e) {
	for (let t of L(e)) {
		if (!z(t, "Choice")) continue;
		let e = (R(t, "Requires") ?? "").split(/\s+/).filter(Boolean);
		if (e.length > 0 && e.every((e) => zl.has(e))) return L(t);
	}
	let t = L(e).find((e) => z(e, "Fallback"));
	return t ? L(t) : [];
}
function Yl(e) {
	let t = [];
	for (let n of e) z(n, "AlternateContent") ? t.push(...Jl(n)) : t.push(n);
	return t;
}
function Xl(e) {
	let t = F(e), n = L(e);
	if (t === void 0 || n.length === 0) return e;
	let r = !1, i = [];
	for (let e of n) {
		if (z(e, "AlternateContent")) {
			r = !0;
			for (let t of Jl(e)) i.push(Xl(t));
			continue;
		}
		let t = Xl(e);
		t !== e && (r = !0), i.push(t);
	}
	return r ? {
		...e,
		[t]: i
	} : e;
}
function Zl(e, t) {
	for (let n of L(e)) {
		if (z(n, t)) return n;
		let e = Zl(n, t);
		if (e) return e;
	}
}
function Ql(e, t, n, r, i, a, o, s) {
	let c = Xl(e), l = L(c).find((e) => I(e, "wp:inline")) ?? L(c).find((e) => I(e, "wp:anchor"));
	if (!l) return null;
	let u = U(l, "wp:extent"), d = u ? B(u, "cx") : void 0, f = u ? B(u, "cy") : void 0, p = L(l).find((e) => I(e, "wp:docPr")), m = p ? R(p, "descr") : void 0, h = p ? R(p, "title") : void 0, g = (m ?? h)?.trim() || void 0, _ = Bl(l), v = {
		...g ? { altText: g } : {},
		..._ ? { float: _ } : {}
	}, y = Ul(l), b = U(l, "a:graphicData"), x = b ? R(b, "uri") : void 0;
	if (b && x === Nl) {
		let e = qu(b, d, f, t, n, r, a, o, s);
		return e ? {
			kind: "shape",
			data: {
				...e,
				...y ? { relativeSize: y } : {}
			},
			...v
		} : null;
	}
	if (b && x === Il) {
		let e = Bu(b, d, f, t, n, r, a, o, s);
		return e ? {
			kind: "shape",
			data: {
				...e,
				...y ? { relativeSize: y } : {}
			},
			...v
		} : null;
	}
	if (b && Fl(x, "lockedCanvas")) {
		let e = Ru(b, d, f, t, n, r, a, o, s);
		return e ? {
			kind: "shape",
			data: {
				...e,
				...y ? { relativeSize: y } : {}
			},
			...v
		} : null;
	}
	if (b && x === Ll) {
		let e = Yl(L(b)).find((e) => z(e, "wpc"));
		if (!e || d === void 0 || f === void 0) return null;
		let i = Vu(e, t, n, r, a, o, s);
		return {
			kind: "shape",
			data: {
				width: N(d),
				height: N(f),
				...i.length > 0 ? { children: i } : {},
				geometry: {
					kind: "custom",
					custom: Rl
				},
				fill: { kind: "none" },
				...y ? { relativeSize: y } : {}
			},
			...v
		};
	}
	if (b && Fl(x, "chart")) {
		let e = U(b, "c:chart"), t = e ? R(e, "id") : void 0;
		return t && d !== void 0 && f !== void 0 ? {
			kind: "chart",
			chartRelId: i?.(t) ?? t,
			width: N(d),
			height: N(f),
			...v
		} : null;
	}
	if (b && Fl(x, "diagram")) {
		let e = U(b, "dgm:relIds"), t = e ? R(e, "dm") : void 0;
		return t && d !== void 0 && f !== void 0 ? {
			kind: "diagram",
			dmRelId: t,
			widthEmu: d,
			heightEmu: f,
			...v
		} : null;
	}
	let S = U(l, "a:blip"), C = S ? Zl(S, "svgBlip") : void 0, w = (C ? R(C, "embed") : void 0) ?? (S ? R(S, "embed") : void 0);
	if (d !== void 0 && f !== void 0 && w) {
		let e = Lu(U(l, "a:srcRect")), n = U(l, "a:xfrm"), r = n ? B(n, "rot") : void 0, i = (e) => n !== void 0 && (R(n, e) === "1" || R(n, e) === "true"), a = I(l, "wp:inline") ? L(l).find((e) => I(e, "wp:effectExtent")) : void 0, o = (e) => N(a ? Math.max(0, B(a, e) ?? 0) : 0), s = {
			leftPt: o("l"),
			topPt: o("t"),
			rightPt: o("r"),
			bottomPt: o("b")
		}, c = Object.values(s).some((e) => e > 0) ? s : void 0, u = U(l, "pic:spPr"), p = u ? Td(wd(u, t)) : void 0, m = u ? Sd(u, t) : void 0;
		return {
			kind: "image",
			imageId: w,
			width: N(d),
			height: N(f),
			...p ? { outline: p } : {},
			...m ? { shadow: m } : {},
			...e ? { crop: e } : {},
			...r ? { rotation60k: r } : {},
			...i("flipH") ? { flipH: !0 } : {},
			...i("flipV") ? { flipV: !0 } : {},
			...y ? { relativeSize: y } : {},
			...c ? { effectExtent: c } : {},
			...v
		};
	}
	return null;
}
function $l(e, t) {
	let n = L(e).some((e) => I(e, "v:group")) ? void 0 : U(e, "v:imagedata");
	if (!n) return Pu(e) ?? eu(e, t);
	let r = R(n, "id");
	if (r === void 0) return null;
	let i = U(e, "v:shape") ?? U(e, "v:rect") ?? U(e, "v:oval"), a = Iu(i, "width"), o = Iu(i, "height");
	if (a === void 0 || o === void 0) return null;
	let s = (i ? R(i, "alt") : void 0)?.trim() || R(n, "title")?.trim() || void 0, c = i ? Nu(R(i, "style") ?? "", B(i, "z-index"), i) : void 0, l = i ? R(i, "type")?.replace(/^#/u, "") : void 0, u = l === void 0 ? void 0 : nu(e).get(l), d = i ? R(i, "stroked") ?? (u ? R(u, "stroked") : void 0) : void 0, f = i && (d === "t" || d === "true") ? Td(Du(i, u)) : void 0, p = Cu(n);
	return {
		kind: "image",
		imageId: r,
		width: a,
		height: o,
		...f ? { outline: f } : {},
		...p ? { wash: p } : {},
		...c ? { float: c } : {},
		...s ? { altText: s } : {}
	};
}
function eu(e, t) {
	let n = L(e).find((e) => uu.has(F(e) ?? ""));
	if (!n) return null;
	if (I(n, "v:group")) {
		let r = lu(n, t, nu(e));
		if (!r) return null;
		let i = Nu(R(n, "style") ?? "", B(n, "z-index"), n);
		return {
			kind: "shape",
			data: r,
			...i ? { float: i } : {},
			...R(n, "alt")?.trim() ? { altText: R(n, "alt").trim() } : {}
		};
	}
	let r = F(n) ?? "", i = R(n, "style") ?? "", a = Iu(n, "width"), o = Iu(n, "height"), s = r === "v:line" ? gu(R(n, "from")) : void 0, c = r === "v:line" ? gu(R(n, "to")) : void 0, l = a ?? (s && c ? Math.abs(c.x - s.x) : void 0), u = o ?? (s && c ? Math.abs(c.y - s.y) : void 0);
	if (l === void 0 || u === void 0) return null;
	let d = ru(n, r, M(Math.max(1, l)), M(Math.max(1, u)), t, nu(e));
	if (!d) return null;
	let f = Nu(i, B(n, "z-index"), n), p = f && s && c ? tu(f, s, c) : f;
	return {
		kind: "shape",
		data: d,
		...p ? { float: p } : {},
		...R(n, "alt")?.trim() ? { altText: R(n, "alt").trim() } : {}
	};
}
function tu(e, t, n) {
	let r = Math.min(t.x, n.x), i = Math.min(t.y, n.y);
	return {
		...e,
		...e.posH?.align === void 0 ? { posH: {
			...e.posH ?? { relativeFrom: "column" },
			offsetPt: M(r)
		} } : {},
		...e.posV?.align === void 0 ? { posV: {
			...e.posV ?? { relativeFrom: "paragraph" },
			offsetPt: M(i)
		} } : {}
	};
}
function nu(e) {
	let t = /* @__PURE__ */ new Map(), n = (e) => {
		for (let r of L(e)) {
			if (I(r, "v:shapetype")) {
				let e = R(r, "id");
				e !== void 0 && t.set(e, r);
			}
			n(r);
		}
	};
	return n(e), t;
}
function ru(e, t, n, r, i, a) {
	let o = R(e, "type")?.replace(/^#/u, ""), s = o === void 0 ? void 0 : a?.get(o), c = yu(e, s), l = Du(e, s), u = i ? ju(e, i) : void 0;
	if (c.kind === "none" && !l && !u) return null;
	let d = pu(e, "rotation"), f = fu(e, "flip")?.toLowerCase() ?? "", p = f.includes("x"), m = f.includes("y"), h = d !== void 0 && d % 360 != 0 ? d : void 0, g = h !== void 0 || p || m ? {
		...h === void 0 ? {} : { rotation60k: Math.round(h * 6e4) },
		...p ? { flipH: !0 } : {},
		...m ? { flipV: !0 } : {}
	} : void 0, _ = Au(e, n, r);
	return _ ? {
		width: n,
		height: r,
		geometry: {
			kind: "preset",
			preset: "rect",
			adjust: /* @__PURE__ */ new Map()
		},
		fill: { kind: "none" },
		text: _,
		...g ? { transform: g } : {}
	} : {
		width: n,
		height: r,
		geometry: iu(e, s) ?? {
			kind: "preset",
			preset: (s && mu[Er(s, "spt") ?? ""]) ?? hu[t] ?? "rect",
			adjust: /* @__PURE__ */ new Map()
		},
		fill: c,
		...l ? { line: l } : {},
		...g ? { transform: g } : {},
		...u ? { text: u } : {}
	};
}
function iu(e, t) {
	let n = R(e, "path") ?? (t ? R(t, "path") : void 0);
	if (n === void 0 || n === "" || n.includes("@")) return;
	let r = R(e, "coordsize") ?? (t ? R(t, "coordsize") : void 0), i = R(e, "coordorigin") ?? (t ? R(t, "coordorigin") : void 0), [a, o] = au(r) ?? [1e3, 1e3], [s, c] = au(i) ?? [0, 0];
	if (a <= 0 || o <= 0) return;
	let l = su(n, s, c);
	if (l !== void 0 && l.length !== 0) return {
		kind: "custom",
		custom: {
			pathWidth: a,
			pathHeight: o,
			commands: l
		}
	};
}
function au(e) {
	let t = e === void 0 ? null : /^\s*(-?\d+)[ ,]+(-?\d+)\s*$/u.exec(e);
	return t ? [Number(t[1]), Number(t[2])] : void 0;
}
var ou = /* @__PURE__ */ new Set([
	"nf",
	"ns",
	"qx",
	"qy",
	"qb",
	"at",
	"wa",
	"ar",
	"ae"
]);
function su(e, t, n) {
	let r = [], i = 0, a = 0, o = 0, s = (e) => /[a-z]/iu.test(e);
	for (; o < e.length;) {
		let c = e[o];
		if (!s(c)) {
			if (/[\s,]/u.test(c)) {
				o++;
				continue;
			}
			return;
		}
		let l = c.toLowerCase();
		if (o++, o < e.length && s(e[o])) {
			let t = l + e[o].toLowerCase();
			ou.has(t) && (l = t, o++);
		}
		let u = o;
		for (; o < e.length && !s(e[o]);) o++;
		let d = e.slice(u, o);
		if (l === "e" || l === "n" || l === "nf" || l === "ns") continue;
		if (l === "x") {
			r.push({ cmd: "close" });
			continue;
		}
		let f = cu(d);
		if (f === void 0) return;
		let p = l === "t" || l === "r" || l === "v";
		if (l === "m" || l === "l" || l === "t" || l === "r") {
			if (f.length < 2 || f.length % 2 != 0) return;
			for (let e = 0; e < f.length; e += 2) {
				i = p ? i + f[e] : f[e], a = p ? a + f[e + 1] : f[e + 1];
				let o = (l === "m" || l === "t") && e === 0;
				r.push({
					cmd: o ? "move" : "line",
					x: i - t,
					y: a - n
				});
			}
		} else if (l === "c" || l === "v") {
			if (f.length < 6 || f.length % 6 != 0) return;
			for (let e = 0; e < f.length; e += 6) {
				let o = p ? i + f[e] : f[e], s = p ? a + f[e + 1] : f[e + 1], c = p ? i + f[e + 2] : f[e + 2], l = p ? a + f[e + 3] : f[e + 3];
				i = p ? i + f[e + 4] : f[e + 4], a = p ? a + f[e + 5] : f[e + 5], r.push({
					cmd: "cubic",
					x1: o - t,
					y1: s - n,
					x2: c - t,
					y2: l - n,
					x: i - t,
					y: a - n
				});
			}
		} else return;
	}
	return r;
}
function cu(e) {
	let t = e.trim().split(/\s*,\s*|\s+/u), n = [];
	for (let e of t) if (e === "") n.push(0);
	else {
		if (!/^-?\d+$/u.test(e)) return;
		n.push(Number(e));
	}
	return n;
}
function lu(e, t, n, r) {
	let i = r?.w ?? Iu(e, "width"), a = r?.h ?? Iu(e, "height");
	if (i === void 0 || a === void 0) return null;
	let o = du(R(e, "coordsize")) ?? {
		x: i,
		y: a
	}, s = du(R(e, "coordorigin")) ?? {
		x: 0,
		y: 0
	}, c = o.x > 0 ? i / o.x : 1, l = o.y > 0 ? a / o.y : 1, u = [];
	for (let r of L(e)) {
		let e = F(r) ?? "";
		if (!uu.has(e)) continue;
		let i = e === "v:line" ? {
			from: du(R(r, "from")),
			to: du(R(r, "to"))
		} : void 0, a = i?.from && i.to ? i : void 0, o = a ? Math.min(a.from.x, a.to.x) : pu(r, "left") ?? 0, d = a ? Math.min(a.from.y, a.to.y) : pu(r, "top") ?? 0, f = a ? Math.abs(a.to.x - a.from.x) : pu(r, "width"), p = a ? Math.abs(a.to.y - a.from.y) : pu(r, "height");
		if (f === void 0 || p === void 0) continue;
		let m = e === "v:group" ? lu(r, t, n, {
			w: Math.max(1, f * c),
			h: Math.max(1, p * l)
		}) : ru(r, e, M(Math.max(1, f * c)), M(Math.max(1, p * l)), t, n);
		m && u.push({
			shape: {
				...m,
				paragraphProperties: {}
			},
			xPt: M((o - s.x) * c),
			yPt: M((d - s.y) * l)
		});
	}
	return u.length === 0 ? null : {
		width: M(i),
		height: M(a),
		children: u,
		geometry: {
			kind: "custom",
			custom: Rl
		},
		fill: { kind: "none" }
	};
}
var uu = /* @__PURE__ */ new Set([
	"v:rect",
	"v:roundrect",
	"v:oval",
	"v:line",
	"v:shape",
	"v:group"
]);
function du(e) {
	if (!e) return;
	let [t, n] = e.split(","), r = Number(t), i = Number(n);
	return Number.isFinite(r) && Number.isFinite(i) ? {
		x: r,
		y: i
	} : void 0;
}
function fu(e, t) {
	let n = R(e, "style");
	if (n !== void 0) return RegExp(`(?:^|;)\\s*${t}\\s*:\\s*([^;]+)`, "iu").exec(n)?.[1]?.trim();
}
function pu(e, t) {
	let n = R(e, "style");
	if (n === void 0) return;
	let r = RegExp(`(?:^|;)\\s*${t}\\s*:\\s*(-?[0-9.]+)`, "iu").exec(n);
	if (!r) return;
	let i = Number.parseFloat(r[1]);
	return Number.isFinite(i) ? i : void 0;
}
var mu = {
	1: "rect",
	2: "roundRect",
	3: "ellipse",
	4: "diamond",
	5: "triangle",
	6: "rtTriangle",
	7: "parallelogram",
	8: "trapezoid",
	9: "hexagon",
	12: "star5",
	13: "rightArrow",
	20: "line",
	32: "line",
	33: "bentConnector2",
	34: "bentConnector3",
	56: "pentagon",
	58: "star8",
	59: "star16",
	60: "star32",
	66: "leftArrow",
	67: "downArrow",
	68: "upArrow"
}, hu = {
	"v:rect": "rect",
	"v:roundrect": "roundRect",
	"v:oval": "ellipse",
	"v:line": "line",
	"v:shape": "rect"
};
function gu(e) {
	if (!e) return;
	let t = e.split(",");
	if (t.length !== 2) return;
	let n = (e) => {
		let t = /(-?[0-9.]+)\s*(pt|in|px|cm|mm|pc)?/iu.exec(e.trim());
		return t ? Number.parseFloat(t[1]) * (Fu[(t[2] ?? "px").toLowerCase()] ?? 1) : NaN;
	}, r = n(t[0]), i = n(t[1]);
	return Number.isFinite(r) && Number.isFinite(i) ? {
		x: r,
		y: i
	} : void 0;
}
function _u(e) {
	if (!e) return;
	let t = e.trim().replace(/^#/u, "").split(" ")[0] ?? "";
	return /^[0-9A-Fa-f]{6}$/u.test(t) ? t.toUpperCase() : /^[0-9A-Fa-f]{3}$/u.test(t) ? [...t].map((e) => e + e).join("").toUpperCase() : vu[t.toLowerCase()];
}
var vu = {
	black: "000000",
	silver: "C0C0C0",
	gray: "808080",
	grey: "808080",
	white: "FFFFFF",
	maroon: "800000",
	red: "FF0000",
	purple: "800080",
	fuchsia: "FF00FF",
	green: "008000",
	lime: "00FF00",
	olive: "808000",
	yellow: "FFFF00",
	navy: "000080",
	blue: "0000FF",
	teal: "008080",
	aqua: "00FFFF",
	window: "FFFFFF",
	windowtext: "000000"
};
function yu(e, t, n) {
	let r = R(e, "filled") ?? (t ? R(t, "filled") : void 0);
	if (r === "f" || r === "false") return { kind: "none" };
	let i = L(e).find((e) => I(e, "v:fill"));
	if (i && (R(i, "type") === "none" || R(i, "on") === "f")) return { kind: "none" };
	let a = _u(R(e, "fillcolor")) ?? (i ? _u(R(i, "color")) : void 0) ?? _u(t ? R(t, "fillcolor") : void 0) ?? "FFFFFF", o = i ? R(i, "type") : void 0, s = o === "frame" || o === "tile" ? R(i, "r:id") : void 0, c = s === void 0 ? void 0 : n?.(s);
	if (c !== void 0) return {
		kind: "picture",
		imageResource: c,
		...o === "tile" ? { tiled: !0 } : {}
	};
	let l = i ? bu(i, a) : void 0;
	if (l) return {
		kind: "gradient",
		gradient: l
	};
	let u = Tu(R(e, "opacity") ?? (i ? R(i, "opacity") : void 0));
	return {
		kind: "solid",
		colorHex: a,
		...u === void 0 ? {} : { alpha: u }
	};
}
function bu(e, t) {
	let n = R(e, "type");
	if (n !== "gradient" && n !== "gradientRadial") return;
	let r = _u(R(e, "color2"));
	if (r === void 0) return;
	let i = Number.parseFloat(R(e, "angle") ?? ""), a = (90 + (Number.isFinite(i) ? i : 0)) % 360, o = n === "gradientRadial" ? xu(i, R(e, "focus")) : void 0;
	return {
		kind: n === "gradientRadial" ? "radial" : "linear",
		...n === "gradientRadial" ? { sweep: "rect" } : { angle: a },
		...o ? { center: o } : {},
		stops: Eu(R(e, "colors")) ?? Su(R(e, "focus"), t, r)
	};
}
function xu(e, t) {
	let n = Number.parseFloat((t ?? "").replace("%", ""));
	if (!Number.isFinite(n) || Math.abs(n) < 99) return;
	let r = (Number.isFinite(e) ? e : 0) * Math.PI / 180, i = Math.sin(r), a = Math.cos(r), o = (e) => e > .5 ? 1 : e < -.5 ? 0 : .5;
	return {
		x: o(i),
		y: o(a)
	};
}
function Su(e, t, n) {
	let r = Number.parseFloat((e ?? "").replace("%", "")), i = Number.isFinite(r) ? Math.abs(r) / 100 : 0;
	return i <= .01 || i >= .99 ? [{
		offset: 0,
		colorHex: t
	}, {
		offset: 1,
		colorHex: n
	}] : [
		{
			offset: 0,
			colorHex: t
		},
		{
			offset: i,
			colorHex: n
		},
		{
			offset: 1,
			colorHex: t
		}
	];
}
function Cu(e) {
	let t = wu(R(e, "gain")), n = wu(R(e, "blacklevel"));
	if (t === void 0 && n === void 0) return;
	let r = Math.max(0, t ?? 1), i = n ?? 0;
	return Math.abs(r - 1) < .01 && Math.abs(i) < .01 ? void 0 : {
		gain: r,
		black: i
	};
}
function wu(e) {
	if (e === void 0 || e.trim() === "") return;
	let t = e.trim(), n = t.endsWith("%"), r = Number.parseFloat(n ? t.slice(0, -1) : t.replace(/f$/iu, ""));
	if (Number.isFinite(r)) return n ? r / 100 : Math.abs(r) > 1 ? r / 65536 : r;
}
function Tu(e) {
	if (e === void 0 || e.trim() === "") return;
	let t = e.trim().endsWith("%"), n = Number.parseFloat(t ? e.trim().slice(0, -1) : e.replace(/f$/iu, ""));
	if (!Number.isFinite(n)) return;
	let r = t ? n / 100 : n > 1 ? n / 65536 : n;
	return r >= 1 ? void 0 : Math.max(0, r);
}
function Eu(e) {
	if (e === void 0 || e.trim() === "") return;
	let t = [];
	for (let n of e.split(";")) {
		let [e, r] = n.trim().split(/\s+/u), i = _u(r);
		if (e === void 0 || i === void 0) continue;
		let a = e.endsWith("%"), o = Number.parseFloat(a ? e.slice(0, -1) : e.replace(/f$/iu, ""));
		if (!Number.isFinite(o)) continue;
		let s = a ? o / 100 : o > 1 ? o / 65536 : o;
		t.push({
			offset: Math.min(1, Math.max(0, s)),
			colorHex: i
		});
	}
	if (!(t.length < 2)) return t.sort((e, t) => e.offset - t.offset);
}
function Du(e, t) {
	let n = R(e, "stroked") ?? (t ? R(t, "stroked") : void 0);
	if (n === "f" || n === "false") return;
	let r = L(e).find((e) => I(e, "v:stroke"));
	if (r && R(r, "on") === "f") return;
	let i = _u(R(e, "strokecolor")) ?? (r ? _u(R(r, "color")) : void 0) ?? "000000", a = (e) => {
		let t = Ou.get(R(r, `${e}arrow`) ?? "");
		if (t === void 0) return;
		let n = ku.get(R(r, `${e}arrowwidth`) ?? ""), i = ku.get(R(r, `${e}arrowlength`) ?? "");
		return {
			type: t,
			...n ? { width: n } : {},
			...i ? { length: i } : {}
		};
	}, o = a("start"), s = a("end"), c = R(e, "strokeweight"), l = c ? /(-?[0-9.]+)\s*(pt|in|px|cm|mm|pc)?/iu.exec(c) : null, u = l ? Number.parseFloat(l[1]) * (Fu[(l[2] ?? "px").toLowerCase()] ?? 1) : .75;
	return {
		fill: "solid",
		colorHex: i,
		width: M(Number.isFinite(u) ? u : .75),
		...o ? { headEnd: o } : {},
		...s ? { tailEnd: s } : {}
	};
}
var Ou = /* @__PURE__ */ new Map([
	["block", "triangle"],
	["classic", "stealth"],
	["diamond", "diamond"],
	["oval", "oval"],
	["open", "arrow"]
]), ku = /* @__PURE__ */ new Map([
	["narrow", "sm"],
	["short", "sm"],
	["medium", "med"],
	["wide", "lg"],
	["long", "lg"]
]);
function Au(e, t, n) {
	let r = L(e).find((e) => I(e, "v:textpath")), i = r ? R(r, "string") : void 0;
	if (i === void 0 || i === "") return;
	let a = R(e, "fillcolor"), o = a && /^#?[0-9A-Fa-f]{6}$/u.test(a) ? a.replace("#", "").toUpperCase() : void 0, s = i.split(/\r\n|[\r\n]/u), c = M(Math.max(1, n / s.length));
	return {
		content: s.map((e) => ({
			kind: "paragraph",
			paragraph: {
				properties: {
					alignment: "center",
					spacingBefore: M(0),
					spacingAfter: M(0),
					spacingLine: M(12),
					spacingLineRule: "auto"
				},
				runs: [{
					text: e,
					properties: {
						fontSizePt: c,
						bold: !0,
						...o ? { colorHex: o } : {}
					}
				}]
			}
		})),
		anchor: "ctr",
		fitToBox: !0,
		insetLeft: M(0),
		insetRight: M(0),
		insetTop: M(0),
		insetBottom: M(0)
	};
}
function ju(e, t) {
	let n = L(e).find((e) => I(e, "v:textbox")), r = n ? U(n, "w:txbxContent") : void 0;
	if (!r) return;
	let i = t(L(r));
	if (i.length !== 0) return {
		content: i,
		upright: !0
	};
}
function Mu(e) {
	let t = e ? L(e).find((e) => z(e, "wrap")) : void 0;
	if (!t) return "none";
	let n = R(t, "type");
	return n === "topAndBottom" ? "topAndBottom" : n === "none" ? "none" : "square";
}
function Nu(e, t, n) {
	if (!/position\s*:\s*absolute/iu.test(e)) return;
	let r = (t) => {
		let n = RegExp(`(?:^|;)\\s*${t}\\s*:\\s*(-?[0-9.]+)(pt|in|px|cm|mm|pc)?`, "iu").exec(e);
		if (!n) return;
		let r = Number.parseFloat(n[1]) * (Fu[(n[2] ?? "px").toLowerCase()] ?? 1);
		return Number.isFinite(r) ? r : void 0;
	}, i = (t) => RegExp(`mso-position-${t}-relative\\s*:\\s*([a-z-]+)`, "iu").exec(e)?.[1], a = i("horizontal"), o = i("vertical"), s = /mso-position-horizontal\s*:\s*(center|right|left)/iu.exec(e)?.[1], c = /mso-position-vertical\s*:\s*(center|top|bottom)/iu.exec(e)?.[1], l = r("margin-left") ?? r("left") ?? 0, u = r("margin-top") ?? r("top") ?? 0, d = r("z-index") ?? t;
	return {
		wrap: Mu(n),
		wrapDist: {
			topPt: M(r("mso-wrap-distance-top") ?? 0),
			bottomPt: M(r("mso-wrap-distance-bottom") ?? 0),
			leftPt: M(r("mso-wrap-distance-left") ?? 9),
			rightPt: M(r("mso-wrap-distance-right") ?? 9)
		},
		...Er(n, "allowincell") === "f" ? { inCell: !1 } : {},
		...d !== void 0 && d < 0 ? { behind: !0 } : {},
		...d === void 0 ? {} : { zOrder: Math.abs(d) },
		posH: {
			relativeFrom: a === "page" ? "page" : a === "margin" ? "margin" : "column",
			...s ? { align: s } : { offsetPt: M(l) }
		},
		posV: {
			relativeFrom: o === "page" ? "page" : o === "margin" ? "margin" : o === "line" ? "line" : "paragraph",
			...c ? { align: c } : {},
			offsetPt: M(u)
		}
	};
}
function Pu(e) {
	let t = U(e, "v:shape"), n = t ? U(t, "v:textpath") : void 0, r = n ? R(n, "string") : void 0;
	if (r === void 0 || r === "") return null;
	let i = Iu(t, "width"), a = Iu(t, "height");
	if (i === void 0 || a === void 0) return null;
	let o = R(t, "fillcolor"), s = o && /^#?[0-9A-Fa-f]{6}$/u.test(o) ? o.replace("#", "").toUpperCase() : void 0, c = r.split(/\r\n|[\r\n]/u), l = M(Math.max(1, a / c.length));
	return {
		kind: "shape",
		data: {
			width: i,
			height: a,
			geometry: {
				kind: "preset",
				preset: "rect",
				adjust: /* @__PURE__ */ new Map()
			},
			fill: { kind: "none" },
			text: {
				content: c.map((e) => ({
					kind: "paragraph",
					paragraph: {
						properties: {
							alignment: "center",
							spacingBefore: M(0),
							spacingAfter: M(0),
							spacingLine: M(12),
							spacingLineRule: "auto"
						},
						runs: [{
							text: e,
							properties: {
								fontSizePt: l,
								bold: !0,
								...s ? { colorHex: s } : {}
							}
						}]
					}
				})),
				anchor: "ctr",
				fitToBox: !0,
				insetLeft: M(0),
				insetRight: M(0),
				insetTop: M(0),
				insetBottom: M(0)
			}
		},
		...R(t, "alt")?.trim() ? { altText: R(t, "alt").trim() } : {}
	};
}
var Fu = {
	pt: 1,
	in: 72,
	px: .75,
	cm: 72 / 2.54,
	mm: 72 / 25.4,
	pc: 12
};
function Iu(e, t) {
	let n = e ? R(e, "style") : void 0;
	if (n === void 0) return;
	let r = RegExp(`(?:^|;)\\s*${t}\\s*:\\s*(-?[0-9.]+)(pt|in|px|cm|mm|pc)?`, "i").exec(n);
	if (!r) return;
	let i = Number.parseFloat(r[1]);
	if (!(!Number.isFinite(i) || i <= 0)) return M(i * (Fu[(r[2] ?? "px").toLowerCase()] ?? 1));
}
function Lu(e) {
	if (!e) return;
	let t = (t) => {
		let n = Number(R(e, t));
		return Number.isFinite(n) && n > 0 ? n / 1e5 : 0;
	}, n = {
		left: t("l"),
		top: t("t"),
		right: t("r"),
		bottom: t("b")
	};
	if (n.left + n.top + n.right + n.bottom !== 0 && !(n.left + n.right >= 1 || n.top + n.bottom >= 1)) return n;
}
function Ru(e, t, n, r, i, a, o, s, c) {
	let l = Yl(L(e)).find((e) => z(e, "lockedCanvas"));
	if (!l) return null;
	let u = Vu(l, r, i, a, o, s, c);
	if (t === void 0 || n === void 0) return null;
	let d = zu(l), f;
	if (d) {
		let e = N(t) / d.w, r = N(n) / d.h;
		f = u.map((t) => ({
			shape: {
				...t.shape,
				width: M(t.shape.width * e),
				height: M(t.shape.height * r)
			},
			xPt: M((t.xPt - d.x) * e),
			yPt: M((t.yPt - d.y) * r)
		}));
	} else {
		let e = Hu(u);
		f = u.map((t) => ({
			...t,
			xPt: M(t.xPt - e.x),
			yPt: M(t.yPt - e.y)
		}));
	}
	return {
		width: N(t),
		height: N(n),
		...f.length > 0 ? { children: f } : {},
		geometry: {
			kind: "custom",
			custom: Rl
		},
		fill: { kind: "none" }
	};
}
function zu(e) {
	let t = L(e).find((e) => z(e, "grpSpPr")), n = t ? L(t).find((e) => I(e, "a:xfrm")) : void 0, r = n ? L(n).find((e) => I(e, "a:chOff")) : void 0, i = n ? L(n).find((e) => I(e, "a:chExt")) : void 0, a = i ? B(i, "cx") : void 0, o = i ? B(i, "cy") : void 0;
	if (!(a === void 0 || o === void 0 || a <= 0 || o <= 0)) return {
		x: N((r ? B(r, "x") : void 0) ?? 0),
		y: N((r ? B(r, "y") : void 0) ?? 0),
		w: N(a),
		h: N(o)
	};
}
function Bu(e, t, n, r, i, a, o, s, c) {
	let l = Yl(L(e)).find((e) => I(e, "wpg:wgp"));
	if (!l) return null;
	let u = Vu(l, r, i, a, o, s, c), d = L(l).find((e) => I(e, "wpg:grpSpPr")), f = d ? L(L(d).find((e) => I(e, "a:xfrm")) ?? d).find((e) => I(e, "a:ext")) : void 0, p = t ?? (f ? B(f, "cx") : void 0), m = n ?? (f ? B(f, "cy") : void 0);
	return p === void 0 || m === void 0 ? null : {
		width: N(p),
		height: N(m),
		...u.length > 0 ? { children: u } : {},
		geometry: {
			kind: "custom",
			custom: Rl
		},
		fill: { kind: "none" }
	};
}
function Vu(e, t, n, r, i, a, o, s = {
	x: 1,
	y: 1
}) {
	let c = L(e).find((e) => z(e, "grpSpPr")), l = c ? L(c).find((e) => I(e, "a:xfrm")) : void 0, u = (e, t, n) => {
		let r = l ? L(l).find((t) => I(t, e)) : void 0, i = r ? B(r, t) : void 0, a = r ? B(r, n) : void 0;
		return i !== void 0 && a !== void 0 ? {
			x: i,
			y: a
		} : void 0;
	}, d = u("a:ext", "cx", "cy"), f = u("a:chExt", "cx", "cy"), p = (d && f && f.x > 0 ? d.x / f.x : 1) * s.x, m = (d && f && f.y > 0 ? d.y / f.y : 1) * s.y, h = u("a:chOff", "x", "y"), g = l !== void 0 && (!f || f.x <= 0 || f.y <= 0) ? Wu(e, h ?? {
		x: 0,
		y: 0
	}) : h ?? {
		x: 0,
		y: 0
	}, _ = [];
	for (let s of Yl(L(e))) {
		let e = z(s, "grpSp"), c = z(s, "pic");
		if (!Uu(s)) continue;
		let l = L(s).find((t) => z(t, e ? "grpSpPr" : "spPr")), u = l ? L(l).find((e) => I(e, "a:xfrm")) : void 0, d = u ? L(u).find((e) => I(e, "a:off")) : void 0, f = u ? L(u).find((e) => I(e, "a:ext")) : void 0, h = f ? B(f, "cx") : void 0, v = f ? B(f, "cy") : void 0;
		if (h === void 0 || v === void 0) continue;
		let y = e ? Gu(s, h * p, v * m, t, n, r, i, a, o, {
			x: p,
			y: m
		}) : c ? Ku(s, h, v, r) : Ju(s, h, v, t, n, r, i, a, o);
		if (!y) continue;
		let b = (B(d, "x") ?? 0) - g.x, x = (B(d, "y") ?? 0) - g.y;
		_.push({
			shape: {
				...y,
				width: N(h * p),
				height: N(v * m),
				paragraphProperties: {}
			},
			xPt: N(b * p),
			yPt: N(x * m)
		});
	}
	return _;
}
function Hu(e) {
	let t = Infinity, n = Infinity, r = (e, i, a) => {
		for (let o of e) {
			let e = i + o.xPt, s = a + o.yPt;
			o.shape.children && o.shape.children.length > 0 ? r(o.shape.children, e, s) : (e < t && (t = e), s < n && (n = s));
		}
	};
	return r(e, 0, 0), {
		x: Number.isFinite(t) ? t : 0,
		y: Number.isFinite(n) ? n : 0
	};
}
function Uu(e) {
	return z(e, "wsp") || z(e, "sp") || z(e, "cxnSp") || z(e, "grpSp") || z(e, "pic");
}
function Wu(e, t) {
	let n = Infinity, r = Infinity;
	for (let t of Yl(L(e))) {
		if (!Uu(t)) continue;
		let e = L(L(t).find((e) => z(e, "spPr") || z(e, "grpSpPr"))).find((e) => I(e, "a:xfrm")), i = e ? L(e).find((e) => I(e, "a:off")) : void 0, a = B(i, "x"), o = B(i, "y");
		a !== void 0 && a < n && (n = a), o !== void 0 && o < r && (r = o);
	}
	return {
		x: Number.isFinite(n) ? n : t.x,
		y: Number.isFinite(r) ? r : t.y
	};
}
function Gu(e, t, n, r, i, a, o, s, c, l) {
	let u = Vu(e, r, i, a, o, s, c, l);
	return {
		width: N(t),
		height: N(n),
		...u.length > 0 ? { children: u } : {},
		geometry: {
			kind: "custom",
			custom: Rl
		},
		fill: { kind: "none" }
	};
}
function Ku(e, t, n, r) {
	let i = U(e, "a:blip"), a = i ? R(i, "embed") : void 0, o = a === void 0 ? void 0 : r?.(a);
	return o === void 0 ? null : {
		width: N(t),
		height: N(n),
		geometry: {
			kind: "preset",
			preset: "rect",
			adjust: /* @__PURE__ */ new Map()
		},
		fill: {
			kind: "picture",
			imageResource: o
		}
	};
}
function qu(e, t, n, r, i, a, o, s, c) {
	let l = Yl(L(e)).find((e) => I(e, "wps:wsp"));
	return l ? Ju(l, t, n, r, i, a, o, s) : null;
}
function Ju(e, t, n, r, i, a, o, s, c) {
	let l = L(e).find((e) => z(e, "spPr")), u = {
		kind: "preset",
		preset: "rect",
		adjust: /* @__PURE__ */ new Map()
	}, d = { kind: "none" }, f, p, m = t, h = n;
	if (l) {
		let e = L(l).find((e) => I(e, "a:xfrm"));
		if (e && (p = od(e), m === void 0 || h === void 0)) {
			let t = L(e).find((e) => I(e, "a:ext"));
			t && (m ??= B(t, "cx"), h ??= B(t, "cy"));
		}
		let t = L(l).find((e) => I(e, "a:prstGeom")), n = L(l).find((e) => I(e, "a:custGeom"));
		t ? u = sd(t) : n && (u = cd(n)), d = dd(l, r, a), f = wd(l, r);
	}
	let g = L(e).find((e) => I(e, "a:txSp")), _ = L(e).find((e) => I(e, "a:txBody")) ?? (g ? L(g).find((e) => I(e, "a:txBody")) : void 0), v = (i ? id(e, i) : void 0) ?? (_ && c ? c(_, r) : void 0), y = L(e).find((e) => z(e, "style"));
	y && d.kind === "none" && !$u(l) && (d = ed(y, r, s));
	let b = y ? td(y, r, o) : void 0;
	if (b) {
		let e = f;
		f = e ? {
			...b,
			...Object.fromEntries(Object.entries(e).filter(([, e]) => e !== void 0))
		} : b;
	}
	let x = y && v ? rd(v, y, r) : v, S = (l ? Sd(l, r) : void 0) ?? (y ? Yu(y, r, s?.effects) : void 0);
	return m === void 0 || h === void 0 ? null : {
		width: N(m),
		height: N(h),
		geometry: u,
		fill: d,
		...f ? { line: f } : {},
		...S ? { shadow: S } : {},
		...p ? { transform: p } : {},
		...x ? { text: x } : {}
	};
}
function Yu(e, t, n) {
	let r = L(e).find((e) => I(e, "a:effectRef")), i = r ? Number(R(r, "idx") ?? "") : NaN;
	if (!r || !Number.isFinite(i) || i < 1) return;
	let a = n?.[i - 1], o = a ? L(a).find((e) => I(e, "a:effectLst")) : void 0, s = o ? L(o).find((e) => I(e, "a:outerShdw")) : void 0;
	if (!s) return;
	let c = Kl(r), l = c ? G(c, t) : void 0;
	return Cd(s, l ? si(t, l) : t);
}
var Xu = /* @__PURE__ */ new Set([
	"a:noFill",
	"a:solidFill",
	"a:gradFill",
	"a:blipFill",
	"a:pattFill",
	"a:grpFill"
]);
function Zu(e) {
	return I(e, "a:gradFill") && !L(e).some((e) => I(e, "a:gsLst"));
}
function Qu(e, t) {
	let n = e.kind === "gradient" ? e.gradient : void 0;
	if (n === void 0 || n.kind !== "linear" || t === void 0) return e;
	let r = L(t).find((e) => Zu(e)), i = r ? L(r).find((e) => I(e, "a:lin")) : void 0, a = i ? B(i, "ang") : void 0;
	return a === void 0 ? e : {
		...e,
		gradient: {
			...n,
			angle: a / 6e4 % 360
		}
	};
}
function $u(e) {
	return e !== void 0 && L(e).some((e) => Xu.has(F(e) ?? "") && !Zu(e));
}
function ed(e, t, n) {
	let r = L(e).find((e) => I(e, "a:fillRef"));
	if (!r || R(r, "idx") === "0") return { kind: "none" };
	let i = Kl(r), a = i ? G(i, t) : void 0, o = Number(R(r, "idx") ?? ""), s = Number.isFinite(o) && o >= 1001 ? n?.bgFills?.[o - 1001] : Number.isFinite(o) && o >= 1 ? n?.fills?.[o - 1] : void 0;
	if (s) {
		let e = fd(s, a ? si(t, a) : t);
		if (e) return e;
	}
	return a === void 0 ? { kind: "none" } : {
		kind: "solid",
		colorHex: a
	};
}
function td(e, t, n) {
	let r = L(e).find((e) => I(e, "a:lnRef"));
	if (!r || R(r, "idx") === "0") return;
	let i = Kl(r), a = i ? G(i, t) : void 0;
	if (a === void 0) return;
	let o = B(r, "idx");
	return {
		fill: "solid",
		colorHex: a,
		width: M((o !== void 0 && o > 0 ? n?.[o - 1] : void 0) ?? .75)
	};
}
function nd(e, t) {
	let n = Kl(L(e).find((e) => I(e, "a:fontRef")));
	return n ? G(n, t) : void 0;
}
function rd(e, t, n) {
	let r = nd(t, n);
	return r === void 0 ? e : {
		...e,
		content: e.content.map((e) => e.kind === "paragraph" ? {
			...e,
			paragraph: {
				...e.paragraph,
				properties: {
					...e.paragraph.properties,
					inheritedRun: {
						...e.paragraph.properties.inheritedRun,
						colorHex: r
					}
				}
			}
		} : e)
	};
}
function id(e, t) {
	let n = L(e).find((e) => I(e, "wps:txbx")), r = L(e).find((e) => I(e, "wps:linkedTxbx")), i = R(n, "id") ?? R(r, "id"), a = i === void 0 ? void 0 : {
		id: i,
		seq: r ? B(r, "seq") ?? 1 : 0
	};
	if (!n && !r) return;
	let o = n ? L(n).find((e) => I(e, "w:txbxContent")) : void 0;
	if (n && !o) return;
	let s = o ? t(L(o)) : [];
	if (s.length === 0 && !r) return;
	let c = L(e).find((e) => I(e, "wps:bodyPr")), l = c ? B(c, "lIns") : void 0, u = c ? B(c, "tIns") : void 0, d = c ? B(c, "rIns") : void 0, f = c ? B(c, "bIns") : void 0, p = c ? R(c, "anchor") : void 0, m = p === "ctr" ? "ctr" : p === "b" ? "b" : p === "t" ? "t" : void 0, h = c ? R(c, "vert") : void 0, g = h === "vert270" ? "vert270" : h !== void 0 && h !== "horz" ? "vert" : void 0, _ = c !== void 0 && R(c, "upright") === "1", v = c !== void 0 && L(c).some((e) => I(e, "a:spAutoFit"));
	return {
		content: s,
		...a ? { chain: a } : {},
		...g ? { vertical: g } : {},
		..._ ? { upright: _ } : {},
		...v ? { autoFit: !0 } : {},
		...l === void 0 ? {} : { insetLeft: N(l) },
		...u === void 0 ? {} : { insetTop: N(u) },
		...d === void 0 ? {} : { insetRight: N(d) },
		...f === void 0 ? {} : { insetBottom: N(f) },
		...m ? { anchor: m } : {}
	};
}
var ad = (e) => e === "1" || e === "true" || e === "on";
function od(e) {
	let t = B(e, "rot"), n = ad(R(e, "flipH")), r = ad(R(e, "flipV"));
	return {
		...t === void 0 ? {} : { rotation60k: t },
		...n ? { flipH: !0 } : {},
		...r ? { flipV: !0 } : {}
	};
}
function sd(e) {
	let t = R(e, "prst") ?? "rect", n = /* @__PURE__ */ new Map(), r = L(e).find((e) => I(e, "a:avLst"));
	if (r) for (let e of L(r)) {
		if (!I(e, "a:gd")) continue;
		let t = R(e, "name"), r = R(e, "fmla");
		if (!t || !r) continue;
		let i = /^val\s+(-?\d+)/.exec(r);
		i && n.set(t, Number(i[1]));
	}
	return {
		kind: "preset",
		preset: t,
		adjust: n
	};
}
function cd(e) {
	let t = L(e).find((e) => I(e, "a:pathLst")), n = t ? L(t).find((e) => I(e, "a:path")) : void 0;
	if (!n) return {
		kind: "preset",
		preset: "rect",
		adjust: /* @__PURE__ */ new Map()
	};
	let r = B(n, "w") ?? 0, i = B(n, "h") ?? 0, a = [];
	for (let e of L(n)) switch (F(e)) {
		case "a:moveTo": {
			let t = ud(e);
			t && a.push({
				cmd: "move",
				x: t.x,
				y: t.y
			});
			break;
		}
		case "a:lnTo": {
			let t = ud(e);
			t && a.push({
				cmd: "line",
				x: t.x,
				y: t.y
			});
			break;
		}
		case "a:cubicBezTo": {
			let t = ld(e);
			t.length >= 3 && a.push({
				cmd: "cubic",
				x1: t[0].x,
				y1: t[0].y,
				x2: t[1].x,
				y2: t[1].y,
				x: t[2].x,
				y: t[2].y
			});
			break;
		}
		case "a:quadBezTo": {
			let t = ld(e);
			t.length >= 2 && a.push({
				cmd: "quad",
				x1: t[0].x,
				y1: t[0].y,
				x: t[1].x,
				y: t[1].y
			});
			break;
		}
		case "a:arcTo":
			a.push({
				cmd: "arc",
				wR: B(e, "wR") ?? 0,
				hR: B(e, "hR") ?? 0,
				stAng: B(e, "stAng") ?? 0,
				swAng: B(e, "swAng") ?? 0
			});
			break;
		case "a:close": a.push({ cmd: "close" });
	}
	return r <= 0 || i <= 0 || a.length === 0 ? {
		kind: "preset",
		preset: "rect",
		adjust: /* @__PURE__ */ new Map()
	} : {
		kind: "custom",
		custom: {
			pathWidth: r,
			pathHeight: i,
			commands: a
		}
	};
}
function ld(e) {
	let t = [];
	for (let n of L(e)) {
		if (!I(n, "a:pt")) continue;
		let e = B(n, "x"), r = B(n, "y");
		e !== void 0 && r !== void 0 && t.push({
			x: e,
			y: r
		});
	}
	return t;
}
var ud = (e) => ld(e)[0];
function dd(e, t, n) {
	for (let r of L(e)) {
		let e = fd(r, t, n);
		if (e) return e;
	}
	return { kind: "none" };
}
function fd(e, t, n) {
	if (I(e, "a:noFill")) return { kind: "none" };
	if (I(e, "a:blipFill")) {
		let r = U(e, "a:blip"), i = r ? R(r, "embed") : void 0, a = i === void 0 ? void 0 : n?.(i);
		if (a === void 0) return { kind: "none" };
		let o = Lu(U(e, "a:srcRect")) ?? gd(e), s = xd(e), c = r ? yd(r, t) : void 0, l = L(e).find((e) => I(e, "a:tile")), u = L(e).some((e) => I(e, "a:stretch")), d = l !== void 0 || !u, f = l ? bd(l) : void 0, p = r ? L(r).find((e) => I(e, "a:alphaModFix")) : void 0, m = p ? B(p, "amt") : void 0, h = m === void 0 ? void 0 : Math.min(1, Math.max(0, m / 1e5));
		return {
			kind: "picture",
			imageResource: a,
			...d ? { tiled: !0 } : {},
			...f ? { tileScale: f } : {},
			...o ? { imageCrop: o } : {},
			...s ? { imageFillRect: s } : {},
			...c ? { duotone: c } : {},
			...h !== void 0 && h < 1 ? { alpha: h } : {}
		};
	}
	if (I(e, "a:solidFill")) {
		let n = Pd(e, t), r = Nd(e);
		return n ? {
			kind: "solid",
			colorHex: r === void 0 ? n : Md(n, r),
			...r === void 0 ? {} : { alpha: r }
		} : { kind: "none" };
	}
	if (I(e, "a:pattFill")) {
		let n = L(e).find((e) => I(e, "a:fgClr")), r = L(e).find((e) => I(e, "a:bgClr")), i = n ? Pd(n, t) : void 0, a = r ? Pd(r, t) : "FFFFFF";
		return i ? {
			kind: "solid",
			colorHex: hd(i, a ?? "FFFFFF", pd(R(e, "prst")))
		} : { kind: "none" };
	}
	if (I(e, "a:gradFill")) {
		let n = Ld(e, t);
		if (!n) return { kind: "none" };
		let r = Id(n.stops);
		return {
			kind: "gradient",
			gradient: n,
			...r === void 0 ? {} : { alpha: r }
		};
	}
}
function pd(e) {
	if (!e) return .25;
	let t = /^pct(\d+)$/u.exec(e);
	return t ? Math.min(1, Number(t[1]) / 100) : e.startsWith("lt") ? .15 : e.startsWith("dk") ? .5 : e.startsWith("wd") ? .2 : e.startsWith("nar") ? .35 : e.endsWith("Grid") || e === "divot" || e === "wave" ? .15 : md.has(e) ? .5 : .25;
}
var md = /* @__PURE__ */ new Set([
	"trellis",
	"weave",
	"plaid",
	"smCheck",
	"lgCheck",
	"solidDmnd",
	"sphere",
	"dkCross",
	"dkDiagCross"
]);
function hd(e, t, n) {
	let r = (e, t) => parseInt(e.slice(t, t + 2), 16), i = (i) => Math.round(r(e, i) * n + r(t, i) * (1 - n)).toString(16).padStart(2, "0");
	return (i(0) + i(2) + i(4)).toUpperCase();
}
function gd(e) {
	let t = L(e).find((e) => I(e, "a:stretch")), n = t ? L(t).find((e) => I(e, "a:fillRect")) : void 0;
	if (!n) return;
	let r = (e) => (B(n, e) ?? 0) / 1e5, i = r("l"), a = r("t"), o = r("r"), s = r("b");
	if (i === 0 && a === 0 && o === 0 && s === 0) return;
	let c = 1 - i - o, l = 1 - a - s;
	if (c <= 0 || l <= 0) return;
	let u = (e) => Math.min(.99, Math.max(0, e));
	return {
		left: u(-i / c),
		top: u(-a / l),
		right: u(-o / c),
		bottom: u(-s / l)
	};
}
function _d(e, t) {
	let n = L(e).find((e) => I(e, "a:clrChange"));
	if (!n) return;
	let r = (e) => L(n).find((t) => I(t, e)), i = r("a:clrFrom"), a = r("a:clrTo"), o = (e) => e ? L(e).find((e) => F(e) !== void 0) : void 0, s = o(i), c = o(a), l = s ? G(s, t) : void 0;
	if (l === void 0) return;
	let u = (c ? G(c, t) : void 0) ?? l, d = R(n, "useA") !== "0", f = c ? vd(c) : void 0;
	return {
		fromHex: l,
		toHex: u,
		transparent: d && f !== void 0 && f <= .001
	};
}
function vd(e) {
	let t = L(e).find((e) => I(e, "a:alpha")), n = t ? B(t, "val") : void 0;
	return n === void 0 ? void 0 : n / 1e5;
}
function yd(e, t) {
	if (L(e).some((e) => I(e, "a:grayscl"))) return {
		shadowHex: "000000",
		highlightHex: "FFFFFF"
	};
	let n = L(e).find((e) => I(e, "a:duotone"));
	if (!n) return;
	let [r, i] = L(n).map((e) => G(e, t)).filter((e) => e !== void 0);
	return r !== void 0 && i !== void 0 ? {
		shadowHex: r,
		highlightHex: i
	} : void 0;
}
function bd(e) {
	let t = (t) => {
		let n = B(e, t);
		return n === void 0 || n <= 0 ? 1 : n / 1e5;
	}, n = t("sx"), r = t("sy");
	return n === 1 && r === 1 ? void 0 : {
		sx: n,
		sy: r
	};
}
function xd(e) {
	let t = L(e).find((e) => I(e, "a:stretch")), n = t ? L(t).find((e) => I(e, "a:fillRect")) : void 0;
	if (!n) return;
	let r = (e) => Math.max(0, (B(n, e) ?? 0) / 1e5), [i, a, o, s] = [
		r("l"),
		r("t"),
		r("r"),
		r("b")
	];
	if (i + a + o + s !== 0 && !(i + o >= 1 || a + s >= 1)) return {
		left: i,
		top: a,
		right: o,
		bottom: s
	};
}
function Sd(e, t) {
	let n = L(e).find((e) => I(e, "a:effectLst")), r = n ? L(n).find((e) => I(e, "a:outerShdw")) : void 0;
	return r ? Cd(r, t) : void 0;
}
function Cd(e, t) {
	let n = L(e).find((e) => G(e, t) !== void 0), r = n ? G(n, t) : void 0;
	if (!r) return;
	let i = n ? ui(n).find((e) => e.kind === "alpha") : void 0, a = i ? i.val : 1, o = N(B(e, "dist") ?? 0), s = (B(e, "dir") ?? 0) / 6e4 * Math.PI / 180;
	return {
		dxPt: o * Math.cos(s),
		dyPt: o * Math.sin(s),
		blurPt: N(B(e, "blurRad") ?? 0),
		colorHex: a < 1 ? Md(r, a) : r,
		alpha: a
	};
}
function wd(e, t) {
	let n = L(e).find((e) => I(e, "a:ln"));
	if (!n) return;
	let r = B(n, "w"), i = R(n, "cap"), a = i === "rnd" ? "round" : i === "sq" ? "square" : i === "flat" ? "flat" : void 0, o = !1, s, c, l, u, d, f;
	for (let e of L(n)) if (I(e, "a:noFill")) o = !0;
	else if (I(e, "a:solidFill")) {
		c = Nd(e);
		let n = Pd(e, t);
		s = n !== void 0 && c !== void 0 ? Md(n, c) : n;
	} else I(e, "a:prstDash") ? l = jd(R(e, "val")) : I(e, "a:custDash") ? u = kd(e) : I(e, "a:headEnd") ? d = Od(e) : I(e, "a:tailEnd") && (f = Od(e));
	return {
		...r === void 0 ? {} : { width: N(r) },
		...s ? { colorHex: s } : {},
		...l ? { dash: l } : {},
		...u && u.length > 0 ? { customDash: u } : {},
		...a ? { cap: a } : {},
		...o ? { fill: "none" } : {},
		...c !== void 0 && c < 1 ? { alpha: c } : {},
		...d ? { headEnd: d } : {},
		...f ? { tailEnd: f } : {}
	};
}
function Td(e) {
	let t = kl(e);
	if (!(!t || t.widthPt <= 0)) return {
		colorHex: t.colorHex,
		widthPt: M(t.widthPt)
	};
}
var Ed = /* @__PURE__ */ new Set([
	"triangle",
	"stealth",
	"diamond",
	"oval",
	"arrow"
]), Dd = /* @__PURE__ */ new Set([
	"sm",
	"med",
	"lg"
]);
function Od(e) {
	let t = R(e, "type");
	if (t === void 0 || !Ed.has(t)) return;
	let n = R(e, "w"), r = R(e, "len"), i = (e) => e !== void 0 && Dd.has(e) ? e : void 0, a = i(n), o = i(r);
	return {
		type: t,
		...a ? { width: a } : {},
		...o ? { length: o } : {}
	};
}
function kd(e) {
	let t = [];
	for (let n of L(e)) {
		if (!I(n, "a:ds")) continue;
		let e = (B(n, "d") ?? 0) / 1e5, r = (B(n, "sp") ?? 0) / 1e5;
		e <= 0 && r <= 0 || t.push(Math.max(0, e), Math.max(0, r));
	}
	return t.length > 0 ? t : void 0;
}
var Ad = /* @__PURE__ */ new Set([
	"solid",
	"dot",
	"dash",
	"dashDot",
	"lgDash",
	"lgDashDot",
	"sysDash",
	"sysDot"
]);
function jd(e) {
	if (e) {
		if (Ad.has(e)) return e;
		if (e === "lgDashDotDot") return "lgDashDot";
		if (e === "sysDashDot" || e === "sysDashDotDot") return "sysDash";
	}
}
function Md(e, t) {
	if (t <= .004) return e;
	let n = parseInt(e, 16);
	if (Number.isNaN(n)) return e;
	let r = (e) => {
		let r = ((n >> e & 255) / 255 - (1 - t)) / t;
		return Math.round(Math.max(0, Math.min(1, r)) * 255).toString(16).padStart(2, "0");
	};
	return (r(16) + r(8) + r(0)).toUpperCase();
}
function Nd(e) {
	for (let t of L(e)) {
		let e = ui(t).find((e) => e.kind === "alpha");
		if (e) return Math.max(0, Math.min(1, e.val));
	}
}
function Pd(e, t) {
	for (let n of L(e)) {
		let e = G(n, t);
		if (e) return e;
	}
}
function Fd(e) {
	for (let [t, n] of e.entries()) e[t] = {
		...n,
		colorHex: Md(n.colorHex, n.alpha ?? 1)
	};
}
function Id(e) {
	let t = Math.max(...e.map((e) => e.alpha ?? 1));
	return t < 1 ? t : void 0;
}
function Ld(e, t) {
	let n = L(e).find((e) => I(e, "a:gsLst"));
	if (!n) return;
	let r = [];
	for (let e of L(n)) {
		if (!I(e, "a:gs")) continue;
		let n;
		for (let r of L(e)) if (n = G(r, t), n) break;
		if (!n) continue;
		let i = B(e, "pos"), a = i === void 0 ? r.length === 0 ? 0 : 1 : Rd(i / 1e5), o = Nd(e);
		r.push({
			offset: a,
			colorHex: n,
			...o === void 0 ? {} : { alpha: o }
		});
	}
	if (r.length === 0) return;
	r.sort((e, t) => e.offset - t.offset), Fd(r);
	let i = L(e).find((e) => I(e, "a:path"));
	if (i) {
		let e = L(i).find((e) => I(e, "a:fillToRect")), t = (t) => {
			let n = e ? B(e, t) : void 0;
			return n === void 0 ? void 0 : n / 1e5;
		}, n = t("l"), a = t("r"), o = t("t"), s = t("b"), c = n !== void 0 || a !== void 0 || o !== void 0 || s !== void 0 ? {
			x: Rd(((n ?? 0) + 1 - (a ?? 0)) / 2),
			y: Rd(((o ?? 0) + 1 - (s ?? 0)) / 2)
		} : void 0;
		return {
			kind: "radial",
			stops: r,
			...R(i, "path") === "rect" || R(i, "path") === "shape" ? { sweep: "rect" } : {},
			...c ? { center: c } : {}
		};
	}
	let a = L(e).find((e) => I(e, "a:lin")), o = a ? B(a, "ang") : void 0;
	return {
		kind: "linear",
		angle: o === void 0 ? 0 : o / 6e4 % 360,
		stops: r
	};
}
function Rd(e) {
	return e < 0 ? 0 : e > 1 ? 1 : e;
}
// src/ream/pptx/table-style.ts
function zd(e) {
	let t = (t) => e !== void 0 && (R(e, t) === "1" || R(e, t) === "true");
	return {
		firstRow: t("firstRow"),
		lastRow: t("lastRow"),
		firstCol: t("firstCol"),
		lastCol: t("lastCol"),
		bandRow: t("bandRow"),
		bandCol: t("bandCol")
	};
}
function Bd(e) {
	let t = e ? L(e).find((e) => I(e, "a:tableStyleId")) : void 0;
	return t && H(t).trim() || void 0;
}
function Vd(e, t, n, r, i) {
	let a = ["a:wholeTbl"];
	t.bandCol && a.push(Jd(n.col, t.firstCol, "V")), t.bandRow && a.push(Jd(n.row, t.firstRow, "H")), t.firstCol && n.col === 0 && a.push("a:firstCol"), t.lastCol && n.col === n.colCount - 1 && a.push("a:lastCol"), t.firstRow && n.row === 0 && a.push("a:firstRow"), t.lastRow && n.row === n.rowCount - 1 && a.push("a:lastRow");
	let o = Kd(e, r, i);
	for (let t of a) {
		let n = L(e).find((e) => I(e, t));
		if (!n) continue;
		let a = Yd(n, r, i);
		o = {
			...o,
			...a,
			...Hd(o.shadingHex, a)
		};
	}
	let { shadingAlpha: s, ...c } = o;
	return c;
}
function Hd(e, t) {
	let n = t.shadingAlpha;
	if (n === void 0 || n >= 1 || t.shadingHex === void 0 || e === void 0) return {};
	let r = Wd(t.shadingHex), i = Wd(e);
	return !r || !i ? {} : { shadingHex: Gd(r.map((e, t) => e - (1 - n) * (1 - (i[t] ?? 1)))) };
}
function Ud(e) {
	let t = (e) => {
		for (let n of L(e)) {
			if (I(n, "a:alpha")) {
				let e = B(n, "val");
				if (e !== void 0) return Math.max(0, Math.min(1, e / 1e5));
			}
			let e = t(n);
			if (e !== void 0) return e;
		}
	};
	return t(e) ?? 1;
}
function Wd(e) {
	let t = /^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/u.exec(e);
	return t ? [
		1,
		2,
		3
	].map((e) => parseInt(t[e] ?? "0", 16) / 255) : void 0;
}
function Gd(e) {
	return e.map((e) => Math.round(Math.max(0, Math.min(1, e)) * 255).toString(16).padStart(2, "0").toUpperCase()).join("");
}
function Kd(e, t, n) {
	let r = L(e).find((e) => I(e, "a:tblBg"));
	if (!r) return {};
	let i = L(r).find((e) => I(e, "a:solidFill")), a = (i ? nf(i, t) : void 0) ?? qd(L(r).find((e) => I(e, "a:fillRef")), t, n);
	return a ? { shadingHex: a } : {};
}
function qd(e, t, n) {
	if (!e) return;
	let r = nf(e, t), i = B(e, "idx"), a = i !== void 0 && i > 0 ? n?.fills?.[i - 1] : void 0;
	if (!a) return r;
	let o = r === void 0 ? t : si(t, r), s = I(a, "a:solidFill") ? a : void 0;
	if (s) return nf(s, o) ?? r;
	let c = I(a, "a:gradFill") ? a : void 0, l = c ? L(c).find((e) => I(e, "a:gsLst")) : void 0, u = l ? L(l).filter((e) => I(e, "a:gs")) : [], d = u[u.length - 1];
	return (d ? nf(d, o) : void 0) ?? r;
}
function Jd(e, t, n) {
	return (t ? e - 1 : e) % 2 == 0 ? `a:band1${n}` : `a:band2${n}`;
}
function Yd(e, t, n) {
	let r = L(e).find((e) => I(e, "a:tcStyle")), i = L(e).find((e) => I(e, "a:tcTxStyle")), a = r ? L(r).find((e) => I(e, "a:fill")) : void 0, o = a ? L(a).find((e) => I(e, "a:solidFill")) : void 0, s = o ? nf(o, t) : void 0, c = o ? Ud(o) : void 0, l = r ? L(r).find((e) => I(e, "a:tcBdr")) : void 0, u = l ? Zd(l, t, n) : void 0, d = (e) => R(i, e) === "on", f = i ? nf(i, t) : void 0;
	return {
		...s ? { shadingHex: s } : {},
		...c !== void 0 && c < 1 ? { shadingAlpha: c } : {},
		...u ? { borders: u } : {},
		...i && d("b") ? { bold: !0 } : {},
		...i && d("i") ? { italic: !0 } : {},
		...f ? { colorHex: f } : {}
	};
}
var Xd = [
	["a:left", "left"],
	["a:right", "right"],
	["a:top", "top"],
	["a:bottom", "bottom"],
	["a:insideH", "insideH"],
	["a:insideV", "insideV"]
];
function Zd(e, t, n) {
	let r = {};
	for (let [i, a] of Xd) {
		let o = L(e).find((e) => I(e, i)), s = o ? L(o).find((e) => I(e, "a:ln")) : void 0;
		if (s) {
			r[a] = $d(s, t);
			continue;
		}
		let c = Qd(o ? L(o).find((e) => I(e, "a:lnRef")) : void 0, t, n);
		c && (r[a] = c);
	}
	return Object.keys(r).length > 0 ? r : void 0;
}
function Qd(e, t, n) {
	if (!e || R(e, "idx") === "0") return;
	let r = nf(e, t);
	if (r === void 0) return;
	let i = B(e, "idx");
	return {
		style: "single",
		colorHex: r,
		width: M((i !== void 0 && i > 0 ? n?.lineWidths?.[i - 1] : void 0) ?? .75)
	};
}
function $d(e, t) {
	if (L(e).some((e) => I(e, "a:noFill")) || ef(e)) return { style: "none" };
	let n = nf(e, t), r = B(e, "w");
	return {
		style: "single",
		...n ? { colorHex: n } : {},
		...r === void 0 ? {} : { width: M(Math.max(.25, r / 12700)) }
	};
}
function ef(e) {
	let t = L(e).find((e) => I(e, "a:solidFill")), n = t ? L(t).find((e) => F(e) !== void 0) : void 0, r = n ? ui(n).find((e) => e.kind === "alpha") : void 0;
	return r !== void 0 && r.val <= .001;
}
function tf(e) {
	let { shadingHex: t, ...n } = e;
	return n;
}
function nf(e, t) {
	for (let n of L(e)) {
		let e = G(n, t);
		if (e !== void 0) return e;
		let r = F(n) === void 0 ? void 0 : nf(n, t);
		if (r !== void 0) return r;
	}
}
function rf(e, t) {
	let n = {
		...t.bold === !0 ? { bold: !0 } : {},
		...t.italic === !0 ? { italic: !0 } : {},
		...t.colorHex === void 0 ? {} : { colorHex: t.colorHex }
	}, r = Object.keys(n).length === 0 ? e.content : e.content.map((e) => e.kind === "paragraph" ? {
		...e,
		paragraph: {
			...e.paragraph,
			runs: e.paragraph.runs.map((e) => ({
				...e,
				properties: {
					...n,
					...e.properties
				}
			}))
		}
	} : e), i = t.borders || e.properties.borders ? {
		...t.borders,
		...e.properties.borders
	} : void 0;
	return {
		...e,
		properties: {
			...t.shadingHex === void 0 ? {} : { shading: { colorHex: t.shadingHex } },
			...e.properties,
			...i ? { borders: i } : {}
		},
		content: r
	};
}
// src/ream/pptx/slide-parser.ts
var af = "http://schemas.openxmlformats.org/drawingml/2006/chart", of = "http://schemas.openxmlformats.org/presentationml/2006/ole", sf = "http://schemas.openxmlformats.org/drawingml/2006/table", cf = "http://schemas.openxmlformats.org/drawingml/2006/diagram", lf = {
	l: "left",
	ctr: "center",
	r: "right",
	just: "both",
	dist: "distribute"
}, uf = {
	kind: "preset",
	preset: "rect",
	adjust: /* @__PURE__ */ new Map()
}, df = (e) => e;
function ff(e, t = {}, n = df, r = !1) {
	let i = [];
	for (let a of L(e)) if (!(r && gf(a))) {
		if (I(a, "p:sp") || I(a, "p:cxnSp")) {
			let e = yf(a, t, n);
			e && i.push({
				kind: "shape",
				shape: e
			});
		} else if (I(a, "p:pic")) {
			let e = pf(a), r = e ? yf(e, t, n) : void 0;
			if (r) i.push({
				kind: "shape",
				shape: r
			});
			else {
				let e = Mf(a, t, n);
				e && i.push({
					kind: "image",
					image: e
				});
			}
		} else I(a, "p:graphicFrame") ? i.push(...bf(a, t, n)) : I(a, "p:grpSp") && i.push(...ff(a, t, _f(a, n), r));
	}
	return i;
}
function pf(e) {
	let t = L(e).find((e) => I(e, "p:spPr")), n = t ? L(t).find((e) => I(e, "a:prstGeom")) : void 0, r = t ? L(t).find((e) => I(e, "a:custGeom")) : void 0, i = R(n, "prst");
	if (r === void 0 && (i === void 0 || i === "rect")) return;
	let a = L(e).find((e) => I(e, "p:blipFill"));
	if (!a || !t) return;
	let o = L(e).find((e) => I(e, "p:nvPicPr"));
	return { "p:sp": [...o ? [{ "p:nvSpPr": L(o) }] : [], { "p:spPr": [{ "a:blipFill": L(a) }, ...L(t)] }] };
}
function mf(e) {
	let t = L(e).find((e) => I(e, "a:ln"));
	return t !== void 0 && L(t).some((e) => I(e, "a:noFill") || I(e, "a:solidFill") || I(e, "a:gradFill") || I(e, "a:pattFill"));
}
function hf(e) {
	return Object.fromEntries(Object.entries(e).filter(([, e]) => e !== void 0));
}
function gf(e) {
	let t = L(e).find((e) => F(e)?.startsWith("p:nv") === !0), n = t ? L(t).find((e) => I(e, "p:nvPr")) : void 0;
	return n !== void 0 && L(n).some((e) => I(e, "p:ph"));
}
function _f(e, t) {
	let n = L(e).find((e) => I(e, "p:grpSpPr")), r = n ? L(n).find((e) => I(e, "a:xfrm")) : void 0;
	if (!r) return t;
	let i = L(r).find((e) => I(e, "a:off")), a = L(r).find((e) => I(e, "a:ext")), o = L(r).find((e) => I(e, "a:chOff")), s = L(r).find((e) => I(e, "a:chExt")), c = a ? B(a, "cx") : void 0, l = a ? B(a, "cy") : void 0, u = s ? B(s, "cx") : void 0, d = s ? B(s, "cy") : void 0;
	if (!c || !l || !u || !d) return t;
	let f = (i ? B(i, "x") : void 0) ?? 0, p = (i ? B(i, "y") : void 0) ?? 0, m = (o ? B(o, "x") : void 0) ?? 0, h = (o ? B(o, "y") : void 0) ?? 0, g = c / u, _ = l / d;
	return (e) => t({
		x: f + (e.x - m) * g,
		y: p + (e.y - h) * _,
		cx: e.cx * g,
		cy: e.cy * _
	});
}
function vf(e) {
	return {
		wrap: "none",
		posH: {
			relativeFrom: "page",
			offsetPt: N(e.x)
		},
		posV: {
			relativeFrom: "page",
			offsetPt: N(e.y)
		}
	};
}
function yf(e, t, n) {
	let r = fc(e), i = t.colors ?? ci, a = L(e).find((e) => I(e, "p:spPr")), o = mc(a);
	if (!o && r && t.cascade && (o = t.cascade.geometryFor(r)), !o) return;
	let s = n(o), c = L(e).find((e) => I(e, "p:style")), l = L(e).find((e) => I(e, "p:txBody")), u = c ? nd(c, i) : void 0, d = l ? Ff(l, r, t.cascade, i, t.resolveHyperlink, u, t.themeFonts) : void 0, f = r && t.cascade ? t.cascade.shapePropsFor(r) : [], p = (e) => a && e(a) ? a : f.find(e) ?? a, m = (e) => a && e(a) ? a : void 0, h = (e) => f.find(e), g = jf(p(Af)), _ = R(e, "useBgFill") === "1", v = t.themeFills ? {
		fills: t.themeFills.fills,
		bgFills: t.themeFills.backgrounds
	} : void 0, y = m($u), b = c ? ed(c, i, v) : void 0, x = h($u), S = Qu(_ ? Of(t.backgroundFill, s, t.slideSize) : y ? dd(y, i, t.resolveImage) : b && b.kind !== "none" ? b : x ? dd(x, i, t.resolveImage) : a ? dd(a, i, t.resolveImage) : { kind: "none" }, a), C = p((e) => L(e).some((e) => I(e, "a:ln"))), w = C ? wd(C, i) : void 0, ee = c ? td(c, i, t.themeLineWidths) : void 0;
	if (ee) w = w ? {
		...ee,
		...hf(w)
	} : ee;
	else if (w && C && !mf(C)) {
		let e = f.find(mf), t = e ? wd(e, i) : void 0;
		w = t ? {
			...t,
			...hf(w)
		} : void 0;
	}
	let T = p((e) => L(e).some((e) => I(e, "a:effectLst"))), te = T ? Sd(T, i) : void 0, ne = w !== void 0 && w.fill !== "none";
	if (!d && S.kind === "none" && !ne) return;
	let re = a ? L(a).find((e) => I(e, "a:xfrm")) : void 0, E = re ? od(re) : void 0;
	return {
		float: vf(s),
		width: N(s.cx),
		height: N(s.cy),
		geometry: g,
		fill: S,
		...w ? { line: w } : {},
		...te ? { shadow: te } : {},
		...E && Object.keys(E).length > 0 ? { transform: E } : {},
		...d ? { text: d } : {},
		paragraphProperties: {}
	};
}
function bf(e, t, n) {
	let r = pc(L(e).find((e) => I(e, "p:xfrm")));
	if (!r) return [];
	let i = n(r), a = U(e, "a:graphicData"), o = a ? R(a, "uri") : void 0;
	if (o === af) {
		let n = U(e, "c:chart"), r = n ? R(n, "id") : void 0, a = r === void 0 ? void 0 : t.resolveChart?.(r);
		return a === void 0 ? [] : [{
			kind: "chart",
			chart: {
				float: vf(i),
				chartRelId: a,
				width: N(i.cx),
				height: N(i.cy),
				paragraphProperties: {}
			}
		}];
	}
	if (o === sf) {
		let n = U(e, "a:tbl");
		if (!n) return [];
		let r = Wf(n, t.colors ?? ci, t.resolveTableStyle, {
			...t.themeFills ? { fills: t.themeFills.fills } : {},
			...t.themeLineWidths ? { lineWidths: t.themeLineWidths } : {}
		});
		return [{
			kind: "table",
			table: {
				...r,
				properties: {
					...r.properties,
					float: vf(i)
				}
			}
		}];
	}
	if (o === of) {
		let r = U(e, "p:oleObj");
		if (!r) return [];
		let a = L(r).find((e) => I(e, "p:pic"));
		if (a) {
			let e = Mf(a, t, n);
			return e ? [{
				kind: "image",
				image: e
			}] : [];
		}
		let o = R(r, "spid"), s = o === void 0 ? void 0 : t.resolveOlePreview?.(o);
		return s === void 0 ? (t.onLoss?.({
			severity: "dropped",
			feature: j.images,
			detail: "embedded object with no preview picture — the object is not drawn"
		}), []) : [{
			kind: "image",
			image: {
				float: vf(i),
				resource: s,
				width: N(i.cx),
				height: N(i.cy),
				paragraphProperties: {}
			}
		}];
	}
	if (o === cf) {
		let n = U(e, "dgm:relIds"), r = n ? R(n, "dm") : void 0, a = r === void 0 ? void 0 : t.resolveDiagram?.(r, {
			cx: i.cx,
			cy: i.cy
		});
		if (!a) return r !== void 0 && t.onLoss?.(Sf()), [];
		let o = wf(a, xf(a, i), vf, t.colors ?? ci, t.resolveHyperlink);
		return o.length === 0 && t.onLoss?.(Sf()), o.map((e) => ({
			kind: "shape",
			shape: e
		}));
	}
	return [];
}
function xf(e, t) {
	let n = L(e).find((e) => I(e, "dsp:grpSpPr")), r = n ? L(n).find((e) => I(e, "a:xfrm")) : void 0, i = r ? L(r).find((e) => I(e, "a:chOff")) : void 0, a = r ? L(r).find((e) => I(e, "a:chExt")) : void 0, o = a ? B(a, "cx") : void 0, s = a ? B(a, "cy") : void 0, c = (i ? B(i, "x") : void 0) ?? 0, l = (i ? B(i, "y") : void 0) ?? 0, u = o && o > 0 ? t.cx / o : 1, d = s && s > 0 ? t.cy / s : 1;
	return (e) => ({
		x: t.x + (e.x - c) * u,
		y: t.y + (e.y - l) * d,
		cx: e.cx * u,
		cy: e.cy * d
	});
}
function Sf(e) {
	return {
		severity: "dropped",
		feature: j.smartArt,
		detail: "SmartArt diagram has no pre-rendered drawing override; its layout is not reconstructed",
		...e ? { where: e } : {}
	};
}
function Cf(e, t, n, r, i) {
	let a = [];
	for (let o of L(e)) {
		if (!I(o, "dsp:sp")) continue;
		let e = L(o).find((e) => I(e, "dsp:spPr")), s = mc(e);
		if (!s) continue;
		let c = t(s), l = L(o).find((e) => I(e, "dsp:txBody")), u = l ? Ff(l, void 0, void 0, n, r) : void 0, d = jf(e), f = e ? dd(e, n, i) : { kind: "none" }, p = u ? Tf(u, o, n, f) : void 0, m = e ? wd(e, n) : void 0, h = e ? Sd(e, n) : void 0, g = m !== void 0 && m.fill !== "none";
		if (!p && f.kind === "none" && !g) continue;
		let _ = e ? L(e).find((e) => I(e, "a:xfrm")) : void 0, v = _ ? od(_) : void 0, y = (v?.rotation60k ?? 0) % 216e5 == 0 ? void 0 : pc(L(o).find((e) => I(e, "dsp:txXfrm")));
		if (a.push({
			box: c,
			shape: {
				width: N(c.cx),
				height: N(c.cy),
				geometry: d,
				fill: f,
				...m ? { line: m } : {},
				...p && !y ? { text: p } : {},
				...v && Object.keys(v).length > 0 ? { transform: v } : {},
				...h ? { shadow: h } : {},
				paragraphProperties: {}
			}
		}), p && y) {
			let e = t(y);
			a.push({
				box: e,
				shape: {
					width: N(e.cx),
					height: N(e.cy),
					geometry: uf,
					fill: { kind: "none" },
					text: p,
					paragraphProperties: {}
				}
			});
		}
	}
	return a;
}
function wf(e, t, n, r, i) {
	return Cf(e, t, r, i).map(({ box: e, shape: t }) => ({
		...t,
		float: n(e)
	}));
}
function Tf(e, t, n, r) {
	let i = L(t).find((e) => I(e, "dsp:style")), a = i ? L(i).find((e) => I(e, "a:fontRef")) : void 0, o = a ? L(a).find((e) => F(e) !== void 0) : void 0, s = o ? G(o, n) : void 0;
	return s === void 0 || r.kind === "solid" && r.colorHex === s ? e : {
		...e,
		content: e.content.map((e) => e.kind === "paragraph" ? {
			...e,
			paragraph: {
				...e.paragraph,
				runs: e.paragraph.runs.map((e) => e.properties.colorHex === void 0 ? {
					...e,
					properties: {
						...e.properties,
						colorHex: s
					}
				} : e)
			}
		} : e)
	};
}
function Ef(e, t, n, r) {
	let i = L(e).find((e) => I(e, "p:bgPr"));
	if (i) {
		let e = dd(i, t, n);
		return e.kind === "none" ? void 0 : e;
	}
	let a = L(e).find((e) => I(e, "p:bgRef"));
	if (!a) return;
	let o = L(a).find((e) => F(e) !== void 0), s = o ? G(o, t) : void 0, c = B(a, "idx"), l = c === void 0 ? void 0 : c > 1e3 ? r?.backgrounds[c - 1001] : r?.fills[c - 1];
	if (l) {
		let e = dd({ "a:spPr": [l] }, s === void 0 ? t : si(t, s), r?.resolveImage ?? n);
		if (e.kind !== "none") return e;
	}
	return s === void 0 ? void 0 : {
		kind: "solid",
		colorHex: s
	};
}
function Df(e, t, n) {
	return {
		kind: "shape",
		shape: {
			float: {
				wrap: "none",
				behind: !0,
				posH: {
					relativeFrom: "page",
					offsetPt: N(0)
				},
				posV: {
					relativeFrom: "page",
					offsetPt: N(0)
				}
			},
			width: t,
			height: n,
			geometry: uf,
			fill: e,
			paragraphProperties: {}
		}
	};
}
function Of(e, t, n) {
	if (!e) return { kind: "none" };
	if (e.kind !== "picture" || !n || t.cx <= 0 || t.cy <= 0) return e;
	let [r, i] = [N(t.x), N(t.y)], [a, o] = [N(t.cx), N(t.cy)];
	return {
		...e,
		imageFillRect: {
			left: -r / a,
			top: -i / o,
			right: -(n.widthPt - r - a) / a,
			bottom: -(n.heightPt - i - o) / o
		}
	};
}
function kf(e) {
	let t = (e) => e.float ? {
		...e,
		float: {
			...e.float,
			behind: !0
		}
	} : e;
	switch (e.kind) {
		case "shape": return {
			...e,
			shape: t(e.shape)
		};
		case "image": return {
			...e,
			image: t(e.image)
		};
		case "table": return {
			...e,
			table: {
				...e.table,
				properties: t(e.table.properties)
			}
		};
		case "chart": return {
			...e,
			chart: t(e.chart)
		};
		default: return e;
	}
}
function Af(e) {
	return L(e).some((e) => I(e, "a:prstGeom") || I(e, "a:custGeom"));
}
function jf(e) {
	if (!e) return uf;
	let t = L(e).find((e) => I(e, "a:prstGeom"));
	if (t) return sd(t);
	let n = L(e).find((e) => I(e, "a:custGeom"));
	return n ? cd(n) : uf;
}
function Mf(e, t, n) {
	let r = L(e).find((e) => I(e, "p:spPr")), i = fc(e), a = mc(r);
	if (!a && i && t.cascade && (a = t.cascade.geometryFor(i)), !a) return;
	let o = n(a), s = L(e).find((e) => I(e, "p:blipFill")), c = s ? L(s).find((e) => I(e, "a:blip")) : void 0, l = c ? R(c, "embed") : void 0, u = l === void 0 ? void 0 : t.resolveImage?.(l), d = c ? _d(c, t.colors ?? ci) : void 0, f = c ? L(c).find((e) => I(e, "a:alphaModFix")) : void 0, p = f ? B(f, "amt") : void 0, m = p === void 0 ? void 0 : Math.min(1, Math.max(0, p / 1e5)), h = Lu(s ? U(s, "a:srcRect") : void 0), g = r ? L(r).find((e) => I(e, "a:xfrm")) : void 0, _ = g ? B(g, "rot") : void 0, v = Nf(e);
	return {
		float: vf(o),
		...u === void 0 ? {} : { resource: u },
		...d ? { colorChange: d } : {},
		...m !== void 0 && m < 1 ? { alpha: m } : {},
		...h ? { crop: h } : {},
		..._ !== void 0 && _ !== 0 ? { rotation60k: _ } : {},
		...R(g, "flipH") === "1" ? { flipH: !0 } : {},
		...R(g, "flipV") === "1" ? { flipV: !0 } : {},
		width: N(o.cx),
		height: N(o.cy),
		paragraphProperties: {},
		...v ? { altText: v } : {}
	};
}
function Nf(e) {
	let t = L(e).find((e) => I(e, "p:nvPicPr")), n = t ? L(t).find((e) => I(e, "p:cNvPr")) : void 0, r = n ? R(n, "descr") : void 0, i = n ? R(n, "title") : void 0;
	return (r ?? i)?.trim() || void 0;
}
function Pf(e, t, n, r, i, a, o) {
	let s = [], c = [];
	for (let l of L(e)) I(l, "a:p") && s.push({
		kind: "paragraph",
		paragraph: Rf(l, t, n, r, i, c, a, o)
	});
	return s;
}
function Ff(e, t, n, r, i, a, o) {
	let s = Pf(e, t, n, r, i, a, o);
	if (s.length === 0) return;
	let c = L(e).find((e) => I(e, "a:bodyPr")), l = Lf(s, c), u = c ? B(c, "lIns") : void 0, d = c ? B(c, "tIns") : void 0, f = c ? B(c, "rIns") : void 0, p = c ? B(c, "bIns") : void 0, m = c ? R(c, "anchor") : void 0, h = c ? L(c).find((e) => I(e, "a:normAutofit")) : void 0, g = h !== void 0 && B(h, "fontScale") === void 0, _ = c ? If(c) : void 0, v = c ? R(c, "vert") : void 0, y = v === "vert270" ? "vert270" : v !== void 0 && v !== "horz" ? "vert" : void 0, b = c ? R(c, "upright") === "1" : !1, x = m === "ctr" || m === "b" || m === "t" ? m : t && n ? n.anchorFor(t) : void 0;
	return {
		content: l,
		...u === void 0 ? {} : { insetLeft: N(u) },
		...d === void 0 ? {} : { insetTop: N(d) },
		...f === void 0 ? {} : { insetRight: N(f) },
		...p === void 0 ? {} : { insetBottom: N(p) },
		...x ? { anchor: x } : {},
		...y ? { vertical: y } : {},
		...b ? { upright: b } : {},
		...g ? { shrinkToFit: !0 } : {},
		..._ ? { warp: _ } : {}
	};
}
function If(e) {
	let t = L(e).find((e) => I(e, "a:prstTxWarp")), n = t ? R(t, "prst") : void 0;
	if (t === void 0 || n === void 0 || !Jc(n)) return;
	let r = L(t).find((e) => I(e, "a:avLst")), i = r ? L(r).find((e) => I(e, "a:gd") && R(e, "name") === "adj") : void 0, a = i ? /^val\s+(-?\d+)$/u.exec(R(i, "fmla") ?? "")?.[1] : void 0;
	return {
		preset: n,
		...a === void 0 ? {} : { adjust: Number(a) }
	};
}
function Lf(e, t) {
	let n = t ? L(t).find((e) => I(e, "a:normAutofit")) : void 0, r = n ? B(n, "fontScale") : void 0, i = n ? B(n, "lnSpcReduction") : void 0, a = r !== void 0 && r > 0 ? r / 1e5 : void 0, o = i !== void 0 && i > 0 ? 1 - Math.min(i, 1e5) / 1e5 : void 0;
	return a === void 0 && o === void 0 ? e : e.map((e) => {
		if (e.kind !== "paragraph") return e;
		let t = e.paragraph, n = o === void 0 ? void 0 : M((t.properties.spacingLine ?? 12) * o);
		return {
			...e,
			paragraph: {
				...t,
				properties: {
					...t.properties,
					...n === void 0 ? {} : {
						spacingLine: n,
						spacingLineRule: "auto"
					}
				},
				runs: a === void 0 ? t.runs : t.runs.map((e) => e.properties.fontSizePt === void 0 ? e : {
					...e,
					properties: {
						...e.properties,
						fontSizePt: M(e.properties.fontSizePt * a)
					}
				})
			}
		};
	});
}
function Rf(e, t, n, r, i, a, o, s) {
	let c = L(e).find((e) => I(e, "a:pPr")), l = (c ? B(c, "lvl") : void 0) ?? 0, u = {
		...n ? n.defaultsFor(t, l) : {},
		...o === void 0 ? {} : { colorHex: o }
	}, d = n ? n.paragraphDefaultsFor(t, l) : {}, f = c ? R(c, "algn") : void 0, p = f === void 0 ? void 0 : lf[f], m = [];
	for (let t of L(e)) if (I(t, "a:br")) {
		let e = m[m.length - 1];
		e && (m[m.length - 1] = {
			...e,
			text: `${e.text}\n`
		});
	} else if (I(t, "a:r") || I(t, "a:fld")) {
		let e = Uf(t, u, r, i, s);
		e && m.push(e);
	}
	let h = c ? B(c, "marL") : void 0, g = c ? B(c, "indent") : void 0, _ = h === void 0 ? l > 0 ? N(l * 457200) : void 0 : N(h), v = (g === void 0 ? d.indentFirstLine ?? 0 : N(g)) < 0, y = {
		...n?.bulletFor(t, l),
		...yc(c, r)
	}, b = Vf(y, l, a);
	if (b !== void 0) {
		let e = m[0]?.properties ?? u;
		m.unshift({
			text: b + (v ? "	" : "  "),
			properties: Bf(e, y),
			listMarker: !0
		});
	}
	let x = L(e).find((e) => I(e, "a:endParaRPr")), S = x ? B(x, "sz") : void 0, C = m.length > 0 ? void 0 : {
		...u,
		...S !== void 0 && S > 0 ? { fontSizePt: M(S / 100) } : {}
	};
	return {
		properties: {
			...d,
			...p ? { alignment: p } : {},
			..._ === void 0 ? {} : { indentLeft: _ },
			...g === void 0 ? {} : { indentFirstLine: N(g) },
			...jc(c),
			...zf(c, m[0]?.properties.fontSizePt ?? u.fontSizePt),
			...C && C.fontSizePt !== void 0 ? { runProperties: C } : {}
		},
		runs: m
	};
}
function zf(e, t) {
	let n = Mc(e), r = Cc(n?.before, t), i = Cc(n?.after, t), a = (t) => {
		let n = e ? L(e).find((e) => I(e, t)) : void 0, r = n ? L(n).find((e) => I(e, "a:spcPts")) : void 0, i = r ? B(r, "val") : void 0;
		return i === void 0 ? void 0 : M(i / 100);
	}, [o, s] = [a("a:spcBef") ?? r, a("a:spcAft") ?? i];
	return {
		...o === void 0 ? {} : { spacingBefore: o },
		...s === void 0 ? {} : { spacingAfter: s }
	};
}
function Bf(e, t) {
	let n = t.sizePts ?? (t.sizePct !== void 0 && e.fontSizePt !== void 0 ? e.fontSizePt * t.sizePct : void 0);
	return {
		...e,
		...n === void 0 ? {} : { fontSizePt: M(n) },
		...t.colorHex === void 0 ? {} : { colorHex: t.colorHex }
	};
}
function Vf(e, t, n) {
	if (!e || e.kind === "none" || e.kind === void 0) return;
	if (e.kind === "char") return e.char ?? "•";
	let r = n[t], i = (r === void 0 ? (e.startAt ?? 1) - 1 : r) + 1;
	return n[t] = i, n.length = t + 1, `${i}${Hf(e.type ?? "arabicPeriod")}`;
}
function Hf(e) {
	return e.endsWith("ParenR") || e.endsWith("ParenBoth") ? ")" : e.endsWith("Period") ? "." : "";
}
function Uf(e, t, n, r, i) {
	let a = L(e).find((e) => I(e, "a:t")), o = a ? H(a) : "";
	if (o.length === 0) return;
	let s = L(e).find((e) => I(e, "a:rPr")), c = s ? L(s).find((e) => I(e, "a:hlinkClick")) : void 0, l = c ? R(c, "id") : void 0, u = l === void 0 ? void 0 : r?.(l);
	return {
		text: o,
		properties: {
			...t,
			...hc(s, n, i)
		},
		...u ? { href: u } : {}
	};
}
function Wf(e, t, n, r) {
	let i = [], a = L(e).find((e) => I(e, "a:tblGrid"));
	if (a) for (let e of L(a)) I(e, "a:gridCol") && i.push(N(B(e, "w") ?? 0));
	let o = [], s = [];
	for (let n of L(e)) {
		if (!I(n, "a:tr")) continue;
		let e = Gf(n);
		s.push(e), o.push(Kf(n, e, t));
	}
	let c = L(e).find((e) => I(e, "a:tblPr")), l = n?.(Bd(c));
	if (!l) return {
		properties: {},
		grid: i,
		rows: o
	};
	let u = zd(c);
	return {
		properties: {},
		grid: i,
		rows: o.map((e, n) => ({
			...e,
			cells: e.cells.map((e, a) => {
				let c = {
					row: n,
					rowCount: o.length,
					col: a,
					colCount: i.length
				}, d = Vd(l, u, c, t, r), f = s[n]?.[a];
				return rf(e, f && Xf(f) ? tf(d) : d);
			})
		}))
	};
}
function Gf(e) {
	return L(e).filter((e) => I(e, "a:tc") && R(e, "hMerge") !== "1");
}
function Kf(e, t, n) {
	let r = B(e, "h");
	return {
		properties: { ...r === void 0 ? {} : {
			height: N(r),
			heightRule: "atLeast"
		} },
		cells: t.map((e) => qf(e, n))
	};
}
function qf(e, t) {
	let n = L(e).find((e) => I(e, "a:txBody")), r = n ? Pf(n, void 0, void 0, t, void 0) : [], i = B(e, "gridSpan"), a = B(e, "rowSpan"), o = a !== void 0 && a > 1 ? "start" : R(e, "vMerge") === "1" ? "middle" : void 0, s = L(e).find((e) => I(e, "a:tcPr")), c = s ? Zf(s, t) : void 0, l = s ? Yf(s, t) : void 0, u = s ? R(s, "vert") : void 0, d = u === "vert" || u === "eaVert" || u === "mongolianVert" ? "vert" : u === "vert270" ? "vert270" : void 0;
	return {
		properties: {
			...i !== void 0 && i > 1 ? { colSpan: i } : {},
			...o ? { merge: o } : {},
			...c ? { shading: { colorHex: c } } : {},
			...l ? { borders: l } : {},
			...d ? { textDirection: d } : {}
		},
		content: r
	};
}
var Jf = [
	["a:lnL", "left"],
	["a:lnR", "right"],
	["a:lnT", "top"],
	["a:lnB", "bottom"]
];
function Yf(e, t) {
	let n = {};
	for (let [r, i] of Jf) {
		let a = L(e).find((e) => I(e, r));
		a && (n[i] = $d(a, t));
	}
	return Object.keys(n).length > 0 ? n : void 0;
}
function Xf(e) {
	let t = L(e).find((e) => I(e, "a:tcPr"));
	return t !== void 0 && L(t).some((e) => I(e, "a:noFill"));
}
function Zf(e, t) {
	let n = L(e).find((e) => I(e, "a:solidFill"));
	if (n) for (let e of L(n)) {
		let n = G(e, t);
		if (n) return n;
	}
}
// src/ream/pptx/pptx-reader.ts
var Qf = 12700, $f = 9144e3, ep = 6858e3, tp = new TextDecoder(), np = new TextEncoder(), rp = new t({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	maxNestedTags: 1e3,
	preserveOrder: !0,
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1
});
function ip(e) {
	let t = tp.decode(e.subarray(0, 4096)).match(/<p:sld\b[^>]*>/);
	return t ? /\bshow\s*=\s*["']0["']/.test(t[0]) : !1;
}
function ap(e) {
	let t = [], n = ar.open(e), r = n.getMainDocumentPath(), i = mp(n, r), a = n.getPart(r), o = new ze(), s = /* @__PURE__ */ new Map(), c = $f, l = ep, u, d = /* @__PURE__ */ new Map(), f = [];
	if (a) {
		let e = rp.parse(tp.decode(a)).find((e) => I(e, "p:presentation"));
		d = Cs(n, r, e, (e) => t.push(e));
		let i = e ? L(e) : [];
		u = i.find((e) => I(e, "p:defaultTextStyle"));
		let o = i.find((e) => I(e, "p:sldSz"));
		c = (o ? B(o, "cx") : void 0) || $f, l = (o ? B(o, "cy") : void 0) || ep;
		let s = new Map(n.getPartRelationships(r).filter((e) => e.type.endsWith("/slide")).map((e) => [e.id, e])), p = i.find((e) => I(e, "p:sldIdLst")), m = p ? L(p).filter((e) => I(e, "p:sldId")) : [], h = 0;
		for (let e of m) {
			let t = R(e, "r:id"), i = t === void 0 ? void 0 : s.get(t), a = i ? n.resolveRelatedPart(r, i) : void 0;
			a && (ip(a.data) ? h++ : f.push(a));
		}
		h > 0 && t.push({
			severity: "dropped",
			feature: j.text,
			detail: `${h} hidden slide(s) omitted (p:sld@show="0")`
		});
	}
	f.length === 0 && t.push({
		severity: "dropped",
		feature: j.text,
		detail: "presentation has no slides"
	});
	let p = Math.max(1, f.length), m = M(c / Qf), h = M(l / Qf), g = /* @__PURE__ */ new Map(), _ = [];
	for (let e = 0; e < p; e++) {
		_.push({
			kind: "paragraph",
			paragraph: {
				properties: e > 0 ? { pageBreakBefore: !0 } : {},
				runs: [{
					text: "​",
					properties: {}
				}]
			}
		});
		let r = f[e];
		if (r) {
			let a = op(r.data), c = bp(n, r.path, g, o, s, (n) => t.push(n.where ? n : {
				...n,
				where: `slide ${e + 1}`
			}), u, {
				widthPt: m,
				heightPt: h
			}, wp(a, "p:sld")), l = {
				...c.cascade ? { cascade: c.cascade } : {},
				colors: c.colors,
				...c.background ? { backgroundFill: c.background } : {},
				slideSize: {
					widthPt: m,
					heightPt: h
				},
				...c.themeFonts ? { themeFonts: c.themeFonts } : {},
				...c.themeFills ? { themeFills: c.themeFills } : {},
				...c.themeLineWidths ? { themeLineWidths: c.themeLineWidths } : {},
				resolveImage: fp(n, r.path, o),
				resolveChart: gp(n, r.path, s, c.colors, o),
				resolveHyperlink: hp(n, r.path),
				resolveDiagram: _p(n, r.path),
				resolveOlePreview: pp(n, r.path, o),
				resolveTableStyle: i,
				onLoss: (n) => t.push(n.where ? n : {
					...n,
					where: `slide ${e + 1}`
				})
			}, d = Sp(a, "p:sld") ? c.inheritedShapes ?? [] : [];
			_.push(...sp(a, l, c.background, m, h, d));
		}
	}
	let v = {
		pageSize: {
			width: m,
			height: h
		},
		margins: {
			top: M(0),
			right: M(0),
			bottom: M(0),
			left: M(0)
		},
		headers: [],
		footers: []
	};
	return {
		doc: {
			kind: "flow",
			body: Ys([..._], As),
			sections: [],
			section: v,
			styles: As,
			resources: o,
			...s.size > 0 ? { charts: s } : {},
			...d.size > 0 ? { embeddedFonts: d } : {}
		},
		losses: t
	};
}
function op(e) {
	return rp.parse(kt(tp.decode(e)));
}
function sp(e, t, n, r, i, a = []) {
	let o = e.find((e) => I(e, "p:sld")), s = o ? L(o).find((e) => I(e, "p:cSld")) : void 0, c = t.colors ?? ci, l = s ? L(s).find((e) => I(e, "p:bg")) : void 0, u = l ? Ef(l, c, t.resolveImage, t.themeFills) : void 0, d = u ?? n, f = s ? L(s).find((e) => I(e, "p:spTree")) : void 0, p = u ? {
		...t,
		backgroundFill: u
	} : t, m = [];
	return d && m.push(Df(d, r, i)), m.push(...a.map(kf)), f && m.push(...ff(f, p)), m.push(...up(s, p)), cp(m);
}
function cp(e) {
	return e.map((e, t) => {
		if (e.kind === "shape") return {
			...e,
			shape: lp(e.shape, t)
		};
		if (e.kind === "image") return {
			...e,
			image: lp(e.image, t)
		};
		if (e.kind === "table") {
			let n = e.table.properties.float;
			return n ? {
				...e,
				table: {
					...e.table,
					properties: {
						...e.table.properties,
						float: {
							...n,
							zOrder: t
						}
					}
				}
			} : e;
		}
		return e;
	});
}
function lp(e, t) {
	return e.float ? {
		...e,
		float: {
			...e.float,
			zOrder: t
		}
	} : e;
}
function up(e, t) {
	let n = e ? L(e).find((e) => I(e, "p:controls")) : void 0;
	if (!n) return [];
	let r = L(n).flatMap((e) => I(e, "p:control") ? L(e).filter((e) => I(e, "p:pic")) : []);
	return r.length === 0 ? [] : ff({ "p:spTree": r }, t);
}
function dp(e, t, n, r, i) {
	let a = e.find((e) => I(e, t)), o = a ? L(a).find((e) => I(e, "p:cSld")) : void 0, s = o ? L(o).find((e) => I(e, "p:bg")) : void 0;
	return s ? Ef(s, n, r, i) : void 0;
}
function fp(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	return (i) => {
		if (r.has(i)) return r.get(i);
		let a = e.getPartRelationships(t).find((e) => e.id === i), o = a ? e.resolveRelatedPart(t, a) : void 0, s = o ? n.put(o.data) : void 0;
		return r.set(i, s), s;
	};
}
function pp(e, t, n) {
	let r, i, a = /* @__PURE__ */ new Map();
	return (o) => {
		let s = Vc(o);
		if (a.has(s)) return a.get(s);
		if (r === void 0) {
			let n = e.getPartRelationships(t).find((e) => e.type.endsWith("/vmlDrawing") || e.type.endsWith("/legacyDrawing")), a = n ? e.resolveRelatedPart(t, n) : void 0;
			r = a ? Bc(a.data) : /* @__PURE__ */ new Map(), i = a?.path;
		}
		let c = r.get(s), l = c !== void 0 && i !== void 0 ? e.getPartRelationships(i).find((e) => e.id === c) : void 0, u = l && i !== void 0 ? e.resolveRelatedPart(i, l) : void 0, d = u ? n.put(u.data) : void 0;
		return a.set(s, d), d;
	};
}
function mp(e, t) {
	let n;
	return (r) => {
		if (n === void 0) {
			n = /* @__PURE__ */ new Map();
			let r = e.getPartRelationships(t).find((e) => e.type.endsWith("/tableStyles")), i = r ? e.resolveRelatedPart(t, r) : void 0;
			for (let e of i ? op(i.data) : []) {
				let t = I(e, "a:tblStyleLst") ? e : U(e, "a:tblStyleLst");
				if (t) for (let e of L(t)) {
					let t = I(e, "a:tblStyle") ? R(e, "styleId") : void 0;
					t !== void 0 && n.set(t, e);
				}
			}
		}
		if (r !== void 0) return n.get(r) ?? Ds(r, (e) => op(np.encode(e)));
	};
}
function hp(e, t) {
	return (n) => {
		let r = e.getPartRelationships(t).find((e) => e.id === n);
		return r && r.targetMode === "External" ? r.target : void 0;
	};
}
function gp(e, t, n, r, i) {
	let a = /* @__PURE__ */ new Map();
	return (o) => {
		if (a.has(o)) return a.get(o);
		let s = e.getPartRelationships(t).find((e) => e.id === o), c = s ? e.resolveRelatedPart(t, s) : void 0, l = c ? _i(c.data, r, fp(e, c.path, i)) : null, u;
		return l && c && (u = `${t}!${o}`, n.set(u, pa(l, e, c.path, r))), a.set(o, u), u;
	};
}
function _p(e, t) {
	let n = /* @__PURE__ */ new Map();
	return (r, i) => {
		if (n.has(r)) return n.get(r);
		let a = e.getPartRelationships(t).find((e) => e.id === r), o = a ? e.resolveRelatedPart(t, a) : void 0, s = o ? yp(e, t, o) : void 0, c = s ? jo(s.data, op) : void 0;
		return !c && o && (c = vp(e, t, o, i)), n.set(r, c), c;
	};
}
function vp(e, t, n, r) {
	let i = (n) => {
		let r = e.getPartRelationships(t).find((e) => e.type.endsWith(n));
		return r ? e.resolveRelatedPart(t, r)?.data : void 0;
	};
	return Mo({
		data: n.data,
		layout: i("/diagramLayout"),
		colors: i("/diagramColors")
	}, r, op);
}
function yp(e, t, n) {
	let r = op(n.data).map((e) => U(e, "dsp:dataModelExt")).map((e) => e ? R(e, "relId") : void 0).find((e) => e !== void 0), i = r === void 0 ? void 0 : e.getPartRelationships(t).find((e) => e.id === r);
	if (i) {
		let n = e.resolveRelatedPart(t, i);
		if (n) return n;
	}
	let a = e.getPartRelationships(n.path).find((e) => e.type.endsWith("/diagramDrawing"));
	if (a) return e.resolveRelatedPart(n.path, a);
	let o = e.getPartRelationships(t).filter((e) => e.type.endsWith("/diagramDrawing"));
	return o.length === 1 && o[0] ? e.resolveRelatedPart(t, o[0]) : void 0;
}
function bp(e, t, n, r, i, a, o, s, c) {
	let l = e.getPartRelationships(t).find((e) => e.type.endsWith("/slideLayout")), u = l ? e.resolveRelatedPart(t, l) : void 0;
	if (!u) return { colors: ci };
	let d = c ? `${u.path}|${Ep(c)}` : u.path, f = n.get(d);
	if (f) return f;
	let p = e.getPartRelationships(u.path).find((e) => e.type.endsWith("/slideMaster")), m = p ? e.resolveRelatedPart(u.path, p) : void 0, h = op(u.data), g = m ? op(m.data) : void 0, _ = wp(h, "p:sldLayout") ?? (g ? Cp(g) : void 0), v = c ?? _, y = m ? Op(e, m.path) : void 0, b = m ? Dp(y?.data, v) : ci, x = c === void 0 || !m ? b : Dp(y?.data, _), S = y ? {
		fills: zr(y.data),
		backgrounds: Vr(y.data),
		resolveImage: fp(e, y.path, r)
	} : void 0, C = y ? Rr(y.data) : void 0, w = y ? Pr(y.data) : void 0, ee = xc(h, g, b, Oc(o, b, w), w), T = dp(h, "p:sldLayout", x, fp(e, u.path, r), S) ?? (g && m ? dp(g, "p:sldMaster", x, fp(e, m.path, r), S) : void 0), te = {
		colors: x,
		resources: r,
		charts: i,
		onLoss: a,
		slideSize: s,
		...S ? { themeFills: S } : {},
		...C && C.length > 0 ? { themeLineWidths: C } : {},
		...T ? { background: T } : {}
	}, ne = [];
	g && m && Sp(h, "p:sldLayout") && ne.push(...xp(e, m.path, g, "p:sldMaster", te)), ne.push(...xp(e, u.path, h, "p:sldLayout", te));
	let re = {
		cascade: ee,
		colors: b,
		...w ? { themeFonts: w } : {},
		...S ? { themeFills: S } : {},
		...C && C.length > 0 ? { themeLineWidths: C } : {},
		...T ? { background: T } : {},
		...ne.length > 0 ? { inheritedShapes: ne } : {}
	};
	return n.set(d, re), re;
}
function xp(e, t, n, r, i) {
	let a = n.find((e) => I(e, r)), o = a ? L(a).find((e) => I(e, "p:cSld")) : void 0, s = o ? L(o).find((e) => I(e, "p:spTree")) : void 0;
	return s ? ff(s, {
		colors: i.colors,
		...i.themeFills ? { themeFills: i.themeFills } : {},
		...i.themeLineWidths ? { themeLineWidths: i.themeLineWidths } : {},
		...i.background ? { backgroundFill: i.background } : {},
		slideSize: i.slideSize,
		resolveImage: fp(e, t, i.resources),
		resolveChart: gp(e, t, i.charts, i.colors, i.resources),
		resolveHyperlink: hp(e, t),
		resolveDiagram: _p(e, t),
		onLoss: i.onLoss
	}, void 0, !0) : [];
}
function Sp(e, t) {
	let n = e.find((e) => I(e, t));
	return n === void 0 || R(n, "showMasterSp") !== "0";
}
function Cp(e) {
	let t = e.find((e) => I(e, "p:sldMaster")), n = t ? L(t).find((e) => I(e, "p:clrMap")) : void 0;
	return n ? Tp(n) : void 0;
}
function wp(e, t) {
	let n = e.find((e) => I(e, t)), r = n ? L(n).find((e) => I(e, "p:clrMapOvr")) : void 0, i = r ? L(r).find((e) => I(e, "a:overrideClrMapping")) : void 0;
	return i ? Tp(i) : void 0;
}
function Tp(e) {
	let t = {};
	for (let n of [
		"bg1",
		"tx1",
		"bg2",
		"tx2"
	]) {
		let r = R(e, n);
		r !== void 0 && (t[n] = r);
	}
	return t;
}
function Ep(e) {
	return Object.entries(e).sort(([e], [t]) => e < t ? -1 : 1).map(([e, t]) => `${e}=${t}`).join(",");
}
function Dp(e, t) {
	let n = new Map(ni);
	if (e) for (let [t, r] of Lr(e)) n.set(t, r);
	return !e && !t ? ci : oi(n, {
		...ii,
		...t
	});
}
function Op(e, t) {
	let n = e.getPartRelationships(t).find((e) => e.type.endsWith("/theme"));
	return n ? e.resolveRelatedPart(t, n) : void 0;
}
var kp = {
	id: "pptx",
	produces: "flow",
	supports: /* @__PURE__ */ new Set([
		j.text,
		j.images,
		j.shapes,
		j.charts,
		j.tables
	]),
	sniff: (e) => e[0] === 80 && e[1] === 75 && gr(e, "ppt/presentation.xml"),
	read: (e) => ap(e)
};
export { ni as $, Pe as $t, nc as A, fr as At, Fs as B, kt as Bt, Sl as C, H as Ct, X as D, xr as Dt, el as E, Or as Et, Qs as F, Sn as Ft, _s as G, dt as Gt, ks as H, ct as Ht, As as I, Qt as It, jo as J, He as Jt, cs as K, Ke as Kt, Hs as L, Vt as Lt, tc as M, nr as Mt, J as N, yn as Nt, Yc as O, gr as Ot, Zs as P, bn as Pt, pa as Q, je as Qt, Ys as R, Bt as Rt, Cl as S, F as St, il as T, V as Tt, Os as U, ut as Ut, Ms as V, wt as Vt, vs as W, lt as Wt, _i as X, Me as Xt, Mo as Y, ze as Yt, gi as Z, N as Zt, yl as _, U as _t, Cf as a, c as an, Lr as at, Ml as b, I as bt, Yl as c, se as cn, zr as ct, wd as d, a as dn, Ir as dt, Fe as en, ri as et, Sd as f, R as ft, yu as g, Ar as gt, Cd as h, wr as ht, Sf as i, j as in, G as it, ec as j, ar as jt, Xc as k, hr as kt, Ql as l, oe as ln, Pr as lt, od as m, L as mt, kp as n, Ne as nn, oi as nt, jf as o, y as on, Vr as ot, $l as p, Er as pt, is as q, st as qt, xf as r, Ae as rn, si as rt, Ff as s, v as sn, Hr as st, op as t, M as tn, ci as tt, dd as u, l as un, Rr as ut, bl as v, Tr as vt, El as w, kr as wt, kl as x, z as xt, xl as y, B as yt, Xs as z, zt };
