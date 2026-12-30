import { r as e } from "./textRules-BQb8FV78.js";
import { _ as t, a as n, b as r, c as i, h as a, p as o, v as s } from "./custom-Cvxvj91C.js";
import { a as c, n as l } from "./fonts-Brbx2xHK.js";
import { a as u, c as d, i as f, l as p, o as m, r as h } from "./styles-9hSD3i_E.js";
import { i as g } from "./theme-C87xaQr7.js";
import { i as _, n as v } from "./image-oEe3CmVt.js";
import { n as y, r as b, t as ee } from "./spreadsheet-PTfYg8k5.js";
import { i as te, t as ne } from "./kerning-BN1oFvGt.js";
import { It as re } from "./pptx-reader-Bqky1fmx.js";
import { AlignmentType as x, Bookmark as ie, BorderStyle as S, CheckBox as ae, Document as oe, ExternalHyperlink as se, Footer as ce, FootnoteReferenceRun as le, FrameAnchorType as C, FrameWrap as w, Header as ue, HeadingLevel as T, HeightRule as E, HorizontalPositionAlign as de, HorizontalPositionRelativeFrom as fe, ImageRun as pe, InternalHyperlink as me, LeaderType as he, LevelFormat as D, LineRuleType as O, NoBreakHyphen as ge, Packer as _e, PageNumber as ve, PageOrientation as ye, Paragraph as k, SimpleField as be, Tab as xe, TabStopType as Se, Table as A, TableCell as Ce, TableLayoutType as we, TableOfContents as Te, TableRow as Ee, TextDirection as De, TextRun as j, TextWrappingType as Oe, VerticalAlignSection as ke, VerticalAlignTable as Ae, VerticalMergeType as je, VerticalPositionAlign as Me, VerticalPositionRelativeFrom as Ne, WidthType as M } from "docx";
import { XMLParser as Pe } from "fast-xml-parser";
import { strFromU8 as Fe, strToU8 as Ie, unzipSync as Le, zipSync as Re } from "fflate";
// src/docx/units.ts
var N = (e) => Math.round(e * 20), ze = (e) => Math.round(e * 2), Be = (e) => Math.abs(e * 2 - Math.round(e * 2)) < 1e-6;
function Ve(e, t = !1) {
	let n = ze(e);
	if (n < 1) return { size: n };
	let r = Be(e) ? 100 : Math.min(600, Math.max(1, Math.round(e * 200 / n)));
	return r !== 100 || t ? {
		size: n,
		scale: r
	} : { size: n };
}
var He = (e) => Math.min(96, Math.max(2, Math.round(e * 8))), P = (e) => Math.max(1, Math.round(e * 96 / 72)), Ue = (e) => ze(ne(e)) || 2 ** -52, We = (e) => Math.round(e * 240);
function F(e, t) {
	if (e === void 0) return {};
	let n = te(e);
	return n.rule === "exact" ? {
		line: N(n.value),
		lineRule: O.EXACT
	} : n.rule === "atLeast" ? {
		line: N(n.value),
		lineRule: O.AT_LEAST
	} : {
		line: We(n.value),
		lineRule: O.AUTO
	};
}
function I(e) {
	let t = typeof e == "string" ? e.trim().replace(/^#/, "") : "";
	if (/^[0-9a-fA-F]{6}$/.test(t)) return t.toUpperCase();
	if (/^[0-9a-fA-F]{3}$/.test(t)) return [...t].map((e) => e + e).join("").toUpperCase();
	throw Error(`document-kit: ${JSON.stringify(e)} is not a hex colour; write it as #rrggbb or #rgb (the # is optional)`);
}
var Ge = {
	single: S.SINGLE,
	double: S.DOUBLE,
	dashed: S.DASHED,
	dotted: S.DOTTED,
	none: S.NONE
};
function L(e) {
	if (!e) return;
	let t = Ge[e.style ?? "single"];
	return t === S.NONE ? {
		style: t,
		size: 0,
		color: "auto"
	} : {
		style: t,
		size: He(e.width ?? .5),
		color: e.color ? I(e.color) : "auto",
		space: Math.max(0, Math.round(e.space ?? 0))
	};
}
// src/docx/inline.ts
function R(e, t = !1) {
	let n = {};
	return e.bold !== void 0 && (n.bold = e.bold), e.italic !== void 0 && (n.italics = e.italic), e.underline && (n.underline = {}), e.strike !== void 0 && (n.strike = e.strike), e.superscript && (n.superScript = !0), e.subscript && (n.subScript = !0), e.smallCaps !== void 0 && (n.smallCaps = e.smallCaps), e.allCaps !== void 0 && (n.allCaps = e.allCaps), e.color && (n.color = I(e.color)), e.size !== void 0 && Object.assign(n, Ve(e.size, t)), e.font && (n.font = e.font), e.highlight && (n.highlight = e.highlight), e.characterSpacing !== void 0 && (n.characterSpacing = N(e.characterSpacing) || 2 ** -52), e.kern !== void 0 && (n.kern = Ue(e.kern)), e.characterStyle && (n.style = e.characterStyle), n;
}
function Ke(e) {
	let t = {};
	for (let n of [
		"bold",
		"italic",
		"underline",
		"strike",
		"superscript",
		"subscript",
		"smallCaps",
		"allCaps",
		"color",
		"size",
		"font",
		"highlight",
		"characterSpacing",
		"kern",
		"characterStyle"
	]) e[n] !== void 0 && (t[n] = e[n]);
	return t;
}
function qe(e, t, n, r = !1) {
	let i = Math.max(4, Math.round(e / (t * .25)));
	return new j({
		...R(n, r),
		underline: {},
		text: "\xA0".repeat(i)
	});
}
function z(e, t) {
	let n = [];
	return e.split("\n").forEach((e, r) => {
		r && n.push(new j({
			...t,
			break: 1
		})), e.split("	").forEach((e, r) => {
			if (r && n.push(new j({
				...t,
				children: [new xe()]
			})), !e) return;
			if (!e.includes("‑")) {
				n.push(new j({
					...t,
					text: e
				}));
				return;
			}
			let i = [];
			e.split("‑").forEach((e, t) => {
				t && i.push(new ge()), e && i.push(e);
			}), n.push(new j({
				...t,
				children: i
			}));
		});
	}), n;
}
function Je(e, t) {
	let n = {
		type: t.format === "jpeg" ? "jpg" : "png",
		data: e.bytes
	};
	return e.svg ? {
		type: "svg",
		data: new TextEncoder().encode(e.svg),
		fallback: n
	} : n;
}
function Ye(e, t, n, r, i = {}) {
	let a = _(e), o = i.crop;
	return new pe({
		...Je(e, a),
		transformation: {
			width: P(t),
			height: P(n)
		},
		...r ? { altText: {
			name: r,
			description: r,
			title: r
		} } : {},
		...o && Object.values(o).some((e) => (e ?? 0) > 0) ? { crop: {
			top: (o.top ?? 0) * 100,
			right: (o.right ?? 0) * 100,
			bottom: (o.bottom ?? 0) * 100,
			left: (o.left ?? 0) * 100
		} } : {},
		...i.border ? { outline: {
			type: "solidFill",
			solidFillType: "rgb",
			value: I(i.border.color),
			width: Math.round(i.border.width * Xe)
		} } : {}
	});
}
var Xe = 12700;
function Ze(e, t) {
	if (!t) return {
		width: e.width,
		height: e.height
	};
	let { top: n = 0, right: r = 0, bottom: i = 0, left: a = 0 } = t;
	if (![
		n,
		r,
		i,
		a
	].every((e) => Number.isFinite(e) && e >= 0 && e < 1) || a + r >= 1 || n + i >= 1) throw Error(`document-kit: crop ${JSON.stringify(t)} must cut away shares from 0 to 1 that leave part of the picture`);
	return {
		width: e.width * (1 - a - r),
		height: e.height * (1 - n - i)
	};
}
function B(e, t, n = {}) {
	let r = [], i = n.style ?? {}, a = t.scaledSizes ?? !1, o = (e, r) => {
		let i = r ?? n.source, a = i ? t.sourceStyles[i] : void 0, o = a ? {
			...e,
			...a
		} : e;
		return h(t.styles, o.characterStyle), o;
	};
	for (let n of s(e)) if (typeof n == "string") r.push(...z(n, R(o(i, void 0), a)));
	else switch (n.type) {
		case "text": {
			let e = o({
				...i,
				...Ke(n)
			}, n.source);
			if (n.link) {
				let i = {
					color: t.theme.link.color,
					...t.theme.link.underline ? { underline: !0 } : {},
					...e
				}, o = z(n.text, R(i, a));
				r.push(n.link.startsWith("#") ? new me({
					anchor: n.link.slice(1),
					children: o
				}) : new se({
					link: n.link,
					children: o
				}));
			} else r.push(...z(n.text, R(e, a)));
			break;
		}
		case "footnote":
			if (t.part !== "body") throw Error("document-kit: footnote citations belong in the document body");
			r.push(t.footnotes.reference(n.id));
			break;
		case "field": {
			let e = o({
				...i,
				...Ke(n)
			}, void 0), t = n.field === "page" ? ve.CURRENT : n.field === "pages" ? ve.TOTAL_PAGES : ve.TOTAL_PAGES_IN_SECTION;
			r.push(new j({
				...R(e, a),
				children: [t]
			}));
			break;
		}
		case "break":
			r.push(new j({
				...R(i, a),
				break: 1
			}));
			break;
		case "tab":
			r.push(new j({
				...R(i, a),
				children: [new xe()]
			}));
			break;
		case "blank": {
			let e = o({
				...i,
				...Ke(n)
			}, n.source);
			if (n.show === "placeholder") {
				r.push(...z(`[${n.what ?? ""}]`, R({
					...e,
					...t.theme.placeholderMark
				}, a)));
				break;
			}
			let s = e.size ?? t.theme.body.size;
			r.push(qe(n.width ?? t.theme.blankWidth, s, e, a));
			break;
		}
		case "checkbox":
			r.push(new ae({ checked: n.checked }));
			break;
		case "image": r.push(Ye(n.image, n.width, n.height, n.alt));
	}
	return r;
}
function Qe(e, t, n) {
	return [qe(n ?? e.theme.blankWidth, t.size ?? e.theme.body.size, t)];
}
// src/docx/bookmarks.ts
function $e(e, t, n) {
	if (e === void 0) return t;
	if (!/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(e) || /^dkNote_/i.test(e)) throw Error(`Invalid Word bookmark name: ${e}`);
	if (n.bookmarks.has(e.toLowerCase())) throw Error(`Duplicate Word bookmark: ${e}`);
	return n.bookmarks.add(e.toLowerCase()), [new ie({
		id: e,
		children: t
	})];
}
// src/docx/paragraphs.ts
function V(e) {
	switch (e) {
		case "center": return x.CENTER;
		case "right": return x.RIGHT;
		case "justify": return x.JUSTIFIED;
		case "left": return x.LEFT;
		default: return;
	}
}
var et = {
	normal: void 0,
	title: "Title",
	subtitle: "Subtitle",
	caption: "Caption",
	note: "KitNote",
	small: "KitSmall"
}, H = "KitTable", tt = "KitTocTitle";
function nt(e, t) {
	let n = e.at === "end" ? t.width : e.at === "middle" ? t.width / 2 : e.at;
	return {
		type: e.align === "right" ? Se.RIGHT : e.align === "center" ? Se.CENTER : Se.LEFT,
		position: N(n),
		...e.leader === "dot" ? { leader: he.DOT } : {}
	};
}
function U(e) {
	return Object.fromEntries(Object.entries(e).filter(([, e]) => e !== void 0));
}
function rt(e, t, n) {
	let r = o(e.content);
	if (r.some((e) => typeof e != "string" && e.type === "sentence") && !s(r).length) return null;
	let i = B(e.content, t, U({
		style: e.text,
		source: e.source
	})), a = f(t.styles, e.style) ?? (t.part === "header" ? "Header" : t.part === "footer" ? "Footer" : void 0), c = e.spacing ? U({
		before: e.spacing.before === void 0 ? void 0 : N(e.spacing.before),
		after: e.spacing.after === void 0 ? void 0 : N(e.spacing.after),
		...F(e.spacing.line, t.styles.paragraph.get(a ?? "Normal")?.text.line)
	}) : void 0, l = e.indent ? U({
		left: e.indent.left === void 0 ? void 0 : N(e.indent.left),
		right: e.indent.right === void 0 ? void 0 : N(e.indent.right),
		firstLine: e.indent.firstLine === void 0 ? void 0 : N(e.indent.firstLine),
		hanging: e.indent.hanging === void 0 ? void 0 : N(e.indent.hanging)
	}) : void 0, u = e.borders ? U({
		top: L(e.borders.top),
		bottom: L(e.borders.bottom),
		left: L(e.borders.left),
		right: L(e.borders.right)
	}) : void 0, d = U({
		style: a,
		alignment: V(e.align),
		spacing: c,
		indent: l,
		keepNext: e.keepWithNext || void 0,
		keepLines: e.keepLinesTogether || void 0,
		pageBreakBefore: n || e.pageBreakBefore || void 0,
		border: u,
		shading: e.shading ? {
			fill: I(e.shading),
			color: "auto",
			type: "clear"
		} : void 0,
		tabStops: e.tabs?.map((e) => nt(e, t)),
		frame: t.frame,
		children: $e(e.bookmark, i, t)
	});
	return new k(d);
}
function W(e, t = !1, n) {
	return new k(U({
		spacing: {
			before: 0,
			after: 0,
			line: Math.max(1, N(e)),
			lineRule: O.EXACT
		},
		pageBreakBefore: t || void 0,
		frame: n,
		children: []
	}));
}
function G(e, t, n, r = {}) {
	let i = m(e) ?? "figure", a = n.captions.get(e), o = B(t.text, n, U({ source: e.source })), s = d(i, t, a, n.theme, o.length > 0), c = [];
	if (s && a !== void 0) {
		let e = i === "table" ? n.theme.captions.table : n.theme.captions.figure, t = i === "table" ? "Table" : "Figure";
		c.push(new j(`${e} `)), c.push(new be(`SEQ ${t} \\* ARABIC`, String(a))), o.length && c.push(new j(n.theme.captions.separator));
	}
	return c.push(...o), new k(U({
		style: "Caption",
		keepNext: r.keepNext || void 0,
		pageBreakBefore: r.breakBefore || void 0,
		alignment: V(r.align),
		frame: n.frame,
		children: c
	}));
}
function it(e, t, n, r = {}) {
	return new k(U({
		style: et[e],
		alignment: V(r.align),
		keepNext: r.keepNext || void 0,
		frame: n.frame,
		children: B(t, n, U({
			style: r.text,
			source: r.source
		}))
	}));
}
// src/docx/table.ts
function at(e, t) {
	let n = t.map((e) => Number.isFinite(e) && e > 0 ? e : 0), r = n.reduce((e, t) => e + t, 0), i = r > 0 ? n.map((e) => e / r) : n.map(() => 1 / n.length), a = [], o = 0, s = 0;
	return i.forEach((t) => {
		s += t;
		let n = Math.round(e * s);
		a.push(n - o), o = n;
	}), a;
}
var ot = (e) => U({
	font: e?.font,
	size: e?.size,
	color: e?.color,
	bold: e?.bold,
	italic: e?.italic,
	allCaps: e?.allCaps,
	smallCaps: e?.smallCaps
}), st = (e) => e === "center" ? Ae.CENTER : e === "bottom" ? Ae.BOTTOM : void 0;
function ct(e) {
	if (e.repeatHeader === !1) return 0;
	let t = 0;
	for (let n of e.rows) {
		if (!(n.repeat ?? n.role === "header")) break;
		t += 1;
	}
	return t;
}
function lt(e, t) {
	let n = t.theme.table;
	switch (e) {
		case "header": return {
			fill: n.headerFill,
			text: ot(n.headerText),
			align: n.headerAlign
		};
		case "group": return {
			fill: n.groupFill,
			text: ot(n.groupText),
			align: n.groupText.align ?? "left"
		};
		case "note": return {
			fill: void 0,
			text: ot(n.noteText),
			align: n.noteText.align ?? "left"
		};
		default: return {
			fill: void 0,
			text: {},
			align: void 0
		};
	}
}
function K(e, t, n, r) {
	let a = i(e), o = t.theme.table, s = at(N(t.width * Math.min(100, Math.max(1, e.width ?? 100)) / 100), e.columnWidths ?? Array.from({ length: a.columns }, () => 1)), c = {
		...o.cellPadding,
		...U(e.cellPadding ?? {})
	}, l = e.size, u = ct(e), d = (e, t) => s.slice(e, e + t).reduce((e, t) => e + t, 0), f = (e) => {
		let t = U({
			top: L(e.borders?.top),
			bottom: L(e.borders?.bottom),
			left: L(e.borders?.left),
			right: L(e.borders?.right),
			diagonalDown: e.diagonal === "down" ? L(o.outerBorder) : void 0,
			diagonalUp: e.diagonal === "up" ? L(o.outerBorder) : void 0
		});
		return Object.keys(t).length ? t : void 0;
	}, p = (e) => {
		if (!e.padding) return;
		let t = {
			...c,
			...U(e.padding)
		};
		return {
			top: N(t.top),
			bottom: N(t.bottom),
			left: N(t.left),
			right: N(t.right)
		};
	}, m = a.rows.map((r, i) => {
		let m = e.rows[i], h = m.role ?? "body", g = lt(h, t), _ = [], v = 0, y = (e) => {
			let t = e.shading ?? g.fill;
			return t ? {
				fill: I(t),
				color: "auto",
				type: "clear"
			} : void 0;
		};
		for (let e of r) {
			if (e.kind === "covered") {
				let { by: t } = e;
				_.push(new Ce(U({
					children: [new k({
						style: H,
						children: []
					})],
					columnSpan: t.colSpan > 1 ? t.colSpan : void 0,
					verticalMerge: je.CONTINUE,
					width: {
						size: d(t.column, t.colSpan),
						type: M.DXA
					},
					shading: y(t.cell),
					borders: f(t.cell)
				}))), v = t.column + t.colSpan;
				continue;
			}
			let t = e.placed;
			_.push(re(t, m.role ?? "body", g, v)), v = t.column + t.colSpan;
		}
		for (; v < a.columns;) _.push(new Ce({
			children: [new k({
				style: H,
				children: []
			})],
			width: {
				size: s[v] ?? 0,
				type: M.DXA
			}
		})), v += 1;
		let b = m.height ?? (h === "header" ? o.headerRowHeight : o.rowHeight), ee = h === "spacer" ? {
			value: N(m.height ?? o.spacerHeight),
			rule: E.EXACT
		} : b === void 0 ? void 0 : {
			value: N(b),
			rule: E.ATLEAST
		}, te = i === e.rows.length - 1, ne = m.keepWithNext ?? (!te && (e.keepTogether === !0 || h === "header"));
		return new Ee(U({
			children: _,
			tableHeader: i < u || void 0,
			cantSplit: m.cantSplit ?? (e.keepTogether || e.cantSplit) ?? void 0,
			keepNext: ne || void 0,
			height: ee
		}));
		function re(r, i, a, o) {
			let s = r.cell, u = d(r.column, r.colSpan), m = {
				...c,
				...U(s.padding ?? {})
			}, h = Math.max(12, u / 20 - m.left - m.right), g = s.align ?? a.align ?? (i === "body" ? e.columnAlign?.[o] : void 0), _ = {
				...l === void 0 ? {} : { size: l },
				...a.text,
				...s.text ?? {}
			}, v;
			if (i === "spacer") v = [W(1)];
			else if (s.blocks?.length) v = n(s.blocks, {
				...t,
				width: h,
				inCell: !0
			}), v[v.length - 1] instanceof k || v.push(new k({ children: [] }));
			else {
				let n = s.content, r = n === null && t.nullCells === "rule" ? Qe(t, _, Math.min(h * .8, t.theme.blankWidth)) : n == null ? [] : B(n, t, U({
					style: _,
					source: s.source
				}));
				v = [new k(U({
					style: H,
					alignment: V(g),
					spacing: e.line === void 0 ? void 0 : typeof e.line == "number" && ut.has(e) ? {
						line: We(e.line),
						lineRule: O.AUTO
					} : F(e.line, t.theme.table.line ?? 1),
					children: r
				}))];
			}
			return new Ce(U({
				children: v,
				columnSpan: r.colSpan > 1 ? r.colSpan : void 0,
				verticalMerge: r.rowSpan > 1 ? je.RESTART : void 0,
				width: {
					size: u,
					type: M.DXA
				},
				shading: y(s),
				verticalAlign: st(s.verticalAlign),
				textDirection: s.textDirection === "up" ? De.BOTTOM_TO_TOP_LEFT_TO_RIGHT : s.textDirection === "down" ? De.TOP_TO_BOTTOM_RIGHT_TO_LEFT : void 0,
				borders: f(s),
				margins: p(s)
			}));
		}
	}), h = {
		...ft(t),
		...U(e.borders ?? {})
	}, g = new A(U({
		rows: m,
		width: {
			size: s.reduce((e, t) => e + t, 0),
			type: M.DXA
		},
		columnWidths: s,
		layout: e.autoFit ? we.AUTOFIT : we.FIXED,
		alignment: V(e.align),
		margins: {
			top: N(c.top),
			bottom: N(c.bottom),
			left: N(c.left),
			right: N(c.right)
		},
		borders: U({
			top: L(h.top),
			bottom: L(h.bottom),
			left: L(h.left),
			right: L(h.right),
			insideHorizontal: L(h.insideHorizontal),
			insideVertical: L(h.insideVertical)
		})
	})), _ = [], v = e.caption && (e.captionPosition ?? "above") === "above";
	e.caption && v ? _.push(G(e, e.caption, t, {
		keepNext: !0,
		breakBefore: r
	})) : r && _.push(W(1, !0)), _.push(g), e.caption && !v && _.push(G(e, e.caption, t)), e.note !== void 0 && _.push(it("note", e.note, t, U({ source: e.source })));
	let y = e.spaceAfter ?? t.theme.table.spaceAfter ?? 0;
	if (y > 0 && t.part === "body" && !t.inCell && !t.frame) {
		let e = W(y);
		dt.add(e), _.push(e);
	}
	return _;
}
var ut = /* @__PURE__ */ new WeakSet(), dt = /* @__PURE__ */ new WeakSet();
function ft(e) {
	let t = e.theme.table;
	return {
		top: t.outerBorder,
		bottom: t.outerBorder,
		left: t.outerBorder,
		right: t.outerBorder,
		insideHorizontal: t.innerBorder,
		insideVertical: t.innerBorder
	};
}
// src/docx/blocks.ts
var pt = [
	T.HEADING_1,
	T.HEADING_2,
	T.HEADING_3,
	T.HEADING_4,
	T.HEADING_5,
	T.HEADING_6
];
function q(e, t) {
	let n = [], r = !1;
	for (let [i, a] of e.entries()) {
		if (a.type === "pageBreak") {
			r = !0;
			continue;
		}
		let o = (r || a.pageBreakBefore === !0) && t.part === "body" && !t.frame, s = mt(a, t, o), c = e[i + 1], l = !c || c.type === "pageBreak" || c.pageBreakBefore === !0, u = s[s.length - 1];
		l && u && dt.has(u) && s.pop(), s.length ? r = !1 : o && (r = !0), n.push(...s);
	}
	return r && !t.frame && n.push(W(1, !0)), n;
}
var J = (e, t) => q(e, t).filter((e) => !(e instanceof Te));
function mt(e, t, n) {
	switch (e.type) {
		case "heading": return [ht(e, t, n)];
		case "paragraph": {
			let r = e.disclosure && rt({
				type: "paragraph",
				content: {
					type: "text",
					bold: !0,
					text: e.disclosure
				},
				keepWithNext: !0
			}, t, n), i = rt(e, t, n && !r);
			return [...r ? [r] : [], ...i ? [i] : []];
		}
		case "list": return _t(e, t, n);
		case "fields": return vt(e, t, n);
		case "table": return K(e, t, J, n);
		case "spreadsheet": return Et(e, t, n);
		case "figure": return Dt(e, t, n);
		case "figureGrid": return Ot(e, t, n);
		case "signature": return kt(e, t, n);
		case "choices": {
			let r = b(e, t.theme);
			return n && r[0] && (r[0] = {
				...r[0],
				pageBreakBefore: !0
			}), q(r, t);
		}
		case "pinned": return Mt(e, t, n);
		case "frame": return Pt(e, t, n);
		case "floatingImage": return wt(e, t, n);
		case "toc": return Ft(e, t, n);
		case "spacer": return e.height <= 0 ? n ? [W(1, !0)] : [] : [W(e.height, n, t.frame)];
		case "pageBreak": return t.frame ? [] : [W(1, !0)];
		case "custom": throw Error(`document-kit: custom block "${e.kind}" reached the Word writer unexpanded`);
	}
}
function ht(e, t, n) {
	let r = Math.min(6, Math.max(1, Math.round(e.level))), i = B(e.content, t, U({ source: e.source }));
	return new k(U({
		heading: pt[r - 1],
		alignment: V(e.align),
		pageBreakBefore: n || void 0,
		frame: t.frame,
		children: $e(e.bookmark, i, t)
	}));
}
var gt = (e) => a(e) ? { content: e } : e;
function _t(e, t, n) {
	let r = [], i = (a, o, s, c, l) => {
		for (let u of a) {
			let a = gt(u);
			if (r.push(new k(U({
				numbering: {
					reference: c,
					level: Math.min(s, 8),
					instance: l
				},
				pageBreakBefore: n && r.length === 0 || void 0,
				frame: t.frame,
				children: B(a.content, t, U({ source: e.source }))
			}))), a.items?.length) {
				let e = a.ordered ?? o, n = e === o, r = n ? c : t.lists.reference(e, 1);
				i(a.items, e, s + 1, r, n ? l : t.lists.instance());
			}
		}
	}, a = e.ordered === !0;
	return i(e.items, a, 0, t.lists.reference(a, e.start ?? 1), t.lists.instance()), r;
}
function vt(e, t, n) {
	let r = [], i = e.title !== void 0;
	e.title !== void 0 && r.push(new k(U({
		keepNext: !0,
		pageBreakBefore: n || void 0,
		frame: t.frame,
		children: B(e.title, t, { style: { bold: !0 } })
	})));
	let a = e.size;
	if (e.layout === "table") {
		let o = t.theme.table, s = Math.min(90, Math.max(10, e.labelWidth ?? 32)), c = U({
			type: "table",
			rows: e.rows.map((e) => ({
				cells: [{
					content: e.label,
					shading: o.labelFill,
					text: { bold: !0 }
				}, {
					content: e.value === null ? [{
						type: "blank",
						...e.what ? { what: e.what } : {}
					}] : e.value,
					...e.source ? { source: e.source } : {}
				}],
				cantSplit: !0
			})),
			columnWidths: [s, 100 - s],
			size: a
		});
		return r.push(...K(c, t, J, n && !i)), r;
	}
	let o = e.separator ?? ": ", s = e.labelWidth, c = [];
	e.rows.forEach((e, t) => {
		let n = c[c.length - 1];
		e.sameLine && t > 0 && n ? n.push(e) : c.push([e]);
	});
	let l = U({ size: a }), u = (e, n) => {
		let r = B(bt(e.label, n), t, { style: {
			...l,
			bold: !0
		} }), i = B(s === void 0 || n ? bt(o, n) : [o.trimEnd(), { type: "tab" }], t, { style: {
			...l,
			bold: !0
		} }), a = e.value === null ? Qe(t, l) : B(bt(e.value, n), t, U({
			style: l,
			source: e.source
		}));
		return [
			...r,
			...i,
			...a
		];
	}, d = " ".repeat(Math.max(1, Math.round((e.sameLineGap ?? 24) / ((a ?? t.theme.body.size) * .25))));
	return c.forEach((o, l) => {
		let f = [];
		o.forEach((e, n) => {
			n > 0 && f.push(new j({
				text: d,
				...a === void 0 ? {} : Ve(a, t.scaledSizes)
			})), f.push(...u(e, n > 0));
		}), r.push(new k(U({
			keepNext: l < c.length - 1 || void 0,
			pageBreakBefore: n && !i && l === 0 || void 0,
			tabStops: s === void 0 ? void 0 : [{
				type: "left",
				position: N(s)
			}],
			indent: s === void 0 ? void 0 : {
				left: N(s),
				hanging: N(s)
			},
			spacing: e.rowSpacing === void 0 ? void 0 : { after: N(e.rowSpacing) },
			frame: t.frame,
			children: f
		})));
	}), r;
}
var yt = "‑";
function bt(e, t) {
	if (!t) return e;
	let n = (e) => e.replace(/ /g, "\xA0").replace(/-/g, yt);
	return (typeof e == "string" ? [e] : Array.isArray(e) ? e : [e]).map((e) => typeof e == "string" ? n(e) : e.type === "text" ? {
		...e,
		text: n(e.text)
	} : e);
}
function xt(e, t) {
	let n = e.theme.caption;
	return t * (n.size ?? e.theme.body.size) * 1.3 + (n.before ?? 0) + (n.after ?? 0);
}
function St(e, t) {
	if (e.fit === "page") {
		let n = (e.caption ? 2 : 0) + (e.note === void 0 ? 0 : 2), r = t.page.contentHeight - xt(t, n) - 12;
		return {
			width: t.width,
			height: r,
			upscale: !0,
			explicitHeight: !0
		};
	}
	let n = e.fit ?? {};
	return {
		width: Math.min(n.width ?? t.width, t.width),
		height: n.height ?? t.page.contentHeight * .5,
		upscale: n.upscale ?? !1,
		explicitHeight: n.height !== void 0
	};
}
var Ct = 12700;
function wt(e, t, n) {
	if (t.frame) throw Error("document-kit: a floating picture cannot go in a pinned block or a frame");
	if (!e.image) return n ? [W(1, !0)] : [];
	let r = _(e.image), i = t.page, a = e.box === "page" ? {
		x: 0,
		y: 0,
		width: i.width,
		height: i.height
	} : e.box;
	for (let [e, t] of Object.entries(a)) if (!Number.isFinite(t) || (e === "width" || e === "height") && t <= 0) throw Error(`document-kit: a floating picture's ${e} must be a ${e === "width" || e === "height" ? "positive " : ""}number of points`);
	let o = e.box !== "page" && e.relativeTo === "margin", s = new pe({
		...Je(e.image, r),
		transformation: {
			width: P(a.width),
			height: P(a.height)
		},
		...e.alt ? { altText: {
			name: e.alt,
			description: e.alt,
			title: e.alt
		} } : {},
		floating: {
			horizontalPosition: {
				relative: o ? fe.MARGIN : fe.PAGE,
				offset: Math.round(a.x * Ct)
			},
			verticalPosition: {
				relative: o ? Ne.MARGIN : Ne.PAGE,
				offset: Math.round(a.y * Ct)
			},
			behindDocument: e.behind !== !1,
			zIndex: t.nextDrawing(),
			allowOverlap: !0,
			lockAnchor: !0,
			layoutInCell: !1,
			wrap: { type: Oe.NONE }
		}
	});
	return [new k(U({
		spacing: {
			before: 0,
			after: 0,
			line: 1,
			lineRule: O.EXACT
		},
		pageBreakBefore: n || void 0,
		children: [s]
	}))];
}
function Tt(e, t, n, r) {
	let i = r.theme.table;
	return K({
		type: "table",
		width: Math.min(100, t / r.width * 100),
		align: "center",
		borders: {
			top: i.placeholderBorder,
			bottom: i.placeholderBorder,
			left: i.placeholderBorder,
			right: i.placeholderBorder
		},
		rows: [{
			height: n,
			cantSplit: !0,
			cells: [{
				content: e ?? "",
				align: "center",
				verticalAlign: "center",
				shading: i.placeholderFill,
				text: U({
					size: i.placeholderText.size,
					color: i.placeholderText.color,
					italic: i.placeholderText.italic,
					bold: i.placeholderText.bold
				})
			}]
		}]
	}, r, J, !1).filter((e) => e instanceof A);
}
function Et(e, t, n) {
	if (!e.workbook) {
		let r = [];
		n && r.push(W(1, !0));
		let i = e.placeholder ?? (typeof e.sheet == "string" ? `Spreadsheet: ${e.sheet}` : "Spreadsheet");
		return r.push(...Tt(i, t.width, 72, t)), r;
	}
	let r = ee(e, { width: t.width });
	ut.add(r);
	let i = t.captions.get(e), a = i === void 0 ? t.captions : new Map([...t.captions, [r, i]]);
	return K(r, {
		...t,
		captions: a
	}, J, n);
}
function Dt(e, n, r) {
	let i = [], a = St(e, n), o = e.caption && e.captionPosition === "above", s = e.align ?? "center";
	e.caption && o && i.push(G(e, e.caption, n, {
		keepNext: !0,
		breakBefore: r,
		align: s
	}));
	let c = r && !o;
	if (e.image) {
		let r = Ze(_(e.image), e.crop), l = v(r, a, a.upscale), u = e.alt ?? (e.caption ? t(e.caption.text) : void 0), d = U({
			crop: e.crop,
			border: e.border ? {
				width: e.border.width ?? .5,
				color: e.border.color ?? n.theme.body.color
			} : void 0
		});
		i.push(new k(U({
			alignment: V(s),
			keepNext: e.caption !== void 0 && !o || void 0,
			pageBreakBefore: c || void 0,
			frame: n.frame,
			spacing: {
				before: 0,
				after: 0,
				line: 240,
				lineRule: O.AUTO
			},
			children: [Ye(e.image, l.width, l.height, u, d)]
		})));
	} else {
		c && i.push(W(1, !0));
		let t = a.explicitHeight ? a.height : Math.min(a.height, 144);
		i.push(...Tt(e.placeholder, a.width, t, n));
	}
	return e.caption && !o && i.push(G(e, e.caption, n, { align: s })), e.note !== void 0 && i.push(it("note", e.note, n, U({
		align: s,
		source: e.source
	}))), i;
}
function Ot(e, t, n) {
	let r = Math.max(1, Math.round(e.columns)), i = t.theme.table, a = t.width / r - i.cellPadding.left - i.cellPadding.right, o = e.itemHeight ?? a * .75, s = e.labelPosition === "above", c = { style: "none" }, l = [];
	for (let t = 0; t < e.items.length; t += r) {
		let n = e.items.slice(t, t + r);
		l.push({
			cantSplit: !0,
			cells: Array.from({ length: r }, (t, r) => {
				let i = n[r];
				if (!i) return "";
				let c = i.label === void 0 ? [] : [{
					type: "paragraph",
					style: "note",
					align: "center",
					content: i.label
				}], l = {
					type: "figure",
					image: i.image,
					fit: {
						width: a,
						height: o,
						upscale: e.upscale ?? !1
					},
					...i.placeholder === void 0 ? {} : { placeholder: i.placeholder },
					...i.alt === void 0 ? {} : { alt: i.alt }
				};
				return {
					blocks: s ? [...c, l] : [l, ...c],
					verticalAlign: "top"
				};
			})
		});
	}
	let u = {
		type: "table",
		rows: l,
		borders: {
			top: c,
			bottom: c,
			left: c,
			right: c,
			insideHorizontal: c,
			insideVertical: c
		}
	}, d = [];
	return d.push(...K(u, t, J, n)), e.caption && d.push(G(e, e.caption, t, { align: "center" })), d;
}
function kt(e, n, r) {
	let i = [], a = e.align ?? "left", o = Math.min(e.ruleWidth ?? 216, n.width), s = Math.max(0, n.width - o), c = a === "center" ? {
		left: N(s / 2),
		right: N(s / 2)
	} : a === "right" ? { left: N(s) } : { right: N(s) }, l = e.labelStyle ?? { bold: !0 }, u = e.nameStyle ?? { bold: !0 }, d = e.labelPosition === "below", f = () => i.push({
		alignment: V(a),
		spacing: {
			before: 0,
			after: N(d ? 2 : e.labelGap ?? 4)
		},
		children: B(e.label, n, { style: l })
	});
	if (e.label !== void 0 && !d && f(), e.image) {
		let t = e.imageBox ?? {
			width: 140,
			height: 55
		}, n = v(_(e.image), t, e.imageUpscale ?? !0);
		i.push({
			alignment: V(a),
			spacing: {
				before: 0,
				after: 0,
				line: 240,
				lineRule: O.AUTO
			},
			children: [Ye(e.image, n.width, n.height, "Signature")]
		});
	} else i.push({
		spacing: {
			before: 0,
			after: 0,
			line: N(Math.max(1, e.signingSpace ?? 36)),
			lineRule: O.EXACT
		},
		children: []
	});
	let p = L({
		style: "single",
		width: e.ruleThickness ?? .75,
		color: e.ruleColor ?? n.theme.body.color
	}), m = e.name === null || e.name === void 0 ? [] : B(e.name, n, U({
		style: u,
		source: e.source
	})), h = e.title === null || e.title === void 0 ? [] : B(e.title, n, U({
		style: u,
		source: e.source
	})), g = (e.titleLayout ?? "sameLine") === "sameLine", y = m.length && h.length ? B(e.titleSeparator ?? ", ", n, { style: u }) : [];
	i.push({
		alignment: V(a),
		indent: c,
		...p ? { border: { top: {
			...p,
			space: Math.max(0, Math.round(e.ruleGap ?? 2))
		} } } : {},
		spacing: {
			before: 0,
			after: N(2)
		},
		children: g ? [
			...m,
			...y,
			...h
		] : m
	}), !g && h.length && i.push({
		alignment: V(a),
		indent: c,
		spacing: {
			before: 0,
			after: N(2)
		},
		children: h
	});
	for (let r of e.lines ?? []) {
		let e = t(r.label).trim(), s = e ? /[:]\s*$/.test(t(r.label)) ? " " : ": " : "";
		i.push({
			alignment: V(a),
			indent: c,
			spacing: {
				before: 0,
				after: N(2)
			},
			children: [
				...e ? B(r.label, n, {}) : [],
				...s ? B(s, n, {}) : [],
				...r.value === null ? Qe(n, {}, o * .6) : B(r.value, n, U({ source: r.source }))
			]
		});
	}
	e.label !== void 0 && d && f();
	let b = e.keepTogether !== !1;
	return i.map((t, a) => {
		let o = a === 0, s = a === i.length - 1, c = { ...t.spacing ?? {} };
		return o && (c.before = N(e.spaceAbove ?? 12)), s && (c.after = N(e.spaceBelow ?? 2)), new k(U({
			...t,
			spacing: c,
			keepNext: b && !s || void 0,
			keepLines: b || void 0,
			pageBreakBefore: r && o || void 0,
			frame: n.frame
		}));
	});
}
var At = /* @__PURE__ */ new Set([
	"heading",
	"paragraph",
	"list",
	"fields",
	"signature",
	"choices",
	"spacer",
	"figure",
	"pageBreak",
	"pinned",
	"frame"
]);
function jt(e, t) {
	let n = (e) => {
		throw Error(`document-kit: ${t} cannot hold ${e}: Word's frames take paragraphs only`);
	};
	for (let r of e) At.has(r.type) || n(`a ${r.type} block`), r.type === "fields" && r.layout === "table" && n("fields in table layout"), r.type === "choices" && r.boxed && n("boxed tick boxes"), r.type === "figure" && (!r.image || r.caption) && n("a figure without its picture, or with a caption"), (r.type === "pinned" || r.type === "frame") && jt(r.blocks, t);
}
function Mt(e, t, n) {
	if (t.frame) return q(e.blocks, t);
	let r = (e) => {
		throw Error(`document-kit: a pinned block cannot hold ${e}: Word's frames take paragraphs only`);
	};
	jt(e.blocks, "a pinned block");
	let i = {
		type: "alignment",
		width: N(t.width),
		height: 20,
		rule: E.AUTO,
		anchor: {
			horizontal: C.MARGIN,
			vertical: C.MARGIN
		},
		alignment: {
			x: de.CENTER,
			y: Me.BOTTOM
		},
		wrap: w.AROUND
	}, a = [];
	n && a.push(W(1, !0));
	let o = {
		...t,
		frame: i
	};
	return a.push(...q(e.blocks, o)), (e.spaceBelow ?? 0) > 0 && a.push(W(e.spaceBelow, !1, i)), a.some((e) => e instanceof A) && r("a table"), a;
}
var Nt = {
	around: w.AROUND,
	notBeside: w.NOT_BESIDE,
	through: w.THROUGH,
	none: w.NONE
};
function Pt(e, t, n) {
	if (t.frame) return q(e.blocks, t);
	jt(e.blocks, "a frame");
	for (let t of [
		"x",
		"y",
		"width"
	]) if (!Number.isFinite(e[t])) throw Error(`document-kit: a frame's ${t} must be a number of points`);
	if (e.width <= 0) throw Error("document-kit: a frame's width must be more than 0");
	let r = e.relativeTo === "margin" ? C.MARGIN : C.PAGE, i = e.space === void 0 ? void 0 : N(Math.max(0, e.space)), a = {
		type: "absolute",
		position: {
			x: N(e.x),
			y: N(e.y)
		},
		anchor: {
			horizontal: r,
			vertical: r
		},
		width: N(e.width),
		...e.height !== void 0 && e.height > 0 ? {
			height: N(e.height),
			rule: e.heightRule === "exact" ? E.EXACT : E.ATLEAST
		} : {},
		wrap: Nt[e.wrap ?? "around"],
		...i === void 0 ? {} : { space: {
			horizontal: i,
			vertical: i
		} }
	}, o = [];
	if (n && o.push(W(1, !0)), o.push(...q(e.blocks, {
		...t,
		frame: a,
		width: e.width
	})), o.some((e) => e instanceof A)) throw Error("document-kit: a frame cannot hold a table: Word's frames take paragraphs only");
	return o;
}
function Ft(e, n, r) {
	let i = [], a = Math.min(6, Math.max(1, Math.round(e.levels ?? 3)));
	return e.title === void 0 ? r && i.push(W(1, !0)) : i.push(new k(U({
		style: tt,
		pageBreakBefore: r || void 0,
		frame: n.frame,
		children: B(e.title, n, {})
	}))), i.push(new Te(t(e.title) || "Contents", {
		hyperlink: !0,
		headingStyleRange: `1-${a}`
	})), i;
}
// src/docx/footnotes.ts
var It = class extends be {
	constructor(e, t) {
		super(`NOTEREF ${e} \\h \\f`), this.root.push(new j({
			style: "FootnoteReference",
			text: String(t)
		}));
	}
}, Lt = class {
	catalog;
	definitions = {};
	numbers = /* @__PURE__ */ new Map();
	constructor(e) {
		this.catalog = e;
	}
	get size() {
		return this.numbers.size;
	}
	reference(e) {
		if (typeof e != "string" || !/^[a-z][a-z0-9-]{0,32}$/.test(e)) throw Error(`document-kit: invalid footnote ID "${e}" (use 1–33 lowercase letters, digits or hyphens, starting with a letter)`);
		let t = `dkNote_${e.replace(/-/g, "_")}`, n = this.numbers.get(e);
		if (n !== void 0) return new It(t, n);
		let r = this.catalog && Object.hasOwn(this.catalog, e) ? this.catalog[e] : void 0;
		if (!Array.isArray(r) || !r.length || !r.every((e) => typeof e == "string" && e.trim())) throw Error(`document-kit: footnote "${e}" needs a definition with one or more nonempty paragraphs`);
		let i = this.size + 1;
		return this.numbers.set(e, i), this.definitions[i] = { children: r.map((e, t) => new k({
			style: "FootnoteText",
			text: t === 0 ? " " + e : e,
			spacing: { after: 45 }
		})) }, new ie({
			id: t,
			children: [new le(i)]
		});
	}
}, Rt = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", zt = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", Y = "word/embeddings/Workbook.xlsx", X = "word/media/workbook-icon.png";
function Bt(e) {
	let t = !1, n = "[Content_Types].xml", r = /* @__PURE__ */ new Set(), i = Le(e, { filter({ name: e, originalSize: i }) {
		let a = e.toLowerCase();
		if (r.has(a) || /(^|\/)\.\.?\/|\\|^\/|%/.test(e) || /(?:^|\/)(?:vba|activex|macrosheets|embeddings|customui)|\.bin$/i.test(e)) throw Error("document-kit: embedded workbook must be a macro-free .xlsx");
		return r.add(a), e === "xl/workbook.xml" && (t = !0), e === n && i <= 2e6;
	} }), a = i[n] && Fe(i[n]);
	if (!t || !a || /<!DOCTYPE|macroEnabled|macroSheet|vbaProject|activeX|oleObject/i.test(a)) throw Error("document-kit: embedded workbook must be a macro-free .xlsx");
	if (!(new Pe({
		ignoreAttributes: !1,
		removeNSPrefix: !0,
		isArray: (e) => e === "Override"
	}).parse(a).Types?.Override ?? []).some((e) => e["@_PartName"] === "/xl/workbook.xml" && e["@_ContentType"] === Rt + ".main+xml")) throw Error("document-kit: missing .xlsx workbook content type");
}
function Vt() {
	let e = /* @__PURE__ */ new Uint8Array(20736);
	for (let t = 0; t < 72; t++) for (let n = 0; n < 72; n++) {
		if (Math.max(0, 8 - n, n - 63) ** 2 + Math.max(0, 8 - t, t - 63) ** 2 > 64) continue;
		let r = n >= 12 && n < 60 && t >= 14 && t < 58, i = t < 26 || (t - 22) % 11 < 3 || (n - 12) % 15 < 3;
		e.set(r && i ? [
			255,
			255,
			255,
			255
		] : [
			7,
			104,
			81,
			255
		], 4 * (t * 72 + n));
	}
	return re(72, 72, "rgba", e);
}
function Ht(e) {
	let t = e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
	return `<w:p><w:pPr><w:spacing w:before="120" w:after="120"/></w:pPr><w:r><w:object w:dxaOrig="440" w:dyaOrig="440"><v:shapetype id="_x0000_t75" coordsize="21600,21600" o:spt="75" o:preferrelative="t" path="m0,0l21600,0,21600,21600,0,21600xe" filled="f" stroked="f"><v:path o:extrusionok="f" gradientshapeok="t" o:connecttype="rect"/><o:lock v:ext="edit" aspectratio="t"/></v:shapetype><v:shape id="_x0000_i1025" type="#_x0000_t75" style="width:22pt;height:22pt" o:ole="" alt="${t}"><v:imagedata r:id="rIdBookIcon" o:title="Workbook"/></v:shape><o:OLEObject Type="Embed" ProgID="Excel.Sheet.12" ShapeID="_x0000_i1025" DrawAspect="Icon" ObjectID="_1482910111" r:id="rIdSheet"/></w:object></w:r><w:r><w:rPr><w:position w:val="12"/></w:rPr><w:t xml:space="preserve">  ${t}</w:t></w:r></w:p>`;
}
function Ut(e, t, n, r) {
	let i = e.name ?? "Workbook.xlsx";
	if (!/^[^\\/\u0000-\u001f]{1,250}\.xlsx$/i.test(i)) throw Error("document-kit: expected an .xlsx file name");
	Bt(e.bytes);
	let a = t.get("word/document.xml"), o = t.get("word/_rels/document.xml.rels"), s = t.get("[Content_Types].xml"), c = a.lastIndexOf("<w:sectPr>");
	if (c < 0 || n[Y] || n[X]) throw Error("document-kit: cannot insert workbook in this document");
	t.set("word/document.xml", a.slice(0, c) + Ht(i) + a.slice(c)), t.set("word/_rels/document.xml.rels", o.replace("</Relationships>", `<Relationship Id="rIdSheet" Type="${zt}/package" Target="embeddings/Workbook.xlsx"/><Relationship Id="rIdBookIcon" Type="${zt}/image" Target="media/workbook-icon.png"/></Relationships>`)), t.set("[Content_Types].xml", s.replace("</Types>", `<Override PartName="/${Y}" ContentType="${Rt}"/><Override PartName="/${X}" ContentType="image/png"/></Types>`)), n[Y] = e.bytes, n[X] = Vt(), r.push(Y, X);
}
// src/docx/package.ts
var Wt = /\.(xml|rels)$/, Gt = () => new Date(1980, 0, 1, 0, 0, 0);
function Kt(e, t = {}) {
	let n = Le(e), r = Object.keys(n), i = /* @__PURE__ */ new Map();
	for (let e of r) Wt.test(e) && i.set(e, Fe(n[e]));
	for (let e of r.filter((e) => e.endsWith(".rels"))) {
		let t = i.get(e);
		if (t === void 0) continue;
		let n = e.replace(/_rels\/([^/]+)\.rels$/, "$1"), r = [...t.matchAll(/\bId="([^"]+)"/g)].map((e) => e[1]).filter((e) => !/^rId\d+$/.test(e));
		if (!r.length) continue;
		let a = new Map(r.map((e, t) => [e, `rIdL${t + 1}`])), o = (e) => e.replace(/="([^"]*)"/g, (e, t) => {
			let n = a.get(t);
			return n ? `="${n}"` : e;
		});
		i.set(e, o(t));
		let s = i.get(n);
		s !== void 0 && i.set(n, o(s));
	}
	let a = [...i.keys()].filter((e) => e.startsWith("word/") && e.endsWith(".xml"));
	a.sort((e, t) => e === "word/document.xml" ? -1 : t === "word/document.xml" ? 1 : e < t ? -1 : +(e > t));
	let o = 0;
	for (let e of a) {
		let t = i.get(e);
		t.includes("docPr") && i.set(e, t.replace(/(<wp:docPr\b[^>]*?\bid=")(\d+)(")/g, (e, t, n, r) => (o += 1, `${t}${o}${r}`)));
	}
	for (let e of a) {
		let t = i.get(e);
		if (t.includes("_Toc")) {
			let e = /* @__PURE__ */ new Map();
			t = t.replace(/_Toc(\d+)/g, (t) => (e.has(t) || e.set(t, `_Toc${e.size + 1}`), e.get(t)));
		}
		if (t.includes("w:bookmark")) {
			let e = /* @__PURE__ */ new Map();
			t = t.replace(/(<w:bookmark(?:Start|End)\b[^>]*?\bw:id=")(\d+)(")/g, (t, n, r, i) => (e.has(r) || e.set(r, e.size + 1), `${n}${e.get(r)}${i}`));
		}
		i.set(e, t);
	}
	let s = i.get("docProps/core.xml");
	if (s !== void 0 && t.created) {
		let e = qt(t.created), n = qt(t.modified ?? t.created);
		i.set("docProps/core.xml", s.replace(/(<dcterms:created\b[^>]*>)[^<]*(<\/dcterms:created>)/, `$1${e}$2`).replace(/(<dcterms:modified\b[^>]*>)[^<]*(<\/dcterms:modified>)/, `$1${n}$2`));
	}
	let c = i.get("word/fontTable.xml"), l = i.get("word/_rels/fontTable.xml.rels");
	if (c !== void 0 && l !== void 0 && c.includes("w:fontKey")) {
		let e = /* @__PURE__ */ new Map();
		for (let t of l.matchAll(/<Relationship\b[^>]*>/g)) {
			let n = /\bId="([^"]+)"/.exec(t[0])?.[1], r = /\bTarget="([^"]+)"/.exec(t[0])?.[1];
			n && r && e.set(n, r.startsWith("/") ? r.slice(1) : `word/${r}`);
		}
		let t = c;
		for (let r of c.matchAll(/<w:embed(?:Regular|Bold|Italic|BoldItalic)\b[^>]*\/>/g)) {
			let i = r[0], a = /\br:id="([^"]+)"/.exec(i)?.[1], o = /\bw:fontKey="\{?([0-9A-Fa-f-]{36})\}?"/.exec(i)?.[1], s = a ? e.get(a) : void 0;
			if (!o || !s || !n[s]) continue;
			let c = Jt(n[s], o), l = Yt(c, s);
			n[s] = Jt(c, l), t = t.replace(i, i.replace(/(\bw:fontKey=")[^"]*(")/, `$1{${l}}$2`));
		}
		i.set("word/fontTable.xml", t);
	}
	if (t.customProperties) {
		i.set("docProps/custom.xml", Zt(t.customProperties)), r.includes("docProps/custom.xml") || r.push("docProps/custom.xml");
		let e = i.get("_rels/.rels");
		e !== void 0 && !e.includes("docProps/custom.xml") && i.set("_rels/.rels", e.replace("</Relationships>", "<Relationship Id=\"rIdCustom\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties\" Target=\"docProps/custom.xml\"/></Relationships>"));
		let n = i.get("[Content_Types].xml");
		n !== void 0 && !n.includes("/docProps/custom.xml") && i.set("[Content_Types].xml", n.replace("</Types>", "<Override PartName=\"/docProps/custom.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.custom-properties+xml\"/></Types>"));
	}
	t.embeddedWorkbook && Ut(t.embeddedWorkbook, i, n, r);
	let u = ["[Content_Types].xml", ...r.filter((e) => e !== "[Content_Types].xml")], d = {}, f = Gt();
	for (let e of u) (e in n || i.has(e)) && (d[e] = [i.has(e) ? Ie(i.get(e)) : n[e], { mtime: f }]);
	return Re(d, { level: 6 });
}
function qt(e) {
	let t = Date.parse(e);
	if (Number.isNaN(t)) throw Error(`document-kit: "${e}" is not an ISO 8601 time`);
	return new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");
}
function Jt(e, t) {
	let n = t.replace(/[{}-]/g, "");
	if (!/^[0-9A-Fa-f]{32}$/.test(n)) throw Error(`document-kit: "${t}" is not a font key GUID`);
	let r = Array.from({ length: 16 }, (e, t) => parseInt(n.slice(t * 2, t * 2 + 2), 16)).reverse(), i = new Uint8Array(e);
	for (let e = 0; e < 32 && e < i.length; e += 1) i[e] = i[e] ^ r[e % 16];
	return i;
}
function Yt(e, t) {
	let n = [];
	for (let r of [
		2166136261,
		16777619,
		2654435769,
		2246822507
	]) {
		let i = r >>> 0;
		for (let e = 0; e < t.length; e += 1) i = Math.imul(i ^ t.charCodeAt(e), 16777619) >>> 0;
		for (let t = 0; t < e.length; t += 1) i = Math.imul(i ^ e[t], 16777619) >>> 0;
		n.push(i.toString(16).padStart(8, "0").toUpperCase());
	}
	let r = n.join("");
	return `${r.slice(0, 8)}-${r.slice(8, 12)}-${r.slice(12, 16)}-${r.slice(16, 20)}-${r.slice(20, 32)}`;
}
var Xt = (e) => e.replace(/[&<>"]/g, (e) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;"
})[e]);
function Zt(e) {
	return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n<Properties xmlns=\"http://schemas.openxmlformats.org/officeDocument/2006/custom-properties\" xmlns:vt=\"http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes\">" + Object.entries(e).map(([e, t], n) => {
		if (!e.trim() || e.length > 255) throw Error(`document-kit: a custom property's name must be 1 to 255 characters (${JSON.stringify(e)})`);
		let r;
		if (typeof t == "string") r = `<vt:lpwstr>${Xt(t)}</vt:lpwstr>`;
		else if (typeof t == "boolean") r = `<vt:bool>${t ? "true" : "false"}</vt:bool>`;
		else if (typeof t == "number") {
			if (!Number.isFinite(t)) throw Error(`document-kit: the custom property "${e}" is not a finite number`);
			r = Number.isInteger(t) && Math.abs(t) <= 2147483647 ? `<vt:i4>${t}</vt:i4>` : `<vt:r8>${t}</vt:r8>`;
		} else if (t instanceof Date) {
			if (Number.isNaN(t.getTime())) throw Error(`document-kit: the custom property "${e}" is not a valid time`);
			r = `<vt:filetime>${t.toISOString().replace(/\.\d{3}Z$/, "Z")}</vt:filetime>`;
		} else throw Error(`document-kit: the custom property "${e}" must be text, a number, a yes/no or a Date`);
		return `<property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="${n + 2}" name="${Xt(e)}">${r}</property>`;
	}).join("") + "</Properties>";
}
// src/docx/styles.ts
function Qt(e) {
	let t = (e) => e !== void 0 && !Be(e);
	return [...e.paragraph.values()].some((e) => t(e.text.size)) || [...e.character.values()].some((e) => t(e.text.size));
}
function Z(e, t = !1) {
	return U({
		font: e.font,
		...e.size === void 0 ? {} : Ve(e.size, t),
		color: e.color ? I(e.color) : void 0,
		bold: e.bold,
		italics: e.italic,
		allCaps: e.allCaps,
		smallCaps: e.smallCaps,
		characterSpacing: e.characterSpacing === void 0 ? void 0 : N(e.characterSpacing) || 2 ** -52,
		kern: e.kern === void 0 ? void 0 : Ue(e.kern)
	});
}
function Q(e, t = !1, n) {
	let r = U({
		before: e.before === void 0 ? void 0 : N(e.before),
		after: e.after === void 0 ? void 0 : N(e.after),
		...F(e.line, n)
	});
	return U({
		alignment: V(e.align),
		spacing: Object.keys(r).length ? r : void 0,
		keepNext: t || void 0,
		keepLines: t || void 0
	});
}
var $ = (e, t, n, r = {}) => ({
	id: e,
	name: t,
	basedOn: "Normal",
	next: r.next ?? "Normal",
	quickFormat: !0,
	run: Z(n, r.reset),
	paragraph: Q(n, r.keepNext, r.normalLine)
});
function $t(e, t = !1) {
	return {
		paragraphStyles: [...e.paragraph.values()].filter((e) => e.defined && e.definition).map((n) => {
			let r = n.definition, i = r.text ?? {}, a = r.borders ? U({
				top: L(r.borders.top),
				bottom: L(r.borders.bottom),
				left: L(r.borders.left),
				right: L(r.borders.right)
			}) : void 0, o = r.indent ? U({
				left: r.indent.left === void 0 ? void 0 : N(r.indent.left),
				right: r.indent.right === void 0 ? void 0 : N(r.indent.right),
				firstLine: r.indent.firstLine === void 0 ? void 0 : N(r.indent.firstLine),
				hanging: r.indent.hanging === void 0 ? void 0 : N(r.indent.hanging)
			}) : void 0;
			return U({
				id: n.id,
				name: n.name,
				basedOn: n.basedOn,
				next: n.next ?? n.id,
				quickFormat: !0,
				run: Z(i, t),
				paragraph: {
					...Q(i, i.keepWithNext ?? !1, n.basedOn ? e.paragraph.get(n.basedOn)?.text.line : void 0),
					...r.keepLinesTogether === void 0 ? {} : { keepLines: r.keepLinesTogether },
					...i.keepWithNext === !1 ? { keepNext: !1 } : {},
					...o ? { indent: o } : {},
					...a && Object.keys(a).length ? { border: a } : {},
					...r.shading ? { shading: {
						fill: I(r.shading),
						color: "auto",
						type: "clear"
					} } : {}
				}
			});
		}),
		characterStyles: [...e.character.values()].map((e) => U({
			id: e.id,
			name: e.name,
			basedOn: e.basedOn,
			quickFormat: !0,
			run: R(e.definition.text, t)
		}))
	};
}
function en(e, t) {
	let n = t ? Qt(t) : !1, r = t ? $t(t, n) : {
		paragraphStyles: [],
		characterStyles: []
	}, i = e.body.line ?? 1.15, a = (t) => {
		let r = e.headings[t - 1] ?? {};
		return {
			run: Z({
				...r,
				color: r.color ?? e.body.color
			}, n),
			paragraph: {
				...Q(r, r.keepWithNext ?? !0, i),
				outlineLevel: t - 1
			}
		};
	}, o = e.table;
	return {
		default: {
			document: {
				run: Z(e.body, n),
				paragraph: Q({
					after: e.body.after ?? 6,
					line: e.body.line ?? 1.15,
					...U({ before: e.body.before })
				})
			},
			title: {
				run: Z({
					...e.title,
					color: e.title.color ?? e.body.color
				}, n),
				paragraph: Q(e.title, !1, i)
			},
			footnoteText: { run: Z({
				...e.note,
				font: e.note.font ?? e.body.font,
				color: e.note.color ?? e.body.color
			}, n) },
			heading1: a(1),
			heading2: a(2),
			heading3: a(3),
			heading4: a(4),
			heading5: a(5),
			heading6: a(6)
		},
		paragraphStyles: [
			$("Subtitle", "Subtitle", e.subtitle, {
				normalLine: i,
				reset: n
			}),
			$("Caption", "caption", e.caption, {
				normalLine: i,
				reset: n
			}),
			$("KitNote", "Note", e.note, {
				normalLine: i,
				reset: n
			}),
			$("KitSmall", "Small", e.small, {
				normalLine: i,
				reset: n
			}),
			$("Header", "header", {
				after: 0,
				line: 1,
				...e.header
			}, {
				normalLine: i,
				reset: n
			}),
			$("Footer", "footer", {
				after: 0,
				line: 1,
				...e.footer
			}, {
				normalLine: i,
				reset: n
			}),
			$(H, "Table text", {
				size: o.size,
				before: 0,
				after: 0,
				line: o.line ?? 1
			}, {
				normalLine: i,
				reset: n
			}),
			$(tt, "Contents title", e.headings[0] ?? {}, {
				keepNext: !0,
				normalLine: i,
				reset: n
			}),
			...r.paragraphStyles
		],
		...r.characterStyles.length ? { characterStyles: r.characterStyles } : {}
	};
}
var tn = [
	"•",
	"◦",
	"▪"
], nn = [
	D.DECIMAL,
	D.LOWER_LETTER,
	D.LOWER_ROMAN
];
function rn(e, t) {
	return Array.from({ length: 9 }, (n, r) => {
		let i = {
			left: N(18 * (r + 1)),
			hanging: N(14)
		};
		return e ? {
			level: r,
			format: nn[r % nn.length] ?? D.DECIMAL,
			text: `%${r + 1}.`,
			alignment: x.LEFT,
			start: r === 0 ? t : 1,
			style: { paragraph: { indent: i } }
		} : {
			level: r,
			format: D.BULLET,
			text: tn[r % tn.length] ?? "•",
			alignment: x.LEFT,
			style: { paragraph: { indent: i } }
		};
	});
}
function an() {
	let e = /* @__PURE__ */ new Map(), t = 0;
	return {
		instance: () => t += 1,
		reference(t, n) {
			let r = Math.max(0, Math.floor(n)), i = t ? r === 1 ? "kit-ordered" : `kit-ordered-${r}` : "kit-bullet";
			return e.has(i) || e.set(i, {
				ordered: t,
				start: r
			}), i;
		},
		numbering: () => ({ config: [...e].map(([e, { ordered: t, start: n }]) => ({
			reference: e,
			levels: rn(t, n)
		})) })
	};
}
// src/docx/write.ts
var on = {
	top: ke.TOP,
	center: ke.CENTER,
	bottom: ke.BOTTOM
};
async function sn(e, t = {}) {
	let n = cn(e, t), r = await _e.pack(n, "uint8array"), i = e.metadata?.created, a = e.metadata?.modified, o = e.metadata?.custom;
	return Kt(r, {
		...t.embeddedWorkbook ? { embeddedWorkbook: t.embeddedWorkbook } : {},
		...i ? { created: i } : {},
		...a ? { modified: a } : {},
		...o && Object.keys(o).length ? { customProperties: o } : {}
	});
}
function cn(t, i) {
	if (!t.sections.length) throw Error("document-kit: a document needs at least one section");
	let a = e(n(t, i.registry)).document, o = g(a.theme), s = u(o, a.styles), c = Qt(s), l = p(a), d = an(), f = /* @__PURE__ */ new Set(), m = new Lt(a.footnotes), h = 0, _ = () => h += 1, v = a.sections.map((e) => {
		let t = r(e.page, o);
		return un(e, {
			theme: o,
			page: t,
			width: t.contentWidth,
			part: "body",
			captions: l,
			footnotes: m,
			bookmarks: f,
			sourceStyles: i.sourceStyles ?? {},
			nullCells: i.nullCells ?? "empty",
			lists: d,
			styles: s,
			scaledSizes: c,
			nextDrawing: _
		});
	}), y = a.metadata ?? {};
	return new oe({
		sections: v,
		styles: en(o, s),
		...o.page.background ? { background: { color: I(o.page.background) } } : {},
		...i.embedFonts?.length ? ln(i.embedFonts) : {},
		numbering: d.numbering(),
		...m.size && {
			footnotes: m.definitions,
			features: { updateFields: !0 }
		},
		...y.title ? { title: y.title } : {},
		...y.subject ? { subject: y.subject } : {},
		...y.description ? { description: y.description } : {},
		...y.keywords?.length ? { keywords: y.keywords.join(", ") } : {},
		creator: y.author ?? i.creator ?? "document-kit",
		lastModifiedBy: y.author ?? i.creator ?? "document-kit"
	});
}
function ln(e) {
	let t = l(e, "docx"), n = e.filter((e, n) => t[n].embedded), { families: r } = c(n), i = (e) => e ? e.bytes instanceof Uint8Array ? e.bytes : new Uint8Array(e.bytes) : void 0, a = [...r.values()].flatMap(({ family: e, faces: t }) => {
		let n = i(t.regular ?? t.bold);
		if (!n) return [];
		let r = i(t.bold), a = i(t.italic), o = i(t.boldItalic);
		return [{
			name: e,
			data: n,
			...r && t.regular ? { bold: r } : {},
			...a ? { italic: a } : {},
			...o ? { boldItalic: o } : {}
		}];
	});
	return a.length ? { fonts: a } : {};
}
function un(e, t) {
	let { page: n } = t, r = (e, n) => {
		let r = q(e, {
			...t,
			part: n
		}).filter((e) => !(e instanceof Te));
		return r.length ? r : [new k({
			style: n === "header" ? "Header" : "Footer",
			children: []
		})];
	}, i = {}, a = {};
	e.header && (i.default = new ue({ children: r(e.header, "header") })), e.footer && (a.default = new ce({ children: r(e.footer, "footer") })), e.firstPage && (i.first = new ue({ children: r(e.firstPage.header ?? [], "header") }), a.first = new ce({ children: r(e.firstPage.footer ?? [], "footer") }));
	let o = q(e.body, t);
	o.length && o[o.length - 1] instanceof k || o.push(new k({
		spacing: {
			before: 0,
			after: 0
		},
		children: []
	}));
	let s = e.pageNumbers;
	return {
		properties: {
			page: {
				size: {
					width: N(Math.min(n.width, n.height)),
					height: N(Math.max(n.width, n.height)),
					orientation: n.orientation === "landscape" ? ye.LANDSCAPE : ye.PORTRAIT
				},
				margin: {
					top: N(n.margins.top),
					right: N(n.margins.right),
					bottom: N(n.margins.bottom),
					left: N(n.margins.left),
					header: N(n.margins.header),
					footer: N(n.margins.footer)
				},
				...s ? { pageNumbers: {
					...s.start === void 0 ? {} : { start: s.start },
					...s.format ? { formatType: s.format } : {}
				} } : {}
			},
			...e.firstPage ? { titlePage: !0 } : {},
			...e.page?.verticalAlign ? { verticalAlign: on[e.page.verticalAlign] } : {}
		},
		...Object.keys(i).length ? { headers: i } : {},
		...Object.keys(a).length ? { footers: a } : {},
		children: o
	};
}
export { Zt as customXml, l as fontEmbeddingReport, Kt as normalizePackage, Jt as obfuscateFont, y as sheetValues, ee as spreadsheetTable, sn as writeDocx };
