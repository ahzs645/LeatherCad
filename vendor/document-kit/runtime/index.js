import { i as e, n as t, r as n, t as r } from "./theme-C87xaQr7.js";
import { _ as i, a, b as o, c as s, d as c, f as l, g as u, h as d, i as f, l as p, m, n as h, o as g, p as _, r as v, s as y, t as b, u as x, v as S, y as C } from "./custom-Cvxvj91C.js";
import { i as w, n as T, r as E, t as D } from "./kerning-BN1oFvGt.js";
import { i as O, n as k, r as A, t as ee } from "./image-oEe3CmVt.js";
import { a as te, c as ne, i as re, n as ie, o as ae, r as oe, s as se, t as ce } from "./textRules-BQb8FV78.js";
import { a as le, c as ue, i as de, l as fe, n as pe, o as me, r as he, s as ge, t as j, u as M } from "./styles-9hSD3i_E.js";
import { t as N } from "./complete-BlhOVNMF.js";
import { a as P, i as F, n as I, r as L, t as _e } from "./fonts-Brbx2xHK.js";
// src/model/dark.ts
var R = (e) => {
	let t = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(e.trim());
	if (!t) return null;
	let n = t[1].length === 3 ? t[1].replace(/./g, "$&$&") : t[1];
	return [
		0,
		2,
		4
	].map((e) => parseInt(n.slice(e, e + 2), 16) / 255);
}, z = (e) => e <= .04045 ? e / 12.92 : ((e + .055) / 1.055) ** 2.4, B = (e) => e <= .0031308 ? e * 12.92 : 1.055 * e ** (1 / 2.4) - .055;
function V(e) {
	let [t, n, r] = e.map(z), i = Math.cbrt(.4122214708 * t + .5363325363 * n + .0514459929 * r), a = Math.cbrt(.2119034982 * t + .6806995451 * n + .1073969566 * r), o = Math.cbrt(.0883024619 * t + .2817188376 * n + .6299787005 * r);
	return [
		.2104542553 * i + .793617785 * a - .0040720468 * o,
		1.9779984951 * i - 2.428592205 * a + .4505937099 * o,
		.0259040371 * i + .7827717662 * a - .808675766 * o
	];
}
function H([e, t, n]) {
	let r = (e + .3963377774 * t + .2158037573 * n) ** 3, i = (e - .1055613458 * t - .0638541728 * n) ** 3, a = (e - .0894841775 * t - 1.291485548 * n) ** 3;
	return [
		B(4.0767416621 * r - 3.3077115913 * i + .2309699292 * a),
		B(-1.2684380046 * r + 2.6097574011 * i - .3413193965 * a),
		B(-.0041960863 * r - .7034186147 * i + 1.707614701 * a)
	];
}
var U = (e) => {
	let [t, n, r] = e.map(z);
	return .2126 * t + .7152 * n + .0722 * r;
}, W = (e, t) => {
	let [n, r] = [U(e), U(t)];
	return (Math.max(n, r) + .05) / (Math.min(n, r) + .05);
}, ve = [
	1,
	1,
	1
];
function G(e, t, n) {
	for (let r = 1; r > 0; r -= .05) {
		let i = H([
			e,
			t * r,
			n * r
		]);
		if (i.every((e) => e >= -.002 && e <= 1.002)) return i.map((e) => Math.min(1, Math.max(0, e)));
	}
	return H([
		e,
		0,
		0
	]).map((e) => Math.min(1, Math.max(0, e)));
}
var K = (e) => e.map((e) => Math.round(e * 255).toString(16).padStart(2, "0")).join("");
function q(e = {}) {
	let t = R(e.background ?? "0c0e11"), n = R(e.ink ?? "f1f3f5");
	if (!t || !n) throw Error("document-kit: a dark page takes hex colours for its background and ink");
	let [r, i] = [V(n)[0], V(t)[0]], a = (e) => {
		let r = W(e, ve);
		return r < 3 ? 0 : Math.min(W(n, t), Math.max(5, r));
	};
	return (e, o = "fill") => {
		let s = R(e);
		if (!s) return e;
		let [c, l, u] = V(s);
		if (Math.hypot(l, u) < .004) {
			let e = (e) => {
				let [r, i] = [V(n), V(t)];
				return G(r[0] + (i[0] - r[0]) * e, r[1] + (i[1] - r[1]) * e, r[2] + (i[2] - r[2]) * e);
			}, r = c;
			for (; o === "text" && W(e(r), t) < a(s) && r > 0;) r -= .02;
			return K(e(Math.max(0, r)));
		}
		let d = r + (i - r) * c, f = G(d, l, u);
		for (; o === "text" && W(f, t) < a(s) && d < 1;) d += .02, f = G(Math.min(1, d), l, u);
		return K(f);
	};
}
var ye = /^(shading|\w+Fill)$/, be = /^(dark|black$|blue$)/, xe = (e) => "style" in e && ("width" in e || "space" in e) && !("type" in e);
function Se(t, n = {}) {
	let r = q(n), i = /* @__PURE__ */ new Map(), a = (e) => {
		if (typeof e != "object" || !e || ArrayBuffer.isView(e) || e instanceof ArrayBuffer || e instanceof Date) return e;
		let t = i.get(e);
		if (t) return t;
		if (Array.isArray(e)) {
			let t = [];
			i.set(e, t);
			for (let n of e) t.push(a(n));
			return t;
		}
		if ("bytes" in e && ArrayBuffer.isView(e.bytes)) return n.picture ? n.picture(e) : e;
		let o = xe(e), s = {};
		i.set(e, s);
		for (let [t, n] of Object.entries(e)) s[t] = t === "workbook" ? n : typeof n == "string" ? t === "color" ? n && r(n, o ? "fill" : "text") : ye.test(t) ? n && r(n) : n : a(n);
		return typeof s.highlight == "string" && !be.test(s.highlight) && (s.color = "111111"), s;
	}, { page: o, ...s } = e(t.theme);
	return {
		...t,
		theme: {
			...a(s),
			page: {
				...o,
				background: n.background ?? "0c0e11"
			}
		},
		...t.styles ? { styles: a(t.styles) } : {},
		...t.textRules ? { textRules: a(t.textRules) } : {},
		sections: a(t.sections)
	};
}
// src/model/builders.ts
var Ce = (e, t = {}) => ({
	...t,
	sections: e
}), we = (e, t = {}) => ({
	...t,
	body: e
}), J = (e, t = {}) => ({
	...t,
	type: "text",
	text: e
}), Te = (e, t = {}) => J(e, {
	...t,
	bold: !0
}), Ee = (e, t = {}) => J(e, {
	...t,
	italic: !0
}), De = (e, t = {}) => J(e, {
	...t,
	superscript: !0
}), Oe = (e, t = {}) => J(e, {
	...t,
	subscript: !0
}), ke = (e, t, n = {}) => J(e, {
	...n,
	link: t
}), Ae = () => ({ type: "break" }), je = () => ({ type: "tab" }), Me = (e = {}) => ({
	...e,
	type: "field",
	field: "page"
}), Y = (e = {}) => ({
	...e,
	type: "field",
	field: "pages"
}), Ne = (e = {}) => ({
	...e,
	type: "field",
	field: "sectionPages"
}), Pe = (e, t = {}) => ({
	...t,
	type: "blank",
	...e === void 0 ? {} : { what: e }
}), Fe = (e, t, n, r) => ({
	type: "image",
	image: e,
	width: t,
	height: n,
	...r === void 0 ? {} : { alt: r }
}), Ie = (e, t = {}) => ({
	...t,
	type: "checkbox",
	checked: e
}), Le = (e, t = {}) => ({
	...t,
	type: "blank",
	what: e,
	show: "placeholder"
}), Re = (e, t, n = {}) => ({
	...n,
	type: "sentence",
	template: e,
	values: t
}), ze = (...e) => e.flatMap((e, t) => t ? [" ", e] : [e]), Be = (e, t = {}) => ({
	...t,
	bytes: e
}), Ve = (e, t, n = {}) => ({
	...n,
	type: "heading",
	level: e,
	content: t
}), X = (e, t = {}) => ({
	...t,
	type: "paragraph",
	content: e
}), He = (e, t = {}) => X(e, {
	...t,
	style: "title"
}), Ue = (e, t = {}) => X(e, {
	...t,
	style: "subtitle"
}), We = (e, t = {}) => X(e, {
	...t,
	style: "note"
}), Z = (e, t = {}) => ({
	...t,
	type: "list",
	items: e
}), Ge = (e, t = {}) => Z(e, {
	...t,
	ordered: !0
}), Ke = (e, t, n) => ({
	content: e,
	...t ? { items: t } : {},
	...n === void 0 ? {} : { ordered: n }
}), qe = (e, t, n = {}) => ({
	...n,
	label: e,
	value: t === void 0 || t === "" ? null : t
}), Je = (e, t = {}) => ({
	...t,
	type: "fields",
	rows: e
}), Ye = (e, t = {}) => ({
	...t,
	content: e
}), Xe = (e, t = {}) => ({
	...t,
	cells: e
}), Q = (e) => (t, n = {}) => ({
	...n,
	role: e,
	cells: t
}), Ze = Q("header"), Qe = Q("group"), $e = (e, t = {}) => ({
	...t,
	role: "note",
	cells: [e]
}), et = (e = {}) => ({
	...e,
	role: "spacer",
	cells: []
}), tt = (e, t = {}) => ({
	...t,
	type: "table",
	rows: e
}), nt = (e, t = {}) => ({
	...t,
	type: "spreadsheet",
	workbook: e instanceof Uint8Array ? { bytes: e } : e
}), rt = (e, t) => ({
	text: e,
	...t === void 0 ? {} : { numbered: t }
}), it = (e, t = {}) => ({
	...t,
	type: "figure",
	image: e
}), at = (e, t, n = {}) => ({
	...n,
	type: "figureGrid",
	items: e,
	columns: t
}), ot = (e = {}) => ({
	...e,
	type: "signature"
}), st = (e, t, n = {}) => ({
	...n,
	type: "choices",
	options: e,
	...t === void 0 ? {} : { chosen: t }
}), ct = (e, t = {}) => ({
	...t,
	type: "pinned",
	blocks: e
}), lt = (e, t, n = {}) => ({
	...n,
	type: "frame",
	blocks: e,
	...t
}), ut = (e, t, n = {}) => ({
	...n,
	type: "floatingImage",
	image: e,
	box: t
}), dt = () => ({ type: "pageBreak" }), ft = (e = {}) => ({
	...e,
	type: "toc"
}), pt = (e) => ({
	type: "spacer",
	height: e
}), mt = (e, t, n = {}) => ({
	...n,
	type: "custom",
	kind: e,
	data: t
});
// src/model/report.ts
function ht(e, t) {
	return t.map(({ master: t, body: n }) => {
		if (!Object.hasOwn(e, t)) throw Error("Unknown page master: " + t);
		return {
			header: [],
			footer: [],
			...e[t],
			body: n
		};
	});
}
function $(e, t, n = {}) {
	let { edgeRows: r = 2, keepFraction: a = .6, measure: o = (e, t, n) => e.length * t * (n ? .61 : .57) } = n;
	if (!(a >= 0 && a <= 1 && Number.isInteger(r) && r > 0)) throw Error("Invalid report table pagination options");
	let c = t.contentWidth * (e.width ?? 100) / 100, { columns: l, cells: u } = s(e);
	if (!l || !e.rows.length || e.autoFit || u.some(({ cell: e, colSpan: t, rowSpan: n }) => t > 1 || n > 1 || e.blocks || e.textDirection)) return e;
	let d = e.columnWidths ?? Array(l).fill(1), f = d.reduce((e, t) => e + t, 0);
	if (!(c > 0 && t.contentHeight > 0 && f > 0) || d.some((e) => !(e > 0))) throw Error("Invalid report table dimensions");
	let p = d.map((e) => e * c / f), m = p.map(() => 0), h = e.size ?? 10.5, g = e.cellPadding, _ = (g?.left ?? 9) + (g?.right ?? 9), v = (g?.top ?? 7) + (g?.bottom ?? 7), y = e.line, b = typeof y == "object" ? "exact" in y ? y.exact : Math.max(h, y.atLeast) : h * (y ?? 1.22), x = u.map(({ row: t, column: n, cell: r }) => {
		let a = e.rows[t].role === "header", s = i(r.content);
		for (let e of s.split(/\s+/)) m[n] = Math.max(m[n], o(e, h, a) + _);
		return {
			row: t,
			column: n,
			header: a,
			content: s
		};
	}), S = p.map((e, t) => Math.max(0, e - m[t])), C = S.reduce((e, t) => e + t, 0), w = p.reduce((e, t, n) => e + Math.max(0, m[n] - t), 0), T = w > 0 && C >= w ? p.map((e, t) => Math.max(e, m[t]) - S[t] * w / C) : p, E = e.rows.map((e) => e.height ?? 0);
	for (let { row: e, column: t, header: n, content: r } of x) {
		let i = Math.max(1, T[t] - _), a = r.split("\n").reduce((e, t) => e + Math.max(1, Math.ceil(o(t, h, n) / i)), 0);
		E[e] = Math.max(E[e], a * b + v);
	}
	let D = e.keepTogether ?? E.reduce((e, t) => e + t, 0) <= a * t.contentHeight, O = e.rows.findIndex((e) => e.role !== "header"), k = e.rows.length - 1, A = e.rows.map((t, n) => ({
		...t,
		cantSplit: t.cantSplit ?? e.cantSplit ?? !0,
		keepWithNext: t.keepWithNext ?? (n < k && (D || n < O + r - 1 || n > k - r))
	}));
	return {
		...e,
		rows: A,
		keepTogether: D,
		columnWidths: T,
		repeatHeader: e.repeatHeader ?? !0
	};
}
function gt(t, n) {
	let r = e(t.theme);
	return {
		...t,
		sections: t.sections.map((e) => {
			let t = o(e.page, r);
			return {
				...e,
				body: e.body.map((e) => e.type === "table" ? $(e, t, n) : e)
			};
		})
	};
}
export { x as CHECKED_BOX, r as DEFAULT_MARGINS, t as DEFAULT_THEME, c as EMPTY_BOX, b as MAX_CUSTOM_DEPTH, n as PAPER, ee as POINTS_PER_PIXEL, j as StyleError, ce as TEXT_RULE_LIMITS, pe as THEME_STYLE_IDS, ie as TextRuleError, h as UnknownCustomBlockError, oe as applyTextRules, Pe as blank, Te as bold, rt as caption, me as captionKind, ge as captionLabel, ue as captionPrefix, Ye as cell, he as characterStyleId, Ie as checkbox, st as choices, re as compileTextRules, mt as custom, q as darkColor, Se as darkDocument, v as defineCustomBlocks, Ce as document, f as expandBlocks, a as expandDocument, _e as familyKey, qe as field, Je as fields, it as figure, at as figureGrid, l as fillSlots, k as fitImage, $ as fitReportTable, gt as fitReportTables, ut as floatingImage, I as fontEmbeddingReport, L as fontFileInfo, F as fontSlot, lt as frame, P as groupFonts, Qe as groupRow, g as hasCustomBlocks, Ze as headerRow, Ve as heading, Be as image, A as imageInfo, Fe as inlineImage, _ as inlines, m as isEmptyText, E as isFixedLineHeight, d as isRichText, Ee as italic, Ke as item, D as kerningFrom, T as kernsAt, Ae as lineBreak, ke as link, te as linkHref, Z as list, We as note, $e as noteRow, fe as numberCaptions, Ge as orderedList, o as pageBox, dt as pageBreak, Y as pageCount, Me as pageNumber, X as paragraph, de as paragraphStyleId, ct as pinned, Le as placeholder, u as placeholderSentence, i as plainText, w as readLineHeight, ht as reportSections, O as resolveImage, S as resolveSentences, e as resolveTheme, Xe as row, ae as ruleText, we as section, Ne as sectionPageCount, Re as sentence, C as sentenceText, ze as sentences, ot as signature, pt as spacer, et as spacerRow, nt as spreadsheet, le as styleTable, Oe as sub, Ue as subtitle, De as sup, je as tab, tt as table, y as tableColumns, s as tableGrid, M as takesNumber, J as text, He as title, p as toCell, N as toComplete, ft as toc, se as walkBlocks, ne as walkDocument };
