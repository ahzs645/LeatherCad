import { an as e, un as t } from "./pptx-reader-DOCS0fnE.js";
import { a as n, c as r, d as i, f as a, g as o, h as s, l as c, m as l, n as u, p as d, s as f, u as p } from "./xlsx-reader-BtROTBOD.js";
// src/model/choices.ts
var m = (e, t) => Array.isArray(e.chosen) ? e.chosen.includes(t) : e.chosen === t;
function h(e, t) {
	let n = e.source ? { source: e.source } : {};
	return [{
		type: "checkbox",
		checked: m(e, t),
		...n
	}, {
		type: "text",
		text: ` ${t}`,
		...n
	}];
}
function g(e, t) {
	let n = e.answer === void 0 ? [] : [{
		type: "paragraph",
		content: e.answer === null ? [{ type: "blank" }] : e.answer,
		text: { bold: !0 },
		...e.source ? { source: e.source } : {}
	}], r = e.label === void 0 ? [] : [e.label];
	if (e.boxed) {
		let i = t.table, a = e.options.map((t) => ({
			type: "paragraph",
			content: h(e, t),
			spacing: { after: 0 }
		}));
		return [{
			type: "table",
			columnWidths: [3, 1],
			borders: { insideVertical: i.outerBorder },
			rows: [{
				cantSplit: !0,
				cells: [{ blocks: [...r.map((e) => ({
					type: "paragraph",
					content: e,
					spacing: { after: 2 }
				})), ...n] }, {
					blocks: a,
					verticalAlign: "center"
				}]
			}]
		}];
	}
	if ((e.layout ?? "inline") === "list") return [
		...r.map((e) => ({
			type: "paragraph",
			content: e,
			keepWithNext: !0,
			spacing: { after: 2 }
		})),
		...e.options.map((t, r) => ({
			type: "paragraph",
			content: h(e, t),
			indent: { left: 14 },
			spacing: { after: 0 },
			keepWithNext: r < e.options.length - 1 || n.length > 0
		})),
		...n
	];
	let i = [];
	return e.label !== void 0 && i.push(...Array.isArray(e.label) ? e.label : [e.label], "   "), e.options.forEach((t, n) => {
		n && i.push("   "), i.push(...h(e, t));
	}), [{
		type: "paragraph",
		content: i,
		keepWithNext: n.length > 0
	}, ...n];
}
// src/docx/sheetValues.ts
var _ = (e, t) => e * 16384 + t;
function v(e, t = "cached") {
	let n = e.sheets.map((e) => {
		let t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map();
		for (let i of e.grid.cells) t.set(_(i.row, i.column), i), i.sharedFormula !== void 0 && i.formula !== void 0 && !n.has(i.sharedFormula) && n.set(i.sharedFormula, {
			cell: i,
			formula: r(i.formula)
		});
		return {
			cells: t,
			ordered: [...e.grid.cells].sort((e, t) => e.row - t.row || e.column - t.column),
			shared: n
		};
	}), o = new Map(e.sheets.map((e, t) => [e.name.toLowerCase(), t])), s = /* @__PURE__ */ new Map(), l = (e) => (s.has(e) || s.set(e, r(e)), s.get(e)), u = n.map(() => /* @__PURE__ */ new Map()), f = n.map(() => /* @__PURE__ */ new Set()), m = [], h = 0, g = (t) => {
		switch (t.type) {
			case "s": {
				let n = Number(t.rawValue), r = Number.isInteger(n) ? e.sharedStrings[n] : void 0;
				return r === void 0 ? i : {
					t: "str",
					v: r
				};
			}
			case "inlineStr": return {
				t: "str",
				v: t.inlineText ?? ""
			};
			case "str":
			case "d": return t.rawValue === "" ? i : {
				t: "str",
				v: t.rawValue
			};
			case "b": return {
				t: "bool",
				v: t.rawValue === "1" || t.rawValue.toLowerCase() === "true"
			};
			case "e": return a(t.rawValue || "#N/A");
			default: {
				if (t.rawValue === "") return i;
				let e = Number(t.rawValue);
				return Number.isFinite(e) ? d(e) : {
					t: "str",
					v: t.rawValue
				};
			}
		}
	}, v = (e, t) => {
		if (t.sharedFormula !== void 0) {
			let r = n[e].shared.get(t.sharedFormula);
			if (r) return {
				formula: r.formula,
				dRow: t.row - r.cell.row,
				dCol: t.column - r.cell.column
			};
		}
		if (t.formula !== void 0) return {
			formula: l(t.formula),
			dRow: 0,
			dCol: 0
		};
	}, b = (e) => e.rawValue !== "" || e.type === "inlineStr", x = (e, r, o) => {
		let s = n[e];
		if (!s) return a("#REF!");
		let c = _(r, o), l = u[e].get(c);
		if (l) return l;
		let d = s.cells.get(c);
		if (!d) return i;
		let h = v(e, d), x;
		if (!h || t === "cached" && b(d)) x = g(d);
		else if (f[e].has(c)) return a("#REF!");
		else if (!h.formula) x = b(d) ? g(d) : a("#NAME?");
		else {
			f[e].add(c);
			try {
				x = y(p(h.formula.ast, m[e], {
					dRow: h.dRow,
					dCol: h.dCol,
					curRow: r,
					curCol: o
				}), m[e]);
			} finally {
				f[e].delete(c);
			}
		}
		return u[e].set(c, x), x;
	}, S = (e, t, r) => {
		for (let i of n[e]?.ordered ?? []) {
			if (i.row < t.r0 || i.row > t.r1 || i.column < t.c0 || i.column > t.c1) continue;
			let n = x(e, i.row, i.column);
			n.t !== "blank" && r(i.row, i.column, n);
		}
	}, C = (t) => (n) => {
		let r = n.toLowerCase(), i = e.definedNames.find((e) => e.name.toLowerCase() === r && e.localSheetId === t) ?? e.definedNames.find((e) => e.name.toLowerCase() === r && e.localSheetId === void 0);
		if (!i || h > 16) return;
		let a = l(i.value.replace(/^=/, ""));
		if (a) {
			h += 1;
			try {
				return p(a.ast, m[i.localSheetId ?? t] ?? m[t], c);
			} finally {
				--h;
			}
		}
	};
	return n.forEach((t, n) => {
		m.push({
			getCell: (e, t) => x(n, e, t),
			eachCell: (e, t) => S(n, e, t),
			nowSerial: void 0,
			date1904: e.date1904,
			sheetIndex: (e) => o.get(e.toLowerCase()),
			getCellOn: (e, t, n) => x(e, t, n),
			eachCellOn: S,
			resolveName: C(n)
		});
	}), {
		value: x,
		hasFormula: (e, t, r) => {
			let i = n[e]?.cells.get(_(t, r));
			return i !== void 0 && (i.formula !== void 0 || i.sharedFormula !== void 0);
		}
	};
}
function y(e, t) {
	if (e.t === "arr") return e.rows[0]?.[0] ?? i;
	if (e.t === "ref") {
		let { r0: n, c0: r } = e.rect, a = e.sheet === void 0 ? t.getCell(n, r) : t.getCellOn?.(e.sheet, n, r) ?? i;
		return a.t === "blank" ? d(0) : a;
	}
	return e;
}
// src/docx/spreadsheet.ts
var b = /* @__PURE__ */ new WeakMap();
function x(e) {
	let t = b.get(e);
	return t || (t = u(e), b.set(e, t)), t;
}
function S(e, t) {
	if (typeof t == "number") {
		if (!Number.isInteger(t) || t < 0 || t >= e.sheets.length) throw Error(`document-kit: the workbook has no sheet ${t} (it has ${e.sheets.length})`);
		return t;
	}
	if (typeof t == "string" && t !== "") {
		let n = e.sheets.findIndex((e) => e.name.toLowerCase() === t.toLowerCase());
		if (n < 0) throw Error(`document-kit: the workbook has no sheet "${t}" (it has ${e.sheets.map((e) => `"${e.name}"`).join(", ")})`);
		return n;
	}
	let n = e.sheets.findIndex((e) => !e.hidden && !e.grid.chartSheet);
	return n < 0 ? 0 : n;
}
function C(e) {
	let [t, n = t] = e.replace(/\$/g, "").replace(/^.*!/, "").trim().split(":");
	try {
		let e = o(t.trim()), r = o(n.trim());
		return {
			r0: Math.min(e.row, r.row),
			c0: Math.min(e.column, r.column),
			r1: Math.max(e.row, r.row),
			c1: Math.max(e.column, r.column)
		};
	} catch {
		throw Error(`document-kit: "${e}" is not a sheet range (A1:F60)`);
	}
}
var w = (e, t, n) => e.definedNames.find((e) => e.name.toLowerCase() === n.toLowerCase() && e.localSheetId === t)?.value;
function T(e, t, n, r) {
	let i = -1, a = -1;
	for (let o of e.grid.cells) {
		let e = t.cellXfs[o.styleIndex ?? 0];
		(e !== void 0 && (E(t, e) || D(t, e)) || n.value(r, o.row, o.column).t !== "blank") && (i = Math.max(i, o.row), a = Math.max(a, o.column));
	}
	for (let t of e.grid.merges) i = Math.max(i, t.endRow), a = Math.max(a, t.endColumn);
	return i < 0 ? void 0 : {
		r0: 0,
		c0: 0,
		r1: i,
		c1: a
	};
}
var E = (e, t) => {
	let n = e.fills[t.fillId];
	return n !== void 0 && n.patternType !== void 0 && n.patternType !== "none" && n.fgColorHex !== void 0;
}, D = (e, t) => {
	let n = e.borders[t.borderId];
	return n !== void 0 && [
		n.top,
		n.bottom,
		n.left,
		n.right
	].some((e) => O(e) !== void 0);
};
function O(e) {
	if (!e?.style || e.style === "none") return;
	let t = e.colorHex ?? "000000";
	switch (e.style) {
		case "hair": return {
			style: "single",
			width: .25,
			color: t
		};
		case "thin": return {
			style: "single",
			width: .5,
			color: t
		};
		case "medium": return {
			style: "single",
			width: 1,
			color: t
		};
		case "thick": return {
			style: "single",
			width: 1.5,
			color: t
		};
		case "double": return {
			style: "double",
			width: .5,
			color: t
		};
		case "dotted": return {
			style: "dotted",
			width: .5,
			color: t
		};
		case "mediumDashed":
		case "mediumDashDot":
		case "mediumDashDotDot":
		case "slantDashDot": return {
			style: "dashed",
			width: 1,
			color: t
		};
		default: return {
			style: "dashed",
			width: .5,
			color: t
		};
	}
}
var ee = {
	left: "left",
	center: "center",
	centerContinuous: "center",
	right: "right",
	justify: "justify",
	distributed: "justify",
	fill: "left"
}, te = {
	top: "top",
	center: "center",
	bottom: "bottom",
	justify: "top",
	distributed: "center"
}, k = (e) => Number.isFinite(e) ? Number(e.toPrecision(15)) : e;
function A(e) {
	switch (e.t) {
		case "num": return {
			type: "n",
			raw: String(k(e.v))
		};
		case "str": return {
			type: "str",
			raw: e.v
		};
		case "bool": return {
			type: "b",
			raw: e.v ? "1" : "0"
		};
		case "err": return {
			type: "e",
			raw: e.v
		};
		default: return {
			type: "n",
			raw: ""
		};
	}
}
function j(r, i) {
	if (!r.workbook) throw Error("document-kit: a spreadsheet block needs its workbook");
	let a = x(r.workbook.bytes), o = S(a, r.sheet), c = a.sheets[o], { grid: u } = c, d = a.styles, p = v(a, r.formulas ?? "cached"), m = w(a, o, "_xlnm.Print_Area"), h = m ? l(m) : void 0, g = r.range ? C(r.range) : h ? {
		r0: h.startRow,
		c0: h.startColumn,
		r1: h.endRow,
		c1: h.endColumn
	} : T(c, d, p, o);
	if (!g) return {
		type: "table",
		rows: [{ cells: [""] }],
		columnWidths: [1]
	};
	let _ = /* @__PURE__ */ new Set();
	for (let e of u.columns) if (e.hidden) for (let t = e.min - 1; t <= e.max - 1; t += 1) _.add(t);
	let y = new Map(u.rowHeights.map((e) => [e.row, e])), b = [];
	for (let e = g.c0; e <= g.c1; e += 1) _.has(e) || b.push(e);
	let D = [];
	for (let e = g.r0; e <= g.r1; e += 1) y.get(e)?.hidden || D.push(e);
	if (!b.length || !D.length) return {
		type: "table",
		rows: [{ cells: [""] }],
		columnWidths: [1]
	};
	let k = n(u, f(d)), j = b.map((e) => k(e)), P = j.reduce((e, t) => e + t, 0), F = u.pageSetup, I = u.fitToPage === !0 && (F?.fitToWidth ?? 1) >= 1 ? Math.min(1, i.width / P) : F?.scale !== void 0 && F.scale > 0 ? F.scale / 100 : 1, L = r.scale !== void 0 && r.scale > 0 ? r.scale / 100 : I, R = P * L, ne = Math.min(100, R / i.width * 100), z = /* @__PURE__ */ new Map(), B = /* @__PURE__ */ new Set(), V = (e, t) => e * 16384 + t;
	for (let e of u.merges) {
		let t = Math.max(e.startRow, g.r0), n = Math.max(e.startColumn, g.c0), r = Math.min(e.endRow, g.r1), i = Math.min(e.endColumn, g.c1);
		if (t > r || n > i) continue;
		let a = D.filter((e) => e >= t && e <= r), o = b.filter((e) => e >= n && e <= i);
		if (!a.length || !o.length) continue;
		let s = a[0], c = o[0];
		z.set(V(s, c), {
			rowSpan: a.length,
			colSpan: o.length,
			endRow: a[a.length - 1],
			endColumn: o[o.length - 1]
		});
		for (let e of a) for (let t of o) (e !== s || t !== c) && B.add(V(e, t));
	}
	let H = new Map(u.cells.map((e) => [V(e.row, e.column), e])), re = new Map((u.rowStyles ?? []).map((e) => [e.row, e.styleIndex])), ie = (e, t) => {
		let n = H.get(V(e, t))?.styleIndex;
		if (n !== void 0) return n;
		let r = re.get(e);
		return r === void 0 ? u.columnStyles?.find((e) => t >= e.min - 1 && t <= e.max - 1)?.styleIndex ?? 0 : r;
	}, U = (e, t) => d.cellXfs[ie(e, t)], W = r.gridLines ?? u.printOptions?.gridLines === !0 ? {
		style: "single",
		width: .25,
		color: "A6A6A6"
	} : void 0, G = d.fonts[0], ae = (n, r, i) => {
		let s = d.fonts[i?.fontId ?? 0] ?? G, c = {};
		s?.bold && (c.bold = !0), s?.italic && (c.italic = !0), s?.underline && (c.underline = !0), s?.strike && (c.strike = !0), c.color = s?.colorHex ?? "000000";
		let l = s?.sizePt ?? G?.sizePt ?? 11;
		c.size = Math.round(l * L * 2) / 2, s?.name && (c.font = s.name);
		let u = p.value(o, n, r);
		if (u.t === "blank") return {
			runs: [],
			style: c,
			numeric: !1,
			kind: "blank"
		};
		let f = H.get(V(n, r));
		if (f?.type === "s" && !p.hasFormula(o, n, r)) {
			let e = a.sharedStringRuns?.[Number(f.rawValue)];
			if (e?.length) return {
				runs: e.map((e) => N(e, L)),
				style: c,
				numeric: !1,
				kind: "str"
			};
		}
		let { type: m, raw: h } = A(u), g = i?.numFmtId ?? 0, _;
		if (m === "n") {
			_ = e(h, g, d.numFmts, a.date1904);
			let n = t(h, g, d.numFmts);
			n && (c.color = n);
		} else _ = m === "b" ? h === "1" ? "TRUE" : "FALSE" : h;
		return {
			runs: _ === "" ? [] : [_],
			style: c,
			numeric: m === "n",
			kind: u.t
		};
	}, K = (e, t) => {
		let n = U(e, t);
		return n ? d.borders[n.borderId] : void 0;
	}, q = (e, t) => {
		let n = U(e, t);
		return n && E(d, n) ? d.fills[n.fillId].fgColorHex : void 0;
	}, J = (e) => k(e) * L, Y = D.map((e) => {
		let t = b.map((t) => {
			if (B.has(V(e, t))) return;
			let n = U(e, t);
			return {
				c: t,
				xf: n,
				alignment: n?.applyAlignment === !1 ? void 0 : n?.alignment,
				merge: z.get(V(e, t)),
				...ae(e, t, n)
			};
		}), n = t.map((e) => +!!e), r = /* @__PURE__ */ new Set();
		t.forEach((i, a) => {
			if (!i || i.merge || i.numeric || !i.runs.length || i.alignment?.wrapText || r.has(a)) return;
			let o = i.alignment?.horizontal;
			if (o === "fill" || o === "justify" || o === "distributed") return;
			let s = M(i.runs, i.style) + 4, c = J(i.c);
			if (s <= c) return;
			let l = (n) => {
				let a = t[n];
				if (!a || a.merge || a.runs.length || r.has(n) || q(e, a.c) !== q(e, i.c)) return !1;
				let o = K(e, a.c);
				return !o || [o.left, o.right].every((e) => O(e) === void 0);
			}, u = o === "right" ? -1 : o === "center" || o === "centerContinuous" ? 0 : 1, d = a, f = a;
			for (; s > c;) {
				let e = u >= 0 && f + 1 < t.length && l(f + 1), n = u <= 0 && d - 1 >= 0 && l(d - 1);
				if (e && (!n || u > 0 || f - a <= a - d)) f += 1, c += J(t[f].c);
				else if (n) --d, c += J(t[d].c);
				else break;
			}
			if (d !== a || f !== a) {
				for (let e = d; e <= f; e += 1) e !== d && r.add(e);
				d !== a && (t[d] = {
					...i,
					c: t[d].c
				}, r.add(a)), n[d] = f - d + 1;
			}
		});
		let i = [];
		t.forEach((a, o) => {
			if (!a || r.has(o)) return;
			let { c: s, xf: c, alignment: l, merge: u, runs: d, style: f, numeric: p, kind: m } = a, h = {
				content: d.length ? d : "",
				text: f
			}, g = u?.colSpan ?? n[o];
			g > 1 && (h.colSpan = g), u && u.rowSpan > 1 && (h.rowSpan = u.rowSpan);
			let _ = (l?.horizontal ? ee[l.horizontal] : void 0) ?? (p ? "right" : m === "bool" || m === "err" ? "center" : void 0);
			_ && _ !== "left" && (h.align = _), h.verticalAlign = l?.vertical ? te[l.vertical] ?? "bottom" : "bottom", l?.indent && (h.padding = { left: 2 + l.indent * 9 * L });
			let v = q(e, s);
			v && (h.shading = v);
			let y = u?.endRow ?? e, b = u?.endColumn ?? t[o + g - 1]?.c ?? s, x = {}, S = O(K(e, s)?.top) ?? W, C = O(K(e, s)?.left) ?? W, w = O(K(y, s)?.bottom) ?? W, T = O(K(e, b)?.right) ?? W;
			S && (x.top = S), C && (x.left = C), w && (x.bottom = w), T && (x.right = T), Object.keys(x).length && (h.borders = x), i.push(h);
		});
		let a = {
			cells: i,
			cantSplit: !0
		}, o = y.get(e);
		return o?.customHeight && o.heightPt > 0 && (a.height = o.heightPt * L), a;
	}), X = w(a, o, "_xlnm.Print_Titles"), Z = X ? s(X) : void 0, oe = Z && Z.startRow <= g.r0 ? D.filter((e) => e <= Z.endRow).length : u.pane?.frozenRows ? D.filter((e) => e < u.pane.frozenRows).length : 0, se = Math.max(0, Math.min(Y.length - 1, Math.floor(r.headerRows ?? oe)));
	for (let e = 0; e < se; e += 1) Y[e] = {
		...Y[e],
		repeat: !0,
		keepWithNext: !0,
		cantSplit: !0
	};
	let Q = { style: "none" }, $ = {
		type: "table",
		rows: Y,
		columnWidths: j,
		width: ne,
		borders: {
			top: Q,
			bottom: Q,
			left: Q,
			right: Q,
			insideHorizontal: Q,
			insideVertical: Q
		},
		cellPadding: {
			top: 1,
			bottom: 1,
			left: 2,
			right: 2
		},
		line: 1
	};
	return r.align && ($.align = r.align), r.caption && ($.caption = r.caption), r.captionPosition && ($.captionPosition = r.captionPosition), r.note !== void 0 && ($.note = r.note), r.spaceAfter !== void 0 && ($.spaceAfter = r.spaceAfter), r.source !== void 0 && ($.source = r.source), $;
}
function M(e, t) {
	let n = 0;
	for (let r of e) {
		let e = typeof r == "string" ? r : r.type === "text" ? r.text : "", i = typeof r == "string" ? t : {
			...t,
			...r
		}, a = i.size ?? 11, o = 0;
		for (let t of e.split("\n")) o = Math.max(o, t.length);
		n += o * a * (i.bold ? .54 : .5);
	}
	return n;
}
function N(e, t) {
	let n = {
		type: "text",
		text: e.text
	};
	return e.bold && (n.bold = !0), e.italic && (n.italic = !0), e.underline && (n.underline = !0), e.strike && (n.strike = !0), e.colorHex && (n.color = e.colorHex), e.sizePt && (n.size = Math.round(e.sizePt * t * 2) / 2), e.fontName && (n.font = e.fontName), e.vertAlign === "superscript" && (n.superscript = !0), e.vertAlign === "subscript" && (n.subscript = !0), n;
}
export { v as n, g as r, j as t };
