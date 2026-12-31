import { a as e, i as t, n, o as r, r as i, t as a } from "./fonts-C28bxV7E.js";
import { i as o, n as s, r as c, t as l } from "./theme-C87xaQr7.js";
import { i as u, n as d, r as f, t as p } from "./kerning-BN1oFvGt.js";
import { i as m, n as h, r as g, t as _ } from "./image-oEe3CmVt.js";
import { a as v, c as y, i as b, n as x, o as S, r as C, s as w, t as T } from "./textRules-BQb8FV78.js";
import { a as E, c as D, i as O, l as ee, n as te, o as ne, r as re, s as ie, t as ae, u as oe } from "./styles-9hSD3i_E.js";
import { t as se } from "./complete-BlhOVNMF.js";
import { _ as k, a as ce, b as A, c as j, d as le, f as ue, g as de, h as fe, i as pe, l as me, m as he, n as ge, o as M, p as N, r as P, s as F, t as I, u as L, v as _e, y as ve } from "./custom-Cvxvj91C.js";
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
}, ye = [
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
		let r = W(e, ye);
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
var be = /^(shading|\w+Fill)$/, xe = /^(dark|black$|blue$)/, Se = (e) => "style" in e && ("width" in e || "space" in e) && !("type" in e);
function Ce(e, t = {}) {
	let n = q(t), r = /* @__PURE__ */ new Map(), i = (e) => {
		if (typeof e != "object" || !e || ArrayBuffer.isView(e) || e instanceof ArrayBuffer || e instanceof Date) return e;
		let a = r.get(e);
		if (a) return a;
		if (Array.isArray(e)) {
			let t = [];
			r.set(e, t);
			for (let n of e) t.push(i(n));
			return t;
		}
		if ("bytes" in e && ArrayBuffer.isView(e.bytes)) return t.picture ? t.picture(e) : e;
		let o = Se(e), s = {};
		r.set(e, s);
		for (let [t, r] of Object.entries(e)) s[t] = t === "workbook" ? r : typeof r == "string" ? t === "color" ? r && n(r, o ? "fill" : "text") : be.test(t) ? r && n(r) : r : i(r);
		return typeof s.highlight == "string" && !xe.test(s.highlight) && (s.color = "111111"), s;
	}, { page: a, ...s } = o(e.theme);
	return {
		...e,
		theme: {
			...i(s),
			page: {
				...a,
				background: t.background ?? "0c0e11"
			}
		},
		...e.styles ? { styles: i(e.styles) } : {},
		...e.textRules ? { textRules: i(e.textRules) } : {},
		sections: i(e.sections)
	};
}
// src/model/builders.ts
var we = (e, t = {}) => ({
	...t,
	sections: e
}), Te = (e, t = {}) => ({
	...t,
	body: e
}), J = (e, t = {}) => ({
	...t,
	type: "text",
	text: e
}), Ee = (e, t = {}) => J(e, {
	...t,
	bold: !0
}), De = (e, t = {}) => J(e, {
	...t,
	italic: !0
}), Oe = (e, t = {}) => J(e, {
	...t,
	superscript: !0
}), ke = (e, t = {}) => J(e, {
	...t,
	subscript: !0
}), Ae = (e, t, n = {}) => J(e, {
	...n,
	link: t
}), Y = () => ({ type: "break" }), je = () => ({ type: "tab" }), Me = (e = {}) => ({
	...e,
	type: "field",
	field: "page"
}), Ne = (e = {}) => ({
	...e,
	type: "field",
	field: "pages"
}), Pe = (e = {}) => ({
	...e,
	type: "field",
	field: "sectionPages"
}), Fe = (e, t = {}) => ({
	...t,
	type: "blank",
	...e === void 0 ? {} : { what: e }
}), Ie = (e, t, n, r) => ({
	type: "image",
	image: e,
	width: t,
	height: n,
	...r === void 0 ? {} : { alt: r }
}), Le = (e, t = {}) => ({
	...t,
	type: "checkbox",
	checked: e
}), Re = (e, t = {}) => ({
	...t,
	type: "blank",
	what: e,
	show: "placeholder"
}), ze = (e, t, n = {}) => ({
	...n,
	type: "sentence",
	template: e,
	values: t
}), Be = (...e) => e.flatMap((e, t) => t ? [" ", e] : [e]), Ve = (e, t = {}) => ({
	...t,
	bytes: e
}), He = (e, t, n = {}) => ({
	...n,
	type: "heading",
	level: e,
	content: t
}), X = (e, t = {}) => ({
	...t,
	type: "paragraph",
	content: e
}), Ue = (e, t = {}) => X(e, {
	...t,
	style: "title"
}), We = (e, t = {}) => X(e, {
	...t,
	style: "subtitle"
}), Ge = (e, t = {}) => X(e, {
	...t,
	style: "note"
}), Z = (e, t = {}) => ({
	...t,
	type: "list",
	items: e
}), Ke = (e, t = {}) => Z(e, {
	...t,
	ordered: !0
}), qe = (e, t, n) => ({
	content: e,
	...t ? { items: t } : {},
	...n === void 0 ? {} : { ordered: n }
}), Je = (e, t, n = {}) => ({
	...n,
	label: e,
	value: t === void 0 || t === "" ? null : t
}), Ye = (e, t = {}) => ({
	...t,
	type: "fields",
	rows: e
}), Xe = (e, t = {}) => ({
	...t,
	content: e
}), Ze = (e, t = {}) => ({
	...t,
	cells: e
}), Q = (e) => (t, n = {}) => ({
	...n,
	role: e,
	cells: t
}), Qe = Q("header"), $e = Q("group"), et = (e, t = {}) => ({
	...t,
	role: "note",
	cells: [e]
}), tt = (e = {}) => ({
	...e,
	role: "spacer",
	cells: []
}), nt = (e, t = {}) => ({
	...t,
	type: "table",
	rows: e
}), rt = (e, t = {}) => ({
	...t,
	type: "spreadsheet",
	workbook: e instanceof Uint8Array ? { bytes: e } : e
}), it = (e, t) => ({
	text: e,
	...t === void 0 ? {} : { numbered: t }
}), at = (e, t = {}) => ({
	...t,
	type: "figure",
	image: e
}), ot = (e, t, n = {}) => ({
	...n,
	type: "figureGrid",
	items: e,
	columns: t
}), st = (e = {}) => ({
	...e,
	type: "signature"
}), ct = (e, t, n = {}) => ({
	...n,
	type: "choices",
	options: e,
	...t === void 0 ? {} : { chosen: t }
}), lt = (e, t = {}) => ({
	...t,
	type: "pinned",
	blocks: e
}), ut = (e, t, n = {}) => ({
	...n,
	type: "frame",
	blocks: e,
	...t
}), dt = (e, t, n = {}) => ({
	...n,
	type: "floatingImage",
	image: e,
	box: t
}), ft = () => ({ type: "pageBreak" }), pt = (e = {}) => ({
	...e,
	type: "toc"
}), mt = (e) => ({
	type: "spacer",
	height: e
}), ht = (e, t, n = {}) => ({
	...n,
	type: "custom",
	kind: e,
	data: t
});
// src/model/report.ts
function gt(e, t) {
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
	let { edgeRows: r = 2, keepFraction: i = .6, measure: a = (e, t, n) => e.length * t * (n ? .61 : .57) } = n;
	if (!(i >= 0 && i <= 1 && Number.isInteger(r) && r > 0)) throw Error("Invalid report table pagination options");
	let o = t.contentWidth * (e.width ?? 100) / 100, { columns: s, cells: c } = j(e);
	if (!s || !e.rows.length || e.autoFit || c.some(({ cell: e, colSpan: t, rowSpan: n }) => t > 1 || n > 1 || e.blocks || e.textDirection)) return e;
	let l = e.columnWidths ?? Array(s).fill(1), u = l.reduce((e, t) => e + t, 0);
	if (!(o > 0 && t.contentHeight > 0 && u > 0) || l.some((e) => !(e > 0))) throw Error("Invalid report table dimensions");
	let d = l.map((e) => e * o / u), f = d.map(() => 0), p = e.size ?? 10.5, m = e.cellPadding, h = (m?.left ?? 9) + (m?.right ?? 9), g = (m?.top ?? 7) + (m?.bottom ?? 7), _ = e.line, v = typeof _ == "object" ? "exact" in _ ? _.exact : Math.max(p, _.atLeast) : p * (_ ?? 1.22), y = c.map(({ row: t, column: n, cell: r }) => {
		let i = e.rows[t].role === "header", o = k(r.content);
		for (let e of o.split(/\s+/)) f[n] = Math.max(f[n], a(e, p, i) + h);
		return {
			row: t,
			column: n,
			header: i,
			content: o
		};
	}), b = d.map((e, t) => Math.max(0, e - f[t])), x = b.reduce((e, t) => e + t, 0), S = d.reduce((e, t, n) => e + Math.max(0, f[n] - t), 0), C = S > 0 && x >= S ? d.map((e, t) => Math.max(e, f[t]) - b[t] * S / x) : d, w = e.rows.map((e) => e.height ?? 0);
	for (let { row: e, column: t, header: n, content: r } of y) {
		let i = Math.max(1, C[t] - h), o = r.split("\n").reduce((e, t) => e + Math.max(1, Math.ceil(a(t, p, n) / i)), 0);
		w[e] = Math.max(w[e], o * v + g);
	}
	let T = e.keepTogether ?? w.reduce((e, t) => e + t, 0) <= i * t.contentHeight, E = e.rows.findIndex((e) => e.role !== "header"), D = e.rows.length - 1, O = e.rows.map((t, n) => ({
		...t,
		cantSplit: t.cantSplit ?? e.cantSplit ?? !0,
		keepWithNext: t.keepWithNext ?? (n < D && (T || n < E + r - 1 || n > D - r))
	}));
	return {
		...e,
		rows: O,
		keepTogether: T,
		columnWidths: C,
		repeatHeader: e.repeatHeader ?? !0
	};
}
function _t(e, t) {
	let n = o(e.theme);
	return {
		...e,
		sections: e.sections.map((e) => {
			let r = A(e.page, n);
			return {
				...e,
				body: e.body.map((e) => e.type === "table" ? $(e, r, t) : e)
			};
		})
	};
}
// src/index.ts
function vt(e) {
	let t;
	return () => t ??= Promise.resolve().then(e).catch((e) => {
		throw t = void 0, e;
	});
}
export { L as CHECKED_BOX, l as DEFAULT_MARGINS, s as DEFAULT_THEME, le as EMPTY_BOX, I as MAX_CUSTOM_DEPTH, c as PAPER, _ as POINTS_PER_PIXEL, ae as StyleError, T as TEXT_RULE_LIMITS, te as THEME_STYLE_IDS, x as TextRuleError, ge as UnknownCustomBlockError, C as applyTextRules, Fe as blank, Ee as bold, it as caption, ne as captionKind, ie as captionLabel, D as captionPrefix, Xe as cell, re as characterStyleId, Le as checkbox, ct as choices, b as compileTextRules, ht as custom, q as darkColor, Ce as darkDocument, P as defineCustomBlocks, we as document, pe as expandBlocks, ce as expandDocument, a as familyKey, Je as field, Ye as fields, at as figure, ot as figureGrid, ue as fillSlots, h as fitImage, $ as fitReportTable, _t as fitReportTables, dt as floatingImage, n as fontCharacters, i as fontEmbeddingReport, t as fontFileInfo, e as fontSlot, ut as frame, r as groupFonts, $e as groupRow, M as hasCustomBlocks, Qe as headerRow, He as heading, Ve as image, g as imageInfo, Ie as inlineImage, N as inlines, he as isEmptyText, f as isFixedLineHeight, fe as isRichText, De as italic, qe as item, p as kerningFrom, d as kernsAt, vt as lazyResource, Y as lineBreak, Ae as link, v as linkHref, Z as list, Ge as note, et as noteRow, ee as numberCaptions, Ke as orderedList, A as pageBox, ft as pageBreak, Ne as pageCount, Me as pageNumber, X as paragraph, O as paragraphStyleId, lt as pinned, Re as placeholder, de as placeholderSentence, k as plainText, u as readLineHeight, gt as reportSections, m as resolveImage, _e as resolveSentences, o as resolveTheme, Ze as row, S as ruleText, Te as section, Pe as sectionPageCount, ze as sentence, ve as sentenceText, Be as sentences, st as signature, mt as spacer, tt as spacerRow, rt as spreadsheet, E as styleTable, ke as sub, We as subtitle, Oe as sup, je as tab, nt as table, F as tableColumns, j as tableGrid, oe as takesNumber, J as text, Ue as title, me as toCell, se as toComplete, pt as toc, w as walkBlocks, y as walkDocument };
