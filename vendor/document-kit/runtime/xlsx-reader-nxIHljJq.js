import { At as e, Bt as t, Ct as n, Dt as r, I as i, Mt as a, Nt as o, Ot as s, Q as c, Qt as l, R as u, St as d, Ut as f, Vt as p, X as m, Xt as h, Yt as g, Z as _, Zt as v, an as y, at as b, bt as x, ct as S, d as C, dn as w, et as T, f as E, ft as ee, h as te, in as ne, it as D, jt as re, ln as ie, lt as ae, m as oe, mt as O, nt as se, o as k, on as ce, rn as A, rt as le, s as j, sn as ue, st as de, t as fe, tn as M, u as pe, un as me, ut as he, vt as N, yt as P } from "./pptx-reader-Bqky1fmx.js";
import { XMLParser as F } from "fast-xml-parser";
// src/ream/excel/cell-reference.ts
var ge = 65, _e = 90, I = 97, ve = 122;
function ye(e) {
	let t = 0, n = 0;
	for (; t < e.length;) {
		let r = e.charCodeAt(t);
		if (r >= ge && r <= _e) n = n * 26 + (r - ge + 1);
		else if (r >= I && r <= ve) n = n * 26 + (r - I + 1);
		else break;
		t++;
	}
	if (n === 0) throw Error(`Invalid cell reference: ${e}`);
	let r = e.substring(t), i = Number(r);
	if (!Number.isInteger(i) || i < 1) throw Error(`Invalid cell reference: ${e}`);
	return {
		column: n - 1,
		row: i - 1
	};
}
// src/ream/excel/defined-name-ref.ts
function be(e) {
	let t = e.lastIndexOf("!");
	return (t >= 0 ? e.substring(t + 1) : e).replace(/\$/g, "").trim();
}
function xe(e) {
	let t = be(e);
	if (t.length === 0) return;
	let n = t.indexOf(":");
	try {
		if (n < 0) {
			let e = ye(t);
			return {
				startColumn: e.column,
				startRow: e.row,
				endColumn: e.column,
				endRow: e.row
			};
		}
		let e = ye(t.substring(0, n)), r = ye(t.substring(n + 1));
		return {
			startColumn: Math.min(e.column, r.column),
			startRow: Math.min(e.row, r.row),
			endColumn: Math.max(e.column, r.column),
			endRow: Math.max(e.row, r.row)
		};
	} catch {
		return;
	}
}
function Se(e) {
	if (e) for (let t of e.split(",")) {
		let e = be(t), n = /^(\d+)(?::(\d+))?$/.exec(e);
		if (!n) continue;
		let r = Number(n[1]), i = n[2] === void 0 ? r : Number(n[2]);
		if (!(!Number.isInteger(r) || r < 1 || !Number.isInteger(i) || i < 1)) return {
			startRow: Math.min(r, i) - 1,
			endRow: Math.max(r, i) - 1
		};
	}
}
function Ce(e) {
	if (!e) return;
	let t;
	for (let n of e.split(",")) {
		let e = xe(n);
		e && (t = t ? {
			startColumn: Math.min(t.startColumn, e.startColumn),
			startRow: Math.min(t.startRow, e.startRow),
			endColumn: Math.max(t.endColumn, e.endColumn),
			endRow: Math.max(t.endRow, e.endRow)
		} : e);
	}
	return t;
}
// src/ream/excel/escaped-text.ts
var we = /_x([0-9A-Fa-f]{4})_/g;
function Te(e) {
	return e.includes("_x") ? e.replace(we, (e, t) => {
		let n = Number.parseInt(t, 16);
		return n >= 55296 && n <= 57343 ? e : String.fromCodePoint(n);
	}) : e;
}
// src/ream/excel/shared-strings-parser.ts
var Ee = new TextDecoder("utf-8"), De = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	textNodeName: "#text",
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1,
	removeNSPrefix: !0
}), Oe = 32767;
function ke(e) {
	return e.length > Oe ? e.slice(0, Oe) : e;
}
function Ae(e) {
	let t = p(Ee.decode(e)), n = De.parse(t).sst;
	if (!n || typeof n != "object") return {
		texts: [],
		runs: []
	};
	let r = n.si ?? n.sstItem, i = Array.isArray(r) ? r : r === void 0 ? [] : [r], a = [], o = [];
	for (let e of i) {
		let t = je(e);
		a.push(ke(t.text)), o.push(t.runs);
	}
	return {
		texts: a,
		runs: o
	};
}
function je(e) {
	if (typeof e == "string") return {
		text: e,
		runs: void 0
	};
	if (typeof e == "number") return {
		text: String(e),
		runs: void 0
	};
	if (!e || typeof e != "object") return {
		text: "",
		runs: void 0
	};
	let t = e, n = Le(t.t);
	if (n) return {
		text: n,
		runs: void 0
	};
	let r = t.r, i = Array.isArray(r) ? r : r && typeof r == "object" ? [r] : [];
	if (i.length === 0) return {
		text: "",
		runs: void 0
	};
	let a = [], o = !1;
	for (let e of i) {
		let t = e, n = Le(t?.t);
		if (n.length === 0) continue;
		let r = Me(n, t?.rPr);
		Object.keys(r).length > 1 && (o = !0), a.push(r);
	}
	return {
		text: a.map((e) => e.text).join(""),
		runs: o && a.length > 0 ? a : void 0
	};
}
function Me(e, t) {
	let n = t && typeof t == "object" ? t : void 0;
	if (!n) return { text: e };
	let r = { text: e };
	r.bold = Ne(n, "b"), r.italic = Ne(n, "i"), Ne(n, "u") && Pe(n.u, "val") !== "none" && (r.underline = !0), r.strike = Ne(n, "strike");
	let i = Ie(n.color);
	i && (r.colorHex = i);
	let a = Fe(n.sz, "val");
	a !== void 0 && (r.sizePt = a);
	let o = Pe(n.vertAlign, "val");
	(o === "superscript" || o === "subscript") && (r.vertAlign = o);
	let s = Pe(n.rFont, "val");
	return s && (r.fontName = s), r;
}
function Ne(e, t) {
	if (!(t in e)) return !1;
	let n = e[t], r = Pe(n, "val");
	return r !== "0" && r !== "false";
}
function Pe(e, t) {
	if (!e || typeof e != "object") return;
	let n = e[`@_${t}`];
	return typeof n == "string" ? n : void 0;
}
function Fe(e, t) {
	let n = Pe(e, t);
	if (n === void 0) return;
	let r = Number(n);
	return Number.isFinite(r) ? r : void 0;
}
function Ie(e) {
	let t = Pe(e, "rgb");
	if (!t) return;
	let n = t.length === 8 ? t.slice(2) : t;
	return /^[0-9A-Fa-f]{6}$/.test(n) ? n.toUpperCase() : void 0;
}
function Le(e) {
	if (typeof e == "string") return Te(e);
	if (typeof e == "number") return String(e);
	if (!e || typeof e != "object") return "";
	let t = e["#text"];
	return typeof t == "string" ? Te(t) : typeof t == "number" ? String(t) : "";
}
// src/ream/excel/workbook-parser.ts
var Re = new TextDecoder("utf-8"), ze = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	textNodeName: "#text",
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1,
	removeNSPrefix: !0
});
function Be(e) {
	let t = Re.decode(e), n = ze.parse(t).workbook;
	if (!n || typeof n != "object") return {
		sheets: [],
		date1904: !1,
		definedNames: []
	};
	let r = n, i = Ge(r), a = Ue(r), o = r.sheets, s = Ve(r);
	if (!o || typeof o != "object") return {
		sheets: [],
		date1904: i,
		definedNames: a,
		...s
	};
	let c = o.sheet, l = Array.isArray(c) ? c : c === void 0 ? [] : [c], u = [];
	for (let e of l) {
		if (!e || typeof e != "object") continue;
		let t = e, n = L(t, "name"), r = L(t, "sheetId"), i = L(t, "r:id") ?? L(t, "id");
		if (!n || !i) continue;
		let a = L(t, "state"), o = a === "hidden" || a === "veryHidden";
		u.push({
			name: n,
			sheetId: r ?? "",
			relationshipId: i,
			...o ? { hidden: o } : {},
			...a === "veryHidden" ? { veryHidden: !0 } : {}
		});
	}
	return {
		sheets: u,
		date1904: i,
		definedNames: a,
		...s
	};
}
function Ve(e) {
	let t = {}, n = He(e.calcPr);
	if (n) {
		let e = Number(L(n, "calcId")), r = L(n, "calcMode"), i = L(n, "fullCalcOnLoad"), a = {
			...i === "1" || i === "true" ? { fullCalcOnLoad: !0 } : {},
			...Number.isInteger(e) && e > 0 ? { calcId: e } : {},
			...r === "manual" || r === "autoNoTable" || r === "auto" ? { calcMode: r } : {}
		};
		Object.keys(a).length > 0 && (t.calcProperties = a);
	}
	let r = He(e.workbookProtection);
	if (r) {
		let e = (e) => {
			let t = L(r, e);
			return t === "1" || t === "true";
		}, n = Number(L(r, "workbookSpinCount")), i = {}, a = L(r, "workbookAlgorithmName"), o = L(r, "workbookHashValue"), s = L(r, "workbookSaltValue"), c = L(r, "workbookPassword");
		a && (i.algorithmName = a), o && (i.hashValue = o), s && (i.saltValue = s), Number.isFinite(n) && L(r, "workbookSpinCount") !== void 0 && (i.spinCount = n), c && (i.legacy = c), t.workbookProtection = {
			...e("lockStructure") ? { lockStructure: !0 } : {},
			...e("lockWindows") ? { lockWindows: !0 } : {},
			...Object.keys(i).length > 0 ? { password: i } : {}
		};
	}
	let i = He(e.bookViews)?.workbookView, a = He(Array.isArray(i) ? i[0] : i), o = a ? Number(L(a, "activeTab")) : NaN;
	return Number.isInteger(o) && o > 0 && (t.activeTab = o), t;
}
function He(e) {
	return e && typeof e == "object" && !Array.isArray(e) ? e : void 0;
}
function Ue(e) {
	let t = e.definedNames;
	if (!t || typeof t != "object") return [];
	let n = t.definedName, r = Array.isArray(n) ? n : n === void 0 ? [] : [n], i = [];
	for (let e of r) {
		if (!e || typeof e != "object") continue;
		let t = e, n = L(t, "name");
		if (!n) continue;
		let r = We(t["#text"]), a = L(t, "localSheetId"), o = a === void 0 ? void 0 : Number(a);
		i.push({
			name: n,
			value: r,
			...o !== void 0 && Number.isInteger(o) ? { localSheetId: o } : {}
		});
	}
	return i;
}
function We(e) {
	return typeof e == "string" ? e : typeof e == "number" ? String(e) : "";
}
function Ge(e) {
	let t = e.workbookPr;
	if (!t || typeof t != "object") return !1;
	let n = L(t, "date1904");
	return n === "1" || n === "true";
}
function L(e, t) {
	let n = e[`@_${t}`];
	return typeof n == "string" ? n : void 0;
}
// src/ream/excel/tint.ts
var R = 240, Ke = 255, qe = (e, t) => Math.floor(e / t);
function Je(e, t, n) {
	let r = Math.max(e, t, n), i = Math.min(e, t, n), a = r + i, o = qe(a * R + Ke, 510);
	if (r === i) return [
		160,
		o,
		0
	];
	let s = r - i, c = o <= R / 2 ? qe(s * R + qe(a, 2), a) : qe(s * R + qe(510 - a, 2), 510 - a), l = (e) => qe((r - e) * (R / 6) + qe(s, 2), s), u = e === r ? l(n) - l(t) : t === r ? R / 3 + l(e) - l(n) : 160 + l(t) - l(e);
	return u < 0 && (u += R), u > R && (u -= R), [
		u,
		o,
		c
	];
}
function Ye(e, t, n) {
	let r = (e) => qe(e * Ke + R / 2, R);
	if (n === 0) {
		let e = r(t);
		return [
			e,
			e,
			e
		];
	}
	let i = t <= R / 2 ? qe(t * (R + n) + R / 2, R) : t + n - qe(t * n + R / 2, R), a = 2 * t - i, o = (e) => {
		let t = e < 0 ? e + R : e > R ? e - R : e;
		return t < R / 6 ? a + qe((i - a) * t + R / 12, R / 6) : t < R / 2 ? i : t < 160 ? a + qe((i - a) * (160 - t) + R / 12, R / 6) : a;
	};
	return [
		r(o(e + R / 3)),
		r(o(e)),
		r(o(e - R / 3))
	];
}
function Xe(e, t) {
	if (!Number.isFinite(t)) return e;
	let n = Math.max(-1e3, Math.min(1e3, Math.round(t * 1e3)));
	if (n === 0) return e;
	let r = parseInt(e, 16), [i, a, o] = Je(r >> 16 & 255, r >> 8 & 255, r & 255);
	return Ye(i, n > 0 ? a + qe((R - a) * n, 1e3) : qe(a * (1e3 + n), 1e3), o).map((e) => e.toString(16).padStart(2, "0")).join("").toUpperCase();
}
// src/ream/excel/styles-parser.ts
var Ze = new TextDecoder("utf-8"), Qe = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	textNodeName: "#text",
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1,
	removeNSPrefix: !0
}), $e = {
	numFmts: /* @__PURE__ */ new Map(),
	fonts: [],
	fills: [],
	borders: [],
	cellXfs: []
};
function et(e, n) {
	let r = t(p(Ze.decode(e))), i = z(Qe.parse(r).styleSheet);
	if (!i) return $e;
	let a = {
		...n ? { theme: n } : {},
		indexed: Et(i)
	}, o = rt(i, a), s = nt(i);
	return {
		numFmts: ct(i),
		fonts: lt(i, a),
		fills: ut(i, a),
		borders: ot(i, a),
		cellXfs: ft(i),
		...dt(i),
		...o.length > 0 ? { dxfs: o } : {},
		...s.size > 0 ? { tableStyles: s } : {}
	};
}
var tt = /* @__PURE__ */ new Set([
	"wholeTable",
	"firstColumnStripe",
	"secondColumnStripe",
	"firstRowStripe",
	"secondRowStripe",
	"lastColumn",
	"firstColumn",
	"headerRow",
	"totalRow",
	"firstHeaderCell",
	"lastHeaderCell",
	"firstTotalCell",
	"lastTotalCell"
]);
function nt(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of pt(z(e.tableStyles)?.tableStyle)) {
		let e = z(n), r = e ? B(e, "name") : void 0;
		if (!e || r === void 0) continue;
		let i = [];
		for (let t of pt(e.tableStyleElement)) {
			let e = z(t), n = e ? B(e, "type") : void 0, r = e ? mt(e, "dxfId") : void 0;
			if (!e || n === void 0 || !tt.has(n) || r === void 0) continue;
			let a = mt(e, "size");
			i.push({
				type: n,
				dxfId: r,
				...a !== void 0 && a > 1 ? { size: a } : {}
			});
		}
		t.set(r, { elements: i });
	}
	return t;
}
function rt(e, t) {
	let n = z(e.dxfs);
	return n ? pt(n.dxf).map((e) => it(e, t)) : [];
}
function it(e, t) {
	{
		let n = z(e);
		if (!n) return {};
		let r = {}, i = z(n.font);
		if (i) {
			let e = {};
			_t(i, "b") && (e.bold = yt(i, "b")), _t(i, "i") && (e.italic = yt(i, "i")), _t(i, "strike") && (e.strike = yt(i, "strike"));
			let n = St(z(i.color), t);
			n && (e.colorHex = n), Object.keys(e).length > 0 && (r.font = e);
		}
		let a = z(z(n.fill)?.patternFill);
		if (a) {
			let e = {}, n = B(a, "patternType");
			n && (e.patternType = n);
			let i = St(z(a.fgColor), t), o = St(z(a.bgColor), t);
			i && (e.fgColorHex = i), o && (e.bgColorHex = o), Object.keys(e).length > 0 && (r.fill = e);
		}
		let o = z(n.numFmt), s = o ? B(o, "formatCode") : void 0;
		s !== void 0 && s.length > 0 && (r.numberFormat = s);
		let c = z(n.border);
		if (c) {
			let e = {};
			for (let n of [
				"top",
				"right",
				"bottom",
				"left",
				"vertical",
				"horizontal"
			]) {
				let r = st(z(c[n]), t);
				r && (e[n] = r);
			}
			Object.keys(e).length > 0 && (r.border = e);
		}
		return r;
	}
}
var at = /* @__PURE__ */ new Set([
	"none",
	"thin",
	"medium",
	"thick",
	"hair",
	"dashed",
	"dotted",
	"double",
	"mediumDashed",
	"dashDot",
	"mediumDashDot",
	"dashDotDot",
	"mediumDashDotDot",
	"slantDashDot"
]);
function ot(e, t) {
	let n = z(e.borders);
	if (!n) return [];
	let r = [];
	for (let e of pt(n.border)) {
		let n = z(e);
		if (!n) {
			r.push({});
			continue;
		}
		let i = {}, a = st(z(n.top), t), o = st(z(n.right), t), s = st(z(n.bottom), t), c = st(z(n.left), t);
		a && (i.top = a), o && (i.right = o), s && (i.bottom = s), c && (i.left = c);
		let l = st(z(n.diagonal), t);
		l && (i.diagonal = l, ht(n, "diagonalUp") && (i.diagonalUp = !0), ht(n, "diagonalDown") && (i.diagonalDown = !0)), r.push(i);
	}
	return r;
}
function st(e, t) {
	if (!e) return;
	let n = B(e, "style");
	if (!n || !at.has(n)) return;
	let r = St(z(e.color), t), i = { style: n };
	return r && (i.colorHex = r), i;
}
function ct(e) {
	let t = /* @__PURE__ */ new Map(), n = z(e.numFmts);
	if (!n) return t;
	for (let e of pt(n.numFmt)) {
		let n = z(e);
		if (!n) continue;
		let r = mt(n, "numFmtId"), i = B(n, "formatCode");
		r !== void 0 && i !== void 0 && t.set(r, i);
	}
	return t;
}
function lt(e, t) {
	let n = z(e.fonts);
	if (!n) return [];
	let r = [];
	for (let e of pt(n.font)) {
		let n = z(e);
		if (!n) {
			r.push({});
			continue;
		}
		let i = {}, a = gt(n, "sz");
		if (a !== void 0) {
			let e = Number(a);
			Number.isFinite(e) && (i.sizePt = e);
		}
		_t(n, "b") && (i.bold = yt(n, "b")), _t(n, "i") && (i.italic = yt(n, "i")), _t(n, "u") && (i.underline = vt(n));
		let o = gt(n, "u");
		i.underline && (o === "double" || o === "singleAccounting" || o === "doubleAccounting") && (i.underlineStyle = o);
		let s = gt(n, "vertAlign");
		(s === "superscript" || s === "subscript") && (i.vertAlign = s);
		let c = Number(gt(n, "family"));
		Number.isInteger(c) && c > 0 && (i.family = c), _t(n, "strike") && (i.strike = yt(n, "strike"));
		let l = z(n.color), u = St(l, t);
		u && (i.colorHex = u);
		let d = l ? Ct(l) : void 0;
		d !== void 0 && (i.colorRef = d);
		let f = gt(n, "name");
		f && (i.name = f);
		let p = gt(n, "scheme");
		(p === "minor" || p === "major") && (i.scheme = p), r.push(i);
	}
	return r;
}
function ut(e, t) {
	let n = z(e.fills);
	if (!n) return [];
	let r = [];
	for (let e of pt(n.fill)) {
		let n = z(e);
		if (!n) {
			r.push({});
			continue;
		}
		let i = {}, a = z(n.patternFill);
		if (a) {
			let e = B(a, "patternType");
			e && (i.patternType = e);
			let n = St(z(a.fgColor), t), r = St(z(a.bgColor), t);
			n && (i.fgColorHex = n), r && (i.bgColorHex = r);
		}
		if (!i.patternType) {
			let e = bt(z(n.gradientFill), t);
			e && (i.patternType = "solid", i.fgColorHex = e);
		}
		r.push(i);
	}
	return r;
}
function dt(e) {
	let t = ft(e, "cellStyleXfs"), n = [];
	for (let t of pt(z(e.cellStyles)?.cellStyle)) {
		let e = z(t);
		if (!e) continue;
		let r = B(e, "name"), i = mt(e, "xfId");
		if (r === void 0 || i === void 0) continue;
		let a = mt(e, "builtinId");
		n.push({
			name: r,
			xfId: i,
			...a === void 0 ? {} : { builtinId: a },
			...ht(e, "customBuiltin") ? { customBuiltin: !0 } : {},
			...ht(e, "hidden") ? { hidden: !0 } : {}
		});
	}
	let r = t.length === 1 && t[0].numFmtId === 0 && t[0].fontId === 0 && t[0].fillId === 0 && t[0].borderId === 0 && Object.keys(t[0]).length === 4, i = n.length === 0 || n.length === 1 && n[0].xfId === 0 && n[0].builtinId === 0 && Object.keys(n[0]).length === 3;
	return r && i ? {} : {
		...t.length > 0 ? { cellStyleXfs: t } : {},
		...n.length > 0 ? { cellStyles: n } : {}
	};
}
function ft(e, t = "cellXfs") {
	let n = z(e[t]);
	if (!n) return [];
	let r = [];
	for (let e of pt(n.xf)) {
		let n = z(e);
		if (!n) {
			r.push({
				numFmtId: 0,
				fontId: 0,
				fillId: 0,
				borderId: 0
			});
			continue;
		}
		let i = {
			numFmtId: mt(n, "numFmtId") ?? 0,
			fontId: mt(n, "fontId") ?? 0,
			fillId: mt(n, "fillId") ?? 0,
			borderId: mt(n, "borderId") ?? 0
		}, a = ht(n, "applyNumberFormat"), o = ht(n, "applyFont"), s = ht(n, "applyFill"), c = ht(n, "applyBorder"), l = ht(n, "applyAlignment");
		a !== void 0 && (i.applyNumberFormat = a), o !== void 0 && (i.applyFont = o), s !== void 0 && (i.applyFill = s), c !== void 0 && (i.applyBorder = c), l !== void 0 && (i.applyAlignment = l);
		let u = ht(n, "applyProtection");
		u !== void 0 && (i.applyProtection = u);
		let d = mt(n, "xfId");
		d !== void 0 && d !== 0 && t === "cellXfs" && (i.xfId = d), ht(n, "quotePrefix") && (i.quotePrefix = !0);
		let f = z(n.protection);
		if (f) {
			let e = ht(f, "locked"), t = ht(f, "hidden"), n = {};
			e !== void 0 && (n.locked = e), t !== void 0 && (n.hidden = t), Object.keys(n).length > 0 && (i.protection = n);
		}
		let p = z(n.alignment);
		if (p) {
			let e = {}, t = B(p, "horizontal"), n = B(p, "vertical"), r = ht(p, "wrapText");
			t && (e.horizontal = t), n && (e.vertical = n), r !== void 0 && (e.wrapText = r);
			let a = mt(p, "indent");
			a !== void 0 && a > 0 && (e.indent = a);
			let o = mt(p, "textRotation");
			o !== void 0 && o !== 0 && (e.textRotation = o), ht(p, "shrinkToFit") && (e.shrinkToFit = !0);
			let s = mt(p, "readingOrder");
			s === 1 ? e.readingOrder = "ltr" : s === 2 && (e.readingOrder = "rtl"), Object.keys(e).length > 0 && (i.alignment = e);
		}
		r.push(i);
	}
	return r;
}
function z(e) {
	if (e && typeof e == "object" && !Array.isArray(e)) return e;
}
function pt(e) {
	return e == null ? [] : Array.isArray(e) ? e : [e];
}
function B(e, t) {
	let n = e[`@_${t}`];
	return typeof n == "string" ? n : void 0;
}
function mt(e, t) {
	let n = B(e, t);
	if (n === void 0) return;
	let r = Number(n);
	return Number.isFinite(r) ? r : void 0;
}
function ht(e, t) {
	let n = B(e, t);
	if (n !== void 0) return n === "1" || n === "true";
}
function gt(e, t) {
	let n = z(e[t]);
	if (n) return B(n, "val");
}
function _t(e, t) {
	return t in e;
}
function vt(e) {
	let t = e.u;
	if (t === "" || typeof t != "object" || !t) return !0;
	let n = B(t, "val");
	return n === void 0 || n !== "none" && n !== "false" && n !== "0";
}
function yt(e, t) {
	let n = e[t];
	if (n === "" || typeof n != "object" || !n) return !0;
	let r = B(n, "val");
	return r === void 0 || r !== "false" && r !== "0";
}
function bt(e, t) {
	if (!e) return;
	let n = 0, r = 0, i = 0, a = 0;
	for (let o of pt(e.stop)) {
		let e = z(o), s = e ? St(z(e.color), t) : void 0;
		s && (n += parseInt(s.slice(0, 2), 16), r += parseInt(s.slice(2, 4), 16), i += parseInt(s.slice(4, 6), 16), a++);
	}
	if (a === 0) return;
	let o = (e) => Math.round(e / a).toString(16).padStart(2, "0").toUpperCase();
	return `${o(n)}${o(r)}${o(i)}`;
}
function xt(e, t) {
	return St(z(e), t);
}
function St(e, t) {
	if (!e) return;
	let n = wt(e, t);
	return n === void 0 ? void 0 : Xe(n, Number(B(e, "tint") ?? "0"));
}
function Ct(e) {
	let t = B(e, "theme"), n = Number(B(e, "tint") ?? "0") || 0;
	if (t !== void 0) return `theme:${t}:${n}`;
	let r = B(e, "rgb");
	if (r !== void 0) return `rgb:${r.toUpperCase()}:${n}`;
	let i = B(e, "indexed");
	return i === void 0 ? "auto" : `indexed:${i}:${n}`;
}
function wt(e, t) {
	let n = B(e, "rgb");
	if (n) {
		if (/^[0-9A-Fa-f]{8}$/.test(n)) return n.substring(2).toUpperCase();
		if (/^[0-9A-Fa-f]{6}$/.test(n)) return n.toUpperCase();
	}
	let r = B(e, "indexed");
	if (r !== void 0) {
		let e = Number(r);
		if (Number.isInteger(e) && e >= 0 && e < t.indexed.length) return t.indexed[e];
	}
	let i = B(e, "theme");
	if (i !== void 0 && t.theme) {
		let e = Dt[Number(i)];
		return e ? t.theme.get(e) : void 0;
	}
}
var Tt = 56;
function Et(e) {
	let t = z(e.colors), n = t ? z(t.indexedColors) : void 0;
	if (!n) return w;
	let r = [];
	for (let e of pt(n.rgbColor)) {
		let t = z(e), n = t ? B(t, "rgb") : void 0;
		if (n === void 0) break;
		let i = n.length === 8 ? n.slice(2) : n;
		if (!/^[0-9A-Fa-f]{6}$/.test(i)) break;
		r.push(i.toUpperCase());
	}
	return r.length < Tt ? w : [...r, ...w.slice(r.length)];
}
var Dt = [
	"lt1",
	"dk1",
	"lt2",
	"dk2",
	"accent1",
	"accent2",
	"accent3",
	"accent4",
	"accent5",
	"accent6",
	"hlink",
	"folHlink"
], Ot = new TextDecoder("utf-8"), kt = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	textNodeName: "#text",
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1,
	removeNSPrefix: !0
});
function At(e, t) {
	let n = p(Ot.decode(e)), r = kt.parse(n), i = r.worksheet ?? r.chartsheet, a = () => ({
		columns: [],
		merges: [],
		rowHeights: []
	});
	if (!i || typeof i != "object") return {
		cells: [],
		maxRow: -1,
		maxColumn: -1,
		...a()
	};
	let o = i, s = Bt(o), c = Vt(o), l = Ht(o), u = Ut(o), d = qt(o, "rowBreaks"), f = qt(o, "colBreaks"), m = Wt(o), h = Gt(o), g = Kt(o), _ = o.drawing, v = _ && typeof _ == "object" ? G(_, "id") : void 0, y = o.legacyDrawing, b = y && typeof y == "object" ? G(y, "id") : void 0, x = [...en(o, {
		...t ? { theme: t } : {},
		indexed: w
	}, Qt(o)), ...nn(o, {
		...t ? { theme: t } : {},
		indexed: w
	})], S = [...on(o), ...sn(o)], C = ln(o), T = cn(o), E = An(o), ee = Mn(o), te = kn(o), ne = Pn(o), D = Jt(o), re = Mt(o), ie = Nt(o, t), ae = It(o), oe = Lt(o), O = {
		...D,
		...s ? { pageMargins: s } : {},
		...c ? { pageSetup: c } : {},
		...l ? { fitToPage: l } : {},
		...u ? { printOptions: u } : {},
		...d.length > 0 ? { rowBreaks: d } : {},
		...f.length > 0 ? { colBreaks: f } : {},
		...m ? { pane: m } : {},
		...h === !1 ? { showGridLines: h } : {},
		...g ? { rightToLeft: g } : {},
		...v === void 0 ? {} : { drawingRelId: v },
		...r.worksheet === void 0 ? { chartSheet: !0 } : {},
		...b === void 0 ? {} : { legacyDrawingRelId: b },
		...x.length > 0 ? { conditionalFormats: x } : {},
		...S.length > 0 ? { dataValidations: S } : {},
		...C.length > 0 ? { hyperlinks: C } : {},
		...T ? { headerFooter: T } : {},
		...E.length > 0 ? { formControls: E } : {},
		...ee.length > 0 ? { oleObjects: ee } : {},
		...te.length > 0 ? { sparklines: te } : {},
		...ne.length > 0 ? { tablePartRelIds: ne } : {},
		...re ? { sheetView: re } : {},
		...ie ? { tabColorHex: ie } : {},
		...ae ? { protection: ae } : {},
		...oe.length > 0 ? { protectedRanges: oe } : {}
	}, se = o.sheetData;
	if (!se || typeof se != "object") return {
		cells: [],
		maxRow: -1,
		maxColumn: -1,
		columns: Xt(o),
		merges: Zt(o),
		rowHeights: [],
		...O
	};
	let k = se.row, ce = Array.isArray(k) ? k : k === void 0 ? [] : [k], A = [], le = [], j = [], ue = -1, de = -1, fe = -1;
	for (let e of ce) {
		if (!e || typeof e != "object") continue;
		let t = e, n = Rt(t);
		fe = n === void 0 ? fe + 1 : n;
		let r = zt(t, fe);
		r && le.push(r);
		let i = Number(G(t, "s"));
		H(t, "customFormat") && Number.isFinite(i) && i > 0 && j.push({
			row: fe,
			styleIndex: i
		});
		let a = t.c, o = Array.isArray(a) ? a : a === void 0 ? [] : [a], s = -1;
		for (let e of o) {
			let t = Fn(e, fe, s + 1);
			t && (s = t.column, A.push(t), t.row > ue && (ue = t.row), t.column > de && (de = t.column));
		}
	}
	let M = Yt(o);
	return {
		cells: A,
		maxRow: ue,
		maxColumn: de,
		columns: Xt(o),
		merges: Zt(o),
		rowHeights: le,
		...M.length > 0 ? { columnStyles: M } : {},
		...j.length > 0 ? { rowStyles: j } : {},
		...O
	};
}
function jt(e) {
	let t = W(e.sheetViews);
	if (!t) return;
	let n = t.sheetView;
	return W(Array.isArray(n) ? n[0] : n);
}
function Mt(e) {
	let t = jt(e);
	if (!t) return;
	let n = {}, r = V(t, "zoomScale");
	r !== void 0 && r >= 10 && r <= 400 && (n.zoomScale = r);
	let i = G(t, "view");
	(i === "pageBreakPreview" || i === "pageLayout" || i === "normal") && (n.view = i);
	let a = (e) => {
		let n = G(t, e);
		return n === "0" || n === "false";
	};
	a("showRowColHeaders") && (n.showRowColHeaders = !1), a("showZeros") && (n.showZeros = !1), H(t, "tabSelected") && (n.tabSelected = !0);
	let o = G(t, "topLeftCell");
	o && (n.topLeftCell = o);
	let s = t.selection, c = U(s), l = W(c[c.length - 1]);
	if (l) {
		let e = G(l, "activeCell"), t = G(l, "sqref");
		e && (n.activeCell = e), t && (n.selection = t);
	}
	return Object.keys(n).length > 0 ? n : void 0;
}
function Nt(e, t) {
	let n = W(W(e.sheetPr)?.tabColor);
	if (n) return xt(n, {
		...t ? { theme: t } : {},
		indexed: w
	});
}
function Pt(e) {
	let t = G(e, "algorithmName"), n = G(e, "hashValue"), r = G(e, "saltValue"), i = V(e, "spinCount"), a = G(e, "password"), o = {
		...t ? { algorithmName: t } : {},
		...n ? { hashValue: n } : {},
		...r ? { saltValue: r } : {},
		...i === void 0 ? {} : { spinCount: i },
		...a ? { legacy: a } : {}
	};
	return Object.keys(o).length > 0 ? o : void 0;
}
var Ft = [
	"sheet",
	"objects",
	"scenarios",
	"formatCells",
	"formatColumns",
	"formatRows",
	"insertColumns",
	"insertRows",
	"insertHyperlinks",
	"deleteColumns",
	"deleteRows",
	"selectLockedCells",
	"sort",
	"autoFilter",
	"pivotTables",
	"selectUnlockedCells"
];
function It(e) {
	let t = W(e.sheetProtection);
	if (!t) return;
	let n = {};
	for (let e of Ft) {
		let r = G(t, e);
		r !== void 0 && (n[e] = r === "1" || r === "true");
	}
	let r = Pt(t);
	return r && (n.password = r), Object.keys(n).length > 0 ? n : void 0;
}
function Lt(e) {
	let t = W(e.protectedRanges);
	if (!t) return [];
	let n = [];
	for (let e of U(t.protectedRange)) {
		let t = W(e);
		if (!t) continue;
		let r = G(t, "name"), i = G(t, "sqref");
		if (!r || !i) continue;
		let a = un(i);
		if (a.length === 0) continue;
		let o = Pt(t), s = G(t, "securityDescriptor");
		n.push({
			name: r,
			ranges: a,
			...o ? { password: o } : {},
			...s ? { securityDescriptor: s } : {}
		});
	}
	return n;
}
function Rt(e) {
	let t = G(e, "r");
	if (!t) return;
	let n = Number(t);
	return Number.isInteger(n) && n > 0 ? n - 1 : void 0;
}
function zt(e, t) {
	if (t === void 0) return;
	let n = H(e, "hidden"), r = G(e, "ht"), i = r === void 0 ? NaN : Number(r);
	if (!Number.isFinite(i) && !n) return;
	let a = G(e, "customHeight"), o = a === "1" || a === "true";
	return {
		row: t,
		heightPt: Number.isFinite(i) ? i : 0,
		customHeight: o,
		...n ? { hidden: n } : {}
	};
}
function Bt(e) {
	let t = e.pageMargins;
	if (!t || typeof t != "object") return;
	let n = t, r = V(n, "left"), i = V(n, "right"), a = V(n, "top"), o = V(n, "bottom");
	if (r === void 0 || i === void 0 || a === void 0 || o === void 0) return;
	let s = V(n, "header"), c = V(n, "footer");
	return {
		leftInches: r,
		rightInches: i,
		topInches: a,
		bottomInches: o,
		...s === void 0 ? {} : { headerInches: s },
		...c === void 0 ? {} : { footerInches: c }
	};
}
function Vt(e) {
	let t = e.pageSetup;
	if (!t || typeof t != "object") return;
	let n = t, r = V(n, "paperSize"), i = G(n, "orientation"), a = i === "portrait" || i === "landscape" || i === "default" ? i : void 0, o = V(n, "scale"), s = V(n, "fitToWidth"), c = V(n, "fitToHeight"), l = G(n, "id"), u = G(n, "cellComments"), d = u === "none" || u === "asDisplayed" || u === "atEnd" ? u : void 0;
	if (r !== void 0 || a !== void 0 || o !== void 0 || s !== void 0 || c !== void 0 || l !== void 0 || d !== void 0) return {
		...r === void 0 ? {} : { paperSize: Math.round(r) },
		...a === void 0 ? {} : { orientation: a },
		...o === void 0 ? {} : { scale: o },
		...s === void 0 ? {} : { fitToWidth: Math.round(s) },
		...c === void 0 ? {} : { fitToHeight: Math.round(c) },
		...l === void 0 ? {} : { printerSettingsRelId: l },
		...d === void 0 ? {} : { cellComments: d }
	};
}
function Ht(e) {
	let t = e.sheetPr;
	if (!t || typeof t != "object") return !1;
	let n = t.pageSetUpPr;
	if (!n || typeof n != "object") return !1;
	let r = G(n, "fitToPage");
	return r === "1" || r === "true";
}
function Ut(e) {
	let t = e.printOptions;
	if (!t || typeof t != "object") return;
	let n = t, r = (e) => {
		let t = G(n, e);
		if (t !== void 0) return t === "1" || t === "true";
	}, i = r("gridLines"), a = r("headings"), o = r("horizontalCentered"), s = r("verticalCentered");
	if (i !== void 0 || a !== void 0 || o !== void 0 || s !== void 0) return {
		...i === void 0 ? {} : { gridLines: i },
		...a === void 0 ? {} : { headings: a },
		...o === void 0 ? {} : { horizontalCentered: o },
		...s === void 0 ? {} : { verticalCentered: s }
	};
}
function Wt(e) {
	let t = e.sheetViews;
	if (!t || typeof t != "object") return;
	let n = t.sheetView, r = Array.isArray(n) ? n[0] : n;
	if (!r || typeof r != "object") return;
	let i = r.pane;
	if (!i || typeof i != "object") return;
	let a = i, o = G(a, "state");
	if (o !== "frozen" && o !== "frozenSplit") return;
	let s = (e) => {
		let t = G(a, e), n = t === void 0 ? NaN : Number(t);
		return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
	}, c = s("xSplit"), l = s("ySplit");
	if (c !== 0 || l !== 0) return {
		frozenRows: l,
		frozenCols: c
	};
}
function Gt(e) {
	let t = e.sheetViews;
	if (!t || typeof t != "object") return;
	let n = t.sheetView, r = Array.isArray(n) ? n[0] : n;
	if (!r || typeof r != "object") return;
	let i = G(r, "showGridLines");
	return i === "0" || i === "false" ? !1 : void 0;
}
function Kt(e) {
	let t = e.sheetViews;
	if (!t || typeof t != "object") return;
	let n = t.sheetView, r = Array.isArray(n) ? n[0] : n;
	if (!r || typeof r != "object") return;
	let i = G(r, "rightToLeft");
	return i === "1" || i === "true" || void 0;
}
function qt(e, t) {
	let n = e[t];
	if (!n || typeof n != "object") return [];
	let r = n.brk, i = Array.isArray(r) ? r : r === void 0 ? [] : [r], a = [];
	for (let e of i) {
		if (!e || typeof e != "object") continue;
		let t = V(e, "id");
		t !== void 0 && Number.isInteger(t) && t >= 0 && a.push(t);
	}
	return a;
}
function V(e, t) {
	let n = G(e, t);
	if (n === void 0) return;
	let r = Number(n);
	return Number.isFinite(r) ? r : void 0;
}
function Jt(e) {
	let t = e.sheetFormatPr;
	if (!t || typeof t != "object") return {};
	let n = t, r = V(n, "defaultRowHeight"), i = V(n, "defaultColWidth"), a = V(n, "baseColWidth");
	return {
		...H(n, "customHeight") ? { customDefaultRowHeight: !0 } : {},
		...r !== void 0 && r > 0 ? { defaultRowHeightPt: r } : {},
		...i !== void 0 && i > 0 ? { defaultColWidthChars: i } : {},
		...a !== void 0 && a > 0 ? { baseColWidthChars: a } : {}
	};
}
function Yt(e) {
	let t = e.cols;
	if (!t || typeof t != "object") return [];
	let n = t.col, r = Array.isArray(n) ? n : n === void 0 ? [] : [n], i = [];
	for (let e of r) {
		if (!e || typeof e != "object") continue;
		let t = e, n = Number(G(t, "min")), r = Number(G(t, "max")), a = Number(G(t, "style"));
		Number.isFinite(n) && Number.isFinite(r) && (!Number.isFinite(a) || a <= 0 || i.push({
			min: n,
			max: r,
			styleIndex: a
		}));
	}
	return i;
}
function Xt(e) {
	let t = e.cols;
	if (!t || typeof t != "object") return [];
	let n = t.col, r = Array.isArray(n) ? n : n === void 0 ? [] : [n], i = [];
	for (let e of r) {
		if (!e || typeof e != "object") continue;
		let t = e, n = Number(G(t, "min")), r = Number(G(t, "max")), a = Number(G(t, "width")), o = H(t, "hidden");
		Number.isFinite(n) && Number.isFinite(r) && Number.isFinite(a) ? i.push({
			min: n,
			max: r,
			widthChars: a,
			...o ? { hidden: o } : {}
		}) : o && Number.isFinite(n) && Number.isFinite(r) && i.push({
			min: n,
			max: r,
			widthChars: 0,
			hidden: o
		});
	}
	return i;
}
function Zt(e) {
	let t = e.mergeCells;
	if (!t || typeof t != "object") return [];
	let n = t.mergeCell, r = Array.isArray(n) ? n : n === void 0 ? [] : [n], i = [];
	for (let e of r) {
		if (!e || typeof e != "object") continue;
		let t = G(e, "ref");
		if (!t) continue;
		let n = t.indexOf(":");
		if (!(n < 0)) try {
			let e = ye(t.substring(0, n)), r = ye(t.substring(n + 1)), a = {
				startColumn: Math.min(e.column, r.column),
				startRow: Math.min(e.row, r.row),
				endColumn: Math.max(e.column, r.column),
				endRow: Math.max(e.row, r.row)
			};
			i.push(a);
		} catch {}
	}
	return i;
}
function Qt(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of U(W(e.extLst)?.ext)) {
		let e = W(W(n)?.conditionalFormattings);
		for (let n of U(e?.conditionalFormatting)) for (let e of U(W(n)?.cfRule)) {
			let n = W(e), r = W(n?.dataBar), i = n ? G(n, "id") : void 0;
			if (!r || i === void 0) continue;
			let a = G(r, "gradient"), o = V(r, "minLength"), s = V(r, "maxLength");
			t.set(i, {
				...a === "0" || a === "false" ? { gradient: !1 } : {},
				...o === void 0 ? {} : { minLength: o },
				...s === void 0 ? {} : { maxLength: s }
			});
		}
	}
	return t;
}
function $t(e) {
	for (let t of U(W(e.extLst)?.ext)) {
		let e = W(t)?.id;
		if (typeof e == "string") return e;
	}
}
function en(e, t, n) {
	let r = e.conditionalFormatting, i = Array.isArray(r) ? r : r === void 0 ? [] : [r], a = [];
	for (let e of i) {
		if (!e || typeof e != "object") continue;
		let r = e, i = G(r, "sqref");
		if (!i) continue;
		let o = un(i);
		if (o.length === 0) continue;
		let s = r.cfRule, c = Array.isArray(s) ? s : s === void 0 ? [] : [s], l = [];
		for (let e of c) {
			if (!e || typeof e != "object") continue;
			let r = fn(e, t, n);
			r && l.push(r);
		}
		l.length > 0 && a.push({
			ranges: o,
			rules: l
		});
	}
	return a;
}
var tn = /* @__PURE__ */ new Set([
	"containsText",
	"notContainsText",
	"beginsWith",
	"endsWith"
]);
function nn(e, t) {
	let n = [];
	for (let r of U(W(e.extLst)?.ext)) {
		let e = W(W(r)?.conditionalFormattings);
		if (e) for (let r of U(e.conditionalFormatting)) {
			let e = W(r);
			if (!e) continue;
			let i = typeof e.sqref == "string" ? e.sqref : void 0;
			if (!i) continue;
			let a = un(i);
			if (a.length === 0) continue;
			let o = [];
			for (let n of U(e.cfRule)) {
				let e = W(n);
				if (!e) continue;
				let r = fn(rn(e), t);
				if (!r) continue;
				let i = it(e.dxf, t);
				o.push("dxfId" in r && Object.keys(i).length > 0 ? {
					...r,
					dxf: i
				} : r);
			}
			o.length > 0 && n.push({
				ranges: a,
				rules: o
			});
		}
	}
	return n;
}
function rn(e) {
	let t = U(e.f).filter((e) => typeof e == "string" || typeof e == "number"), n = {
		...e,
		formula: t.length === 1 ? t[0] : t
	};
	return n["@_dxfId"] === void 0 && e.dxf !== void 0 && (n["@_dxfId"] = "0"), tn.has(String(n["@_type"])) && t.length > 0 && (n["@_type"] = "expression", n.formula = t[0]), n;
}
var an = /* @__PURE__ */ new Set([
	"none",
	"whole",
	"decimal",
	"list",
	"date",
	"time",
	"textLength",
	"custom"
]);
function on(e) {
	let t = W(e.dataValidations);
	if (!t) return [];
	let n = [];
	for (let e of U(t.dataValidation)) {
		let t = W(e);
		if (!t) continue;
		let r = G(t, "sqref");
		if (!r) continue;
		let i = un(r);
		if (i.length === 0) continue;
		let a = G(t, "type"), o = a && an.has(a) ? a : "none", s = G(t, "operator"), c = G(t, "errorStyle"), l = On(t.formula1), u = On(t.formula2), d = G(t, "promptTitle"), f = G(t, "prompt"), p = G(t, "errorTitle"), m = G(t, "error");
		n.push({
			type: o,
			ranges: i,
			...s === void 0 ? {} : { operator: s },
			...H(t, "allowBlank") ? { allowBlank: !0 } : {},
			...H(t, "showDropDown") ? { showDropDown: !0 } : {},
			...H(t, "showInputMessage") ? { showInputMessage: !0 } : {},
			...H(t, "showErrorMessage") ? { showErrorMessage: !0 } : {},
			...c === void 0 ? {} : { errorStyle: c },
			...l === void 0 ? {} : { formula1: l },
			...u === void 0 ? {} : { formula2: u },
			...d === void 0 ? {} : { promptTitle: d },
			...f === void 0 ? {} : { prompt: f },
			...p === void 0 ? {} : { errorTitle: p },
			...m === void 0 ? {} : { error: m }
		});
	}
	return n;
}
function sn(e) {
	let t = [];
	for (let n of U(W(e.extLst)?.ext)) {
		let e = W(W(n)?.dataValidations);
		if (e) for (let n of U(e.dataValidation)) {
			let e = W(n);
			if (!e) continue;
			let r = On(e.sqref);
			if (!r) continue;
			let i = un(r);
			if (i.length === 0) continue;
			let a = G(e, "type"), o = a && an.has(a) ? a : "none", s = G(e, "operator"), c = G(e, "errorStyle"), l = On(W(e.formula1)?.f), u = On(W(e.formula2)?.f), d = G(e, "promptTitle"), f = G(e, "prompt"), p = G(e, "errorTitle"), m = G(e, "error");
			t.push({
				type: o,
				ranges: i,
				...s === void 0 ? {} : { operator: s },
				...H(e, "allowBlank") ? { allowBlank: !0 } : {},
				...H(e, "showDropDown") ? { showDropDown: !0 } : {},
				...H(e, "showInputMessage") ? { showInputMessage: !0 } : {},
				...H(e, "showErrorMessage") ? { showErrorMessage: !0 } : {},
				...c === void 0 ? {} : { errorStyle: c },
				...l === void 0 ? {} : { formula1: l },
				...u === void 0 ? {} : { formula2: u },
				...d === void 0 ? {} : { promptTitle: d },
				...f === void 0 ? {} : { prompt: f },
				...p === void 0 ? {} : { errorTitle: p },
				...m === void 0 ? {} : { error: m },
				extended: !0
			});
		}
	}
	return t;
}
function H(e, t) {
	let n = G(e, t);
	return n === "1" || n === "true";
}
function cn(e) {
	let t = W(e.headerFooter);
	if (!t) return;
	let n = On(t.oddHeader), r = On(t.oddFooter), i = On(t.evenHeader), a = On(t.evenFooter), o = On(t.firstHeader), s = On(t.firstFooter), c = H(t, "differentOddEven"), l = H(t, "differentFirst"), u = (e) => {
		let n = G(t, e);
		return n === "0" || n === "false";
	};
	if (n || r || i || a || o || s) return {
		...n ? { oddHeader: n } : {},
		...r ? { oddFooter: r } : {},
		...i ? { evenHeader: i } : {},
		...a ? { evenFooter: a } : {},
		...o ? { firstHeader: o } : {},
		...s ? { firstFooter: s } : {},
		...c ? { differentOddEven: c } : {},
		...l ? { differentFirst: l } : {},
		...u("scaleWithDoc") ? { scaleWithDoc: !1 } : {},
		...u("alignWithMargins") ? { alignWithMargins: !1 } : {}
	};
}
function ln(e) {
	let t = W(e.hyperlinks);
	if (!t) return [];
	let n = [];
	for (let e of U(t.hyperlink)) {
		let t = W(e);
		if (!t) continue;
		let r = G(t, "ref");
		if (!r) continue;
		let i = G(t, "id"), a = G(t, "location");
		if (i === void 0 && a === void 0) continue;
		let o = G(t, "display"), s = G(t, "tooltip");
		n.push({
			ref: r,
			...i === void 0 ? {} : { relId: i },
			...a === void 0 ? {} : { location: a },
			...o === void 0 ? {} : { display: o },
			...s === void 0 ? {} : { tooltip: s }
		});
	}
	return n;
}
function un(e) {
	let t = [];
	for (let n of e.split(/\s+/)) {
		if (!n) continue;
		let e = Ce(n);
		e && t.push({
			startColumn: e.startColumn,
			startRow: e.startRow,
			endColumn: e.endColumn,
			endRow: e.endRow
		});
	}
	return t;
}
var dn = /* @__PURE__ */ new Set([
	"lessThan",
	"lessThanOrEqual",
	"equal",
	"notEqual",
	"greaterThanOrEqual",
	"greaterThan",
	"between",
	"notBetween"
]);
function fn(e, t, n) {
	let r = V(e, "priority") ?? 0, i = G(e, "type");
	switch (i) {
		case "cellIs": return Sn(e, r);
		case "colorScale": return wn(e, r, t);
		case "dataBar": {
			let i = xn(e, r, t), a = $t(e), o = a === void 0 ? void 0 : n?.get(a);
			return i && o ? {
				...i,
				...o
			} : i;
		}
		case "iconSet": return bn(e, r);
		case "top10": return gn(e, r);
		case "aboveAverage": return _n(e, r);
		case "duplicateValues":
		case "uniqueValues": return vn(i, e, r);
		case "containsText":
		case "notContainsText":
		case "beginsWith":
		case "endsWith": return yn(i, e, r);
		case "expression": return mn(e, r);
		case "timePeriod": return hn(e, r);
		default: return;
	}
}
var pn = /* @__PURE__ */ new Set([
	"today",
	"yesterday",
	"tomorrow",
	"last7Days",
	"thisWeek",
	"lastWeek",
	"nextWeek",
	"thisMonth",
	"lastMonth",
	"nextMonth"
]);
function mn(e, t) {
	let n = V(e, "dxfId");
	if (n === void 0) return;
	let r = On(e.formula);
	if (r !== void 0) return {
		type: "expression",
		priority: t,
		formula: r,
		dxfId: n
	};
}
function hn(e, t) {
	let n = V(e, "dxfId");
	if (n === void 0) return;
	let r = G(e, "timePeriod");
	if (r === void 0 || !pn.has(r)) return;
	let i = On(e.formula);
	return {
		type: "timePeriod",
		priority: t,
		timePeriod: r,
		dxfId: n,
		...i === void 0 ? {} : { formula: i }
	};
}
function gn(e, t) {
	let n = V(e, "dxfId");
	if (n !== void 0) return {
		type: "top10",
		priority: t,
		rank: V(e, "rank") ?? 10,
		percent: H(e, "percent"),
		bottom: H(e, "bottom"),
		dxfId: n
	};
}
function _n(e, t) {
	let n = V(e, "dxfId");
	if (n === void 0) return;
	let r = G(e, "aboveAverage"), i = r === void 0 || r === "1" || r === "true", a = V(e, "stdDev");
	return {
		type: "aboveAverage",
		priority: t,
		aboveAverage: i,
		equalAverage: H(e, "equalAverage"),
		...a === void 0 ? {} : { stdDev: a },
		dxfId: n
	};
}
function vn(e, t, n) {
	let r = V(t, "dxfId");
	if (r !== void 0) return {
		type: e,
		priority: n,
		dxfId: r
	};
}
function yn(e, t, n) {
	let r = V(t, "dxfId");
	if (r === void 0) return;
	let i = G(t, "text");
	if (i === void 0) return;
	let a = On(t.formula);
	return {
		type: e,
		priority: n,
		text: i,
		dxfId: r,
		...a === void 0 ? {} : { formula: a }
	};
}
function bn(e, t) {
	let n = e.iconSet;
	if (!n || typeof n != "object") return;
	let r = n, i = Tn(r.cfvo);
	if (i.length < 3) return;
	let a = G(r, "iconSet") ?? "3TrafficLights1", o = G(r, "reverse"), s = o === "1" || o === "true", c = G(r, "showValue"), l = c === "0" || c === "false" ? !1 : void 0;
	return {
		type: "iconSet",
		priority: t,
		iconSet: a,
		cfvos: i,
		...s ? { reverse: s } : {},
		...l === !1 ? { showValue: l } : {}
	};
}
function xn(e, t, n) {
	let r = e.dataBar;
	if (!r || typeof r != "object") return;
	let i = r, a = Tn(i.cfvo);
	if (a.length < 2) return;
	let o = xt(i.color, n);
	if (!o) return;
	let s = V(i, "minLength"), c = V(i, "maxLength"), l = G(i, "showValue"), u = l === "0" || l === "false" ? !1 : void 0;
	return {
		type: "dataBar",
		priority: t,
		cfvos: a,
		colorHex: o,
		...s === void 0 ? {} : { minLength: s },
		...c === void 0 ? {} : { maxLength: c },
		...u === !1 ? { showValue: u } : {}
	};
}
function Sn(e, t) {
	let n = G(e, "operator");
	if (!n || !dn.has(n)) return;
	let r = V(e, "dxfId");
	if (r === void 0) return;
	let i = e.formula, a = Array.isArray(i) ? i : i === void 0 ? [] : [i], o = [];
	for (let e of a) {
		let t = On(e);
		t !== void 0 && o.push(t);
	}
	if (o.length !== 0) return {
		type: "cellIs",
		priority: t,
		operator: n,
		formulas: o,
		dxfId: r
	};
}
var Cn = /* @__PURE__ */ new Set([
	"num",
	"percent",
	"max",
	"min",
	"percentile",
	"formula",
	"autoMin",
	"autoMax"
]);
function wn(e, t, n) {
	let r = e.colorScale;
	if (!r || typeof r != "object") return;
	let i = r, a = Tn(i.cfvo), o = En(i.color, n);
	if (!(a.length < 2 || a.length !== o.length)) return {
		type: "colorScale",
		priority: t,
		cfvos: a,
		colorsHex: o
	};
}
function Tn(e) {
	let t = Array.isArray(e) ? e : e === void 0 ? [] : [e], n = [];
	for (let e of t) {
		if (!e || typeof e != "object") continue;
		let t = e, r = G(t, "type");
		if (!r || !Cn.has(r)) return [];
		let i = G(t, "val");
		n.push(i === void 0 ? { type: r } : {
			type: r,
			val: i
		});
	}
	return n;
}
function En(e, t) {
	let n = Array.isArray(e) ? e : e === void 0 ? [] : [e], r = [];
	for (let e of n) {
		let n = xt(e, t);
		if (!n) return [];
		r.push(n);
	}
	return r;
}
function Dn(e) {
	if (!e || typeof e != "object") return;
	let t = G(e, "rgb");
	if (t) {
		if (/^[0-9A-Fa-f]{8}$/.test(t)) return t.substring(2).toUpperCase();
		if (/^[0-9A-Fa-f]{6}$/.test(t)) return t.toUpperCase();
	}
}
function On(e) {
	if (typeof e == "string") return e;
	if (typeof e == "number") return String(e);
	if (e && typeof e == "object") {
		let t = e["#text"];
		if (typeof t == "string") return t;
		if (typeof t == "number") return String(t);
	}
}
function U(e) {
	return Array.isArray(e) ? e : e == null ? [] : [e];
}
function kn(e) {
	let t = W(e.extLst);
	if (!t) return [];
	let n = [];
	for (let e of U(t.ext)) {
		let t = W(W(e)?.sparklineGroups);
		if (t) for (let e of U(t.sparklineGroup)) {
			let t = W(e);
			if (!t) continue;
			let r = G(t, "type"), i = r === "column" ? "column" : r === "stacked" ? "winLoss" : "line", a = Dn(t.colorSeries), o = W(t.sparklines);
			if (o) for (let e of U(o.sparkline)) {
				let t = W(e);
				if (!t) continue;
				let r = On(t.f), o = On(t.sqref);
				r && o && n.push({
					kind: i,
					dataRange: r,
					sqref: o,
					...a ? { colorHex: a } : {}
				});
			}
		}
	}
	return n;
}
function An(e) {
	let t = [], n = /* @__PURE__ */ new Set();
	jn(W(e.controls), t, n);
	for (let r of U(W(e.extLst)?.ext)) jn(W(W(r)?.controls), t, n);
	return t;
}
function jn(e, t, n) {
	if (!e) return;
	let r = U(e.control), i = U(W(e.AlternateContent)?.Choice).flatMap((e) => U(W(e)?.control));
	for (let e of [...r, ...i]) {
		let r = W(e);
		if (!r) continue;
		let i = G(r, "id");
		if (!i || n.has(i)) continue;
		n.add(i);
		let a = G(r, "name"), o = G(r, "shapeId"), s = W(r.controlPr), c = s ? G(s, "print") : void 0, l = c === "0" || c === "false" ? !1 : void 0;
		t.push({
			relId: i,
			...a ? { name: a } : {},
			...o ? { shapeId: o } : {},
			...l === !1 ? { print: l } : {}
		});
	}
}
function Mn(e) {
	let t = [], n = /* @__PURE__ */ new Set();
	Nn(W(e.oleObjects), t, n);
	for (let r of U(W(e.extLst)?.ext)) Nn(W(W(r)?.oleObjects), t, n);
	return t;
}
function Nn(e, t, n) {
	if (!e) return;
	let r = U(e.oleObject), i = U(e.AlternateContent).flatMap((e) => U(W(e)?.Choice)).flatMap((e) => U(W(e)?.oleObject));
	for (let e of [...r, ...i]) {
		let r = W(e);
		if (!r) continue;
		let i = G(r, "id");
		if (!i || n.has(i)) continue;
		n.add(i);
		let a = G(r, "progId");
		t.push({
			relId: i,
			...a ? { progId: a } : {}
		});
	}
}
function W(e) {
	return e && typeof e == "object" && !Array.isArray(e) ? e : void 0;
}
function Pn(e) {
	let t = W(e.tableParts);
	if (!t) return [];
	let n = [];
	for (let e of U(t.tablePart)) {
		let t = W(e), r = t ? G(t, "id") : void 0;
		r && n.push(r);
	}
	return n;
}
function Fn(e, t, n) {
	if (!e || typeof e != "object") return null;
	let r = e, i = G(r, "r"), a = {
		column: n,
		row: t
	}, o;
	if (i) try {
		o = ye(i);
	} catch {
		o = a;
	}
	else o = a;
	let s = Ln(G(r, "t") ?? "n"), c = G(r, "s"), l = c === void 0 ? void 0 : Number(c), u = r.v, d = Rn(u), f = s === "e" ? G(r, "vm") : void 0, p = f === void 0 ? void 0 : Number(f), m = {
		column: o.column,
		row: o.row,
		type: s,
		...p !== void 0 && Number.isInteger(p) && p > 0 ? { valueMetadataIndex: p } : {},
		...In(r.f, G(r, "cm"))
	};
	if (s === "inlineStr") {
		let e = r.is, t = Bn(e), n = t === "" ? d : t;
		return {
			...m,
			rawValue: "",
			inlineText: n,
			...Number.isFinite(l) ? { styleIndex: l } : {}
		};
	}
	return {
		...m,
		rawValue: d,
		...Number.isFinite(l) ? { styleIndex: l } : {}
	};
}
function In(e, t) {
	if (e == null) return {};
	let n = Rn(e).trim(), r = typeof e == "object" ? e : void 0, i = r ? G(r, "t") : void 0, a = r && i === "shared" ? Number(G(r, "si")) : NaN, o = r ? G(r, "ref") : void 0, s = i === "array" || i === "dataTable" ? i : void 0, c;
	if (i === "dataTable" && r) {
		let e = G(r, "r1"), t = G(r, "r2");
		c = {
			...e === void 0 ? {} : { r1: e },
			...t === void 0 ? {} : { r2: t },
			...H(r, "dt2D") ? { dt2D: !0 } : {},
			...H(r, "dtr") ? { dtr: !0 } : {},
			...H(r, "del1") ? { del1: !0 } : {},
			...H(r, "del2") ? { del2: !0 } : {}
		};
	}
	return {
		...n === "" ? {} : { formula: n.replace(/^=/, "") },
		...Number.isInteger(a) && a >= 0 ? { sharedFormula: a } : {},
		...s ? { formulaType: s } : {},
		...o !== void 0 && (s !== void 0 || i === "shared") ? { formulaRef: o } : {},
		...s === "array" && t !== void 0 && t !== "0" ? { dynamicArray: !0 } : {},
		...c ? { dataTable: c } : {}
	};
}
function Ln(e) {
	return e === "n" || e === "s" || e === "str" || e === "b" || e === "d" || e === "e" || e === "inlineStr" ? e : "n";
}
function G(e, t) {
	let n = e[`@_${t}`];
	return typeof n == "string" ? n : void 0;
}
function Rn(e) {
	if (typeof e == "string") return Te(e);
	if (typeof e == "number") return String(e);
	if (!e || typeof e != "object") return "";
	let t = e["#text"];
	return typeof t == "string" ? Te(t) : typeof t == "number" ? String(t) : "";
}
var zn = 32767;
function Bn(e) {
	if (!e || typeof e != "object") return "";
	let t = e, n = t.t, r = Rn(n);
	if (r) return r.length > zn ? r.slice(0, zn) : r;
	let i = t.r, a = (Array.isArray(i) ? i : i === void 0 ? [] : [i]).map((e) => Rn(e?.t)).join("");
	return a.length > zn ? a.slice(0, zn) : a;
}
function Vn(e) {
	let t = e, n = "";
	do
		n = String.fromCharCode(65 + t % 26) + n, t = Math.floor(t / 26) - 1;
	while (t >= 0);
	return n;
}
function Hn(e, t, n, r, i = {}) {
	let { lettersPt: a, colTwips: o = 460, fontPt: s, lineWidthPt: c = .5 } = i, l = {
		style: "single",
		width: c,
		colorHex: "808080"
	}, u = {
		top: l,
		bottom: l,
		left: l,
		right: l
	}, d = (e) => ({
		properties: {
			borders: u,
			verticalAlign: "center"
		},
		content: [{
			kind: "paragraph",
			paragraph: {
				properties: { alignment: "center" },
				runs: [{
					text: e,
					properties: s === void 0 ? {} : { fontSizePt: M(s) }
				}]
			}
		}]
	}), f = [d("")];
	for (let e = 0; e < t.length; e++) f.push(d(Vn(n[e] ?? e)));
	let p = [{
		properties: {
			isHeader: !0,
			...a === void 0 ? {} : {
				height: M(a),
				heightRule: "exact"
			}
		},
		cells: f
	}];
	return e.forEach((e, t) => {
		p.push({
			properties: e.properties,
			cells: [d(String(r[t] ?? t + 1)), ...e.cells]
		});
	}), {
		rows: p,
		widths: [o, ...t]
	};
}
function Un(e, t, n) {
	let r = e.length;
	if (r === 0) return [];
	let i = [], a = 0, o = 0;
	for (let s = 0; s < r; s++) {
		let r = e[s] ?? 0, c = s > a && n.has(s), l = s > a && o + r > t;
		(c || l) && (i.push({
			start: a,
			end: s - 1
		}), a = s, o = 0), o += r;
	}
	return i.push({
		start: a,
		end: r - 1
	}), i;
}
function Wn(e, t, n, r, i = -1, a = 0, o, s) {
	return n.flatMap((n, c) => {
		let l = t.slice(0, n.start).reduce((e, t) => e + t, 0), u = t.slice(n.start, n.end + 1), d = u.map((e) => A(e)), f = s ? s.sheetLeftPt + A(l) : 0, p = f + d.reduce((e, t) => e + t, 0), m = (e) => s ? { overlay: {
			sheetLeftPt: M(f),
			widthPt: M(p - f),
			leftPt: M(e),
			drawings: []
		} } : {}, h = (e) => {
			let t = e.properties.sheetTopPt;
			if (t === void 0 || !s) return !1;
			let n = t + (e.properties.height ?? 0);
			return s.drawings.some((e) => e.xPt < p && e.xPt + e.widthPt > f && e.yPt < n && e.yPt + e.heightPt > t);
		}, g = [...o?.rowNumbers ?? []], _ = e.map((e, t) => {
			let r = Kn(e.cells, n);
			return {
				properties: c > 0 && t === 0 ? {
					...e.properties,
					pageBreakBefore: !0
				} : e.properties,
				cells: r
			};
		});
		if (c > 0 && !(l < a) && !_.some(Gn)) return [];
		for (; _.length > 1 && !Gn(_[_.length - 1]) && !h(_[_.length - 1]);) _.pop(), g.pop();
		return (i > 0 && i < _.length ? [{
			rows: _.slice(0, i),
			numbers: g.slice(0, i)
		}, {
			rows: _.slice(i),
			numbers: g.slice(i)
		}] : [{
			rows: _,
			numbers: g
		}]).map((e) => {
			let t = o ? Hn(e.rows, u, o.columns.slice(n.start, n.end + 1), e.numbers, o.band) : void 0;
			return {
				kind: "table",
				table: {
					properties: r,
					...m(t ? A(o?.band?.colTwips ?? 460) : 0),
					grid: t ? t.widths.map((e) => A(e)) : d,
					rows: t ? Yn(t.rows) : e.rows
				}
			};
		});
	});
}
function Gn(e) {
	return e.cells.some((e) => {
		if (e.content.length > 0) return !0;
		let t = e.properties;
		return t.shading !== void 0 || t.borders !== void 0 || t.dataBar !== void 0 || t.icon !== void 0 || t.sparkline !== void 0 || t.dropdown === !0;
	});
}
function Kn(e, t) {
	let n = [], r = 0;
	for (let i of e) {
		let e = i.properties.colSpan ?? 1, a = r, o = r + e - 1;
		if (r += e, o < t.start || a > t.end) continue;
		let s = Math.min(o, t.end) - Math.max(a, t.start) + 1;
		a >= t.start ? n.push(s === e ? i : qn(i, s)) : n.push(Jn(s));
	}
	return n;
}
function qn(e, t) {
	let n = { ...e.properties };
	return t > 1 ? n.colSpan = t : delete n.colSpan, {
		...e,
		properties: n
	};
}
function Jn(e) {
	return {
		properties: e > 1 ? { colSpan: e } : {},
		content: []
	};
}
function Yn(e) {
	let t = e[1];
	if (!t?.properties.pageBreakBefore) return e;
	let [n, ...r] = e;
	if (!n) return e;
	let { pageBreakBefore: i, ...a } = t.properties;
	return [
		{
			...n,
			properties: {
				...n.properties,
				pageBreakBefore: !0
			}
		},
		{
			...t,
			properties: a
		},
		...r.slice(1)
	];
}
// src/ream/excel/formula/lexer.ts
var Xn = 8192, Zn = /* @__PURE__ */ new Set([
	"#NULL!",
	"#DIV/0!",
	"#VALUE!",
	"#REF!",
	"#NAME?",
	"#NUM!",
	"#N/A"
]), Qn = class extends Error {};
function $n(e) {
	return e >= "0" && e <= "9";
}
function er(e) {
	return e >= "A" && e <= "Z" || e >= "a" && e <= "z" || e === "_" || e === "$";
}
function tr(e) {
	return er(e) || $n(e) || e === ".";
}
function nr(e, t) {
	let n = 0;
	for (let r = t; r < e.length; r++) {
		let t = e[r];
		if (t === "'") r++;
		else if (t === "[") n++;
		else if (t === "]" && --n === 0) return r + 1;
	}
	throw new Qn("unclosed [");
}
function rr(e) {
	if (e.length > Xn) throw new Qn("formula too long");
	let t = [], n = 0, r = e.length;
	for (; n < r;) {
		let i = e[n];
		if (i === " " || i === "	" || i === "\n" || i === "\r") n++;
		else if (i === "'") {
			let i = "";
			for (n++; n < r;) {
				if (e[n] === "'") {
					if (e[n + 1] === "'") {
						i += "'", n += 2;
						continue;
					}
					n++;
					break;
				}
				i += e[n], n++;
			}
			t.push({
				kind: "sheetq",
				text: i
			});
		} else if (i === "\"") {
			let i = "";
			for (n++; n < r;) {
				if (e[n] === "\"") {
					if (e[n + 1] === "\"") {
						i += "\"", n += 2;
						continue;
					}
					n++;
					break;
				}
				i += e[n], n++;
			}
			t.push({
				kind: "str",
				text: i
			});
		} else if (i === "#") {
			let i = n + 1;
			for (; i < r && /[A-Za-z0-9/!?]/.test(e[i]);) i++;
			let a = e.slice(n, i).toUpperCase();
			if (!Zn.has(a)) throw new Qn(`bad error literal ${a}`);
			t.push({
				kind: "err",
				text: a
			}), n = i;
		} else if ($n(i) || i === "." && n + 1 < r && $n(e[n + 1])) {
			let i = n;
			for (; i < r && $n(e[i]);) i++;
			if (e[i] === ".") for (i++; i < r && $n(e[i]);) i++;
			if (e[i] === "e" || e[i] === "E") {
				let t = i + 1;
				if ((e[t] === "+" || e[t] === "-") && t++, t < r && $n(e[t])) {
					for (t++; t < r && $n(e[t]);) t++;
					i = t;
				}
			}
			t.push({
				kind: "num",
				text: e.slice(n, i)
			}), n = i;
		} else if (er(i)) {
			let i = n + 1;
			for (; i < r && tr(e[i]);) i++;
			if (e[i] === "[") {
				let r = nr(e, i);
				t.push({
					kind: "sref",
					text: e.slice(n, r)
				}), n = r;
				continue;
			}
			t.push({
				kind: "word",
				text: e.slice(n, i)
			}), n = i;
		} else if (i === "[") {
			let r = nr(e, n);
			t.push({
				kind: "sref",
				text: e.slice(n, r)
			}), n = r;
		} else if (i === "<" && e[n + 1] === "=") t.push({
			kind: "op",
			text: "<="
		}), n += 2;
		else if (i === ">" && e[n + 1] === "=") t.push({
			kind: "op",
			text: ">="
		}), n += 2;
		else if (i === "<" && e[n + 1] === ">") t.push({
			kind: "op",
			text: "<>"
		}), n += 2;
		else if ("+-*/^&=<>%:(),!{};".includes(i)) t.push({
			kind: "op",
			text: i
		}), n++;
		else throw new Qn(`unexpected character ${JSON.stringify(i)}`);
	}
	return t.push({
		kind: "eof",
		text: ""
	}), t;
}
// src/ream/excel/formula/parser.ts
var ir = class extends Error {}, ar = {
	"=": 1,
	"<>": 1,
	"<": 1,
	">": 1,
	"<=": 1,
	">=": 1,
	"&": 2,
	"+": 3,
	"-": 3,
	"*": 4,
	"/": 4,
	"^": 5
}, or = /* @__PURE__ */ new Set(["^"]), sr = 64, cr = 255, lr = /^(\$?)([A-Za-z]{1,3})(\$?)([0-9]{1,7})$/, ur = 16383, dr = 1048575;
function fr(e) {
	let t = new pr(rr(e)), n = t.parseExpr(0);
	return t.expectEof(), n;
}
var pr = class {
	toks;
	pos = 0;
	depth = 0;
	constructor(e) {
		this.toks = e;
	}
	peek() {
		return this.toks[this.pos];
	}
	next() {
		return this.toks[this.pos++];
	}
	expectEof() {
		if (this.peek().kind !== "eof") throw new ir(`trailing tokens at ${this.pos}`);
	}
	parseExpr(e) {
		if (++this.depth > sr) throw new ir("expression too deep");
		let t = this.parseUnary();
		for (;;) {
			let n = this.peek();
			if (n.kind !== "op" || !(n.text in ar)) break;
			let r = n.text, i = ar[r];
			if (i < e) break;
			this.next();
			let a = this.parseExpr(or.has(r) ? i : i + 1);
			t = {
				k: "bin",
				op: r,
				a: t,
				b: a
			};
		}
		return this.depth--, t;
	}
	parseUnary() {
		let e = this.peek();
		return e.kind === "op" && (e.text === "-" || e.text === "+") ? (this.next(), {
			k: "unary",
			op: e.text,
			x: this.parseUnary()
		}) : this.parsePostfix();
	}
	parsePostfix() {
		let e = this.parsePrimary();
		for (; this.peek().kind === "op" && this.peek().text === "%";) this.next(), e = {
			k: "pct",
			x: e
		};
		return e;
	}
	parsePrimary() {
		let e = this.next();
		switch (e.kind) {
			case "num": {
				let t = Number(e.text);
				if (!Number.isFinite(t)) throw new ir(`bad number ${e.text}`);
				return {
					k: "num",
					v: t
				};
			}
			case "str": return {
				k: "str",
				v: e.text
			};
			case "err": return {
				k: "err",
				v: e.text
			};
			case "word": return this.peek().kind === "op" && this.peek().text === "!" ? (this.next(), this.parseSheetCell(e.text)) : this.parseWord(e.text);
			case "sheetq": return this.expect("!"), this.parseSheetCell(e.text);
			case "sref": return {
				k: "sref",
				ref: _r(e.text)
			};
			case "op":
				if (e.text === "(") {
					let e = this.parseExpr(0);
					return this.expect(")"), e;
				}
				if (e.text === "{") return this.parseArray();
				throw new ir(`unexpected operator ${e.text}`);
			case "eof": throw new ir("unexpected end of formula");
		}
	}
	parseWord(e) {
		if (this.peek().kind === "op" && this.peek().text === "(") {
			this.next();
			let t = this.parseArgs();
			return this.expect(")"), {
				k: "call",
				name: e.toUpperCase(),
				args: t
			};
		}
		let t = e.toUpperCase();
		if (t === "TRUE") return {
			k: "bool",
			v: !0
		};
		if (t === "FALSE") return {
			k: "bool",
			v: !1
		};
		let n = mr(e);
		if (n) {
			if (this.peek().kind === "op" && this.peek().text === ":") {
				let e = this.pos;
				this.next();
				let t = this.peek();
				if (t.kind === "word") {
					let e = mr(t.text);
					if (e) return this.next(), {
						k: "range",
						a: n,
						b: e
					};
				}
				this.pos = e;
			}
			return {
				k: "cell",
				ref: n
			};
		}
		return {
			k: "name",
			name: t
		};
	}
	parseSheetCell(e) {
		let t = this.next();
		if (t.kind !== "word") throw new ir("expected a cell after !");
		let n = mr(t.text);
		if (!n) throw new ir("expected a cell reference after !");
		if (this.peek().kind === "op" && this.peek().text === ":") {
			this.next();
			let t = this.next();
			if (t.kind !== "word") throw new ir("expected a cell after :");
			let r = mr(t.text);
			if (!r) throw new ir("bad range end after !");
			return {
				k: "range",
				a: n,
				b: r,
				sheet: e
			};
		}
		return {
			k: "cell",
			ref: n,
			sheet: e
		};
	}
	parseArray() {
		let e = [], t = [], n = 0;
		for (;;) {
			if (t.push(this.parseExpr(0)), ++n > cr) throw new ir("array constant too large");
			let r = this.peek();
			if (r.kind === "op" && r.text === ",") this.next();
			else if (r.kind === "op" && r.text === ";") this.next(), e.push(t), t = [];
			else break;
		}
		return e.push(t), this.expect("}"), {
			k: "array",
			rows: e
		};
	}
	parseArgs() {
		let e = [];
		if (this.peek().kind === "op" && this.peek().text === ")") return e;
		for (;;) {
			if (e.push(this.parseExpr(0)), e.length > cr) throw new ir("too many arguments");
			let t = this.peek();
			if (t.kind === "op" && t.text === ",") this.next();
			else break;
		}
		return e;
	}
	expect(e) {
		let t = this.next();
		if (t.kind !== "op" || t.text !== e) throw new ir(`expected ${e}`);
	}
};
function mr(e) {
	let t = lr.exec(e);
	if (!t) return;
	let n = t[1] === "$", r = hr(t[2]), i = t[3] === "$", a = Number(t[4]) - 1;
	if (!(r > ur || a < 0 || a > dr)) return {
		col: {
			index: r,
			abs: n
		},
		row: {
			index: a,
			abs: i
		}
	};
}
function hr(e) {
	let t = 0, n = e.toUpperCase();
	for (let e = 0; e < n.length; e++) t = t * 26 + (n.charCodeAt(e) - 64);
	return t - 1;
}
var gr = /* @__PURE__ */ new Map([
	["#all", "#All"],
	["#data", "#Data"],
	["#headers", "#Headers"],
	["#totals", "#Totals"],
	["#this row", "#This Row"]
]);
function _r(e) {
	let t = e.indexOf("["), n = e.slice(0, t), r = e.slice(t + 1, -1).trim(), i = [], a;
	r.startsWith("@") && (i.push("#This Row"), r = r.slice(1).trim()), r.length > 0 && !r.startsWith("[") && (r = `[${r}]`);
	for (let e of vr(r)) {
		let t = yr(e);
		if (t) {
			a = [br(t[0]), br(t[1])];
			continue;
		}
		let n = e.slice(1, -1), r = gr.get(n.trim().toLowerCase());
		if (r) i.push(r);
		else {
			let e = br(n);
			a = [e, e];
		}
	}
	return {
		table: n,
		areas: i,
		...a ? { columns: a } : {}
	};
}
function vr(e) {
	let t = [], n = 0, r = 0;
	for (let i = 0; i < e.length; i++) {
		let a = e[i];
		a === "'" ? i++ : a === "[" ? n++ : a === "]" ? n-- : a === "," && n === 0 && (t.push(e.slice(r, i).trim()), r = i + 1);
	}
	let i = e.slice(r).trim();
	i.length > 0 && t.push(i);
	for (let e of t) if (!e.startsWith("[") || !e.endsWith("]")) throw new ir(`bad structured reference part ${e}`);
	return t;
}
function yr(e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		if (r === "'") n++;
		else if (r === "[") t++;
		else if (r === "]") t--;
		else if (r === ":" && t === 0) {
			let t = e.slice(0, n).trim(), r = e.slice(n + 1).trim();
			return [t.slice(1, -1), r.slice(1, -1)];
		}
	}
}
function br(e) {
	return e.trim().replace(/'(.)/g, "$1");
}
// src/ream/excel/formula/dates.ts
function xr(e, t) {
	let n = ue(Math.floor(e), t);
	return {
		year: n.getUTCFullYear(),
		month: n.getUTCMonth() + 1,
		day: n.getUTCDate(),
		dow: n.getUTCDay()
	};
}
function Sr(e, t) {
	return ce(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate(), t);
}
function Cr(e, t, n, r) {
	return ce(e, t - 1, n, r);
}
function wr(e, t, n, r) {
	let i = Math.floor(t), a = Math.floor(n);
	switch (e) {
		case "today": return i === a;
		case "yesterday": return i === a - 1;
		case "tomorrow": return i === a + 1;
		case "last7Days": return a - i >= 0 && a - i <= 6;
		case "thisWeek":
		case "lastWeek":
		case "nextWeek": {
			let t = a - xr(a, r).dow + (e === "lastWeek" ? -7 : e === "nextWeek" ? 7 : 0);
			return i >= t && i <= t + 6;
		}
		case "thisMonth":
		case "lastMonth":
		case "nextMonth": {
			let t = xr(a, r), n = e === "lastMonth" ? -1 : +(e === "nextMonth"), o = t.year * 12 + (t.month - 1) + n, s = Math.floor(o / 12), c = o % 12 + 1, l = xr(i, r);
			return l.year === s && l.month === c;
		}
	}
}
// src/ream/excel/formula/value.ts
var Tr = { t: "blank" }, Er = {
	t: "bool",
	v: !0
}, Dr = {
	t: "bool",
	v: !1
};
function K(e) {
	return Number.isFinite(e) ? {
		t: "num",
		v: e
	} : {
		t: "err",
		v: "#NUM!"
	};
}
function q(e) {
	return {
		t: "str",
		v: e
	};
}
function J(e) {
	return e ? Er : Dr;
}
function Y(e) {
	return {
		t: "err",
		v: e
	};
}
function Or(e) {
	return e.t === "err";
}
function X(e, t) {
	if (e.t === "arr") return e.rows[0]?.[0] ?? Tr;
	if (e.t !== "ref") return e;
	let { r0: n, c0: r, r1: i, c1: a } = e.rect;
	return n === i && r === a ? jr(e.sheet, t, n, r) : Y("#VALUE!");
}
function kr(e, t) {
	for (let n of e) for (let e of n) t(e);
}
function Ar(e, t, n) {
	e.sheet === void 0 ? t.eachCell(e.rect, n) : t.eachCellOn?.(e.sheet, e.rect, n);
}
function jr(e, t, n, r) {
	return e === void 0 ? t.getCell(n, r) : t.getCellOn?.(e, n, r) ?? Tr;
}
function Mr(e, t) {
	let n = X(e, t);
	switch (n.t) {
		case "num": return n.v;
		case "bool": return +!!n.v;
		case "blank": return 0;
		case "err": return n.v;
		case "str": {
			let e = n.v.trim();
			if (e === "") return "#VALUE!";
			let t = Number(e);
			return Number.isFinite(t) ? t : "#VALUE!";
		}
	}
}
function Nr(e, t) {
	let n = X(e, t);
	switch (n.t) {
		case "str": return n.v;
		case "num": return Fr(n.v);
		case "bool": return n.v ? "TRUE" : "FALSE";
		case "blank": return "";
		case "err": return n.v;
	}
}
function Pr(e, t) {
	let n = X(e, t);
	switch (n.t) {
		case "bool": return n.v;
		case "num": return n.v !== 0;
		case "blank": return !1;
		case "err": return n.v;
		case "str": {
			let e = n.v.trim().toUpperCase();
			if (e === "TRUE") return !0;
			if (e === "FALSE") return !1;
			let t = Number(n.v.trim());
			return n.v.trim() !== "" && Number.isFinite(t) ? t !== 0 : "#VALUE!";
		}
	}
}
function Fr(e) {
	return String(e);
}
// src/ream/excel/formula/functions.ts
function Ir(e, t, n, r, i) {
	switch (e) {
		case "TRUE": return J(!0);
		case "FALSE": return J(!1);
		case "NOT": {
			if (t.length !== 1) return Y("#VALUE!");
			let e = Pr(n(t[0]), r);
			return typeof e == "string" ? Y(e) : J(!e);
		}
		case "AND":
		case "OR": return Ur(e, t, n, r);
		case "IF": {
			if (t.length < 2 || t.length > 3) return Y("#VALUE!");
			let e = Pr(n(t[0]), r);
			return typeof e == "string" ? Y(e) : e ? n(t[1]) : t.length === 3 ? n(t[2]) : J(!1);
		}
		case "IFERROR": {
			if (t.length !== 2) return Y("#VALUE!");
			let e = n(t[0]);
			return Or(X(e, r)) ? n(t[1]) : e;
		}
		case "ISBLANK": return Lr(t, n, r, (e) => e.t === "blank");
		case "ISNUMBER": return Lr(t, n, r, (e) => e.t === "num");
		case "ISTEXT": return Lr(t, n, r, (e) => e.t === "str");
		case "ISLOGICAL": return Lr(t, n, r, (e) => e.t === "bool");
		case "ISERROR": return Lr(t, n, r, (e) => e.t === "err");
		case "ISERR": return Lr(t, n, r, (e) => e.t === "err" && e.v !== "#N/A");
		case "ISNA": return Lr(t, n, r, (e) => e.t === "err" && e.v === "#N/A");
		case "N": {
			if (t.length !== 1) return Y("#VALUE!");
			let e = X(n(t[0]), r);
			return e.t === "num" ? e : e.t === "bool" ? K(+!!e.v) : e.t === "err" ? e : K(0);
		}
		case "ABS": return Rr(t, n, r, Math.abs);
		case "SIGN": return Rr(t, n, r, Math.sign);
		case "SQRT": return Rr(t, n, r, (e) => e < 0 ? NaN : Math.sqrt(e));
		case "INT": return Rr(t, n, r, Math.floor);
		case "MOD": return Br(t, n, r);
		case "POWER": return Vr(t, n, r);
		case "ROUND": return Hr(t, n, r, "round");
		case "ROUNDUP": return Hr(t, n, r, "up");
		case "ROUNDDOWN":
		case "TRUNC": return Hr(t, n, r, "down");
		case "SUM": return Gr(t, n, r, (e) => e.reduce((e, t) => e + t, 0));
		case "AVERAGE": return Gr(t, n, r, (e) => e.length ? e.reduce((e, t) => e + t, 0) / e.length : NaN, !0);
		case "MIN": return Gr(t, n, r, (e) => e.length ? Math.min(...e) : 0);
		case "MAX": return Gr(t, n, r, (e) => e.length ? Math.max(...e) : 0);
		case "COUNT": return Kr(t, n, r, !1);
		case "COUNTA": return Kr(t, n, r, !0);
		case "COUNTIF": return ri(t, n, r, !1);
		case "SUMIF": return ri(t, n, r, !0);
		case "LEN": {
			let e = Q(t, n, r, 0);
			return typeof e == "string" ? K(e.length) : Y(e.v);
		}
		case "LEFT": return qr(t, n, r, !0);
		case "RIGHT": return qr(t, n, r, !1);
		case "MID": return Jr(t, n, r);
		case "LOWER": return zr(t, n, r, (e) => e.toLowerCase());
		case "UPPER": return zr(t, n, r, (e) => e.toUpperCase());
		case "TRIM": return zr(t, n, r, (e) => e.replace(/\s+/g, " ").trim());
		case "CONCATENATE": return Yr(t, n, r);
		case "EXACT": return Xr(t, n, r);
		case "SEARCH": return Zr(t, n, r, !1);
		case "FIND": return Zr(t, n, r, !0);
		case "VALUE": {
			let e = Q(t, n, r, 0);
			if (typeof e != "string") return Y(e.v);
			let i = Number(e.trim());
			return e.trim() !== "" && Number.isFinite(i) ? K(i) : Y("#VALUE!");
		}
		case "TODAY":
		case "NOW": return r.nowSerial === void 0 ? Y("#VALUE!") : K(r.nowSerial);
		case "YEAR": return Qr(t, n, r, (e) => e.year);
		case "MONTH": return Qr(t, n, r, (e) => e.month);
		case "DAY": return Qr(t, n, r, (e) => e.day);
		case "WEEKDAY": return $r(t, n, r);
		case "DATE": return ei(t, n, r);
		case "EDATE": return ti(t, n, r, !1);
		case "EOMONTH": return ti(t, n, r, !0);
		case "DAYS": return zi(t, n, r);
		case "HOUR": return Bi(t, n, r, "h");
		case "MINUTE": return Bi(t, n, r, "m");
		case "SECOND": return Bi(t, n, r, "s");
		case "TIME": return Vi(t, n, r);
		case "WEEKNUM": return Ui(t, n, r, !1);
		case "ISOWEEKNUM": return Ui(t, n, r, !0);
		case "ISNONTEXT": return Lr(t, n, r, (e) => e.t !== "str");
		case "ISREF": return t.length === 1 ? J(n(t[0]).t === "ref") : Y("#VALUE!");
		case "ISEVEN": return ui(t, n, r, !0);
		case "ISODD": return ui(t, n, r, !1);
		case "NA": return Y("#N/A");
		case "IFNA": {
			if (t.length !== 2) return Y("#VALUE!");
			let e = n(t[0]), i = X(e, r);
			return i.t === "err" && i.v === "#N/A" ? n(t[1]) : e;
		}
		case "XOR": return di(t, n, r);
		case "IFS": return fi(t, n, r);
		case "SWITCH": return pi(t, n, r);
		case "PRODUCT": return Gr(t, n, r, (e) => e.length ? e.reduce((e, t) => e * t, 1) : 0);
		case "MEDIAN": return Ci(t, n, r);
		case "LARGE": return wi(t, n, r, !0);
		case "SMALL": return wi(t, n, r, !1);
		case "QUOTIENT": return gi(t, n, r);
		case "CEILING": return _i(t, n, r, "ceil");
		case "FLOOR": return _i(t, n, r, "floor");
		case "MROUND": return yi(t, n, r);
		case "EVEN": return bi(t, n, r, !0);
		case "ODD": return bi(t, n, r, !1);
		case "GCD": return Si(t, n, r, "gcd");
		case "LCM": return Si(t, n, r, "lcm");
		case "SUMPRODUCT": return Oi(t, n, r);
		case "COUNTBLANK": return Ti(t, n, r);
		case "COUNTIFS": return Ei(t, n, r, "count");
		case "SUMIFS": return Ei(t, n, r, "sum");
		case "AVERAGEIFS": return Ei(t, n, r, "avg");
		case "AVERAGEIF": return Di(t, n, r);
		case "CONCAT": return ki(t, n, r);
		case "TEXTJOIN": return Ai(t, n, r);
		case "SUBSTITUTE": return ji(t, n, r);
		case "REPLACE": return Mi(t, n, r);
		case "REPT": return Ni(t, n, r);
		case "PROPER": return zr(t, n, r, Pi);
		case "CHAR": return Fi(t, n, r);
		case "CODE": return Ii(t, n, r);
		case "CLEAN": return zr(t, n, r, Li);
		case "T": return Ri(t, n, r);
		case "CHOOSE": return Gi(t, n, r);
		case "MATCH": return Ki(t, n, r);
		case "INDEX": return qi(t, n, r);
		case "VLOOKUP": return Ji(t, n, r, "v");
		case "HLOOKUP": return Ji(t, n, r, "h");
		case "PI": return t.length === 0 ? K(Math.PI) : Y("#VALUE!");
		case "EXP": return Rr(t, n, r, Math.exp);
		case "LN": return Rr(t, n, r, (e) => e <= 0 ? NaN : Math.log(e));
		case "LOG10": return Rr(t, n, r, (e) => e <= 0 ? NaN : Math.log10(e));
		case "LOG": return Xi(t, n, r);
		case "SIN": return Rr(t, n, r, Math.sin);
		case "COS": return Rr(t, n, r, Math.cos);
		case "TAN": return Rr(t, n, r, Math.tan);
		case "ASIN": return Rr(t, n, r, (e) => Math.abs(e) > 1 ? NaN : Math.asin(e));
		case "ACOS": return Rr(t, n, r, (e) => Math.abs(e) > 1 ? NaN : Math.acos(e));
		case "ATAN": return Rr(t, n, r, Math.atan);
		case "ATAN2": return Yi(t, n, r, (e, t) => e === 0 && t === 0 ? NaN : Math.atan2(t, e));
		case "SINH": return Rr(t, n, r, Math.sinh);
		case "COSH": return Rr(t, n, r, Math.cosh);
		case "TANH": return Rr(t, n, r, Math.tanh);
		case "DEGREES": return Rr(t, n, r, (e) => e * 180 / Math.PI);
		case "RADIANS": return Rr(t, n, r, (e) => e * Math.PI / 180);
		case "SQRTPI": return Rr(t, n, r, (e) => e < 0 ? NaN : Math.sqrt(e * Math.PI));
		case "FACT": return Zi(t, n, r);
		case "COMBIN": return Qi(t, n, r, !1);
		case "PERMUT": return Qi(t, n, r, !0);
		case "SUMSQ": return Gr(t, n, r, (e) => e.reduce((e, t) => e + t * t, 0));
		case "STDEV":
		case "STDEV.S": return $i(t, n, r, "stdev", !0);
		case "STDEVP":
		case "STDEV.P": return $i(t, n, r, "stdev", !1);
		case "VAR":
		case "VAR.S": return $i(t, n, r, "var", !0);
		case "VARP":
		case "VAR.P": return $i(t, n, r, "var", !1);
		case "AVEDEV": return $i(t, n, r, "avedev", !1);
		case "DEVSQ": return $i(t, n, r, "devsq", !1);
		case "GEOMEAN": return ea(t, n, r, !0);
		case "HARMEAN": return ea(t, n, r, !1);
		case "AVERAGEA": return ta(t, n, r, "avg");
		case "MAXA": return ta(t, n, r, "max");
		case "MINA": return ta(t, n, r, "min");
		case "MODE":
		case "MODE.SNGL": return na(t, n, r);
		case "RANK":
		case "RANK.EQ": return ra(t, n, r);
		case "PERCENTILE":
		case "PERCENTILE.INC": return ia(t, n, r);
		case "QUARTILE":
		case "QUARTILE.INC": return aa(t, n, r);
		case "ROW": return ca(t, n, i, !0);
		case "COLUMN": return ca(t, n, i, !1);
		case "ROWS": return la(t, n, !0);
		case "COLUMNS": return la(t, n, !1);
		case "TYPE": return ua(t, n, r);
		case "ERROR.TYPE": return fa(t, n, r);
		case "UNICHAR": return pa(t, n, r);
		case "UNICODE": return ma(t, n, r);
		default: return Y("#NAME?");
	}
}
function Lr(e, t, n, r) {
	return e.length === 1 ? J(r(X(t(e[0]), n))) : Y("#VALUE!");
}
function Z(e, t, n, r) {
	let i = Mr(t(e[r]), n);
	return typeof i == "string" ? { e: i } : i;
}
function Q(e, t, n, r) {
	let i = Nr(t(e[r]), n);
	return typeof i == "string" ? i : { v: i };
}
function Rr(e, t, n, r) {
	if (e.length !== 1) return Y("#VALUE!");
	let i = Z(e, t, n, 0);
	if (typeof i != "number") return Y(i.e);
	let a = r(i);
	return Number.isNaN(a) ? Y("#NUM!") : K(a);
}
function zr(e, t, n, r) {
	if (e.length !== 1) return Y("#VALUE!");
	let i = Q(e, t, n, 0);
	return typeof i == "string" ? q(r(i)) : Y(i.v);
}
function Br(e, t, n) {
	if (e.length !== 2) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Z(e, t, n, 1);
	return typeof i == "number" ? i === 0 ? Y("#DIV/0!") : K(r - i * Math.floor(r / i)) : Y(i.e);
}
function Vr(e, t, n) {
	if (e.length !== 2) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Z(e, t, n, 1);
	if (typeof i != "number") return Y(i.e);
	let a = r ** +i;
	return Number.isNaN(a) ? Y("#NUM!") : K(a);
}
function Hr(e, t, n, r) {
	if (e.length < 1 || e.length > 2) return Y("#VALUE!");
	let i = Z(e, t, n, 0);
	if (typeof i != "number") return Y(i.e);
	let a = 0;
	if (e.length === 2) {
		let r = Z(e, t, n, 1);
		if (typeof r != "number") return Y(r.e);
		a = Math.trunc(r);
	}
	let o = 10 ** a, s = Math.abs(i) * o;
	return K(Math.sign(i) * (r === "round" ? Math.round(s) : r === "up" ? Math.ceil(s) : Math.floor(s)) / o);
}
function Ur(e, t, n, r) {
	let i = !1, a = e === "AND";
	for (let o of t) {
		let t = n(o);
		if (t.t === "ref") {
			let n;
			if (Ar(t, r, (t, r, o) => {
				if (o.t === "err") n ??= o.v;
				else if (o.t === "num" || o.t === "bool") {
					let t = o.t === "bool" ? o.v : o.v !== 0;
					i = !0, a = e === "AND" ? a && t : a || t;
				}
			}), n) return Y(n);
		} else if (t.t === "arr") {
			let n;
			if (kr(t.rows, (t) => {
				if (t.t === "err") n ??= t.v;
				else if (t.t === "num" || t.t === "bool") {
					let n = t.t === "bool" ? t.v : t.v !== 0;
					i = !0, a = e === "AND" ? a && n : a || n;
				}
			}), n) return Y(n);
		} else {
			let n = Pr(t, r);
			if (typeof n == "string") return Y(n);
			i = !0, a = e === "AND" ? a && n : a || n;
		}
	}
	return i ? J(a) : Y("#VALUE!");
}
function Wr(e, t, n) {
	let r = [];
	for (let i of e) {
		let e = t(i);
		if (e.t === "ref") {
			let t;
			if (Ar(e, n, (e, n, i) => {
				i.t === "num" ? r.push(i.v) : i.t === "err" && (t ??= i.v);
			}), t) return t;
		} else if (e.t === "arr") {
			let t;
			if (kr(e.rows, (e) => {
				e.t === "num" ? r.push(e.v) : e.t === "bool" ? r.push(+!!e.v) : e.t === "err" && (t ??= e.v);
			}), t) return t;
		} else {
			let t = X(e, n);
			if (t.t === "err") return t.v;
			t.t === "num" ? r.push(t.v) : t.t === "bool" && r.push(+!!t.v);
		}
	}
	return r;
}
function Gr(e, t, n, r, i = !1) {
	let a = Wr(e, t, n);
	if (!Array.isArray(a)) return Y(a);
	if (i && a.length === 0) return Y("#DIV/0!");
	let o = r(a);
	return Number.isNaN(o) ? Y("#DIV/0!") : K(o);
}
function Kr(e, t, n, r) {
	let i = 0;
	for (let a of e) {
		let e = t(a);
		if (e.t === "ref") Ar(e, n, (e, t, n) => {
			(r ? n.t !== "blank" : n.t === "num") && i++;
		});
		else if (e.t === "arr") kr(e.rows, (e) => {
			(r ? e.t !== "blank" : e.t === "num") && i++;
		});
		else {
			let t = X(e, n);
			(r ? t.t !== "blank" : t.t === "num") && i++;
		}
	}
	return K(i);
}
function qr(e, t, n, r) {
	if (e.length < 1 || e.length > 2) return Y("#VALUE!");
	let i = Q(e, t, n, 0);
	if (typeof i != "string") return Y(i.v);
	let a = 1;
	if (e.length === 2) {
		let r = Z(e, t, n, 1);
		if (typeof r != "number") return Y(r.e);
		if (a = Math.trunc(r), a < 0) return Y("#VALUE!");
	}
	return q(r ? i.slice(0, a) : a === 0 ? "" : i.slice(Math.max(0, i.length - a)));
}
function Jr(e, t, n) {
	if (e.length !== 3) return Y("#VALUE!");
	let r = Q(e, t, n, 0);
	if (typeof r != "string") return Y(r.v);
	let i = Z(e, t, n, 1);
	if (typeof i != "number") return Y(i.e);
	let a = Z(e, t, n, 2);
	if (typeof a != "number") return Y(a.e);
	if (i < 1 || a < 0) return Y("#VALUE!");
	let o = Math.trunc(i) - 1;
	return q(r.slice(o, o + Math.trunc(a)));
}
function Yr(e, t, n) {
	let r = "";
	for (let i = 0; i < e.length; i++) {
		let a = Q(e, t, n, i);
		if (typeof a != "string") return Y(a.v);
		r += a;
	}
	return q(r);
}
function Xr(e, t, n) {
	if (e.length !== 2) return Y("#VALUE!");
	let r = Q(e, t, n, 0);
	if (typeof r != "string") return Y(r.v);
	let i = Q(e, t, n, 1);
	return typeof i == "string" ? J(r === i) : Y(i.v);
}
function Zr(e, t, n, r) {
	if (e.length < 2 || e.length > 3) return Y("#VALUE!");
	let i = Q(e, t, n, 0);
	if (typeof i != "string") return Y(i.v);
	let a = Q(e, t, n, 1);
	if (typeof a != "string") return Y(a.v);
	let o = 1;
	if (e.length === 3) {
		let r = Z(e, t, n, 2);
		if (typeof r != "number") return Y(r.e);
		if (o = Math.trunc(r), o < 1) return Y("#VALUE!");
	}
	r || (i = i.toLowerCase(), a = a.toLowerCase());
	let s = a.indexOf(i, o - 1);
	return s < 0 ? Y("#VALUE!") : K(s + 1);
}
function Qr(e, t, n, r) {
	if (e.length !== 1) return Y("#VALUE!");
	let i = Z(e, t, n, 0);
	return typeof i == "number" ? i < 0 ? Y("#NUM!") : K(r(xr(i, n.date1904))) : Y(i.e);
}
function $r(e, t, n) {
	if (e.length < 1 || e.length > 2) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	if (r < 0) return Y("#NUM!");
	let i = 1;
	if (e.length === 2) {
		let r = Z(e, t, n, 1);
		if (typeof r != "number") return Y(r.e);
		i = Math.trunc(r);
	}
	let a = xr(r, n.date1904).dow;
	switch (i) {
		case 1: return K(a + 1);
		case 2: return K((a + 6) % 7 + 1);
		case 3: return K((a + 6) % 7);
		default: return Y("#NUM!");
	}
}
function ei(e, t, n) {
	if (e.length !== 3) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Z(e, t, n, 1);
	if (typeof i != "number") return Y(i.e);
	let a = Z(e, t, n, 2);
	if (typeof a != "number") return Y(a.e);
	let o = Cr(Math.trunc(r), Math.trunc(i), Math.trunc(a), n.date1904);
	return o < 0 ? Y("#NUM!") : K(o);
}
function ti(e, t, n, r) {
	if (e.length !== 2) return Y("#VALUE!");
	let i = Z(e, t, n, 0);
	if (typeof i != "number") return Y(i.e);
	if (i < 0) return Y("#NUM!");
	let a = Z(e, t, n, 1);
	if (typeof a != "number") return Y(a.e);
	let o = xr(i, n.date1904), s = o.year * 12 + (o.month - 1) + Math.trunc(a), c = Math.floor(s / 12), l = s % 12 + 1, u = ni(c, l), d = Cr(c, l, r ? u : Math.min(o.day, u), n.date1904);
	return d < 0 ? Y("#NUM!") : K(d);
}
function ni(e, t) {
	return new Date(Date.UTC(e, t, 0)).getUTCDate();
}
function ri(e, t, n, r) {
	let i = r ? 3 : 2;
	if (e.length < 2 || e.length > i) return Y("#VALUE!");
	let a = t(e[0]);
	if (a.t !== "ref") return Y("#VALUE!");
	let o = ai(X(t(e[1]), n));
	if ("e" in o) return Y(o.e);
	let s = r && e.length === 3 ? ii(t(e[2])) : void 0;
	if (r && e.length === 3 && !s) return Y("#VALUE!");
	let c = 0, l = 0, u;
	return Ar(a, n, (e, t, i) => {
		if (!oi(i, o) || (c++, !r)) return;
		let d = i;
		if (s) {
			let r = s.rect.r0 + (e - a.rect.r0), i = s.rect.c0 + (t - a.rect.c0);
			d = jr(s.sheet, n, r, i);
		}
		d.t === "num" ? l += d.v : d.t === "err" && (u ??= d.v);
	}), u ? Y(u) : K(r ? l : c);
}
function ii(e) {
	return e.t === "ref" ? {
		rect: e.rect,
		...e.sheet === void 0 ? {} : { sheet: e.sheet }
	} : void 0;
}
function ai(e) {
	if (e.t === "err") return { e: e.v };
	if (e.t === "num") return {
		kind: "num",
		op: "=",
		n: e.v
	};
	if (e.t === "bool") return {
		kind: "num",
		op: "=",
		n: +!!e.v
	};
	if (e.t === "blank") return {
		kind: "num",
		op: "=",
		n: 0
	};
	let t = e.v, n = "=", r = /^(<>|>=|<=|>|<|=)/.exec(t);
	r && (n = r[1], t = t.slice(r[1].length));
	let i = Number(t.trim());
	return t.trim() !== "" && Number.isFinite(i) ? {
		kind: "num",
		op: n,
		n: i
	} : {
		kind: "text",
		negate: n === "<>",
		wildcard: si(t)
	};
}
function oi(e, t) {
	if (t.kind === "num") {
		let n = e.t === "num" ? e.v : e.t === "bool" ? +!!e.v : void 0;
		if (n === void 0) return !1;
		switch (t.op) {
			case "=": return n === t.n;
			case "<>": return n !== t.n;
			case ">": return n > t.n;
			case ">=": return n >= t.n;
			case "<": return n < t.n;
			case "<=": return n <= t.n;
		}
	}
	let n = e.t === "str" ? e.v : e.t === "blank" ? "" : void 0;
	if (n === void 0) return !1;
	let r = t.wildcard.test(n);
	return t.negate ? !r : r;
}
function si(e) {
	let t = [[]];
	for (let n = 0; n < e.length; n++) {
		let r = e[n], i = t[t.length - 1];
		r === "~" && (e[n + 1] === "*" || e[n + 1] === "?" || e[n + 1] === "~") ? (i.push(ci(e[n + 1])), n++) : r === "*" ? t.push([]) : i.push(r === "?" ? "." : ci(r));
	}
	let n = t.map((e) => ({
		at: new RegExp(e.join(""), "isy"),
		search: new RegExp(e.join(""), "gis"),
		width: e.length
	})), r = (e, t, n) => (e.at.lastIndex = n, e.at.test(t)), i = n[0];
	if (n.length === 1) return { test: (e) => e.length === i.width && r(i, e, 0) };
	let a = n[n.length - 1], o = n.slice(1, -1).filter((e) => e.width > 0);
	return { test(e) {
		let t = e.length - a.width;
		if (t < i.width || !r(i, e, 0) || !r(a, e, t)) return !1;
		let n = i.width;
		for (let r of o) {
			r.search.lastIndex = n;
			let i = r.search.exec(e);
			if (i === null || i.index + r.width > t) return !1;
			n = i.index + r.width;
		}
		return !0;
	} };
}
function ci(e) {
	return /[.*+?^${}()|[\]\\]/.test(e) ? `\\${e}` : e;
}
var li = 2e5;
function ui(e, t, n, r) {
	if (e.length !== 1) return Y("#VALUE!");
	let i = Z(e, t, n, 0);
	if (typeof i != "number") return Y(i.e);
	let a = Math.abs(Math.trunc(i)) % 2 == 1;
	return J(r ? !a : a);
}
function di(e, t, n) {
	let r = 0, i = !1;
	for (let a of e) {
		let e = t(a);
		if (e.t === "ref") {
			let t;
			if (Ar(e, n, (e, n, a) => {
				a.t === "err" ? t ??= a.v : (a.t === "num" || a.t === "bool") && (i = !0, (a.t === "bool" ? a.v : a.v !== 0) && r++);
			}), t) return Y(t);
		} else {
			let t = Pr(e, n);
			if (typeof t == "string") return Y(t);
			i = !0, t && r++;
		}
	}
	return i ? J(r % 2 == 1) : Y("#VALUE!");
}
function fi(e, t, n) {
	if (e.length < 2 || e.length % 2 != 0) return Y("#VALUE!");
	for (let r = 0; r < e.length; r += 2) {
		let i = Pr(t(e[r]), n);
		if (typeof i == "string") return Y(i);
		if (i) return t(e[r + 1]);
	}
	return Y("#N/A");
}
function pi(e, t, n) {
	if (e.length < 3) return Y("#VALUE!");
	let r = X(t(e[0]), n);
	if (r.t === "err") return r;
	let i = 1;
	for (; i + 1 < e.length; i += 2) {
		let a = X(t(e[i]), n);
		if (a.t === "err") return a;
		if (mi(r, a)) return t(e[i + 1]);
	}
	return i < e.length ? t(e[i]) : Y("#N/A");
}
function mi(e, t) {
	return e.t === "num" && t.t === "num" ? e.v === t.v : e.t === "str" && t.t === "str" ? e.v.toLowerCase() === t.v.toLowerCase() : e.t === "bool" && t.t === "bool" ? e.v === t.v : e.t === "blank" && t.t === "blank";
}
function hi(e, t) {
	if (e.t === "num" && t.t === "num") return e.v < t.v ? -1 : +(e.v > t.v);
	if (e.t === "str" && t.t === "str") {
		let n = e.v.toLowerCase(), r = t.v.toLowerCase();
		return n < r ? -1 : +(n > r);
	}
	if (e.t === "bool" && t.t === "bool") return e.v === t.v ? 0 : e.v ? 1 : -1;
}
function gi(e, t, n) {
	if (e.length !== 2) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Z(e, t, n, 1);
	return typeof i == "number" ? i === 0 ? Y("#DIV/0!") : K(Math.trunc(r / i)) : Y(i.e);
}
function _i(e, t, n, r) {
	if (e.length !== 2) return Y("#VALUE!");
	let i = Z(e, t, n, 0);
	if (typeof i != "number") return Y(i.e);
	let a = Z(e, t, n, 1);
	if (typeof a != "number") return Y(a.e);
	if (a === 0) return K(0);
	if (i !== 0 && i > 0 != a > 0) return Y("#NUM!");
	let o = Math.abs(i) / Math.abs(a), s = Math.abs(o - Math.round(o)) < 1e-9 ? Math.round(o) : o, c = (r === "ceil" ? Math.ceil(s) : Math.floor(s)) * Math.abs(a);
	return K(i < 0 ? -c : c);
}
function vi(e) {
	let t = Math.floor(e);
	return Math.abs(e - t - .5) < 1e-9 ? t + 1 : Math.round(e);
}
function yi(e, t, n) {
	if (e.length !== 2) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Z(e, t, n, 1);
	if (typeof i != "number") return Y(i.e);
	if (i === 0) return K(0);
	if (r !== 0 && r > 0 != i > 0) return Y("#NUM!");
	let a = vi(Math.abs(r) / Math.abs(i)) * Math.abs(i);
	return K(r < 0 ? -a : a);
}
function bi(e, t, n, r) {
	if (e.length !== 1) return Y("#VALUE!");
	let i = Z(e, t, n, 0);
	if (typeof i != "number") return Y(i.e);
	let a = Math.ceil(Math.abs(i));
	return r ? a % 2 != 0 && a++ : a % 2 == 0 && a++, K(i < 0 ? -a : a);
}
function xi(e, t) {
	for (e = Math.abs(e), t = Math.abs(t); t;) {
		let n = e % t;
		e = t, t = n;
	}
	return e;
}
function Si(e, t, n, r) {
	let i = Wr(e, t, n);
	if (!Array.isArray(i)) return Y(i);
	if (i.length === 0) return Y("#VALUE!");
	let a = [];
	for (let e of i) {
		let t = Math.trunc(e);
		if (t < 0) return Y("#NUM!");
		a.push(t);
	}
	if (r === "gcd") return K(a.reduce((e, t) => xi(e, t)));
	let o = a[0];
	for (let e = 1; e < a.length; e++) {
		let t = a[e];
		if (o === 0 || t === 0) o = 0;
		else if (o = o / xi(o, t) * t, !Number.isSafeInteger(o)) return Y("#NUM!");
	}
	return K(o);
}
function Ci(e, t, n) {
	let r = Wr(e, t, n);
	if (!Array.isArray(r)) return Y(r);
	if (r.length === 0) return Y("#NUM!");
	let i = [...r].sort((e, t) => e - t), a = Math.floor(i.length / 2);
	return K(i.length % 2 ? i[a] : (i[a - 1] + i[a]) / 2);
}
function wi(e, t, n, r) {
	if (e.length !== 2) return Y("#VALUE!");
	let i = Wr([e[0]], t, n);
	if (!Array.isArray(i)) return Y(i);
	let a = Z(e, t, n, 1);
	if (typeof a != "number") return Y(a.e);
	let o = Math.trunc(a);
	return o < 1 || o > i.length ? Y("#NUM!") : K([...i].sort((e, t) => r ? t - e : e - t)[o - 1]);
}
function Ti(e, t, n) {
	if (e.length !== 1) return Y("#VALUE!");
	let r = ii(t(e[0]));
	if (!r) return Y("#VALUE!");
	let i = (r.rect.r1 - r.rect.r0 + 1) * (r.rect.c1 - r.rect.c0 + 1), a = 0;
	return Ar(r, n, (e, t, n) => {
		n.t === "blank" || n.t === "str" && n.v === "" || a++;
	}), K(Math.max(0, i - a));
}
function Ei(e, t, n, r) {
	let i = r === "count", a, o = 0;
	if (!i) {
		let n = ii(t(e[0]));
		if (!n) return Y("#VALUE!");
		a = n, o = 1;
	}
	let s = e.length - o;
	if (s < 2 || s % 2 != 0) return Y("#VALUE!");
	let c = [], l = [];
	for (let r = o; r + 1 < e.length; r += 2) {
		let i = ii(t(e[r]));
		if (!i) return Y("#VALUE!");
		let a = ai(X(t(e[r + 1]), n));
		if ("e" in a) return Y(a.e);
		c.push(i), l.push(a);
	}
	let u = c[0].rect, d = u.r1 - u.r0, f = u.c1 - u.c0;
	for (let e of c) if (e.rect.r1 - e.rect.r0 !== d || e.rect.c1 - e.rect.c0 !== f) return Y("#VALUE!");
	if (a) {
		let e = a.rect;
		if (e.r1 - e.r0 !== d || e.c1 - e.c0 !== f) return Y("#VALUE!");
	}
	let p = 0, m = 0, h = 0, g;
	return Ar(c[0], n, (e, t, r) => {
		if (!oi(r, l[0])) return;
		for (let r = 1; r < c.length; r++) {
			let i = c[r];
			if (!oi(jr(i.sheet, n, i.rect.r0 + (e - u.r0), i.rect.c0 + (t - u.c0)), l[r])) return;
		}
		if (p++, i) return;
		let o = a, s = jr(o.sheet, n, o.rect.r0 + (e - u.r0), o.rect.c0 + (t - u.c0));
		s.t === "num" ? (m += s.v, h++) : s.t === "err" && (g ??= s.v);
	}), g ? Y(g) : i ? K(p) : r === "sum" ? K(m) : h === 0 ? Y("#DIV/0!") : K(m / h);
}
function Di(e, t, n) {
	if (e.length < 2 || e.length > 3) return Y("#VALUE!");
	let r = ii(t(e[0]));
	if (!r) return Y("#VALUE!");
	let i = ai(X(t(e[1]), n));
	if ("e" in i) return Y(i.e);
	let a = e.length === 3 ? ii(t(e[2])) : r;
	if (!a) return Y("#VALUE!");
	let o = r.rect, s = a.rect, c = 0, l = 0, u;
	return Ar(r, n, (e, t, d) => {
		if (!oi(d, i)) return;
		let f = a === r ? d : jr(a.sheet, n, s.r0 + (e - o.r0), s.c0 + (t - o.c0));
		f.t === "num" ? (c += f.v, l++) : f.t === "err" && (u ??= f.v);
	}), u ? Y(u) : l === 0 ? Y("#DIV/0!") : K(c / l);
}
function Oi(e, t, n) {
	if (e.length === 0) return Y("#VALUE!");
	let r = e.map((e) => t(e)), i = r.map((e) => ii(e));
	if (i.every((e) => e === void 0)) {
		let e = 1;
		for (let t of r) {
			let r = Mr(t, n);
			if (typeof r == "string") return Y(r);
			e *= r;
		}
		return K(e);
	}
	if (i.some((e) => e === void 0)) return Y("#VALUE!");
	let a = i[0].rect, o = a.r1 - a.r0, s = a.c1 - a.c0;
	for (let e of i) if (e.rect.r1 - e.rect.r0 !== o || e.rect.c1 - e.rect.c0 !== s) return Y("#VALUE!");
	let c = 0, l;
	return Ar(i[0], n, (e, t, r) => {
		if (r.t === "err") {
			l ??= r.v;
			return;
		}
		if (r.t !== "num") return;
		let o = r.v;
		for (let r = 1; r < i.length && o !== 0; r++) {
			let s = i[r], c = jr(s.sheet, n, s.rect.r0 + (e - a.r0), s.rect.c0 + (t - a.c0));
			c.t === "num" ? o *= c.v : (c.t === "err" && (l ??= c.v), o = 0);
		}
		c += o;
	}), l ? Y(l) : K(c);
}
function ki(e, t, n) {
	let r = "";
	for (let i of e) {
		let e = t(i);
		if (e.t === "ref") {
			let { r0: t, c0: i, r1: a, c1: o } = e.rect;
			if ((a - t + 1) * (o - i + 1) > li) return Y("#VALUE!");
			for (let s = t; s <= a; s++) for (let t = i; t <= o; t++) {
				let i = Nr(jr(e.sheet, n, s, t), n);
				if (typeof i != "string") return Y(i);
				if (r += i, r.length > 32767) return Y("#VALUE!");
			}
		} else {
			let t = Nr(e, n);
			if (typeof t != "string") return Y(t);
			r += t;
		}
	}
	return q(r);
}
function Ai(e, t, n) {
	if (e.length < 3) return Y("#VALUE!");
	let r = Q(e, t, n, 0);
	if (typeof r != "string") return Y(r.v);
	let i = Pr(t(e[1]), n);
	if (typeof i == "string") return Y(i);
	let a = [];
	for (let r = 2; r < e.length; r++) {
		let o = t(e[r]);
		if (o.t === "ref") {
			let { r0: e, c0: t, r1: r, c1: s } = o.rect;
			if ((r - e + 1) * (s - t + 1) > li) return Y("#VALUE!");
			for (let c = e; c <= r; c++) for (let e = t; e <= s; e++) {
				let t = Nr(jr(o.sheet, n, c, e), n);
				if (typeof t != "string") return Y(t);
				i && t === "" || a.push(t);
			}
		} else {
			let e = Nr(o, n);
			if (typeof e != "string") return Y(e);
			i && e === "" || a.push(e);
		}
	}
	return q(a.join(r));
}
function ji(e, t, n) {
	if (e.length < 3 || e.length > 4) return Y("#VALUE!");
	let r = Q(e, t, n, 0);
	if (typeof r != "string") return Y(r.v);
	let i = Q(e, t, n, 1);
	if (typeof i != "string") return Y(i.v);
	let a = Q(e, t, n, 2);
	if (typeof a != "string") return Y(a.v);
	if (i === "") return q(r);
	if (e.length === 3) return q(r.split(i).join(a));
	let o = Z(e, t, n, 3);
	if (typeof o != "number") return Y(o.e);
	let s = Math.trunc(o);
	if (s < 1) return Y("#VALUE!");
	let c = -1, l = 0;
	for (;;) {
		if (c = r.indexOf(i, c + 1), c < 0) return q(r);
		if (++l === s) return q(r.slice(0, c) + a + r.slice(c + i.length));
	}
}
function Mi(e, t, n) {
	if (e.length !== 4) return Y("#VALUE!");
	let r = Q(e, t, n, 0);
	if (typeof r != "string") return Y(r.v);
	let i = Z(e, t, n, 1);
	if (typeof i != "number") return Y(i.e);
	let a = Z(e, t, n, 2);
	if (typeof a != "number") return Y(a.e);
	let o = Q(e, t, n, 3);
	if (typeof o != "string") return Y(o.v);
	let s = Math.trunc(i), c = Math.trunc(a);
	return s < 1 || c < 0 ? Y("#VALUE!") : q(r.slice(0, s - 1) + o + r.slice(s - 1 + c));
}
function Ni(e, t, n) {
	if (e.length !== 2) return Y("#VALUE!");
	let r = Q(e, t, n, 0);
	if (typeof r != "string") return Y(r.v);
	let i = Z(e, t, n, 1);
	if (typeof i != "number") return Y(i.e);
	let a = Math.trunc(i);
	return a < 0 || r.length * a > 32767 ? Y("#VALUE!") : q(r.repeat(a));
}
function Pi(e) {
	return e.replace(/[A-Za-z]+/g, (e) => e[0].toUpperCase() + e.slice(1).toLowerCase());
}
function Fi(e, t, n) {
	if (e.length !== 1) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Math.trunc(r);
	return i < 1 || i > 255 ? Y("#VALUE!") : q(String.fromCharCode(i));
}
function Ii(e, t, n) {
	let r = Q(e, t, n, 0);
	return typeof r == "string" ? r.length === 0 ? Y("#VALUE!") : K(r.charCodeAt(0)) : Y(r.v);
}
function Li(e) {
	let t = "";
	for (let n = 0; n < e.length; n++) e.charCodeAt(n) >= 32 && (t += e[n]);
	return t;
}
function Ri(e, t, n) {
	if (e.length !== 1) return Y("#VALUE!");
	let r = X(t(e[0]), n);
	return r.t === "err" || r.t === "str" ? r : q("");
}
function zi(e, t, n) {
	if (e.length !== 2) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Z(e, t, n, 1);
	return typeof i == "number" ? K(Math.trunc(r) - Math.trunc(i)) : Y(i.e);
}
function Bi(e, t, n, r) {
	if (e.length !== 1) return Y("#VALUE!");
	let i = Z(e, t, n, 0);
	if (typeof i != "number") return Y(i.e);
	if (i < 0) return Y("#NUM!");
	let a = Math.round((i - Math.floor(i)) * 86400);
	return a >= 86400 && (a -= 86400), K(r === "h" ? Math.floor(a / 3600) : r === "m" ? Math.floor(a / 60) % 60 : a % 60);
}
function Vi(e, t, n) {
	if (e.length !== 3) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Z(e, t, n, 1);
	if (typeof i != "number") return Y(i.e);
	let a = Z(e, t, n, 2);
	return typeof a == "number" ? K(((Math.trunc(r) * 3600 + Math.trunc(i) * 60 + Math.trunc(a)) % 86400 + 86400) % 86400 / 86400) : Y(a.e);
}
function Hi(e) {
	switch (e) {
		case 1:
		case 17: return 0;
		case 2:
		case 11: return 1;
		case 12: return 2;
		case 13: return 3;
		case 14: return 4;
		case 15: return 5;
		case 16: return 6;
		default: return;
	}
}
function Ui(e, t, n, r) {
	if (e.length < 1 || e.length > 2) return Y("#VALUE!");
	let i = Z(e, t, n, 0);
	if (typeof i != "number") return Y(i.e);
	if (i < 0) return Y("#NUM!");
	let a = Math.floor(i);
	if (r) return K(Wi(a, n.date1904));
	let o = 1;
	if (e.length === 2) {
		let r = Z(e, t, n, 1);
		if (typeof r != "number") return Y(r.e);
		o = Math.trunc(r);
	}
	if (o === 21) return K(Wi(a, n.date1904));
	let s = Hi(o);
	if (s === void 0) return Y("#NUM!");
	let c = Cr(xr(a, n.date1904).year, 1, 1, n.date1904), l = (xr(c, n.date1904).dow - s + 7) % 7, u = a - c + 1;
	return K(Math.floor((u + l - 1) / 7) + 1);
}
function Wi(e, t) {
	let n = e - (xr(e, t).dow + 6) % 7 + 3, r = xr(n, t).year, i = Cr(r, 1, 1, t);
	return Math.floor((n - i) / 7) + 1;
}
function Gi(e, t, n) {
	if (e.length < 2) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Math.trunc(r);
	return i < 1 || i > e.length - 1 ? Y("#VALUE!") : t(e[i]);
}
function Ki(e, t, n) {
	if (e.length < 2 || e.length > 3) return Y("#VALUE!");
	let r = X(t(e[0]), n);
	if (r.t === "err") return r;
	let i = ii(t(e[1]));
	if (!i) return Y("#VALUE!");
	let a = i.rect, o = 1;
	if (e.length === 3) {
		let r = Z(e, t, n, 2);
		if (typeof r != "number") return Y(r.e);
		o = Math.trunc(r);
	}
	let s = a.r0 === a.r1, c = a.c0 === a.c1;
	if (!s && !c) return Y("#N/A");
	let l = s ? a.c1 - a.c0 + 1 : a.r1 - a.r0 + 1;
	if (l > li) return Y("#N/A");
	let u = (e) => s ? jr(i.sheet, n, a.r0, a.c0 + e) : jr(i.sheet, n, a.r0 + e, a.c0);
	if (o === 0) {
		let e = r.t === "str" ? si(r.v) : void 0;
		for (let t = 0; t < l; t++) {
			let n = u(t);
			if (e ? n.t === "str" && e.test(n.v) : mi(n, r)) return K(t + 1);
		}
		return Y("#N/A");
	}
	let d = -1;
	for (let e = 0; e < l; e++) {
		let t = hi(u(e), r);
		if (t !== void 0) {
			if (o === 1 ? t <= 0 : t >= 0) d = e;
			else break;
		}
	}
	return d < 0 ? Y("#N/A") : K(d + 1);
}
function qi(e, t, n) {
	if (e.length < 2 || e.length > 3) return Y("#VALUE!");
	let r = ii(t(e[0]));
	if (!r) return Y("#VALUE!");
	let i = r.rect, a = Z(e, t, n, 1);
	if (typeof a != "number") return Y(a.e);
	let o = Math.trunc(a), s = 1;
	if (e.length === 3) {
		let r = Z(e, t, n, 2);
		if (typeof r != "number") return Y(r.e);
		s = Math.trunc(r);
	}
	let c = i.r1 - i.r0 + 1, l = i.c1 - i.c0 + 1;
	return e.length === 2 && c === 1 && l > 1 && (s = o, o = 1), o < 0 || s < 0 || o > c || s > l ? Y("#REF!") : o === 0 || s === 0 ? Y("#VALUE!") : jr(r.sheet, n, i.r0 + o - 1, i.c0 + s - 1);
}
function Ji(e, t, n, r) {
	if (e.length < 3 || e.length > 4) return Y("#VALUE!");
	let i = X(t(e[0]), n);
	if (i.t === "err") return i;
	let a = ii(t(e[1]));
	if (!a) return Y("#VALUE!");
	let o = a.rect, s = a.sheet, c = Z(e, t, n, 2);
	if (typeof c != "number") return Y(c.e);
	let l = Math.trunc(c), u = !0;
	if (e.length === 4) {
		let r = Pr(t(e[3]), n);
		if (typeof r == "string") return Y(r);
		u = r;
	}
	let d = o.r1 - o.r0 + 1, f = o.c1 - o.c0 + 1, p = r === "v", m = p ? d : f;
	if (l < 1 || l > (p ? f : d)) return Y("#REF!");
	if (m > li) return Y("#N/A");
	let h = (e) => p ? jr(s, n, o.r0 + e, o.c0) : jr(s, n, o.r0, o.c0 + e), g = (e) => p ? jr(s, n, o.r0 + e, o.c0 + l - 1) : jr(s, n, o.r0 + l - 1, o.c0 + e);
	if (!u) {
		let e = i.t === "str" ? si(i.v) : void 0;
		for (let t = 0; t < m; t++) {
			let n = h(t);
			if (e ? n.t === "str" && e.test(n.v) : mi(n, i)) return g(t);
		}
		return Y("#N/A");
	}
	let _ = -1;
	for (let e = 0; e < m; e++) {
		let t = hi(h(e), i);
		if (t !== void 0) {
			if (t <= 0) _ = e;
			else break;
		}
	}
	return _ < 0 ? Y("#N/A") : g(_);
}
function Yi(e, t, n, r) {
	if (e.length !== 2) return Y("#VALUE!");
	let i = Z(e, t, n, 0);
	if (typeof i != "number") return Y(i.e);
	let a = Z(e, t, n, 1);
	if (typeof a != "number") return Y(a.e);
	let o = r(i, a);
	return Number.isNaN(o) ? Y("#NUM!") : K(o);
}
function Xi(e, t, n) {
	if (e.length < 1 || e.length > 2) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = 10;
	if (e.length === 2) {
		let r = Z(e, t, n, 1);
		if (typeof r != "number") return Y(r.e);
		i = r;
	}
	return r <= 0 || i <= 0 || i === 1 ? Y("#NUM!") : K(Math.log(r) / Math.log(i));
}
function Zi(e, t, n) {
	if (e.length !== 1) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Math.trunc(r);
	if (i < 0 || i > 170) return Y("#NUM!");
	let a = 1;
	for (let e = 2; e <= i; e++) a *= e;
	return K(a);
}
function Qi(e, t, n, r) {
	if (e.length !== 2) return Y("#VALUE!");
	let i = Z(e, t, n, 0);
	if (typeof i != "number") return Y(i.e);
	let a = Z(e, t, n, 1);
	if (typeof a != "number") return Y(a.e);
	let o = Math.trunc(i), s = Math.trunc(a);
	if (o < 0 || s < 0 || s > o) return Y("#NUM!");
	let c = 1;
	for (let e = 0; e < s; e++) c *= o - e;
	if (r) return K(c);
	let l = 1;
	for (let e = 2; e <= s; e++) l *= e;
	return K(Math.round(c / l));
}
function $i(e, t, n, r, i) {
	let a = Wr(e, t, n);
	if (!Array.isArray(a)) return Y(a);
	let o = a.length;
	if (o === 0 || i && o < 2) return Y("#DIV/0!");
	let s = a.reduce((e, t) => e + t, 0) / o;
	if (r === "avedev") return K(a.reduce((e, t) => e + Math.abs(t - s), 0) / o);
	let c = a.reduce((e, t) => e + (t - s) * (t - s), 0);
	if (r === "devsq") return K(c);
	let l = c / (i ? o - 1 : o);
	return K(r === "var" ? l : Math.sqrt(l));
}
function ea(e, t, n, r) {
	let i = Wr(e, t, n);
	return Array.isArray(i) ? i.length === 0 || i.some((e) => e <= 0) ? Y("#NUM!") : K(r ? Math.exp(i.reduce((e, t) => e + Math.log(t), 0) / i.length) : i.length / i.reduce((e, t) => e + 1 / t, 0)) : Y(i);
}
function ta(e, t, n, r) {
	let i = [], a, o = (e) => {
		e.t === "num" ? i.push(e.v) : e.t === "bool" ? i.push(+!!e.v) : e.t === "str" ? i.push(0) : e.t === "err" && (a ??= e.v);
	};
	for (let r of e) {
		let e = t(r);
		e.t === "ref" ? Ar(e, n, (e, t, n) => o(n)) : o(X(e, n));
	}
	return a ? Y(a) : i.length === 0 ? r === "avg" ? Y("#DIV/0!") : K(0) : K(r === "avg" ? i.reduce((e, t) => e + t, 0) / i.length : r === "max" ? Math.max(...i) : Math.min(...i));
}
function na(e, t, n) {
	let r = Wr(e, t, n);
	if (!Array.isArray(r)) return Y(r);
	let i = /* @__PURE__ */ new Map();
	for (let e of r) i.set(e, (i.get(e) ?? 0) + 1);
	let a = 1;
	for (let e of i.values()) e > a && (a = e);
	if (a < 2) return Y("#N/A");
	for (let e of r) if (i.get(e) === a) return K(e);
	return Y("#N/A");
}
function ra(e, t, n) {
	if (e.length < 2 || e.length > 3) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Wr([e[1]], t, n);
	if (!Array.isArray(i)) return Y(i);
	let a = !1;
	if (e.length === 3) {
		let r = Z(e, t, n, 2);
		if (typeof r != "number") return Y(r.e);
		a = r !== 0;
	}
	if (!i.includes(r)) return Y("#N/A");
	let o = 1;
	for (let e of i) (a ? e < r : e > r) && o++;
	return K(o);
}
function ia(e, t, n) {
	if (e.length !== 2) return Y("#VALUE!");
	let r = Wr([e[0]], t, n);
	if (!Array.isArray(r)) return Y(r);
	let i = Z(e, t, n, 1);
	return typeof i == "number" ? oa(r, i) : Y(i.e);
}
function aa(e, t, n) {
	if (e.length !== 2) return Y("#VALUE!");
	let r = Wr([e[0]], t, n);
	if (!Array.isArray(r)) return Y(r);
	let i = Z(e, t, n, 1);
	if (typeof i != "number") return Y(i.e);
	let a = Math.trunc(i);
	return a < 0 || a > 4 ? Y("#NUM!") : oa(r, a / 4);
}
function oa(e, t) {
	if (e.length === 0 || t < 0 || t > 1) return Y("#NUM!");
	let n = [...e].sort((e, t) => e - t), r = t * (n.length - 1), i = Math.floor(r), a = Math.ceil(r);
	return K(n[i] + (n[a] - n[i]) * (r - i));
}
function sa(e, t) {
	let n = t(e);
	return n.t === "ref" ? n.rect : void 0;
}
function ca(e, t, n, r) {
	if (e.length === 0) {
		let e = r ? n.curRow : n.curCol;
		return e === void 0 ? Y("#VALUE!") : K(e + 1);
	}
	if (e.length !== 1) return Y("#VALUE!");
	let i = sa(e[0], t);
	return i ? K((r ? i.r0 : i.c0) + 1) : Y("#VALUE!");
}
function la(e, t, n) {
	if (e.length !== 1) return Y("#VALUE!");
	let r = sa(e[0], t);
	return r ? K(n ? r.r1 - r.r0 + 1 : r.c1 - r.c0 + 1) : Y("#VALUE!");
}
function ua(e, t, n) {
	if (e.length !== 1) return Y("#VALUE!");
	let r = X(t(e[0]), n);
	return r.t === "str" ? K(2) : r.t === "bool" ? K(4) : r.t === "err" ? K(16) : K(1);
}
var da = {
	"#NULL!": 1,
	"#DIV/0!": 2,
	"#VALUE!": 3,
	"#REF!": 4,
	"#NAME?": 5,
	"#NUM!": 6,
	"#N/A": 7
};
function fa(e, t, n) {
	if (e.length !== 1) return Y("#VALUE!");
	let r = X(t(e[0]), n);
	return r.t === "err" ? K(da[r.v]) : Y("#N/A");
}
function pa(e, t, n) {
	if (e.length !== 1) return Y("#VALUE!");
	let r = Z(e, t, n, 0);
	if (typeof r != "number") return Y(r.e);
	let i = Math.trunc(r);
	return i < 1 || i > 1114111 ? Y("#VALUE!") : q(String.fromCodePoint(i));
}
function ma(e, t, n) {
	let r = Q(e, t, n, 0);
	return typeof r == "string" ? e.length !== 1 || r.length === 0 ? Y("#VALUE!") : K(r.codePointAt(0)) : Y(r.v);
}
// src/ream/excel/formula/eval.ts
var ha = {
	dRow: 0,
	dCol: 0
};
function ga(e, t, n) {
	switch (e.k) {
		case "num": return K(e.v);
		case "str": return q(e.v);
		case "bool": return J(e.v);
		case "err": return Y(e.v);
		case "cell": {
			let r = ya(e.sheet, t);
			if (r === !1) return Y("#REF!");
			let i = va(e.ref, n);
			return i ? {
				t: "ref",
				rect: {
					r0: i.row,
					c0: i.col,
					r1: i.row,
					c1: i.col
				},
				...r === void 0 ? {} : { sheet: r }
			} : Y("#REF!");
		}
		case "range": {
			let r = ya(e.sheet, t);
			if (r === !1) return Y("#REF!");
			let i = va(e.a, n), a = va(e.b, n);
			return !i || !a ? Y("#REF!") : {
				t: "ref",
				rect: {
					r0: Math.min(i.row, a.row),
					c0: Math.min(i.col, a.col),
					r1: Math.max(i.row, a.row),
					c1: Math.max(i.col, a.col)
				},
				...r === void 0 ? {} : { sheet: r }
			};
		}
		case "name": return t.resolveName?.(e.name) ?? Y("#NAME?");
		case "sref": return _a(e.ref, t, n);
		case "array": return {
			t: "arr",
			rows: e.rows.map((e) => e.map((e) => X(ga(e, t, n), t)))
		};
		case "unary": return ba(e.op, ga(e.x, t, n), t);
		case "pct": {
			let r = Mr(ga(e.x, t, n), t);
			return typeof r == "string" ? Y(r) : K(r / 100);
		}
		case "bin": return xa(e.op, e.a, e.b, t, n);
		case "call": return Ir(e.name, e.args, (e) => ga(e, t, n), t, n);
	}
}
function _a(e, t, n) {
	let r = e.table.length > 0 ? t.table?.(e.table) : n.curRow !== void 0 && n.curCol !== void 0 ? t.tableAt?.(n.curRow, n.curCol) : void 0;
	if (!r) return Y("#REF!");
	let { r0: i, c0: a, r1: o, c1: s } = r.ref, c = i + r.headerRowCount - 1, l = o - r.totalsRowCount + 1, u = (e.areas.length > 0 ? e.areas : ["#Data"]).map((e) => {
		switch (e) {
			case "#All": return [i, o];
			case "#Data": return [c + 1, l - 1];
			case "#Headers": return r.headerRowCount > 0 ? [i, c] : void 0;
			case "#Totals": return r.totalsRowCount > 0 ? [l, o] : void 0;
			case "#This Row": return n.curRow === void 0 ? void 0 : [n.curRow, n.curRow];
		}
	});
	if (u.some((e) => e === void 0 || e[1] < e[0])) return Y("#REF!");
	let d = Math.min(...u.map((e) => e[0])), f = Math.max(...u.map((e) => e[1])), p = a, m = s;
	if (e.columns) {
		let t = (e) => r.columns.findIndex((t) => t.toLowerCase() === e.toLowerCase()), n = t(e.columns[0]), i = t(e.columns[1]);
		if (n < 0 || i < 0) return Y("#REF!");
		p = a + Math.min(n, i), m = a + Math.max(n, i);
	}
	return {
		t: "ref",
		rect: {
			r0: d,
			c0: p,
			r1: f,
			c1: m
		},
		...r.sheet === void 0 ? {} : { sheet: r.sheet }
	};
}
function va(e, t) {
	let n = e.row.abs ? e.row.index : e.row.index + t.dRow, r = e.col.abs ? e.col.index : e.col.index + t.dCol;
	if (!(n < 0 || r < 0)) return {
		row: n,
		col: r
	};
}
function ya(e, t) {
	if (e === void 0) return;
	let n = t.sheetIndex?.(e);
	return n !== void 0 && n;
}
function ba(e, t, n) {
	let r = Mr(t, n);
	return typeof r == "string" ? Y(r) : K(e === "-" ? -r : r);
}
function xa(e, t, n, r, i) {
	let a = ga(t, r, i), o = ga(n, r, i);
	return a.t === "arr" || o.t === "arr" ? Ca(e, a, o, r) : Sa(e, a, o, r);
}
function Sa(e, t, n, r) {
	if (e === "&") {
		let e = Nr(t, r);
		if (typeof e != "string") return Y(e);
		let i = Nr(n, r);
		return typeof i == "string" ? q(e + i) : Y(i);
	}
	if (e === "=" || e === "<>" || e === "<" || e === ">" || e === "<=" || e === ">=") return wa(e, X(t, r), X(n, r));
	let i = Mr(t, r);
	if (typeof i == "string") return Y(i);
	let a = Mr(n, r);
	if (typeof a == "string") return Y(a);
	switch (e) {
		case "+": return K(i + a);
		case "-": return K(i - a);
		case "*": return K(i * a);
		case "/": return a === 0 ? Y("#DIV/0!") : K(i / a);
		case "^": {
			let e = i ** +a;
			return Number.isNaN(e) ? Y("#NUM!") : K(e);
		}
	}
}
function Ca(e, t, n, r) {
	let i = t.t === "arr" ? t.rows : [[X(t, r)]], a = n.t === "arr" ? n.rows : [[X(n, r)]], o = Math.max(i.length, a.length), s = [];
	for (let t = 0; t < o; t++) {
		let n = i[i.length === 1 ? 0 : t], o = a[a.length === 1 ? 0 : t];
		if (!n || !o) return Y("#VALUE!");
		let c = Math.max(n.length, o.length), l = [];
		for (let t = 0; t < c; t++) {
			let i = n[n.length === 1 ? 0 : t], a = o[o.length === 1 ? 0 : t];
			if (i === void 0 || a === void 0) return Y("#VALUE!");
			let s = Sa(e, i, a, r);
			l.push(s.t === "ref" || s.t === "arr" ? Y("#VALUE!") : s);
		}
		s.push(l);
	}
	return {
		t: "arr",
		rows: s
	};
}
function wa(e, t, n) {
	let r = Ta(t, n);
	if (typeof r == "string") return Y(r);
	switch (e) {
		case "=": return J(r === 0);
		case "<>": return J(r !== 0);
		case "<": return J(r < 0);
		case ">": return J(r > 0);
		case "<=": return J(r <= 0);
		case ">=": return J(r >= 0);
		default: return Y("#VALUE!");
	}
}
function Ta(e, t) {
	if (e.t === "err") return e.v;
	if (t.t === "err") return t.v;
	let n = Ea(e, t), r = Ea(t, e), i = Da(n), a = Da(r);
	if (i !== a) return i < a ? -1 : 1;
	if (n.t === "str" && r.t === "str") {
		let e = n.v.toLowerCase(), t = r.v.toLowerCase();
		return e < t ? -1 : +(e > t);
	}
	let o = Oa(n), s = Oa(r);
	return o < s ? -1 : +(o > s);
}
function Ea(e, t) {
	if (e.t !== "blank") return e;
	switch (t.t) {
		case "str": return {
			t: "str",
			v: ""
		};
		case "bool": return {
			t: "bool",
			v: !1
		};
		default: return {
			t: "num",
			v: 0
		};
	}
}
function Da(e) {
	switch (e.t) {
		case "num": return 0;
		case "str": return 1;
		case "bool": return 2;
		default: return 0;
	}
}
function Oa(e) {
	return e.t === "num" ? e.v : e.t === "bool" ? +!!e.v : 0;
}
// src/ream/excel/formula/index.ts
function ka(e) {
	try {
		return { ast: fr(e) };
	} catch {
		return;
	}
}
function Aa(e, t, n = ha) {
	return Pr(ga(e.ast, t, n), t) === !0;
}
// src/ream/excel/conditional-format.ts
function ja(e, t, n, r, i = !1, a, o, s, c) {
	if (!e || e.length === 0) return;
	let l = t.dxfs ?? [], u = e.some((e) => e.rules.some((e) => e.type === "expression")), d = e.some((e) => e.rules.some((e) => (e.type === "colorScale" || e.type === "dataBar" || e.type === "iconSet") && e.cfvos.some((e) => e.val !== void 0 && !Number.isFinite(Number(e.val))))), f = a === void 0 ? void 0 : Sr(a, i), p = (u || d) && o ? {
		sheets: [...o].map(([e, t]) => ({
			name: e,
			cells: t.cells,
			...t.tables ? { tables: t.tables } : {}
		})),
		...s === void 0 ? {} : { currentSheet: s },
		definedNames: c ?? []
	} : void 0, m = u || d ? Fa(n, r, f, i, p) : void 0, h = m ? (e) => {
		let t = ka(e.startsWith("=") ? e.slice(1) : e);
		if (!t) return;
		let n = Mr(ga(t.ast, m, ha), m);
		return typeof n == "number" && Number.isFinite(n) ? n : void 0;
	} : void 0, g = [];
	for (let t of e) for (let e of t.rules) if (e.type === "colorScale") g.push({
		ranges: t.ranges,
		rule: e,
		scale: Ja(e, t.ranges, n, h)
	});
	else if (e.type === "dataBar") g.push({
		ranges: t.ranges,
		rule: e,
		bar: to(e, t.ranges, n, h)
	});
	else if (e.type === "iconSet") g.push({
		ranges: t.ranges,
		rule: e,
		iconThresholds: io(e, t.ranges, n, h)
	});
	else if (e.type === "top10") g.push({
		ranges: t.ranges,
		rule: e,
		threshold: po(e, t.ranges, n)
	});
	else if (e.type === "aboveAverage") g.push({
		ranges: t.ranges,
		rule: e,
		threshold: mo(e, t.ranges, n)
	});
	else if (e.type === "duplicateValues" || e.type === "uniqueValues") g.push({
		ranges: t.ranges,
		rule: e,
		dupKeys: ho(e, t.ranges, n, r)
	});
	else if (e.type === "expression") {
		let n = t.ranges[0];
		g.push({
			ranges: t.ranges,
			rule: e,
			compiled: ka(e.formula),
			...n ? { origin: {
				row: n.startRow,
				col: n.startColumn
			} } : {}
		});
	} else g.push({
		ranges: t.ranges,
		rule: e
	});
	return g.sort((e, t) => e.rule.priority - t.rule.priority), (e, t, n, r, a) => {
		if (!u && n === void 0 && (r === void 0 || r.length === 0)) return;
		let o = a === !0 ? void 0 : za(n, r), s, c = !1, d, p = !1, h, _ = (e) => {
			s = Ka(e.dxf ?? l[e.dxfId]), c = !0;
		};
		for (let { ranges: a, rule: l, scale: u, bar: v, iconThresholds: y, threshold: b, dupKeys: x, compiled: S, origin: C } of g) if (Ha(a, e, t)) switch (l.type) {
			case "cellIs":
				if (c) break;
				(n !== void 0 && Number.isFinite(Number(Ua(l.formulas[0]))) ? Ga(l.operator, n, l.formulas) : r !== void 0 && Wa(l.operator, r, l.formulas)) && _(l);
				break;
			case "colorScale":
				!c && n !== void 0 && u && (s = { fillHex: eo(Za(u, n)) }, c = !0);
				break;
			case "dataBar":
				!d && n !== void 0 && v && (d = no(v, n), l.showValue === !1 && (p = !0));
				break;
			case "iconSet":
				if (!h && n !== void 0 && y) {
					let e = ao(y, n);
					h = oo(l.iconSet, y.length, e, l.reverse ?? !1), l.showValue === !1 && (p = !0);
				}
				break;
			case "top10":
			case "aboveAverage":
				!c && n !== void 0 && b && Va(b, n) && _(l);
				break;
			case "duplicateValues":
			case "uniqueValues":
				!c && o !== void 0 && x?.has(o) && _(l);
				break;
			case "containsText":
			case "notContainsText":
			case "beginsWith":
			case "endsWith":
				!c && r !== void 0 && Ba(l, r) && _(l);
				break;
			case "expression":
				if (!c && S && m && C) {
					let n = {
						dRow: e - C.row,
						dCol: t - C.col,
						curRow: e,
						curCol: t
					};
					Aa(S, m, n) && _(l);
				}
				break;
			case "timePeriod": !c && n !== void 0 && f !== void 0 && wr(l.timePeriod, n, f, i) && _(l);
		}
		return !d && !h ? s : {
			...s ?? {},
			...d ? { dataBar: d } : {},
			...h ? { icon: h } : {},
			...p ? { hideValue: !0 } : {}
		};
	};
}
var Ma = 16384;
function Na(e, t) {
	let n = /* @__PURE__ */ new Map(), r = [];
	for (let i of e) {
		let e = Ia(i, t);
		e.t !== "blank" && (n.set(i.row * Ma + i.column, e), r.push({
			row: i.row,
			col: i.column,
			value: e
		}));
	}
	return {
		byKey: n,
		populated: r
	};
}
function Pa(e, t, n) {
	for (let r of e.populated) r.row >= t.r0 && r.row <= t.r1 && r.col >= t.c0 && r.col <= t.c1 && n(r.row, r.col, r.value);
}
function Fa(e, t, n, r, i) {
	let a = Na(e, t), o = {
		nowSerial: n,
		date1904: r,
		getCell: (e, t) => a.byKey.get(e * Ma + t) ?? Tr,
		eachCell: (e, t) => Pa(a, e, t)
	};
	if (!i) return o;
	let s = /* @__PURE__ */ new Map();
	i.sheets.forEach((e, t) => s.set(e.name.toLowerCase(), t));
	let c = Array(i.sheets.length), l = (e) => c[e] ??= Na(i.sheets[e].cells, t), u = i.currentSheet === void 0 ? void 0 : s.get(i.currentSheet.toLowerCase()), d = /* @__PURE__ */ new Map();
	for (let e of i.definedNames) {
		if (e.localSheetId !== void 0 && e.localSheetId !== u) continue;
		let t = e.name.toLowerCase();
		e.localSheetId === void 0 && d.has(t) || d.set(t, e);
	}
	let f = /* @__PURE__ */ new Map(), p = [];
	i.sheets.forEach((e, t) => {
		for (let n of e.tables ?? []) {
			let e = {
				...t === u ? {} : { sheet: t },
				ref: {
					r0: n.ref.startRow,
					c0: n.ref.startColumn,
					r1: n.ref.endRow,
					c1: n.ref.endColumn
				},
				headerRowCount: n.headerRowCount,
				totalsRowCount: n.totalsRowCount ?? 0,
				columns: n.columns ?? []
			};
			n.name !== void 0 && f.set(n.name.toLowerCase(), e), t === u && p.push(e);
		}
	});
	let m = /* @__PURE__ */ new Set(), h = {
		...o,
		sheetIndex: (e) => s.get(e.toLowerCase()),
		getCellOn: (e, t, n) => l(e).byKey.get(t * Ma + n) ?? Tr,
		eachCellOn: (e, t, n) => Pa(l(e), t, n),
		table: (e) => f.get(e.toLowerCase()),
		tableAt: (e, t) => p.find((n) => e >= n.ref.r0 && e <= n.ref.r1 && t >= n.ref.c0 && t <= n.ref.c1),
		resolveName: (e) => {
			let t = e.toLowerCase(), n = d.get(t);
			if (!n || m.has(t)) return;
			let r = ka(n.value.startsWith("=") ? n.value.slice(1) : n.value);
			if (!r) return;
			let i = r.ast;
			if (i.k === "num") return K(i.v);
			if (i.k === "str") return q(i.v);
			if (i.k === "bool") return J(i.v);
			m.add(t);
			try {
				return ga(i, h, ha);
			} finally {
				m.delete(t);
			}
		}
	};
	return h;
}
function Ia(e, t) {
	switch (e.type) {
		case "n": {
			let t = Number(e.rawValue);
			return Number.isFinite(t) ? K(t) : Tr;
		}
		case "b": return J(e.rawValue === "1" || e.rawValue.toUpperCase() === "TRUE");
		case "e": return Y(Ra(e.rawValue));
		case "s":
		case "str":
		case "inlineStr": return q(t ? t(e) : e.inlineText ?? e.rawValue);
		default: return e.rawValue.length > 0 ? q(e.rawValue) : Tr;
	}
}
var La = /* @__PURE__ */ new Set([
	"#NULL!",
	"#DIV/0!",
	"#VALUE!",
	"#REF!",
	"#NAME?",
	"#NUM!",
	"#N/A"
]);
function Ra(e) {
	return La.has(e) ? e : "#VALUE!";
}
function za(e, t) {
	if (e !== void 0) return `n:${e}`;
	if (t === void 0) return;
	let n = t.trim().toLowerCase();
	return n.length > 0 ? `s:${n}` : void 0;
}
function Ba(e, t) {
	let n = t.toLowerCase(), r = e.text.toLowerCase();
	switch (e.type) {
		case "containsText": return n.includes(r);
		case "notContainsText": return !n.includes(r);
		case "beginsWith": return n.startsWith(r);
		case "endsWith": return n.endsWith(r);
	}
}
function Va(e, t) {
	return e.below ? e.orEqual ? t <= e.threshold : t < e.threshold : e.orEqual ? t >= e.threshold : t > e.threshold;
}
function Ha(e, t, n) {
	for (let r of e) if (t >= r.startRow && t <= r.endRow && n >= r.startColumn && n <= r.endColumn) return !0;
	return !1;
}
function Ua(e) {
	let t = (e ?? "").trim(), n = /^"(.*)"$/su.exec(t);
	return n ? n[1] ?? "" : t;
}
function Wa(e, t, n) {
	let r = Ua(n[0]).toLowerCase(), i = t.toLowerCase();
	switch (e) {
		case "lessThan": return i < r;
		case "lessThanOrEqual": return i <= r;
		case "equal": return i === r;
		case "notEqual": return i !== r;
		case "greaterThanOrEqual": return i >= r;
		case "greaterThan": return i > r;
		case "between":
		case "notBetween": {
			let t = Ua(n[1]).toLowerCase(), a = i >= (r <= t ? r : t) && i <= (r <= t ? t : r);
			return e === "between" ? a : !a;
		}
	}
}
function Ga(e, t, n) {
	let r = Number(n[0]);
	if (!Number.isFinite(r)) return !1;
	switch (e) {
		case "lessThan": return t < r;
		case "lessThanOrEqual": return t <= r;
		case "equal": return t === r;
		case "notEqual": return t !== r;
		case "greaterThanOrEqual": return t >= r;
		case "greaterThan": return t > r;
		case "between":
		case "notBetween": {
			let i = Number(n[1]);
			if (!Number.isFinite(i)) return !1;
			let a = t >= Math.min(r, i) && t <= Math.max(r, i);
			return e === "between" ? a : !a;
		}
	}
}
function Ka(e) {
	if (!e) return;
	let t = e.fill?.bgColorHex ?? e.fill?.fgColorHex, n = {};
	return t && (n.fillHex = t), e.font?.colorHex && (n.fontColorHex = e.font.colorHex), e.font?.bold !== void 0 && (n.bold = e.font.bold), e.font?.italic !== void 0 && (n.italic = e.font.italic), e.font?.strike !== void 0 && (n.strike = e.font.strike), e.border && (n.border = e.border), e.numberFormat && (n.numberFormat = e.numberFormat), Object.keys(n).length > 0 ? n : void 0;
}
function qa(e, t) {
	let n = [];
	for (let r of e) {
		if (r.type !== "n") continue;
		let e = Number(r.rawValue);
		Number.isFinite(e) && Ha(t, r.row, r.column) && n.push(e);
	}
	return n;
}
function Ja(e, t, n, r) {
	let i = qa(n, t);
	if (i.length === 0) return;
	let a = [...i].sort((e, t) => e - t), o = a[0], s = a[a.length - 1], c = [];
	for (let [t, n] of e.cfvos.entries()) {
		let i = Ya(n, o, s, a, t === e.cfvos.length - 1, r);
		if (i === void 0) return;
		c.push(i);
	}
	let l = [];
	for (let t of e.colorsHex) {
		let e = $a(t);
		if (!e) return;
		l.push(e);
	}
	if (!(c.length < 2 || c.length !== l.length)) {
		for (let e = 1; e < c.length; e++) c[e] < c[e - 1] && (c[e] = c[e - 1]);
		return {
			thresholds: c,
			colors: l
		};
	}
}
function Ya(e, t, n, r, i = !1, a) {
	let o = () => {
		let t = Number(e.val);
		return Number.isFinite(t) ? t : e.val === void 0 ? void 0 : a?.(e.val);
	};
	switch (e.type) {
		case "min":
		case "autoMin": return t;
		case "max":
		case "autoMax": return n;
		case "num": return o();
		case "formula": return o() ?? (i ? n : t);
		case "percent": {
			let e = o();
			return e === void 0 ? void 0 : t + (n - t) * (e / 100);
		}
		case "percentile": {
			let e = o();
			return e === void 0 ? void 0 : Xa(r, e);
		}
	}
}
function Xa(e, t) {
	let n = e.length;
	if (n === 1) return e[0];
	let r = Math.min(100, Math.max(0, t)) / 100 * (n - 1), i = Math.floor(r), a = r - i, o = e[i];
	return o + a * (e[Math.min(i + 1, n - 1)] - o);
}
function Za(e, t) {
	let { thresholds: n, colors: r } = e, i = n.length - 1;
	if (t <= n[0]) return r[0];
	if (t >= n[i]) return r[i];
	let a = 0;
	for (; a < i && t > n[a + 1];) a++;
	let o = n[a], s = n[a + 1], c = s > o ? (t - o) / (s - o) : 0;
	return Qa(r[a], r[a + 1], c);
}
function Qa(e, t, n) {
	return [
		e[0] + (t[0] - e[0]) * n,
		e[1] + (t[1] - e[1]) * n,
		e[2] + (t[2] - e[2]) * n
	];
}
function $a(e) {
	let t = e.length === 8 ? e.slice(2) : e;
	if (/^[0-9A-Fa-f]{6}$/.test(t)) return [
		parseInt(t.slice(0, 2), 16),
		parseInt(t.slice(2, 4), 16),
		parseInt(t.slice(4, 6), 16)
	];
}
function eo([e, t, n]) {
	let r = (e) => Math.max(0, Math.min(255, Math.round(e))).toString(16).padStart(2, "0").toUpperCase();
	return `${r(e)}${r(t)}${r(n)}`;
}
function to(e, t, n, r) {
	let i = qa(n, t);
	if (i.length === 0) return;
	let a = [...i].sort((e, t) => e - t), o = a[0], s = a[a.length - 1], c = Ya(e.cfvos[0], o, s, a, !1, r), l = Ya(e.cfvos[1], o, s, a, !0, r);
	if (c !== void 0 && l !== void 0) return {
		lower: c,
		upper: l,
		colorHex: e.colorHex,
		negativeColorHex: "FF0000",
		minLen: (e.minLength ?? 10) / 100,
		maxLen: (e.maxLength ?? 90) / 100,
		solid: e.gradient === !1
	};
}
function no(e, t) {
	let n = e.solid ? { solid: !0 } : {};
	if (e.lower < 0 && e.upper > 0) {
		let r = -e.lower / (e.upper - e.lower);
		if (t >= 0) return {
			fraction: t / e.upper * (1 - r),
			colorHex: e.colorHex,
			startFraction: r,
			...n
		};
		let i = Math.abs(t) / Math.abs(e.lower) * r;
		return {
			fraction: i,
			colorHex: e.negativeColorHex,
			startFraction: r - i,
			negative: !0,
			...n
		};
	}
	return {
		fraction: ro(e, t),
		colorHex: e.colorHex,
		...n
	};
}
function ro(e, t) {
	let n = e.upper > e.lower ? Math.min(1, Math.max(0, (t - e.lower) / (e.upper - e.lower))) : +(t >= e.upper);
	return e.minLen + n * (e.maxLen - e.minLen);
}
function io(e, t, n, r) {
	let i = qa(n, t);
	if (i.length === 0) return;
	let a = [...i].sort((e, t) => e - t), o = a[0], s = a[a.length - 1], c = [];
	for (let t of e.cfvos) {
		let e = Ya(t, o, s, a, !1, r);
		if (e === void 0) return;
		c.push(e);
	}
	return c;
}
function ao(e, t) {
	let n = 0;
	for (let r = 1; r < e.length; r++) t >= e[r] && n++;
	return n;
}
function oo(e, t, n, r) {
	let i = r ? t - 1 - n : n;
	if (/Rating/i.test(e)) return {
		shape: "bars",
		colorHex: co,
		fill: {
			filled: i + 1,
			levels: t
		}
	};
	if (/Quarters/i.test(e)) return {
		shape: "pie",
		colorHex: co,
		fill: {
			filled: i,
			levels: t - 1
		}
	};
	let a = /Gray/i.test(e) ? so : fo(t, i);
	return {
		shape: lo(e, i, t),
		colorHex: a
	};
}
var so = "808080", co = "595959";
function lo(e, t, n) {
	return e.includes("Arrows") ? t <= 0 ? "triangleDown" : t >= n - 1 ? "triangleUp" : "triangleRight" : e.includes("Symbols") ? t <= 0 ? "cross" : t >= n - 1 ? "check" : "exclamation" : e.includes("Signs") ? t <= 0 ? "diamond" : t >= n - 1 ? "circle" : "triangleUp" : e.includes("Flags") ? "square" : "circle";
}
var uo = {
	3: [
		"FF0000",
		"FFC000",
		"00B050"
	],
	4: [
		"FF0000",
		"FF8C00",
		"FFC000",
		"00B050"
	],
	5: [
		"FF0000",
		"FF8C00",
		"FFC000",
		"92D050",
		"00B050"
	]
};
function fo(e, t) {
	let n = uo[e] ?? uo[3];
	return n[Math.max(0, Math.min(n.length - 1, t))];
}
function po(e, t, n) {
	let r = qa(n, t);
	if (r.length === 0) return;
	let i = r.length, a = e.percent ? Math.floor(i * e.rank / 100) : e.rank, o = Math.max(1, Math.min(i, a));
	return {
		threshold: [...r].sort((t, n) => e.bottom ? t - n : n - t)[o - 1],
		below: e.bottom,
		orEqual: !0
	};
}
function mo(e, t, n) {
	let r = qa(n, t);
	if (r.length === 0) return;
	let i = r.reduce((e, t) => e + t, 0) / r.length, a = i;
	if (e.stdDev !== void 0 && e.stdDev > 0) {
		let t = r.reduce((e, t) => e + (t - i) * (t - i), 0) / r.length, n = Math.sqrt(t);
		a = e.aboveAverage ? i + e.stdDev * n : i - e.stdDev * n;
	}
	return {
		threshold: a,
		below: !e.aboveAverage,
		orEqual: e.equalAverage
	};
}
function ho(e, t, n, r) {
	let i = /* @__PURE__ */ new Map();
	for (let e of n) {
		if (!Ha(t, e.row, e.column)) continue;
		let n = go(e, r);
		n !== void 0 && i.set(n, (i.get(n) ?? 0) + 1);
	}
	if (i.size === 0) return;
	let a = e.type === "duplicateValues" ? (e) => e >= 2 : (e) => e === 1, o = /* @__PURE__ */ new Set();
	for (let [e, t] of i) a(t) && o.add(e);
	return o;
}
function go(e, t) {
	if (e.type === "n") {
		if (e.rawValue.length === 0) return;
		let t = Number(e.rawValue);
		return Number.isFinite(t) ? `n:${t}` : void 0;
	}
	if (!t) return;
	let n = t(e).trim().toLowerCase();
	return n.length > 0 ? `s:${n}` : void 0;
}
var _o = 11, vo = 64, yo = 512, bo = 15;
function xo(e, t) {
	return Eo(e, t);
}
function So(e, t, n) {
	return e === void 0 ? {} : { overlay: {
		sheetLeftPt: M(e),
		widthPt: M(t.reduce((e, t) => e + t, 0)),
		leftPt: M(n),
		drawings: []
	} };
}
function Co(e, t) {
	return (e ?? []).map((e) => ({
		xPt: e.xPt * t,
		yPt: e.yPt * t,
		widthPt: e.widthPt * t,
		heightPt: e.heightPt * t
	}));
}
function wo(e, t, n) {
	let r = e * t, i = /* @__PURE__ */ new Set();
	for (let a of n) a.index >= e || i.has(a.index) || (i.add(a.index), r += a.twips - t);
	return r;
}
function To(e, t) {
	if (e.defaultColWidthChars !== void 0) return Eo(e.defaultColWidthChars, t);
	let n = ((e.baseColWidthChars ?? Oo) * t + 75) / bo;
	return Math.ceil(n / 8) * 8 * bo;
}
function Eo(e, t) {
	let n = t / bo;
	return e >= 1 && n > 0 ? Math.trunc((256 * e + Math.trunc(128 / n)) / 256 * n) * bo : Math.trunc(e * t / bo + .5) * bo;
}
var Do = 1.5, Oo = 8, ko = [
	[/^(calibri|carlito)$/i, 1063 / 2048],
	[/^(arial|helvetica|liberation sans|arimo|arial unicode ms)$/i, 1139 / 2048],
	[/^(times new roman|liberation serif|tinos)$/i, 1024 / 2048],
	[/^(tahoma)$/i, 1118 / 2048],
	[/^(verdana|dejavu sans)$/i, 1303 / 2048],
	[
		/* @__PURE__ */ RegExp("^(新細明體|細明體|pmingliu|mingliu|標楷體|dfkai-sb|宋体|新宋体|simsun|nsimsun|黑体|simhei|微软雅黑|microsoft yahei|微軟正黑體|microsoft jhenghei|ＭＳ [Ｐ]?明朝|ＭＳ [Ｐ]?ゴシック|ms [p]?mincho|ms [p]?gothic|meiryo|メイリオ|游ゴシック|yu gothic|굴림체?|gulim(che)?|돋움체?|dotum(che)?|바탕체?|batang(che)?|맑은 고딕|malgun gothic)$", "iu"),
		1024 / 2048,
		1
	]
], Ao = [
	[/^(calibri|carlito)$/i, 463 / 2048],
	[/^(arial|helvetica|liberation sans|arimo|arial unicode ms)$/i, 569 / 2048],
	[/^(times new roman|liberation serif|tinos)$/i, 512 / 2048],
	[/^(cambria|caladea)$/i, 220 / 1e3],
	[/^(tahoma)$/i, 640 / 2048],
	[/^(verdana|dejavu sans)$/i, 720 / 2048]
];
function jo(e) {
	let t = e.fonts[0], n = t?.sizePt !== void 0 && Number.isFinite(t.sizePt) && t.sizePt > 0 ? t.sizePt : _o, r = t?.name?.trim() ?? "", i = Ao.find(([e]) => e.test(r))?.[1] ?? .25;
	return Math.round(3 * i * n * Ro);
}
function Mo(e, t) {
	let n = t !== void 0 && Number.isFinite(t) && t > 0 ? t : 11, r = ko.find(([t]) => t.test(e.trim()));
	if (r === void 0) return 105;
	let [, i, a = 0] = r, o = Math.trunc(i * n * (96 / 72)) + a;
	return o > 0 ? o * bo : 105;
}
function No(e, t) {
	let n = e.fonts[0];
	return n?.name === void 0 ? Po(t) : Mo(n.name, n.sizePt);
}
function Po(e) {
	return e === void 0 || !Number.isFinite(e) || e <= 0 ? 105 : e * Ro;
}
var Fo = 15, Io = /* @__PURE__ */ new Map([
	[8, 11],
	[9, 12],
	[10, 12.75],
	[11, 15],
	[12, 15.75],
	[14, 18]
]);
function Lo(e) {
	if (e === void 0 || !Number.isFinite(e) || e <= 0) return Fo;
	let t = Io.get(e);
	return t === void 0 ? Math.ceil(e * 12.75 / 10 / .75) * .75 : t;
}
var Ro = 20, zo = 1440, Bo = /* @__PURE__ */ new Map([
	[1, [12240, 15840]],
	[3, [15840, 24480]],
	[5, [12240, 20160]],
	[8, [16838, 23811]],
	[9, [11906, 16838]],
	[11, [8392, 11906]],
	[70, [5953, 8392]]
]), Vo = [11900, 16840];
function Ho(e) {
	let t = Uo(e.pageSetup);
	return {
		...t ? { pageSize: t } : {},
		margins: Go(e.pageMargins),
		headers: [],
		footers: []
	};
}
function Uo(e) {
	if (!e) return;
	let t = e.paperSize === void 0 ? Vo : Bo.get(e.paperSize) ?? Vo, [n, r] = e.orientation === "landscape" ? [t[1], t[0]] : t, i = e.orientation === "landscape" ? "landscape" : "portrait";
	if (e.paperSize !== void 0 || e.orientation === "landscape") return {
		width: A(n),
		height: A(r),
		orientation: i
	};
}
var Wo = {
	left: A(Math.round(.7 * zo)),
	right: A(Math.round(.7 * zo)),
	top: A(Math.round(.75 * zo)),
	bottom: A(Math.round(.75 * zo)),
	header: A(Math.round(.3 * zo)),
	footer: A(Math.round(.3 * zo))
};
function Go(e) {
	return e ? {
		top: A(Math.round(e.topInches * zo)),
		right: A(Math.round(e.rightInches * zo)),
		bottom: A(Math.round(e.bottomInches * zo)),
		left: A(Math.round(e.leftInches * zo)),
		...e.headerInches === void 0 ? {} : { header: A(Math.round(e.headerInches * zo)) },
		...e.footerInches === void 0 ? {} : { footer: A(Math.round(e.footerInches * zo)) }
	} : Wo;
}
var Ko = "_xlnm.Print_Area", qo = "_xlnm.Print_Titles";
function Jo(e, t) {
	for (let n of e) if (n.name === Ko && n.localSheetId === t) return Ce(n.value);
}
function Yo(e, t) {
	for (let n of e) if (n.name === qo && n.localSheetId === t) return Se(n.value);
}
var Xo = .1;
function Zo(e) {
	return es(e) / Ro;
}
function Qo(e, t) {
	return !e.fitToPage || t > 1;
}
function $o(e, t) {
	let n = (t === "rows" ? e.rowBreaks : e.colBreaks) ?? [];
	if (!e.fitToPage) return n;
	let r = e.pageSetup;
	return ((t === "rows" ? r?.fitToHeight : r?.fitToWidth) ?? 1) >= 1 ? [] : n;
}
function es(e) {
	let t = Uo(e.pageSetup), n = t ? Math.round(t.width * 20) : Vo[0], r = Go(e.pageMargins), i = Math.round(r.left * 20), a = Math.round(r.right * 20);
	return Math.max(zo / 2, n - i - a);
}
function ts(e) {
	return ns(e) / Ro;
}
function ns(e) {
	let t = Uo(e.pageSetup), n = t ? Math.round(t.height * 20) : Vo[1], r = Go(e.pageMargins), i = Math.round(r.top * 20), a = Math.round(r.bottom * 20);
	return Math.max(zo / 2, n - i - a);
}
function rs(e, t, n, r, i) {
	let a = 1, o = 0;
	for (let s = 0; s < e.length; s++) {
		let c = e[s] * i;
		o > 0 && (t.has(s) || o + c > r) && (a++, o = n * i), o += c;
	}
	return a;
}
function is(e, t, n) {
	let r = Math.round(Xo * 100), i = Math.min(100, Math.floor(e * 100));
	if (i <= r) return Math.max(Xo, e);
	if (n(i / 100) <= t) return i / 100;
	let a = r;
	if (n(a / 100) > t) return e;
	for (; a < i;) {
		let e = Math.ceil((a + i) / 2);
		n(e / 100) <= t ? a = e : i = e - 1;
	}
	return a / 100;
}
function as(e, t, n, r, i, a) {
	let o = e.pageSetup, s = 1;
	if (e.fitToPage) {
		let e = o?.fitToWidth ?? 1, c = o?.fitToHeight ?? 1, l = 1, u = 1;
		e >= 1 && t > 0 && (l = n * e / t), c >= 1 && r > 0 && (u = i * c / r), e >= 1 && a.colTwips.length > 0 && (l = is(l, e, (e) => rs(a.colTwips, a.colBreaks, 0, n, e))), c >= 1 && a.rowTwips.length > 0 && (u = is(u, c, (e) => rs(a.rowTwips, a.rowBreaks, a.titleTwips, i, e))), s = Math.min(l, u);
	} else o?.scale !== void 0 && o.scale > 0 && (s = o.scale / 100);
	return Math.min(1, Math.max(Xo, s));
}
function os(e, t) {
	let n = e.fontSizePt ?? _o;
	return {
		...e,
		fontSizePt: M(Math.max(1, n * t))
	};
}
var ss = "C0C0C0", cs = {
	style: "single",
	width: M(.5),
	colorHex: "D4D4D4"
}, ls = 1000001, us = 1e6;
function ds(e, t, n, r, i) {
	let a = fs(e, t, n, r, i);
	return e.rightToLeft === !0 ? a.map((e) => e.kind === "table" ? {
		...e,
		table: dc(e.table, i.screen === !0)
	} : e) : a;
}
function fs(e, t, n, r, i) {
	if (e.maxRow < 0 || e.maxColumn < 0) return [];
	let a = e.rightToLeft === !0, o = jo(n), s = No(n, i.digitWidthPt), c = /* @__PURE__ */ new Map();
	for (let t of e.rowStyles ?? []) c.set(t.row, t.styleIndex);
	let u = e.columnStyles ?? [], d = (e, t, n) => {
		let r = c.get(e);
		if (r !== void 0) return n[r];
		for (let e of u) if (t + 1 >= e.min && t + 1 <= e.max) return n[e.styleIndex];
	}, f = -1, p = -1, m = /* @__PURE__ */ new Set();
	for (let t of e.cells) (t.rawValue !== "" || t.inlineText !== void 0) && (m.add($(t.row, t.column)), t.row > f && (f = t.row), t.column > p && (p = t.column));
	for (let t of e.merges) m.has($(t.startRow, t.startColumn)) && (t.endRow > f && (f = t.endRow), t.endColumn > p && (p = t.endColumn));
	for (let t of e.sparklines ?? []) {
		let e = Ce(t.sqref);
		e && (e.startRow > f && (f = e.startRow), e.startColumn > p && (p = e.startColumn));
	}
	if (f >= 0 && p >= 0 && i.drawingExtentPt) {
		let t = Math.round(i.drawingExtentPt.widthPt * Ro), n = To(e, s), r = (t) => {
			for (let n of e.columns) if (!(t < n.min - 1 || t > n.max - 1)) return n.hidden ? 0 : xo(n.widthChars, s);
			return n;
		}, a = 0;
		for (let e = 0; e < 16384 && a < t; e++) a += r(e), e > p && (p = e);
		let o = Math.round(i.drawingExtentPt.heightPt * Ro), c = Math.round((e.defaultRowHeightPt ?? Lo(i.defaultFontPt)) * Ro), l = new Map(e.rowHeights.map((e) => [e.row, e.hidden ? 0 : Math.round(e.heightPt * Ro)])), u = f + yo, d = 0;
		for (let e = 0; e <= u && d <= o; e++) d += l.get(e) ?? c, e > f && (f = e);
	}
	if (f >= 0 && p >= 0) {
		let t = p + vo, r = f + yo;
		for (let i of e.cells) i.column > t || i.row > r || i.column <= p && i.row <= f || Zs(i, n) && (i.row > f && (f = i.row), i.column > p && (p = i.column));
	}
	if (f < 0 && p < 0) {
		let t = es(e), r = To(e, s), i = 0, a = 0;
		for (; a < vo && i < t;) {
			let t = e.columns.find((e) => a >= e.min - 1 && a <= e.max - 1);
			i += t ? t.hidden ? 0 : xo(t.widthChars, s) : r, a++;
		}
		for (let t of e.cells) t.column >= a || t.row >= yo || Xs(t, n) && (t.row > f && (f = t.row), t.column > p && (p = t.column));
	}
	if (f < 0 || p < 0) return i.scaleSink && (i.scaleSink.value = as(e, Math.round((i.drawingExtentPt?.widthPt ?? 0) * Ro), es(e), Math.round((i.drawingExtentPt?.heightPt ?? 0) * Ro), ns(e), {
		rowTwips: [],
		rowBreaks: /* @__PURE__ */ new Set(),
		titleTwips: 0,
		colTwips: [],
		colBreaks: /* @__PURE__ */ new Set()
	})), [];
	p += Qs(e, p, t, n, r, s, i.screen === !0, i.image === !0);
	let g = 0, _ = 0, v = f, b = p;
	if (i.printArea && (g = Math.max(0, i.printArea.startRow), _ = Math.max(0, i.printArea.startColumn), v = Math.min(f, i.printArea.endRow), b = Math.min(p, i.printArea.endColumn)), v < g || b < _) return [];
	let x = 16384, S = v - g + 1, C = b - _ + 1, w = Math.min(C, x), T = Math.max(1, Math.min(S, 5e4, Math.floor(1e6 / w)));
	T < S && (T = Math.max(1, Js(e, g, T, _, w) + 1)), w < C && (w = Math.max(1, Ys(e, g, T, _, w) + 1));
	let E = (e, t, n, r) => e > t ? `the sheet declares cells past ${n} ${r}, the last SpreadsheetML defines` : "memory guard";
	T < S && i.losses?.push({
		severity: "dropped",
		feature: ne.tables,
		detail: `grid clipped to the first ${T} rows of ${S} in the used range (${E(g + S, 1048576, "row", "1048576")})`,
		...i.sheetName ? { where: `sheet "${i.sheetName}"` } : {}
	}), w < C && i.losses?.push({
		severity: "dropped",
		feature: ne.tables,
		detail: `grid clipped to the first ${w} columns of ${C} in the used range (${E(_ + C, x, "column", "XFD")})`,
		...i.sheetName ? { where: `sheet "${i.sheetName}"` } : {}
	});
	let ee = g + T - 1, te = _ + w - 1, D = Math.round((e.defaultRowHeightPt ?? Lo(i.defaultFontPt)) * Ro), re = /* @__PURE__ */ new Map();
	for (let e = 0; e < T; e++) re.set(e, {
		heightTwips: D,
		heightRule: "atLeast"
	});
	for (let t of e.rowHeights) {
		let e = t.row - g;
		if (e < 0 || e >= T) continue;
		let n = Math.round(t.heightPt * Ro);
		re.set(e, {
			heightTwips: n,
			heightRule: t.customHeight ? "exact" : "atLeast"
		});
	}
	let ae = Array.from({ length: T }, () => Array(w));
	for (let t of e.cells) {
		let e = t.row - g, n = t.column - _;
		e >= 0 && e < T && n >= 0 && n < w && (ae[e][n] = t);
	}
	let oe = /* @__PURE__ */ new Map(), O = /* @__PURE__ */ new Set();
	for (let t of e.merges) {
		if (t.endRow < g || t.startRow > ee || t.endColumn < _ || t.startColumn > te) continue;
		oe.set($(t.startRow, t.startColumn), t);
		let e = Math.min(t.endRow, ee), n = Math.min(t.endColumn, te);
		for (let r = Math.max(t.startRow, g); r <= e; r++) for (let e = Math.max(t.startColumn, _); e <= n; e++) (r !== t.startRow || e !== t.startColumn) && O.add($(r, e));
	}
	let se = To(e, s), k = Array(w).fill(se), ce = /* @__PURE__ */ new Set();
	for (let t of e.columns) {
		let e = xo(t.widthChars, s);
		for (let n = t.min - 1; n <= t.max - 1; n++) {
			let r = n - _;
			r < 0 || r >= w || (k[r] = e, t.hidden && ce.add(r));
		}
	}
	let le = /* @__PURE__ */ new Set();
	for (let t of e.rowHeights) t.hidden && le.add(t.row - g);
	let j = [];
	for (let e = 0; e < w; e++) ce.has(e) || j.push(e);
	let ue = j.map((e) => k[e]), de = ue.reduce((e, t) => e + t, 0), fe = 0, pe = [], he = /* @__PURE__ */ new Set(), N = new Set($o(e, "rows")), P = 0;
	for (let e = 0; e < T; e++) {
		if (le.has(e)) continue;
		let t = re.get(e)?.heightTwips ?? 300;
		fe += t;
		let n = e + g;
		N.has(n) && he.add(pe.length), i.titleRows && n >= i.titleRows.startRow && n <= i.titleRows.endRow && (P += t), pe.push(t);
	}
	let F = new Set($o(e, "cols")), ge = /* @__PURE__ */ new Set();
	j.forEach((e, t) => {
		F.has(e + _) && ge.add(t);
	});
	let _e = i.drawingExtentPt, I = i.screen ? 1 : as(e, Math.max(de, Math.round((_e?.widthPt ?? 0) * Ro)), es(e), Math.max(fe, Math.round((_e?.heightPt ?? 0) * Ro)), ns(e), {
		rowTwips: pe,
		rowBreaks: he,
		titleTwips: P,
		colTwips: ue,
		colBreaks: ge
	}), ve = I < .999;
	i.scaleSink && (i.scaleSink.value = I);
	let ye = i.screen ? void 0 : wo(g, D, e.rowHeights.map((e) => ({
		index: e.row,
		twips: e.hidden ? 0 : Math.round(e.heightPt * Ro)
	}))) * I, be = i.screen ? void 0 : A(Math.round(wo(_, se, e.columns.flatMap((e) => {
		let t = e.hidden ? 0 : xo(e.widthChars, s), n = [];
		for (let r = e.min - 1; r <= Math.min(e.max - 1, _ - 1); r++) n.push({
			index: r,
			twips: t
		});
		return n;
	})) * I)), xe = new Set(i.screen ? [] : $o(e, "rows")), Se = us, we = !1, Te = /* @__PURE__ */ new Map(), Ee = (e) => {
		let t = Te.get(e);
		if (t === void 0) {
			let r = e ? gs(e, n) : {};
			t = ve ? os(r, I) : r, Te.set(e, t);
		}
		return t;
	}, De = /* @__PURE__ */ new Map(), Oe = (e, t) => {
		let n = `${e ?? ""}|${t ? "rtl" : ""}`, r = De.get(n);
		if (r === void 0) {
			let i = t ? ws(e) : e;
			r = {
				...i ? { alignment: i } : {},
				...t ? { bidi: !0 } : {}
			}, De.set(n, r);
		}
		return r;
	}, ke = ja(e.conditionalFormats, n, e.cells, (e) => hs(e, t, n, r), r, i.now, i.sheetGrids, i.sheetName, i.definedNames), Ae = zs(e, i), je = Ks(e), Me = n.fonts[0]?.colorRef, Ne = Is(e.dataValidations), Pe = /* @__PURE__ */ new Map();
	{
		let t = $s(ue, I, ve), n = t.reduce((e, t) => e + t, 0), r = /* @__PURE__ */ new Set();
		for (let t of e.colBreaks ?? []) {
			let e = t - _;
			e > 0 && e < w && r.add(e);
		}
		let a = e.fitToPage ? e.pageSetup?.fitToWidth ?? 1 : 1, o = es(e);
		if (!i.screen && w > 1 && Qo(e, a) && (n > o || r.size > 0)) for (let e of Un(t, o, r)) for (let t = e.start; t <= e.end; t++) Pe.set(j[t] ?? t, j[e.end] ?? e.end);
	}
	let Fe = [], Ie = [], Le = -1;
	for (let s = 0; s < T; s++) {
		if (le.has(s)) continue;
		let c = s + g, u = [], f = /* @__PURE__ */ new Set(), p = [], m = [];
		for (let h = 0; h < w; h++) {
			if (ce.has(h) || f.has(h)) continue;
			let v = h + _, b = oe.get($(c, v));
			if (O.has($(c, v)) && !b) {
				let t = ps(e.merges, c, v);
				if (t && v === t.startColumn) {
					let e = ae[t.startRow - g]?.[t.startColumn - _], r = e ? n.cellXfs[e.styleIndex ?? 0] : void 0, i = ae[s]?.[h], a = i ? n.cellXfs[i.styleIndex ?? 0] : void 0;
					u.push(ms(t, te, c, ee, {
						shading: r ? Ds(r, n) : void 0,
						borders: (a ? As(a, n) : void 0) ?? (r ? As(r, n) : void 0)
					}));
				}
				continue;
			}
			let x = ae[s]?.[h], S = x ? hs(x, t, n, r) : "", C = !1;
			if (x?.type === "n" && x.rawValue.length > 0 && (n.cellXfs[x.styleIndex ?? 0]?.numFmtId ?? 0) === 0) {
				let e = nc(n.cellXfs[x.styleIndex ?? 0], n, 105), t = sc("0");
				if (e > 0 && t > 0) {
					let n = k[h];
					if (b) {
						n = 0;
						for (let e = b.startColumn; e <= Math.min(b.endColumn, te); e++) {
							let t = e - _;
							t >= 0 && t < w && !ce.has(t) && (n += k[t]);
						}
					}
					let r = (n - 75) / e, i = (e) => lc(e) / t <= r;
					S = ie(x.rawValue, i), C = !i(S);
				}
			}
			let T = S.length > 0 ? S : void 0;
			S.length > Se && (S = S.slice(0, Math.max(0, Se)), we || (we = !0, i.losses?.push({
				severity: "dropped",
				feature: ne.text,
				detail: `per-sheet text budget of ${us} characters exhausted; the remaining cells render empty`,
				...i.sheetName ? { where: `sheet "${i.sheetName}"` } : {}
			}))), Se -= S.length;
			let E = x ? n.cellXfs[x.styleIndex ?? 0] : d(c, v, n.cellXfs), D = Ee(E), re = (E ? n.fonts[E.fontId] : n.fonts[0])?.colorRef === Me;
			if (x?.type === "n" && E?.numFmtId) {
				let e = me(x.rawValue, E.numFmtId, n.numFmts);
				e !== void 0 && e !== D.colorHex && (D = {
					...D,
					colorHex: e
				}, re = !1);
			}
			let se = bs(E, x?.type, S), le = Cs(se, a), j = E ? Ds(E, n) : void 0, ue = je.get($(c, v));
			!j && ue?.shading && (j = ue.shading), ue?.fontColorHex && re && (D = {
				...D,
				colorHex: ue.fontColorHex
			}), ue?.bold && !D.bold && (D = {
				...D,
				bold: !0
			});
			let de = E ? Ms(As(E, n), I) : void 0;
			ue?.borders && (de = {
				...Ms(js(ue.borders), I),
				...de
			});
			let fe, M, pe = Ae.get($(c, v));
			if (ke && x) {
				let e = x.rawValue.length === 0 && x.inlineText === void 0, t = ke(c, v, x.type === "n" && Number.isFinite(Number(x.rawValue)) ? Number(x.rawValue) : void 0, T, e);
				t && (t.fillHex && (j = { colorHex: t.fillHex }), t.dataBar && (fe = t.dataBar), t.numberFormat !== void 0 && x.type === "n" && x.rawValue.length > 0 && (S = y(x.rawValue, ls, /* @__PURE__ */ new Map([[ls, t.numberFormat]]), r)), t.hideValue && (S = ""), t.icon && (M = t.icon), t.border && (de = {
					...de,
					...js(t.border)
				}), D = ys(D, t));
			}
			let he = 1, N = 1, P, F = E?.alignment?.wrapText === !0, ge = E?.alignment?.textRotation, _e = ge !== void 0 && ge !== 0 && S.length > 0, ve = E?.alignment?.shrinkToFit === !0 && !F && !_e;
			if (i.spill !== !1 && S.length > 0 && !b && !F && !_e && !ve && x && (x.type === "s" || x.type === "str" || x.type === "inlineStr") && (le === "left" || le === "center") && lc(S) * nc(E, n, 105) > k[h]) {
				let e = h + 1, t = (e) => !qs(ae[s]?.[e]) && !O.has($(c, e + _)) && !oe.has($(c, e + _)) && (!Zs(ae[s]?.[e], n) || hc(ae[s]?.[e], n, j, de)) && !Ae.has($(c, e + _)) && !(Ne.length > 0 && Ls(Ne, c, e + _)), r = Pe.get(h) ?? w - 1;
				for (; e <= r && (ce.has(e) || t(e));) e++;
				if (e <= r && !qs(ae[s]?.[e]) && !Ae.has($(c, e + _)) && !(Ne.length > 0 && Ls(Ne, c, e + _))) {
					let t = _c(ae[s]?.[e], n, j, de);
					t && (P = t, e++);
				}
				if (e > h + 1) {
					he = 0;
					for (let t = h; t < e; t++) ce.has(t) || he++;
					for (let t = h + 1; t < e; t++) f.add(t);
					N = 1;
					for (let t = h + 1; t < e; t++) if (!ce.has(t)) {
						if (!Zs(ae[s]?.[t], n)) break;
						N++;
					}
				}
			}
			if (ve && x && S.length > 0) {
				let e = lc(S) / sc("0") * nc(E, n, 105), t = k[h];
				if (e > t) {
					let r = (n.fonts[E.fontId]?.sizePt ?? 11) * 2, i = Math.max(2, Math.floor(r * t / e));
					D = {
						...D,
						fontSizePt: l(i)
					};
				}
			}
			let ye = i.noteFlags?.get(Fs(c, v)), be = Ne.length > 0 && Ls(Ne, c, v), xe = i.hyperlinks && i.hyperlinks.length > 0 ? Rs(i.hyperlinks, c, v) : void 0, Ce = b ? Math.min(b.endColumn, te) : 0, Te = 0;
			if (b && Ce > b.startColumn) for (let e = b.startColumn; e <= Ce; e++) ce.has(e - _) || Te++;
			let De = {
				...Te > 1 ? { colSpan: Te } : he > 1 ? {
					colSpan: he,
					paintColumns: N
				} : {},
				...b && Math.min(b.endRow, ee) > b.startRow ? { merge: "start" } : {},
				...j ? { shading: j } : {},
				...fe ? { dataBar: fe } : {},
				...M ? { icon: M } : {},
				...pe ? { sparkline: pe } : {},
				...de || P ? { borders: {
					...de,
					...P ? { right: P } : {}
				} } : {},
				...be ? { dropdown: !0 } : {},
				...ye ? { noteFlag: ye } : {},
				...!F && !_e ? { noWrap: !0 } : {},
				...!F && !_e && !ve && !b && x?.type === "n" && S.length > 0 && (C || (E?.numFmtId ?? 0) !== 0 && cc(S, nc(E, n, 105), k[h])) ? { hashOnOverflow: !0 } : {},
				verticalAlign: tc(E)
			}, Fe = E?.alignment?.indent ?? 0, Ie = Ss(E, S) === "rtl", Le = Oe(se, Ie), Re = A(Fe * o), ze = se === "right" !== Ie, Be = Fe > 0 && se !== "center" ? {
				...Le,
				...ze ? { indentRight: Re } : { indentLeft: Re }
			} : Le, Ve = x && x.type === "s" && i.sharedStringRuns ? i.sharedStringRuns[Number(x.rawValue)] : void 0, He = Ve && Ve.length > 0 ? Ve.map((e) => ({
				text: e.text,
				properties: vs(D, e),
				...xe ? { href: xe } : {}
			})) : S.length > 0 ? [{
				text: S,
				properties: D,
				...xe ? { href: xe } : {}
			}] : [], Ue = _e ? _s(S, D, xe) : He.length === 0 ? [] : ec(He, F).map((e) => ({
				kind: "paragraph",
				paragraph: {
					properties: Be,
					runs: e
				}
			}));
			i.spill !== !1 && S.length > 0 && !b && !F && !_e && !ve && h > 0 && le === "right" && lc(S) * nc(E, n, 105) > k[h] && m.push({
				index: u.length,
				column: h,
				needTwips: lc(S) * nc(E, n, 105) - k[h],
				shading: j,
				borders: de
			}), p.push(h), u.push({
				properties: De,
				content: Ue
			});
		}
		uc(u, p, m, n, (e) => {
			if (!(O.has($(c, e)) || oe.has($(c, e))) && !Ae.has($(c, e + _)) && !(Ne.length > 0 && Ls(Ne, c, e + _)) && !qs(ae[s]?.[e])) return {
				cell: ae[s]?.[e],
				widthTwips: k[e]
			};
		});
		let h = re.get(s), v = ve && h !== void 0 ? Math.max(1, Math.round(h.heightTwips * I)) : h?.heightTwips, b = i.titleRows !== void 0 && c >= i.titleRows.startRow && c <= i.titleRows.endRow, x = {
			cantSplit: !0,
			...v === void 0 ? {} : {
				height: A(v),
				heightRule: h?.heightRule ?? "atLeast"
			},
			...b ? { isHeader: !0 } : {},
			...xe.has(c) ? { pageBreakBefore: !0 } : {}
		};
		b && Le < 0 && (Le = Fe.length), Ie.push(c + 1), ye === void 0 ? Fe.push({
			properties: x,
			cells: u
		}) : (Fe.push({
			properties: {
				...x,
				sheetTopPt: A(ye)
			},
			cells: u
		}), ye += v ?? D);
	}
	let Re = {
		style: "single",
		width: h(2),
		colorHex: ss
	}, ze = !i.screen && e.printOptions?.horizontalCentered === !0, Be = {
		defaultCellMargins: {
			left: M(Do * I),
			right: M(Do * I),
			top: M(0),
			bottom: M(0)
		},
		layout: "fixed",
		...i.gridLines && i.screen ? { gridlines: cs } : {},
		...i.gridLines && !i.screen ? { borders: {
			top: Re,
			bottom: Re,
			left: Re,
			right: Re,
			insideH: Re,
			insideV: Re
		} } : {},
		...ze ? { alignment: "center" } : {}
	}, Ve = es(e), He = ve ? Math.max(1, Math.round(460 * I)) : 460, Ue = !i.screen && e.printOptions?.headings ? {
		dxPt: A(He),
		dyPt: (e.defaultRowHeightPt ?? Lo(i.defaultFontPt)) * I,
		band: {
			colTwips: He,
			...ve ? {
				fontPt: (i.defaultFontPt ?? _o) * I,
				lineWidthPt: .5 * I
			} : {}
		}
	} : void 0, We = () => {
		Ue && i.headingSink && (i.headingSink.dxPt = Ue.dxPt, i.headingSink.dyPt = Ue.dyPt);
	}, Ge = /* @__PURE__ */ new Set();
	for (let t of e.colBreaks ?? []) {
		let e = t - _;
		e > 0 && e < w && Ge.add(e);
	}
	let L = e.fitToPage ? e.pageSetup?.fitToWidth ?? 1 : 1, R = $s(ue, I, ve), Ke = R.reduce((e, t) => e + t, 0);
	if (!i.screen && w > 1 && Qo(e, L) && (Ke > Ve || Ge.size > 0)) {
		let e = Un(R, Ve, Ge);
		if (e.length > 1) {
			i.bandSink && (i.bandSink.lefts = e.map((e) => A(R.slice(0, e.start).reduce((e, t) => e + t, 0))));
			let t = Wn(Fe, R, e, Be, Le, Math.round((i.drawingExtentPt?.widthPt ?? 0) * Ro * I), Ue ? {
				columns: j.map((e) => e + _),
				rowNumbers: Ie,
				band: {
					...Ue.band,
					lettersPt: Ue.dyPt
				}
			} : void 0, be === void 0 ? void 0 : {
				sheetLeftPt: be,
				drawings: Co(i.drawingBoxesPt, I)
			});
			return We(), t;
		}
	}
	let qe = e.pane && (e.pane.frozenRows > 0 || e.pane.frozenCols > 0) ? {
		rows: e.pane.frozenRows,
		cols: e.pane.frozenCols
	} : void 0;
	if (Le > 0 && Le < Fe.length) {
		let e = Le, t = R.map((e) => A(e)), n = So(be, t, 0);
		return [{
			kind: "table",
			table: {
				properties: Be,
				grid: t,
				rows: Fe.slice(0, e),
				...n
			}
		}, {
			kind: "table",
			table: {
				properties: Be,
				grid: t,
				rows: Fe.slice(e),
				...n
			}
		}];
	}
	let Je = Ue ? Hn(Fe, R, j.map((e) => e + _), Ie, {
		...Ue.band,
		lettersPt: Ue.dyPt
	}) : void 0;
	return Je && We(), [{
		kind: "table",
		table: {
			properties: qe ? {
				...Be,
				frozen: qe
			} : Be,
			grid: (Je?.widths ?? R).map((e) => A(e)),
			rows: Je?.rows ?? Fe,
			...So(be, R.map((e) => A(e)), Je ? A(He) : 0)
		}
	}];
}
function ps(e, t, n) {
	for (let r of e) if (n >= r.startColumn && n <= r.endColumn && t > r.startRow && t <= r.endRow && r.endRow > r.startRow) return r;
}
function ms(e, t, n, r, i) {
	let a = Math.min(e.endColumn, t) - e.startColumn + 1;
	return {
		properties: {
			merge: n < Math.min(e.endRow, r) ? "middle" : "end",
			...a > 1 ? { colSpan: a } : {},
			...i.shading ? { shading: i.shading } : {},
			...i.borders ? { borders: i.borders } : {}
		},
		content: [{
			kind: "paragraph",
			paragraph: {
				properties: {},
				runs: []
			}
		}]
	};
}
function hs(e, t, n, r) {
	if (e.type === "inlineStr") return e.inlineText ?? "";
	if (e.type === "s") {
		let n = Number(e.rawValue);
		return Number.isInteger(n) && n >= 0 && n < t.length ? t[n] : "";
	}
	if (e.type === "b") return e.rawValue === "1" ? "TRUE" : "FALSE";
	if (e.type === "str" || e.type === "e" || e.type === "d") return e.rawValue;
	let i = n.cellXfs[e.styleIndex ?? 0]?.numFmtId ?? 0;
	return y(e.rawValue, i, n.numFmts, r);
}
function gs(e, t) {
	let n = t.fonts[e.fontId];
	if (!n) return {};
	let r = {};
	return n.bold && (r.bold = !0), n.italic && (r.italic = !0), n.underline && (r.underline = "single"), n.strike && (r.strike = !0), n.sizePt !== void 0 && (r.fontSizePt = l(Math.round(n.sizePt * 2))), n.colorHex && (r.colorHex = n.colorHex), n.name && (r.fontFamily = { ascii: n.name }), r;
}
function _s(e, t, n) {
	let r = [];
	for (let i of e) r.push({
		kind: "paragraph",
		paragraph: {
			properties: { alignment: "center" },
			runs: [{
				text: i,
				properties: t,
				...n ? { href: n } : {}
			}]
		}
	});
	return r;
}
function vs(e, t) {
	let n = { ...e };
	return t.bold !== void 0 && (n.bold = t.bold), t.italic !== void 0 && (n.italic = t.italic), t.underline && (n.underline = "single"), t.strike !== void 0 && (n.strike = t.strike), t.colorHex && (n.colorHex = t.colorHex), t.sizePt !== void 0 && (n.fontSizePt = l(Math.round(t.sizePt * 2))), t.vertAlign && (n.verticalAlign = t.vertAlign), n;
}
function ys(e, t) {
	return {
		...e,
		...t.fontColorHex ? { colorHex: t.fontColorHex } : {},
		...t.bold === void 0 ? {} : { bold: t.bold },
		...t.italic === void 0 ? {} : { italic: t.italic },
		...t.strike === void 0 ? {} : { strike: t.strike }
	};
}
function bs(e, t, n = "") {
	return (e?.alignment ? Ts(e.alignment.horizontal) : void 0) || xs(t, Ss(e, n));
}
function xs(e, t) {
	switch (e) {
		case "n":
		case "d": return "right";
		case "b":
		case "e": return "center";
		default: return t === "rtl" ? "right" : "left";
	}
}
function Ss(e, t) {
	return e?.alignment?.readingOrder ?? f(t) ?? "ltr";
}
function Cs(e, t) {
	return t ? ws(e) : e;
}
function ws(e) {
	return e === "left" ? "right" : e === "right" ? "left" : e;
}
function Ts(e) {
	if (e) {
		if (e === "left") return "left";
		if (e === "right") return "right";
		if (e === "center" || e === "centerContinuous") return "center";
		if (e === "justify") return "both";
		if (e === "distributed") return "distribute";
	}
}
var Es = {
	darkGray: .75,
	mediumGray: .5,
	lightGray: .25,
	gray125: .125,
	gray0625: .0625,
	darkHorizontal: .5,
	darkVertical: .5,
	darkDown: .5,
	darkUp: .5,
	darkGrid: .62,
	darkTrellis: .75,
	lightHorizontal: .25,
	lightVertical: .25,
	lightDown: .25,
	lightUp: .25,
	lightGrid: .37,
	lightTrellis: .5
};
function Ds(e, t) {
	if (e.applyFill === !1 || (e.fillId === 0 || e.fillId === 1) && !e.applyFill) return;
	let n = t.fills[e.fillId];
	if (!n) return;
	let r = n.patternType;
	if (!r || r === "none") return;
	if (r === "solid") return n.fgColorHex ? { colorHex: n.fgColorHex } : void 0;
	let i = Es[r];
	if (i === void 0) return;
	let a = Os(n.fgColorHex ?? "000000", n.bgColorHex ?? "FFFFFF", i);
	return a ? { colorHex: a } : void 0;
}
function Os(e, t, n) {
	let r = ks(e), i = ks(t);
	if (!r || !i) return;
	let a = (e, t) => Math.max(0, Math.min(255, Math.round(e * n + t * (1 - n)))).toString(16).padStart(2, "0").toUpperCase();
	return `${a(r[0], i[0])}${a(r[1], i[1])}${a(r[2], i[2])}`;
}
function ks(e) {
	let t = e.length === 8 ? e.slice(2) : e;
	if (/^[0-9A-Fa-f]{6}$/.test(t)) return [
		parseInt(t.slice(0, 2), 16),
		parseInt(t.slice(2, 4), 16),
		parseInt(t.slice(4, 6), 16)
	];
}
function As(e, t) {
	if (e.applyBorder === !1 || e.borderId === 0 && !e.applyBorder) return;
	let n = t.borders[e.borderId];
	if (!n) return;
	let r = {}, i = Ns(n.top), a = Ns(n.right), o = Ns(n.bottom), s = Ns(n.left);
	i && (r.top = i), a && (r.right = a), o && (r.bottom = o), s && (r.left = s);
	let c = n.diagonal ? Ns(n.diagonal) : void 0;
	return c && (n.diagonalDown && (r.diagonalDown = c), n.diagonalUp && (r.diagonalUp = c)), Object.keys(r).length > 0 ? r : void 0;
}
function js(e) {
	let t = {}, n = Ns(e.top), r = Ns(e.right), i = Ns(e.bottom), a = Ns(e.left);
	return n && (t.top = n), r && (t.right = r), i && (t.bottom = i), a && (t.left = a), t;
}
function Ms(e, t) {
	if (!e || t >= .999) return e;
	let n = (e) => e === void 0 || e.width === void 0 ? e : {
		...e,
		width: M(e.width * t)
	}, r = {};
	for (let t of [
		"top",
		"right",
		"bottom",
		"left",
		"insideH",
		"insideV"
	]) {
		let i = n(e[t]);
		i && (r[t] = i);
	}
	return e.diagonalUp !== void 0 && (r.diagonalUp = e.diagonalUp), e.diagonalDown !== void 0 && (r.diagonalDown = e.diagonalDown), r;
}
function Ns(e) {
	if (!e || !e.style || e.style === "none") return;
	let { style: t, sizeEighthPt: n } = Ps(e.style);
	return {
		style: t,
		width: h(n),
		...e.colorHex ? { colorHex: e.colorHex } : {}
	};
}
function Ps(e) {
	switch (e) {
		case "hair": return {
			style: "single",
			sizeEighthPt: 3
		};
		case "thin": return {
			style: "single",
			sizeEighthPt: 6
		};
		case "medium": return {
			style: "single",
			sizeEighthPt: 12
		};
		case "mediumDashed": return {
			style: "dashed",
			sizeEighthPt: 12
		};
		case "mediumDashDot":
		case "slantDashDot": return {
			style: "dashDot",
			sizeEighthPt: 12
		};
		case "mediumDashDotDot": return {
			style: "dashDotDot",
			sizeEighthPt: 12
		};
		case "thick": return {
			style: "thick",
			sizeEighthPt: 18
		};
		case "dashed": return {
			style: "dashSmallGap",
			sizeEighthPt: 6
		};
		case "dashDot": return {
			style: "dashDot",
			sizeEighthPt: 6
		};
		case "dashDotDot": return {
			style: "dashDotDot",
			sizeEighthPt: 6
		};
		case "dotted": return {
			style: "dotted",
			sizeEighthPt: 6
		};
		case "double": return {
			style: "double",
			sizeEighthPt: 18
		};
		default: return {
			style: "single",
			sizeEighthPt: 6
		};
	}
}
function $(e, t) {
	return `${e},${t}`;
}
function Fs(e, t) {
	return $(e, t);
}
function Is(e) {
	if (!e || e.length === 0) return [];
	let t = [];
	for (let n of e) n.type !== "list" || n.showDropDown || n.extended || t.push(...n.ranges);
	return t;
}
function Ls(e, t, n) {
	for (let r of e) if (t >= r.startRow && t <= r.endRow && n >= r.startColumn && n <= r.endColumn) return !0;
	return !1;
}
function Rs(e, t, n) {
	for (let r of e) {
		let e = r.ref;
		if (t >= e.startRow && t <= e.endRow && n >= e.startColumn && n <= e.endColumn) return r.url;
	}
}
function zs(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of e.sparklines ?? []) {
		let i = Ce(r.sqref), a = Ce(r.dataRange);
		if (!i || !a) continue;
		let o = Hs(Bs(r.dataRange, e, t.sheetGrids).cells, a, t);
		o.length === 0 || o.every((e) => e === null) || n.set($(i.startRow, i.startColumn), {
			kind: r.kind,
			values: o,
			...r.colorHex ? { colorHex: r.colorHex } : {}
		});
	}
	return n;
}
function Bs(e, t, n) {
	if (!n) return t;
	let r = e.split(",")[0] ?? e, i = r.lastIndexOf("!");
	if (i < 0) return t;
	let a = r.slice(0, i).trim();
	return a.startsWith("'") && a.endsWith("'") && (a = a.slice(1, -1).replace(/''/g, "'")), n.get(a) ?? t;
}
var Vs = 1e3;
function Hs(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	for (let n of e) {
		if (n.row < t.startRow || n.row > t.endRow || n.column < t.startColumn || n.column > t.endColumn || n.type !== "n") continue;
		let e = Number(n.rawValue);
		Number.isFinite(e) && r.set($(n.row, n.column), e);
	}
	let i = (t.endRow - t.startRow + 1) * (t.endColumn - t.startColumn + 1);
	if (i > Vs) {
		n.losses?.push({
			severity: "degraded",
			feature: ne.charts,
			detail: `sparkline range spans ${i} cells (over ${Vs}); plotted as the compact populated series, so blank gaps no longer hold their x-positions`,
			...n.sheetName ? { where: `sheet "${n.sheetName}"` } : {}
		});
		let e = [...r.entries()].map(([e, t]) => {
			let [n, r] = e.split(",").map(Number);
			return {
				r: n,
				col: r,
				v: t
			};
		});
		return e.sort((e, t) => e.r - t.r || e.col - t.col), e.map((e) => e.v);
	}
	let a = [];
	for (let e = t.startRow; e <= t.endRow; e++) for (let n = t.startColumn; n <= t.endColumn; n++) a.push(r.get($(e, n)) ?? null);
	return a;
}
var Us = [
	"wholeTable",
	"firstColumnStripe",
	"secondColumnStripe",
	"firstRowStripe",
	"secondRowStripe",
	"lastColumn",
	"firstColumn",
	"headerRow",
	"totalRow",
	"firstHeaderCell",
	"lastHeaderCell",
	"firstTotalCell",
	"lastTotalCell"
];
function Ws(e, t) {
	let n = e.style;
	if (!n) return;
	let { startRow: r, endRow: i, startColumn: a, endColumn: o } = e.ref, s = r + e.headerRowCount, c = i - (e.totalsRowCount ?? 0), l = (e, t, n, r, i) => {
		let a = [], o = e;
		for (let e = 0; o <= t; e++) {
			let s = e % 2 == 0 ? n : r;
			e % 2 === i && a.push([o, Math.min(t, o + s - 1)]), o += s;
		}
		return a;
	}, u = [n.firstRowStripe?.size ?? 1, n.secondRowStripe?.size ?? 1], d = [n.firstColumnStripe?.size ?? 1, n.secondColumnStripe?.size ?? 1], f = (t) => {
		let n = {
			top: r,
			bottom: i,
			left: a,
			right: o
		};
		switch (t) {
			case "wholeTable": return [n];
			case "firstRowStripe":
			case "secondRowStripe": return e.showRowStripes && c >= s ? l(s, c, u[0], u[1], t === "firstRowStripe" ? 0 : 1).map(([e, t]) => ({
				top: e,
				bottom: t,
				left: a,
				right: o
			})) : [];
			case "firstColumnStripe":
			case "secondColumnStripe": return e.showColumnStripes && c >= s ? l(a, o, d[0], d[1], t === "firstColumnStripe" ? 0 : 1).map(([e, t]) => ({
				top: s,
				bottom: c,
				left: e,
				right: t
			})) : [];
			case "lastColumn": return e.showLastColumn ? [{
				...n,
				left: o
			}] : [];
			case "firstColumn": return e.showFirstColumn ? [{
				...n,
				right: a
			}] : [];
			case "headerRow": return e.headerRowCount > 0 ? [{
				...n,
				bottom: s - 1
			}] : [];
			case "totalRow": return c < i ? [{
				...n,
				top: c + 1
			}] : [];
			case "firstHeaderCell": return e.headerRowCount > 0 && e.showFirstColumn ? [{
				top: r,
				bottom: s - 1,
				left: a,
				right: a
			}] : [];
			case "lastHeaderCell": return e.headerRowCount > 0 && e.showLastColumn ? [{
				top: r,
				bottom: s - 1,
				left: o,
				right: o
			}] : [];
			case "firstTotalCell": return c < i && e.showFirstColumn ? [{
				top: c + 1,
				bottom: i,
				left: a,
				right: a
			}] : [];
			case "lastTotalCell": return c < i && e.showLastColumn ? [{
				top: c + 1,
				bottom: i,
				left: o,
				right: o
			}] : [];
		}
	};
	for (let e of Us) {
		let r = n[e]?.dxf;
		if (!r) continue;
		let i = r.fill?.patternType === "none" ? void 0 : r.fill?.bgColorHex ?? r.fill?.fgColorHex, a = r.border;
		for (let n of f(e)) for (let e = n.top; e <= n.bottom; e++) for (let o = n.left; o <= n.right; o++) {
			let s = $(e, o), c = t.get(s), l = { ...c?.borders }, u = e === n.top ? a?.top : a?.horizontal, d = e === n.bottom ? a?.bottom : a?.horizontal, f = o === n.left ? a?.left : a?.vertical, p = o === n.right ? a?.right : a?.vertical;
			u && (l.top = u), d && (l.bottom = d), f && (l.left = f), p && (l.right = p), t.set(s, {
				...c,
				...i === void 0 ? {} : { shading: { colorHex: i } },
				...r.font?.colorHex === void 0 ? {} : { fontColorHex: r.font.colorHex },
				...r.font?.bold === void 0 ? {} : { bold: r.font.bold },
				...Object.keys(l).length > 0 ? { borders: l } : {}
			});
		}
	}
}
function Gs(e) {
	return e !== void 0 && e !== "data" && e !== "blank";
}
function Ks(e) {
	let t = /* @__PURE__ */ new Map(), n = (e, n, r, i) => {
		let a = e.startRow + n;
		for (let n = e.startRow; n <= e.endRow; n++) {
			let o, s;
			if (n < a || i?.(n - a) ? (o = r.headerHex, s = r.headerTextHex) : r.showRowStripes && r.bandHex && (o = (n - a) % 2 == 1 ? r.bandHex : void 0), !o && !s) continue;
			let c = {
				...o ? { shading: { colorHex: o } } : {},
				...s ? { fontColorHex: s } : {}
			};
			for (let r = e.startColumn; r <= e.endColumn; r++) t.set($(n, r), c);
		}
	};
	for (let r of e.tables ?? []) r.style ? Ws(r, t) : n(r.ref, r.headerRowCount, r);
	for (let t of e.pivotTables ?? []) n(t.ref, t.firstDataRow, t, (e) => Gs(t.rowItemTypes?.[e]));
	for (let n of e.pivotTables ?? []) {
		if (!n.colItemTypes || n.headerHex === void 0) continue;
		let e = n.ref.startRow + n.firstDataRow, r = n.ref.startColumn + n.firstDataCol, i = {
			shading: { colorHex: n.headerHex },
			...n.headerTextHex ? { fontColorHex: n.headerTextHex } : {}
		};
		for (let a = 0; a < n.colItemTypes.length; a++) {
			if (!Gs(n.colItemTypes[a])) continue;
			let o = r + a;
			if (!(o > n.ref.endColumn)) for (let r = e; r <= n.ref.endRow; r++) t.set($(r, o), i);
		}
	}
	return t;
}
function qs(e) {
	return !!e && (e.rawValue !== "" || e.inlineText !== void 0);
}
function Js(e, t, n, r, i) {
	let a = t + n - 1, o = r + i - 1, s = -1;
	for (let n of e.cells) qs(n) && (n.row < t || n.row > a || n.column < r || n.column > o || n.row - t > s && (s = n.row - t));
	for (let n of e.merges) {
		if (n.startColumn > o || n.endColumn < r) continue;
		let e = Math.min(n.endRow, a) - t;
		e > s && (s = e);
	}
	return s;
}
function Ys(e, t, n, r, i) {
	let a = t + n - 1, o = r + i - 1, s = -1;
	for (let n of e.cells) qs(n) && (n.row < t || n.row > a || n.column < r || n.column > o || n.column - r > s && (s = n.column - r));
	for (let n of e.merges) {
		if (n.startRow > a || n.endRow < t) continue;
		let e = Math.min(n.endColumn, o) - r;
		e > s && (s = e);
	}
	return s;
}
function Xs(e, t) {
	if (!e || e.styleIndex === void 0) return !1;
	let n = t.cellXfs[e.styleIndex];
	if (!n) return !1;
	if (As(n, t) !== void 0) return !0;
	let r = Ds(n, t);
	return r !== void 0 && r.colorHex.toUpperCase() !== "FFFFFF";
}
function Zs(e, t) {
	if (!e || e.styleIndex === void 0) return !1;
	let n = t.cellXfs[e.styleIndex];
	return n ? Ds(n, t) !== void 0 || As(n, t) !== void 0 : !1;
}
function Qs(e, t, n, r, i, a, o, s) {
	if (s) return 0;
	let c = To(e, a), l = (t) => {
		for (let n of e.columns) if (!(t < n.min - 1 || t > n.max - 1)) return n.hidden ? 0 : xo(n.widthChars, a);
		return c;
	}, u = /* @__PURE__ */ new Map();
	for (let t of e.cells) {
		if (!qs(t)) continue;
		let e = u.get(t.row);
		(!e || t.column > e.column) && u.set(t.row, t);
	}
	let d = 0;
	for (let a of u.values()) {
		if (a.type !== "s" && a.type !== "str" && a.type !== "inlineStr") continue;
		let o = r.cellXfs[a.styleIndex ?? 0], s = o?.alignment;
		if (s?.wrapText || s?.shrinkToFit || s?.textRotation) continue;
		let c = hs(a, n, r, i);
		if (Cs(bs(o, a.type, c), e.rightToLeft === !0) !== "left") continue;
		let u = 0;
		for (let e = a.column; e <= t; e++) u += l(e);
		d = Math.max(d, lc(c) * nc(o, r, 105) - u);
	}
	if (d <= 0) return 0;
	let f = 0;
	for (let e = 0; e <= t; e++) f += l(e);
	let p = o ? Infinity : es(e), m = 0;
	for (; d > 0 && m < 256;) {
		let e = l(t + m + 1);
		if (e <= 0 || f + e > p) break;
		f += e, d -= e, m++;
	}
	return m;
}
function $s(e, t, n) {
	return n ? e.map((e) => Math.max(1, Math.floor(e * t))) : [...e];
}
function ec(e, t) {
	if (!e.some((e) => /[\r\n]/.test(e.text))) return [[...e]];
	if (!t) return [e.map((e) => ({
		...e,
		text: e.text.replace(/[\r\n]+/g, "")
	}))];
	let n = [[]];
	for (let t of e) {
		let e = t.text.split(/\r\n|\r|\n/);
		for (let r = 0; r < e.length; r++) {
			r > 0 && n.push([]);
			let i = e[r];
			i.length > 0 && n[n.length - 1].push({
				...t,
				text: i
			});
		}
	}
	return n.some((e) => e.length > 0) ? n : [];
}
function tc(e) {
	let t = e?.alignment?.vertical;
	return t === "top" ? "top" : t === "center" ? "center" : t === "justify" || t === "distributed" ? "top" : "bottom";
}
function nc(e, t, n) {
	let r = (e ? t.fonts[e.fontId]?.sizePt : void 0) ?? _o;
	return !Number.isFinite(r) || r <= 0 ? n : n * r / _o;
}
var rc = /* @__PURE__ */ new Set(" .,:;'\"!|il"), ic = /* @__PURE__ */ new Set("ftr()[]{}-/\\"), ac = /* @__PURE__ */ new Set("MWmw@%");
function oc(e) {
	return e >= 4352 && e <= 4447 || e >= 11904 && e <= 12350 || e >= 12353 && e <= 13311 || e >= 13312 && e <= 19903 || e >= 19968 && e <= 40959 || e >= 40960 && e <= 42191 || e >= 43360 && e <= 43391 || e >= 44032 && e <= 55203 || e >= 63744 && e <= 64255 || e >= 65040 && e <= 65135 || e >= 65280 && e <= 65376 || e >= 65504 && e <= 65510 || e >= 131072 && e <= 262141;
}
function sc(e) {
	if (rc.has(e)) return .53;
	if (ic.has(e)) return .71;
	if (ac.has(e)) return 1.77;
	if (e >= "a" && e <= "z") return 1.12;
	if (e >= "A" && e <= "Z") return 1.36;
	let t = e.codePointAt(0);
	return t !== void 0 && oc(t) ? 2 : 1.18;
}
function cc(e, t, n) {
	let r = sc("0");
	return !(r > 0) || !(t > 0) ? !1 : lc(e) / r * t > n * 1.1;
}
function lc(e) {
	let t = 0;
	for (let n of e) t += sc(n);
	return t;
}
function uc(e, t, n, r, i) {
	for (let a = n.length - 1; a >= 0; a--) {
		let o = n[a], s = o.needTwips, c = o.index;
		for (; c > 0 && s > 0;) {
			let n = c - 1, a = t[n];
			if ((e[n].properties.colSpan ?? 1) !== 1 || t[c] !== a + 1) break;
			let l = i(a);
			if (!l || !hc(l.cell, r, o.shading, o.borders)) break;
			s -= l.widthTwips, c = n;
		}
		if (c === o.index) continue;
		let l = o.index - c + 1, u = e[o.index];
		e.splice(c, l, {
			...u,
			properties: {
				...u.properties,
				colSpan: (u.properties.colSpan ?? 1) + l - 1
			}
		}), t.splice(c, l, t[c]);
	}
}
function dc(e, t) {
	let { frozen: n, ...r } = e.properties;
	return {
		...e,
		properties: {
			...r,
			...n && n.rows > 0 ? { frozen: {
				rows: n.rows,
				cols: 0
			} } : {},
			...!t && r.alignment !== "center" ? { alignment: "right" } : {}
		},
		grid: [...e.grid].reverse(),
		rows: e.rows.map((e) => ({
			...e,
			cells: [...e.cells].reverse().map(fc)
		})),
		...e.overlay ? { overlay: {
			...e.overlay,
			leftPt: M(e.grid.reduce((e, t) => e + t, 0) - e.overlay.leftPt - e.overlay.widthPt),
			mirrored: !0
		} } : {}
	};
}
function fc(e) {
	let t = e.properties, n = t.colSpan ?? 1, r = t.paintColumns !== void 0 && t.paintColumns < n;
	return !t.borders && !t.dataBar && !t.noteFlag && !r ? e : {
		...e,
		properties: {
			...t,
			...t.borders ? { borders: pc(t.borders) } : {},
			...t.dataBar ? { dataBar: mc(t.dataBar) } : {},
			...t.noteFlag ? { noteFlag: {
				...t.noteFlag,
				atLeft: !t.noteFlag.atLeft
			} } : {},
			...r ? { paintAtEnd: !0 } : {}
		}
	};
}
function pc(e) {
	let { left: t, right: n, diagonalUp: r, diagonalDown: i, ...a } = e;
	return {
		...a,
		...n ? { left: n } : {},
		...t ? { right: t } : {},
		...r ? { diagonalDown: r } : {},
		...i ? { diagonalUp: i } : {}
	};
}
function mc(e) {
	let t = e.startFraction ?? 0;
	return {
		...e,
		startFraction: Math.max(0, 1 - t - e.fraction),
		negative: !e.negative
	};
}
function hc(e, t, n, r) {
	if (!e || e.styleIndex === void 0) return !0;
	let i = t.cellXfs[e.styleIndex];
	if (!i) return !0;
	if (Ds(i, t)?.colorHex !== n?.colorHex) return !1;
	let a = As(i, t);
	return a ? a.left || a.right || a.insideV || a.diagonalUp || a.diagonalDown ? !1 : gc(a.top, r?.top) && gc(a.bottom, r?.bottom) : !0;
}
function gc(e, t) {
	return e === void 0 || t === void 0 ? e === t : e.style === t.style && e.width === t.width && e.colorHex === t.colorHex;
}
function _c(e, t, n, r) {
	if (!e || e.styleIndex === void 0) return;
	let i = t.cellXfs[e.styleIndex];
	if (!i || Ds(i, t)?.colorHex !== n?.colorHex) return;
	let a = As(i, t);
	if (a?.right && !(a.left || a.insideV || a.diagonalUp || a.diagonalDown) && gc(a.top, r?.top) && gc(a.bottom, r?.bottom)) return a.right;
}
var vc = 108, yc = 16, bc = "F2F2F2";
function xc(e) {
	let t = Math.max(1, e.columnCount), n = vc / t, r = {
		style: "single",
		width: h(2),
		colorHex: ss
	}, i = {
		height: M(yc),
		heightRule: "atLeast",
		cantSplit: !0
	}, a = [];
	a.push({
		properties: i,
		cells: [{
			properties: {
				...t > 1 ? { colSpan: t } : {},
				...e.headerHex ? { shading: { colorHex: e.headerHex } } : {}
			},
			content: [Sc(e.caption, {
				bold: !0,
				...e.headerTextHex ? { colorHex: e.headerTextHex } : {}
			})]
		}]
	});
	for (let n = 0; n < e.items.length; n += t) {
		let r = [];
		for (let i = 0; i < t; i++) {
			let t = e.items[n + i];
			if (!t) {
				r.push({
					properties: {},
					content: [Sc("", {})]
				});
				continue;
			}
			let a = t.selected ? e.selectedHex : bc, o = t.selected ? e.selectedTextHex : void 0;
			r.push({
				properties: a ? { shading: { colorHex: a } } : {},
				content: [Sc(t.label, o ? { colorHex: o } : {})]
			});
		}
		a.push({
			properties: i,
			cells: r
		});
	}
	return {
		properties: { borders: {
			top: r,
			bottom: r,
			left: r,
			right: r,
			insideH: r,
			insideV: r
		} },
		grid: Array.from({ length: t }, () => M(n)),
		rows: a
	};
}
function Sc(e, t) {
	return {
		kind: "paragraph",
		paragraph: {
			properties: {},
			runs: e.length > 0 ? [{
				text: e,
				properties: t
			}] : []
		}
	};
}
// src/ream/excel/sheet-drawing.ts
var Cc = "http://schemas.openxmlformats.org/drawingml/2006/chart", wc = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	removeNSPrefix: !0,
	parseTagValue: !1
}), Tc = 20;
function Ec(e, t, n, r, i) {
	let a = wc.parse(new TextDecoder().decode(e)).wsDr;
	if (!a || typeof a != "object") return {
		charts: [],
		pictures: []
	};
	let o = a, s = Ic(r, i), c = Lc(r), l = n.getPartRelationships(t), u = (e) => {
		let r = l.find((t) => t.id === e);
		return r ? n.resolveRelatedPart(t, r)?.path : void 0;
	}, d = [], f = [];
	for (let e of [
		"twoCellAnchor",
		"oneCellAnchor",
		"absoluteAnchor"
	]) for (let t of zc(o[e])) {
		if (!t || typeof t != "object") continue;
		let n = t, r = Ac(n), i = r ? void 0 : kc(n);
		if (!r && !i || Oc(n, r ? "graphicFrame" : "pic")) continue;
		let a = Nc(n.from), o = 0, l = 0;
		if (e === "twoCellAnchor") {
			let e = Nc(n.to);
			if (!a || !e) continue;
			o = Pc(a.col, a.colOffPt, e.col, e.colOffPt, s), l = Pc(a.row, a.rowOffPt, e.row, e.rowOffPt, c);
		} else {
			let e = n.ext;
			if (!e || typeof e != "object") continue;
			let t = e;
			o = v(Rc(t["@_cx"]) ?? 0), l = v(Rc(t["@_cy"]) ?? 0);
		}
		if (o <= 0 || l <= 0) continue;
		let p = a?.row ?? 0, m = e === "absoluteAnchor" ? n.pos : void 0, h = m && typeof m == "object" ? m : void 0, g = h ? v(Rc(h["@_x"]) ?? 0) : a ? Pc(0, 0, a.col, a.colOffPt, s) : 0, _ = h ? v(Rc(h["@_y"]) ?? 0) : a ? Pc(0, 0, a.row, a.rowOffPt, c) : 0;
		if (!Fc(g, _)) continue;
		let y = Dc(n.clientData) ? {} : { screenOnly: !0 }, b = e === "twoCellAnchor" ? Nc(n.to) : void 0, x = n["@_editAs"], S = x === "oneCell" || x === "absolute" || x === "twoCell" ? x : void 0, C = a && e !== "absoluteAnchor" ? { anchor: {
			from: jc(a),
			...b ? { to: jc(b) } : {},
			...S ? { editAs: S } : {}
		} } : {};
		if (r) {
			let e = u(r);
			e && d.push({
				chartPartPath: e,
				widthPt: o,
				heightPt: l,
				xPt: g,
				yPt: _,
				anchorRow: p,
				...y,
				...C
			});
		} else if (i) {
			let e = u(i);
			if (e) {
				let t = Mc(n);
				f.push({
					imagePartPath: e,
					widthPt: o,
					heightPt: l,
					xPt: g,
					yPt: _,
					anchorRow: p,
					...y,
					...C,
					...t
				});
			}
		}
	}
	return d.sort((e, t) => e.anchorRow - t.anchorRow), f.sort((e, t) => e.anchorRow - t.anchorRow), {
		charts: d,
		pictures: f
	};
}
function Dc(e) {
	if (!e || typeof e != "object") return !0;
	let t = e["@_fPrintsWithSheet"];
	return t !== "0" && t !== "false";
}
function Oc(e, t) {
	let n = e[t];
	if (!n || typeof n != "object") return !1;
	let r = n[t === "pic" ? "nvPicPr" : "nvGraphicFramePr"];
	if (!r || typeof r != "object") return !1;
	let i = r.cNvPr;
	if (!i || typeof i != "object") return !1;
	let a = i["@_hidden"];
	return a === "1" || a === "true" || a === !0;
}
function kc(e) {
	let t = e.pic;
	if (!t || typeof t != "object") return;
	let n = t.blipFill;
	if (!n || typeof n != "object") return;
	let r = n.blip;
	if (!r || typeof r != "object") return;
	let i = r["@_embed"];
	return typeof i == "string" && i !== "" ? i : void 0;
}
function Ac(e) {
	let t = e.graphicFrame;
	if (!t || typeof t != "object") return;
	let n = t.graphic;
	if (!n || typeof n != "object") return;
	let r = n.graphicData;
	if (!r || typeof r != "object") return;
	let i = r;
	if (i["@_uri"] !== Cc) return;
	let a = i.chart;
	if (!a || typeof a != "object") return;
	let o = a["@_id"];
	return typeof o == "string" && o !== "" ? o : void 0;
}
function jc(e) {
	return {
		row: e.row,
		column: e.col,
		...e.rowOffPt === 0 ? {} : { rowOffsetPt: e.rowOffPt },
		...e.colOffPt === 0 ? {} : { columnOffsetPt: e.colOffPt }
	};
}
function Mc(e) {
	let t = e.pic, n = t && typeof t == "object" ? t.nvPicPr : void 0, r = n && typeof n == "object" ? n.cNvPr : void 0;
	if (!r || typeof r != "object") return {};
	let i = r["@_name"], a = r["@_descr"];
	return {
		...typeof i == "string" && i !== "" ? { name: i } : {},
		...typeof a == "string" && a !== "" ? { altText: a } : {}
	};
}
function Nc(e) {
	if (!e || typeof e != "object") return;
	let t = e, n = Rc(t.col), r = Rc(t.row);
	if (n !== void 0 && r !== void 0) return {
		col: n,
		row: r,
		colOffPt: v(Rc(t.colOff) ?? 0),
		rowOffPt: v(Rc(t.rowOff) ?? 0)
	};
}
function Pc(e, t, n, r, i) {
	let a = 0;
	for (let t = e; t < n; t++) a += i(t);
	return a - t + r;
}
function Fc(e, t) {
	return e >= 0 && t >= 0;
}
function Ic(e, t = 105) {
	let n = (e) => xo(e, t) / Tc;
	return (r) => {
		for (let t of e.columns) if (r >= t.min - 1 && r <= t.max - 1) return t.hidden ? 0 : n(t.widthChars);
		return To(e, t) / Tc;
	};
}
function Lc(e) {
	return (t) => {
		for (let n of e.rowHeights) if (n.row === t) return n.hidden === !0 ? 0 : n.heightPt;
		return e.defaultRowHeightPt ?? 300 / Tc;
	};
}
function Rc(e) {
	if (typeof e == "number" && Number.isFinite(e)) return e;
	if (typeof e == "string" && e !== "") {
		let t = Number(e);
		if (Number.isFinite(t)) return t;
	}
}
function zc(e) {
	return Array.isArray(e) ? e : e === void 0 ? [] : [e];
}
// src/ream/excel/table-parser.ts
var Bc = new TextDecoder("utf-8"), Vc = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	parseAttributeValue: !1,
	parseTagValue: !1,
	removeNSPrefix: !0
});
function Hc(e) {
	let t = Gc(Vc.parse(Bc.decode(e)).table);
	if (!t) return;
	let n = Kc(t, "ref"), r = n ? Ce(n) : void 0;
	if (!r) return;
	let i = Gc(t.tableStyleInfo), a = Kc(t, "name"), o = i ? Kc(i, "name") : void 0, s = Gc(t.autoFilter), c = qc(t, "totalsRowCount"), l = Wc(Gc(t.tableColumns)?.tableColumn), u = l.map((e) => Gc(e) ? Kc(Gc(e), "name") : void 0), d = l.map((e) => {
		let t = Gc(e)?.calculatedColumnFormula, n = typeof t == "string" ? t : typeof Gc(t)?.["#text"] == "string" ? Gc(t)["#text"] : void 0;
		return n !== void 0 && n.trim() !== "" ? n.trim() : void 0;
	}), f = Array.from({ length: r.endColumn - r.startColumn + 1 }, (e, t) => u[t] ?? `Column${t + 1}`), p = {
		ref: r,
		...a ? { name: a } : {},
		...o ? { styleName: o } : {},
		headerRowCount: qc(t, "headerRowCount") ?? 1,
		...c !== void 0 && c > 0 ? { totalsRowCount: c } : {},
		...f.length > 0 ? { columns: f } : {},
		...d.some((e) => e !== void 0) ? { calculatedColumnFormulas: f.map((e, t) => d[t]) } : {},
		showRowStripes: i ? Jc(i, "showRowStripes") : !1,
		showColumnStripes: i ? Jc(i, "showColumnStripes") : !1,
		showFirstColumn: i ? Jc(i, "showFirstColumn") : !1,
		showLastColumn: i ? Jc(i, "showLastColumn") : !1,
		autoFilter: s !== void 0
	}, m = qc(t, "id");
	return {
		table: p,
		...m === void 0 ? {} : { id: m },
		filters: Uc(s)
	};
}
function Uc(e) {
	if (!e) return [];
	let t = [];
	for (let n of Wc(e.filterColumn)) {
		let e = Gc(n);
		if (!e) continue;
		let r = qc(e, "colId");
		if (r === void 0) continue;
		let i = Gc(e.filters);
		if (!i) continue;
		let a = [];
		for (let e of Wc(i.filter)) {
			let t = Gc(e) ? Kc(Gc(e), "val") : void 0;
			t !== void 0 && a.push(t);
		}
		t.push({
			colId: r,
			values: a
		});
	}
	return t;
}
function Wc(e) {
	return Array.isArray(e) ? e : e == null ? [] : [e];
}
function Gc(e) {
	return e && typeof e == "object" && !Array.isArray(e) ? e : void 0;
}
function Kc(e, t) {
	let n = e[`@_${t}`];
	return typeof n == "string" ? n : void 0;
}
function qc(e, t) {
	let n = Kc(e, t);
	if (n === void 0) return;
	let r = Number(n);
	return Number.isFinite(r) ? r : void 0;
}
function Jc(e, t) {
	let n = Kc(e, t);
	return n === "1" || n === "true";
}
// src/ream/excel/pivot-table-parser.ts
var Yc = new TextDecoder("utf-8"), Xc = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	parseAttributeValue: !1,
	parseTagValue: !1,
	removeNSPrefix: !0
});
function Zc(e) {
	let t = el(Xc.parse(Yc.decode(e)).pivotTableDefinition);
	if (!t) return;
	let n = el(t.location), r = n ? tl(n, "ref") : void 0, i = r ? Ce(r) : void 0;
	if (!i) return;
	let a = el(t.pivotTableStyleInfo), o = tl(t, "name"), s = a ? tl(a, "name") : void 0, c = Qc(el(t.rowItems)), l = Qc(el(t.colItems)), u = c?.some((e) => e !== void 0) ?? !1, d = l?.some((e) => e !== void 0) ?? !1;
	return {
		ref: i,
		...o ? { name: o } : {},
		...s ? { styleName: s } : {},
		firstHeaderRow: (n ? nl(n, "firstHeaderRow") : void 0) ?? 1,
		firstDataRow: (n ? nl(n, "firstDataRow") : void 0) ?? 1,
		firstDataCol: (n ? nl(n, "firstDataCol") : void 0) ?? 0,
		showRowStripes: a ? rl(a, "showRowStripes") : !1,
		showColStripes: a ? rl(a, "showColStripes") : !1,
		...u && c ? { rowItemTypes: c } : {},
		...d && l ? { colItemTypes: l } : {}
	};
}
function Qc(e) {
	if (e) return $c(e.i).map((e) => {
		let t = el(e);
		return t ? tl(t, "t") : void 0;
	});
}
function $c(e) {
	return e == null ? [] : Array.isArray(e) ? e : [e];
}
function el(e) {
	return e && typeof e == "object" && !Array.isArray(e) ? e : void 0;
}
function tl(e, t) {
	let n = e[`@_${t}`];
	return typeof n == "string" ? n : void 0;
}
function nl(e, t) {
	let n = tl(e, t);
	if (n === void 0) return;
	let r = Number(n);
	return Number.isFinite(r) ? r : void 0;
}
function rl(e, t) {
	let n = tl(e, t);
	return n === "1" || n === "true";
}
// src/ream/excel/slicer-parser.ts
var il = new TextDecoder("utf-8"), al = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	parseAttributeValue: !1,
	parseTagValue: !1,
	removeNSPrefix: !0
});
function ol(e) {
	let t = cl(al.parse(il.decode(e)).slicers);
	if (!t) return [];
	let n = [];
	for (let e of ll(t.slicer)) {
		let t = cl(e);
		if (!t) continue;
		let r = ul(t, "name"), i = ul(t, "cache");
		if (!r || !i) continue;
		let a = ul(t, "caption") ?? r, o = ul(t, "style");
		n.push({
			name: r,
			cacheName: i,
			caption: a,
			columnCount: Math.max(1, dl(t, "columnCount") ?? 1),
			...o ? { styleName: o } : {}
		});
	}
	return n;
}
function sl(e) {
	let t = cl(al.parse(il.decode(e)).slicerCacheDefinition);
	if (!t) return;
	let n = ul(t, "name");
	if (!n) return;
	let r = ul(t, "sourceName"), i, a, o = cl(t.extLst);
	if (o) for (let e of ll(o.ext)) {
		let t = cl(e), n = t ? cl(t.slicerCacheDefinition) : void 0, r = n ? cl(n.tableSlicerCache) : void 0;
		if (r) {
			i = dl(r, "tableId"), a = dl(r, "column");
			break;
		}
	}
	return {
		name: n,
		...r ? { sourceName: r } : {},
		...i === void 0 ? {} : { tableId: i },
		...a === void 0 ? {} : { columnId: a }
	};
}
function cl(e) {
	return e && typeof e == "object" && !Array.isArray(e) ? e : void 0;
}
function ll(e) {
	return Array.isArray(e) ? e : e == null ? [] : [e];
}
function ul(e, t) {
	let n = e[`@_${t}`];
	return typeof n == "string" ? n : void 0;
}
function dl(e, t) {
	let n = ul(e, t);
	if (n === void 0) return;
	let r = Number(n);
	return Number.isFinite(r) ? r : void 0;
}
// src/ream/excel/comments-parser.ts
var fl = new TextDecoder("utf-8"), pl = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	textNodeName: "#text",
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1,
	removeNSPrefix: !0
});
function ml(e) {
	let t = bl(pl.parse(p(fl.decode(e))).comments);
	if (!t) return [];
	let n = xl(bl(t.authors)?.author).map((e) => Cl(e)), r = [];
	for (let e of xl(bl(t.commentList)?.comment)) {
		let t = bl(e);
		if (!t) continue;
		let i = Sl(t, "ref");
		if (!i) continue;
		let a = Number(Sl(t, "authorId")), o = Number.isInteger(a) ? n[a] : void 0, s = yl(_l(t.text), o);
		if (s.length === 0 && !o) continue;
		let c = vl(t.text);
		r.push({
			ref: i,
			...o ? { author: o } : {},
			text: s,
			...c.length > 0 ? { runs: c } : {},
			threaded: !1
		});
	}
	return r;
}
function hl(e) {
	let t = bl(pl.parse(p(fl.decode(e))).personList), n = /* @__PURE__ */ new Map();
	if (!t) return n;
	for (let e of xl(t.person)) {
		let t = bl(e), r = t ? Sl(t, "id") : void 0, i = t ? Sl(t, "displayName") : void 0;
		r && i && n.set(r, i);
	}
	return n;
}
function gl(e, t) {
	let n = bl(pl.parse(p(fl.decode(e))).ThreadedComments);
	if (!n) return [];
	let r = [];
	for (let e of xl(n.threadedComment)) {
		let n = bl(e);
		if (!n) continue;
		let i = Sl(n, "ref");
		if (!i) continue;
		let a = Sl(n, "personId"), o = a ? t.get(a) : void 0, s = Cl(n.text);
		s.length !== 0 && r.push({
			ref: i,
			...o ? { author: o } : {},
			text: s,
			threaded: !0
		});
	}
	return r;
}
function _l(e) {
	let t = bl(e);
	return t ? Cl(t.t) || xl(t.r).map((e) => Cl(bl(e)?.t)).join("") : Cl(e);
}
function vl(e) {
	let t = bl(e);
	if (!t) {
		let t = Cl(e);
		return t ? [{ text: t }] : [];
	}
	let n = Cl(t.t);
	if (n) return [{ text: n }];
	let r = [];
	for (let e of xl(t.r)) {
		let t = bl(e), n = Cl(t?.t);
		n.length > 0 && r.push(Me(n, t?.rPr));
	}
	return r;
}
function yl(e, t) {
	if (!t) return e;
	let n = `${t}:`;
	return e.startsWith(n) ? e.slice(n.length).replace(/^\s+/, "") : e;
}
function bl(e) {
	return e && typeof e == "object" && !Array.isArray(e) ? e : void 0;
}
function xl(e) {
	return Array.isArray(e) ? e : e === void 0 ? [] : [e];
}
function Sl(e, t) {
	let n = e[`@_${t}`];
	return typeof n == "string" ? n : void 0;
}
function Cl(e) {
	if (typeof e == "string") return e;
	if (typeof e == "number") return String(e);
	let t = bl(e);
	if (!t) return "";
	let n = t["#text"];
	return typeof n == "string" ? n : typeof n == "number" ? String(n) : "";
}
// src/ream/excel/form-control-parser.ts
var wl = new TextDecoder("utf-8"), Tl = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	parseAttributeValue: !1,
	removeNSPrefix: !0
});
function El(e) {
	let t = Tl.parse(wl.decode(e)).formControlPr, n = t && typeof t == "object" ? t : void 0;
	if (!n) return {};
	let r = Dl(n, "objectType"), i = Dl(n, "checked"), a = Dl(n, "val"), o = a !== void 0 && /^-?\d+$/.test(a) ? Number(a) : void 0;
	return {
		...r ? { objectType: r } : {},
		...i === void 0 ? {} : { checked: i === "Checked" || i === "1" },
		...o === void 0 ? {} : { value: o }
	};
}
function Dl(e, t) {
	let n = e[`@_${t}`];
	return typeof n == "string" ? n : void 0;
}
// src/ream/excel/vml-drawing.ts
var Ol = new TextDecoder("utf-8"), kl = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	textNodeName: "#text",
	parseAttributeValue: !1,
	parseTagValue: !1,
	removeNSPrefix: !0
}), Al = /^_x0000_s/, jl = /* @__PURE__ */ new Set([
	"Button",
	"Checkbox",
	"CheckBox",
	"Dialog",
	"Drop",
	"Edit",
	"EditBox",
	"GBox",
	"Label",
	"List",
	"Radio",
	"Scroll",
	"Spin"
]);
function Ml(e) {
	let t = kl.parse(Ol.decode(e)), n = ql(t.xml) ?? t, r = [], i = [], a = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Set();
	for (let { shape: e, box: t } of Ul(n)) {
		let n = Yl(e, "id"), c = (Yl(e, "spid") ?? (n !== void 0 && Al.test(n) ? n : void 0))?.replace(Al, "");
		c && t && a.set(c, t);
		let l = ql(e.ClientData);
		if (!l) continue;
		let u = Nl(l);
		if (c && u && o.set(c, u), Kl(l.PrintObject)?.toLowerCase() === "false") {
			c && s.add(c);
			continue;
		}
		let d = Yl(l, "ObjectType");
		if (d === "Note") {
			let n = Pl(e, l, t);
			n && i.push(n);
			continue;
		}
		if (!d || !jl.has(d)) continue;
		let f = { objectType: d };
		c && (f.shapeId = c), t && (f.box = t), u && (f.anchor = u);
		let p = Gl(e.textbox);
		p && (f.caption = p);
		let m = Wl(e.textbox);
		m !== void 0 && (f.fontSizePt = m), Kl(l.Checked) === "1" && (f.checked = !0), "FirstButton" in l && (f.firstButton = !0), r.push(f);
	}
	return {
		controls: r,
		notes: i,
		boxes: a,
		anchors: o,
		nonPrinting: s
	};
}
function Nl(e) {
	let t = (Kl(e.Anchor) ?? "").split(",").map((e) => Number(e.trim()));
	return t.length === 8 && t.every((e) => Number.isInteger(e)) ? t : void 0;
}
function Pl(e, t, n) {
	let r = Number(Kl(t.Row)?.trim()), i = Number(Kl(t.Column)?.trim());
	if (!Number.isInteger(r) || !Number.isInteger(i) || r < 0 || i < 0) return;
	let a = Nl(t), o = ql(e.shadow), s = o ? Yl(o, "on") : void 0, c = /text-align:\s*(left|center|right)/i.exec(Fl(e.textbox) ?? "")?.[1]?.toLowerCase();
	return {
		row: r,
		column: i,
		visible: "Visible" in t,
		...a ? { anchor: a } : {},
		...n ? { box: n } : {},
		fillHex: Il(Yl(e, "fillcolor")) ?? "FFFFE1",
		lineHex: Il(Yl(e, "strokecolor")) ?? "000000",
		shadow: s === "t" || s === "true",
		...c ? { textAlign: c } : {}
	};
}
function Fl(e) {
	if (Array.isArray(e)) {
		for (let t of e) {
			let e = Fl(t);
			if (e !== void 0) return e;
		}
		return;
	}
	let t = ql(e);
	if (!t) return;
	let n = Yl(t, "style");
	if (n !== void 0 && /text-align/i.test(n)) return n;
	for (let [e, n] of Object.entries(t)) {
		if (e.startsWith("@_")) continue;
		let t = Fl(n);
		if (t !== void 0) return t;
	}
}
function Il(e) {
	if (e === void 0) return;
	let t = e.trim().toLowerCase(), n = /^#([0-9a-f]{6})\b/.exec(t);
	if (n) return n[1].toUpperCase();
	let r = /^#([0-9a-f]{3})\b/.exec(t);
	if (r) return [...r[1]].map((e) => e + e).join("").toUpperCase();
	if (t.startsWith("infobackground")) return "FFFFE1";
	if (t.startsWith("infotext") || t.startsWith("black")) return "000000";
	if (t.startsWith("white")) return "FFFFFF";
}
var Ll = /* @__PURE__ */ new Map([
	["pt", 1],
	["px", .75],
	["in", 72],
	["cm", 72 / 2.54],
	["mm", 7.2 / 2.54],
	["pc", 12]
]);
function Rl(e) {
	if (e === void 0) return;
	let t = /^(-?[\d.]+)\s*([a-z]*)$/i.exec(e.trim());
	if (!t) return;
	let n = Number(t[1]);
	if (!Number.isFinite(n)) return;
	let r = t[2].toLowerCase(), i = r === "" ? .75 : Ll.get(r);
	return i === void 0 ? void 0 : n * i;
}
function zl(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of (e ?? "").split(";")) {
		let e = n.indexOf(":");
		e < 0 || t.set(n.slice(0, e).trim().toLowerCase(), n.slice(e + 1).trim());
	}
	return t;
}
function Bl(e) {
	if (e === void 0) return;
	let t = zl(e), n = Rl(t.get("width")), r = Rl(t.get("height"));
	if (n !== void 0 && r !== void 0) return {
		xPt: (Rl(t.get("margin-left")) ?? 0) + (Rl(t.get("left")) ?? 0),
		yPt: (Rl(t.get("margin-top")) ?? 0) + (Rl(t.get("top")) ?? 0),
		widthPt: n,
		heightPt: r
	};
}
function Vl(e, t) {
	let n = (e, t) => {
		let [n, r] = (e ?? "").split(",").map((e) => Number.parseFloat(e));
		return [Number.isFinite(n) ? n : t, Number.isFinite(r) ? r : t];
	}, [r, i] = n(Yl(e, "coordorigin"), 0), [a, o] = n(Yl(e, "coordsize"), 1e3), s = a === 0 ? 0 : t.widthPt / a, c = o === 0 ? 0 : t.heightPt / o;
	return {
		x: (e) => t.xPt + (e - r) * s,
		y: (e) => t.yPt + (e - i) * c,
		sx: s,
		sy: c
	};
}
function Hl(e, t) {
	let n = zl(e), r = (e) => {
		let t = Number.parseFloat(n.get(e) ?? "");
		return Number.isFinite(t) ? t : void 0;
	}, i = r("width"), a = r("height");
	if (i === void 0 || a === void 0) return;
	let o = (r("margin-left") ?? 0) + (r("left") ?? 0), s = (r("margin-top") ?? 0) + (r("top") ?? 0);
	return {
		xPt: t.x(o),
		yPt: t.y(s),
		widthPt: i * t.sx,
		heightPt: a * t.sy
	};
}
function Ul(e) {
	let t = [], n = (e, r, i) => {
		let a = (e) => r ? Hl(e, r) : Bl(e);
		for (let n of Jl(e.shape)) {
			let e = ql(n);
			e && t.push({
				shape: e,
				box: a(Yl(e, "style"))
			});
		}
		if (!(i >= 8)) for (let t of Jl(e.group)) {
			let e = ql(t), r = e ? a(Yl(e, "style")) : void 0;
			e && r && n(e, Vl(e, r), i + 1);
		}
	};
	return n(e, void 0, 0), t;
}
function Wl(e) {
	let t = ql(e), n = ql(((t ? ql(t.div) : void 0) ?? t)?.font), r = n ? Yl(n, "size") : void 0, i = r === void 0 ? NaN : Number(r);
	return Number.isFinite(i) && i > 0 ? i / 20 : void 0;
}
function Gl(e) {
	let t = Kl(e);
	if (t === void 0) return;
	let n = t.replace(/\s+/g, " ").trim();
	return n.length > 0 ? n : void 0;
}
function Kl(e) {
	if (e == null) return;
	if (typeof e == "string") return e;
	if (typeof e == "number" || typeof e == "boolean") return String(e);
	if (Array.isArray(e)) return e.map((e) => Kl(e) ?? "").join("");
	if (typeof e != "object") return;
	let t = "";
	for (let [n, r] of Object.entries(e)) n.startsWith("@_") || (t += Kl(r) ?? "");
	return t;
}
function ql(e) {
	return e && typeof e == "object" && !Array.isArray(e) ? e : void 0;
}
function Jl(e) {
	return Array.isArray(e) ? e : e === void 0 ? [] : [e];
}
function Yl(e, t) {
	let n = e[`@_${t}`];
	return typeof n == "string" ? n : typeof n == "number" ? String(n) : void 0;
}
// src/ream/excel/printer-settings.ts
var Xl = 68, Zl = 76, Ql = 78, $l = 1, eu = 2;
function tu(e) {
	if (e.byteLength < 80) return {};
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = t.getUint16(Xl, !0);
	if (n < 80 || n > e.byteLength) return {};
	let r = t.getUint32(72, !0), i = {};
	if (r & eu) {
		let e = t.getInt16(Ql, !0);
		e > 0 && (i.paperSize = e);
	}
	if (r & $l) {
		let e = t.getInt16(Zl, !0);
		e === 1 ? i.orientation = "portrait" : e === 2 && (i.orientation = "landscape");
	}
	return i;
}
// src/ream/excel/rich-value.ts
var nu = new TextDecoder("utf-8"), ru = new F({
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	textNodeName: "#text",
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !0,
	removeNSPrefix: !0
}), iu = "XLRICHVALUE", au = /* @__PURE__ */ new Map([[8, "#SPILL!"]]);
function ou(e, t) {
	if (typeof e != "object" || !e) return [];
	let n = e[t];
	return n === void 0 ? [] : (Array.isArray(n) ? n : [n]).filter((e) => typeof e == "object" && !!e);
}
function su(e, t) {
	let n = e?.[`@_${t}`];
	return typeof n == "string" ? n : void 0;
}
function cu(e, t) {
	let n = su(e, t);
	if (n === void 0) return;
	let r = Number(n);
	return Number.isInteger(r) ? r : void 0;
}
function lu(e) {
	let t = [], n = e.v;
	for (let e of Array.isArray(n) ? n : [n]) if (typeof e == "string") t.push(e);
	else if (typeof e == "number") t.push(String(e));
	else if (typeof e == "object" && e) {
		let n = e["#text"];
		t.push(typeof n == "string" ? n : "");
	}
	return t;
}
function uu(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	if (!e || !t || !n) return r;
	let i = fu(t);
	if (i.length === 0) return r;
	let a = pu(n);
	if (a.length === 0) return r;
	let o = ou(ru.parse(nu.decode(e)), "metadata")[0];
	if (!o) return r;
	let s = ou(o, "metadataTypes").flatMap((e) => ou(e, "metadataType")).map((e) => su(e, "name") ?? ""), c = /* @__PURE__ */ new Map();
	for (let e of ou(o, "futureMetadata")) {
		let t = su(e, "name");
		t !== void 0 && c.set(t, ou(e, "bk").map((e) => {
			let t = ou(e, "extLst").flatMap((e) => ou(e, "ext")).flatMap((e) => ou(e, "rvb"))[0];
			return cu(t, "i");
		}));
	}
	let l = ou(o, "valueMetadata").flatMap((e) => ou(e, "bk"));
	for (let [e, t] of l.entries()) {
		let n = ou(t, "rc")[0], o = cu(n, "t"), l = cu(n, "v");
		if (o === void 0 || l === void 0 || s[o - 1] !== iu) continue;
		let u = c.get(iu)?.[l];
		if (u === void 0) continue;
		let d = du(a[u], i);
		d !== void 0 && r.set(e + 1, d);
	}
	return r;
}
function du(e, t) {
	if (!e) return;
	let n = t[e.structureIndex];
	if (n?.type !== "_error") return;
	let r = n.keys.indexOf("errorType");
	if (r < 0) return;
	let i = Number(e.values[r]);
	return Number.isInteger(i) ? au.get(i) : void 0;
}
function fu(e) {
	return ou(ru.parse(nu.decode(e)), "rvStructures").flatMap((e) => ou(e, "s")).map((e) => ({
		type: su(e, "t") ?? "",
		keys: ou(e, "k").map((e) => su(e, "n") ?? "")
	}));
}
function pu(e) {
	return ou(ru.parse(nu.decode(e)), "rvData").flatMap((e) => ou(e, "rv")).map((e) => ({
		structureIndex: cu(e, "s") ?? 0,
		values: lu(e)
	}));
}
// src/ream/excel/activex-parser.ts
var mu = new TextDecoder("utf-8"), hu = new F({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	parseAttributeValue: !1,
	removeNSPrefix: !0
});
function gu(e) {
	let t = vu(hu.parse(mu.decode(e)).ocx);
	if (!t) return {};
	let n = /* @__PURE__ */ new Map();
	for (let e of yu(t.ocxPr)) {
		let t = vu(e), r = t && bu(t, "name"), i = t && bu(t, "value");
		r && n.set(r.toLowerCase(), i ?? "");
	}
	let r = n.get("caption"), i = n.get("value"), a = n.get("groupname");
	return {
		...r === void 0 ? {} : { caption: r },
		...i === void 0 ? {} : { value: i },
		...a === void 0 ? {} : { groupName: a }
	};
}
function _u(e) {
	switch ((/Forms\.(\w+)\.\d+/i.exec(e ?? "")?.[1] ?? "").toLowerCase()) {
		case "checkbox": return "checkbox";
		case "optionbutton": return "option";
		case "commandbutton": return "button";
		case "togglebutton": return "toggle";
		case "textbox": return "textbox";
		case "combobox": return "combo";
		case "listbox": return "list";
		case "label": return "label";
		case "spinbutton": return "spin";
		case "scrollbar": return "scroll";
		case "frame": return "frame";
		default: return "control";
	}
}
function vu(e) {
	return e && typeof e == "object" && !Array.isArray(e) ? e : void 0;
}
function yu(e) {
	return Array.isArray(e) ? e : e == null ? [] : [e];
}
function bu(e, t) {
	let n = e[`@_${t}`];
	return typeof n == "string" ? n : void 0;
}
var xu = /* @__PURE__ */ new Map([["8BD21D40-EC42-11CE-9E0D-00AA006002F3", "checkbox"], ["8BD21D50-EC42-11CE-9E0D-00AA006002F3", "option"]]);
function Su(e) {
	let t = vu(hu.parse(mu.decode(e)).ocx), n = (t ? bu(t, "classid") : void 0)?.replace(/[{}]/g, "").toUpperCase() ?? "";
	return xu.get(n) ?? "control";
}
function Cu(e) {
	let t = vu(hu.parse(mu.decode(e)).ocx);
	if (!t) return;
	let n = bu(t, "persistence");
	if (n === "persistStreamInit" || n === "persistStream" || n === "persistStorage") return bu(t, "id");
}
var wu = [
	208,
	207,
	17,
	224,
	161,
	177,
	26,
	225
], Tu = [
	[0, 4],
	[1, 4],
	[2, 4],
	[3, 4],
	[4, 1],
	[5, 1],
	[6, 1],
	[7, 1],
	[9, 2],
	[10, 4],
	[11, 2],
	[12, 2],
	[13, 2],
	[14, 2],
	[15, 2],
	[16, 1],
	[17, 1],
	[18, 1],
	[20, 1],
	[21, 1]
], Eu = [
	[24, 4],
	[25, 4],
	[26, 4],
	[27, 2],
	[28, 2],
	[29, 2]
], Du = 8, Ou = 22, ku = 23, Au = 32, ju = 2, Mu = new TextDecoder("windows-1252"), Nu = new TextDecoder("utf-16le");
function Pu(e, t) {
	return e[t] | e[t + 1] << 8;
}
function Fu(e, t) {
	return (e[t] | e[t + 1] << 8 | e[t + 2] << 16 | e[t + 3] << 24) >>> 0;
}
function Iu(e) {
	if (e.length >= 8 && wu.every((t, n) => e[n] === t)) return {};
	let t;
	if (e.length >= 18 && e[16] === 0 && e[17] === ju ? t = 16 : e.length >= 2 && e[0] === 0 && e[1] === ju && (t = 0), t === void 0) return {};
	let n = t + 2;
	if (n + 10 > e.length) return {};
	let r = Pu(e, n);
	n += 2;
	let i = Math.min(e.length, n + r), a = Fu(e, n), o = Fu(e, n + 4);
	n += 8;
	let s = n, c = (e) => (e < 32 ? a >>> e & 1 : o >>> e - 32 & 1) == 1, l = (e) => {
		n += (e - (n - s) % e) % e;
	};
	for (let [e, t] of Tu) c(e) && (l(t), n += t);
	let u = () => {
		if (l(4), n + 4 > i) return;
		let t = Fu(e, n);
		return n += 4, t;
	}, d, f, p;
	if (c(Ou) && (d = u(), d === void 0) || c(ku) && (f = u(), f === void 0)) return {};
	for (let [e, t] of Eu) c(e) && (l(t), n += t);
	if (c(Au) && (p = u(), p === void 0)) return {};
	c(Du) && (l(4), n += 8);
	let m = (t) => {
		if (t === void 0) return;
		l(4);
		let r = t & 2147483647;
		if (r === 0) return "";
		if (n + r > i) return;
		let a = e.subarray(n, n + r);
		return n += r, t & 2147483648 ? Mu.decode(a) : Nu.decode(a);
	}, h = m(d), g = m(f), _ = m(p);
	return {
		...g !== void 0 && g !== "" ? { caption: g } : {},
		...h !== void 0 && h !== "" ? { value: h } : {},
		..._ !== void 0 && _ !== "" ? { groupName: _ } : {}
	};
}
// src/ream/excel/sheet-shape-parser.ts
var Lu = [
	"xdr:twoCellAnchor",
	"xdr:oneCellAnchor",
	"xdr:absoluteAnchor"
];
function Ru(e, t, n, r, i, a, o) {
	let s = O(e).find((e) => x(e, `${n}:spPr`)), c = O(e).find((e) => x(e, `${n}:txBody`)), l = k(s), u = c ? j(c, void 0, void 0, r, void 0) : void 0, d = (u?.content ?? []).some((e) => e.kind === "paragraph" && e.paragraph.runs.some((e) => e.text.trim().length > 0)), f = s ? O(s).find((e) => x(e, "a:xfrm")) : void 0, p = f ? oe(f) : void 0, m = p !== void 0 && Object.keys(p).length > 0 && f && !d ? O(f).find((e) => x(e, "a:ext")) : void 0, h = m ? v(P(m, "cx") ?? 0) : 0, g = m ? v(P(m, "cy") ?? 0) : 0, _ = h > 0 && g > 0, y = _ ? h : t.widthPt, b = _ ? g : t.heightPt, S = _ ? t.xPt + (t.widthPt - h) / 2 : t.xPt, w = _ ? t.yPt + (t.heightPt - g) / 2 : t.yPt, T = s ? pe(s, r) : { kind: "none" }, ee = T.kind === "none" ? Ju(e, n, r, a) : T, te = s ? C(s, r) : void 0, ne = te && Object.keys(te).length > 0 ? te : Ku(e, n, r, i), D = u ? Zu(u, e, n, r) : void 0, re = (s ? E(s, r) : void 0) ?? Yu(e, n, r, o), ie = ne !== void 0 && ne.fill !== "none";
	if (D || ee.kind !== "none" || ie) return {
		float: {
			wrap: "none",
			posH: {
				relativeFrom: "margin",
				offsetPt: M(S)
			},
			posV: {
				relativeFrom: "margin",
				offsetPt: M(w)
			}
		},
		width: M(y),
		height: M(b),
		geometry: l,
		fill: ee,
		...p && Object.keys(p).length > 0 ? { transform: p } : {},
		...ne ? { line: ne } : {},
		...D ? { text: D } : {},
		...re ? { shadow: re } : {},
		paragraphProperties: {}
	};
}
function zu(e, t, n, r = [], i = [], a = [], o, s) {
	let c = fe(e).find((e) => x(e, "xdr:wsDr"));
	if (!c) return [];
	let l = Ic(t, s), u = Lc(t), d = [];
	for (let e of O(c)) {
		if (!Lu.some((t) => x(e, t))) continue;
		let t = Qu(e, l, u);
		if (!t) continue;
		let o = O(e).find((e) => x(e, "xdr:clientData")), s = Dc(o ? { "@_fPrintsWithSheet": ee(o, "fPrintsWithSheet") } : void 0), c = [], f = O(e).find((e) => x(e, "xdr:sp"));
		f && c.push({
			sp: f,
			box: t
		});
		for (let n of O(e).filter((e) => x(e, "xdr:grpSp"))) Wu(n, t, c);
		for (let { sp: e, box: t } of c) {
			if (Gu(e, "xdr:nvSpPr")) continue;
			let o = Ru(e, t, "xdr", n, r, i, a);
			o && d.push({
				shape: o,
				anchorRow: t.anchorRow,
				screenOnly: !s
			});
		}
	}
	d.sort((e, t) => e.anchorRow - t.anchorRow);
	for (let e of d) e.screenOnly && o?.add(e.shape);
	return d.map((e) => e.shape);
}
function Bu(e, t, n) {
	let r = fe(e).find((e) => x(e, "xdr:wsDr"));
	if (!r) return [];
	let i = Ic(t, n), a = Lc(t), o = [];
	for (let e of O(r)) {
		if (!Lu.some((t) => x(e, t))) continue;
		let t = O(e).find((e) => x(e, "xdr:graphicFrame"));
		if (!t) continue;
		let n = N(N(t, "a:graphic"), "a:graphicData");
		if (!N(n, "dgm:relIds")) continue;
		let r = Qu(e, i, a);
		r && o.push(r);
	}
	return o;
}
function Vu(e, t, n, r = [], i = [], a = []) {
	let o = fe(e).find((e) => x(e, "dsp:drawing")), s = o ? N(o, "dsp:spTree") : void 0;
	if (!s) return [];
	let c = [];
	for (let e of O(s)) {
		if (!x(e, "dsp:sp")) continue;
		let o = Uu(e, t);
		if (!o) continue;
		let s = Ru(e, o, "dsp", n, r, i, a);
		if (!s) continue;
		let l = s.text, u = l ? Hu(e, t) : void 0;
		if (!u || !l) {
			c.push(s);
			continue;
		}
		let { text: d, ...f } = s;
		c.push(f), c.push({
			float: {
				wrap: "none",
				posH: {
					relativeFrom: "margin",
					offsetPt: M(u.xPt)
				},
				posV: {
					relativeFrom: "margin",
					offsetPt: M(u.yPt)
				}
			},
			width: M(u.widthPt),
			height: M(u.heightPt),
			geometry: {
				kind: "preset",
				preset: "rect",
				adjust: /* @__PURE__ */ new Map()
			},
			fill: { kind: "none" },
			text: l,
			paragraphProperties: {}
		});
	}
	return c;
}
function Hu(e, t) {
	let n = N(e, "dsp:txXfrm"), r = n ? N(n, "a:ext") : void 0;
	if (!r) return;
	let i = v(P(r, "cx") ?? 0), a = v(P(r, "cy") ?? 0);
	if (!(i > 0 && a > 0)) return;
	let o = N(n, "a:off");
	return {
		widthPt: i,
		heightPt: a,
		anchorRow: t.anchorRow,
		xPt: t.xPt + v(P(o, "x") ?? 0),
		yPt: t.yPt + v(P(o, "y") ?? 0)
	};
}
function Uu(e, t) {
	let n = N(e, "dsp:spPr"), r = n ? N(n, "a:xfrm") : void 0, i = r ? N(r, "a:off") : void 0, a = r ? N(r, "a:ext") : void 0;
	if (!a) return;
	let o = v(P(a, "cx") ?? 0), s = v(P(a, "cy") ?? 0);
	if (o > 0 && s > 0) return {
		widthPt: o,
		heightPt: s,
		anchorRow: t.anchorRow,
		xPt: t.xPt + v(P(i, "x") ?? 0),
		yPt: t.yPt + v(P(i, "y") ?? 0)
	};
}
function Wu(e, t, n) {
	let r = O(e).find((e) => x(e, "xdr:grpSpPr")), i = r ? O(r).find((e) => x(e, "a:xfrm")) : void 0, a = i ? O(i).find((e) => x(e, "a:chOff")) : void 0, o = i ? O(i).find((e) => x(e, "a:chExt")) : void 0, s = a ? P(a, "x") ?? 0 : 0, c = a ? P(a, "y") ?? 0 : 0, l = o ? P(o, "cx") ?? 0 : 0, u = o ? P(o, "cy") ?? 0 : 0;
	if (!(l > 0) || !(u > 0)) return;
	let d = (e, n) => {
		let r = O(e).find((e) => x(e, n)), i = r ? O(r).find((e) => x(e, "a:xfrm")) : void 0, a = i ? O(i).find((e) => x(e, "a:off")) : void 0, o = i ? O(i).find((e) => x(e, "a:ext")) : void 0;
		if (!a || !o) return;
		let d = (P(o, "cx") ?? 0) / l * t.widthPt, f = (P(o, "cy") ?? 0) / u * t.heightPt;
		if (d > 0 && f > 0) return {
			widthPt: d,
			heightPt: f,
			anchorRow: t.anchorRow,
			xPt: t.xPt + ((P(a, "x") ?? 0) - s) / l * t.widthPt,
			yPt: t.yPt + ((P(a, "y") ?? 0) - c) / u * t.heightPt
		};
	};
	for (let t of O(e)) if (x(t, "xdr:sp")) {
		let e = d(t, "xdr:spPr");
		e && n.push({
			sp: t,
			box: e
		});
	} else if (x(t, "xdr:grpSp")) {
		let e = d(t, "xdr:grpSpPr");
		e && Wu(t, e, n);
	}
}
function Gu(e, t) {
	let n = O(e).find((e) => x(e, t)), r = n ? O(n).find((e) => x(e, "xdr:cNvPr")) : void 0, i = r ? ee(r, "hidden") : void 0;
	return i === "1" || i === "true";
}
function Ku(e, t, n, r) {
	let i = O(e).find((e) => x(e, `${t}:style`)), a = i ? O(i).find((e) => x(e, "a:lnRef")) : void 0, o = qu(a), s = o ? D(o, n) : void 0;
	if (s === void 0) return;
	let c = Number(ee(a, "idx") ?? ""), l = Number.isFinite(c) ? r[c - 1] : void 0;
	return {
		colorHex: s,
		width: M(l ?? .75)
	};
}
function qu(e) {
	return e ? O(e).find((e) => d(e) !== void 0) : void 0;
}
function Ju(e, t, n, r) {
	let i = O(e).find((e) => x(e, `${t}:style`)), a = i ? O(i).find((e) => x(e, "a:fillRef")) : void 0;
	if (!a || ee(a, "idx") === "0") return { kind: "none" };
	let o = qu(a), s = o ? D(o, n) : void 0;
	if (s === void 0) return { kind: "none" };
	let c = Number(ee(a, "idx") ?? ""), l = Number.isFinite(c) ? r[c - 1] : void 0;
	if (!l) return {
		kind: "solid",
		colorHex: s
	};
	let u = pe({ "a:spPr": [l] }, le(n, s));
	return u.kind === "none" ? {
		kind: "solid",
		colorHex: s
	} : u;
}
function Yu(e, t, n, r) {
	let i = O(e).find((e) => x(e, `${t}:style`)), a = i ? O(i).find((e) => x(e, "a:effectRef")) : void 0;
	if (!a) return;
	let o = Number(ee(a, "idx") ?? "");
	if (!Number.isFinite(o) || o < 1) return;
	let s = r[o - 1], c = s ? N(s, "a:effectLst") : void 0, l = c ? N(c, "a:outerShdw") : void 0;
	if (!l) return;
	let u = qu(a), d = u ? D(u, n) : void 0;
	return te(l, d ? le(n, d) : n);
}
function Xu(e, t, n) {
	let r = O(e).find((e) => x(e, `${t}:style`)), i = qu(r ? O(r).find((e) => x(e, "a:fontRef")) : void 0);
	return i ? D(i, n) : void 0;
}
function Zu(e, t, n, r) {
	let i = Xu(t, n, r);
	return i === void 0 ? e : {
		...e,
		content: e.content.map((e) => e.kind === "paragraph" ? {
			...e,
			paragraph: {
				...e.paragraph,
				runs: e.paragraph.runs.map((e) => e.properties.colorHex === void 0 ? {
					...e,
					properties: {
						...e.properties,
						colorHex: i
					}
				} : e)
			}
		} : e)
	};
}
function Qu(e, t, n) {
	let r = $u(e, t, n);
	return r && Fc(r.xPt, r.yPt) ? r : void 0;
}
function $u(e, t, n) {
	let r = nd(O(e).find((e) => x(e, "xdr:from")));
	if (x(e, "xdr:twoCellAnchor")) {
		let i = nd(O(e).find((e) => x(e, "xdr:to")));
		if (!r || !i) return;
		let a = id(r.col, r.colOffPt, i.col, i.colOffPt, t), o = id(r.row, r.rowOffPt, i.row, i.rowOffPt, n);
		return a > 0 && o > 0 ? {
			widthPt: a,
			heightPt: o,
			anchorRow: r.row,
			xPt: td(r.col, r.colOffPt, t),
			yPt: td(r.row, r.rowOffPt, n)
		} : void 0;
	}
	let i = O(e).find((e) => x(e, "xdr:ext"));
	if (!i) return;
	let a = ed(e), o = v(P(i, "cx") ?? 0), s = v(P(i, "cy") ?? 0);
	if (o > 0 && s > 0) return {
		widthPt: o,
		heightPt: s,
		anchorRow: r?.row ?? 0,
		xPt: r ? td(r.col, r.colOffPt, t) : a.xPt,
		yPt: r ? td(r.row, r.rowOffPt, n) : a.yPt
	};
}
function ed(e) {
	let t = O(e).find((e) => x(e, "xdr:pos"));
	return t ? {
		xPt: v(P(t, "x") ?? 0),
		yPt: v(P(t, "y") ?? 0)
	} : {
		xPt: 0,
		yPt: 0
	};
}
function td(e, t, n) {
	let r = 0;
	for (let t = 0; t < e; t++) r += n(t);
	return r + t;
}
function nd(e) {
	if (!e) return;
	let t = rd(e, "xdr:col"), n = rd(e, "xdr:row");
	if (t !== void 0 && n !== void 0) return {
		col: t,
		row: n,
		colOffPt: v(rd(e, "xdr:colOff") ?? 0),
		rowOffPt: v(rd(e, "xdr:rowOff") ?? 0)
	};
}
function rd(e, t) {
	let r = N(e, t);
	if (!r) return;
	let i = Number(n(r));
	return Number.isFinite(i) ? i : void 0;
}
function id(e, t, n, r, i) {
	let a = 0;
	for (let t = e; t < n; t++) a += i(t);
	return a - t + r;
}
// src/ream/excel/header-footer.ts
var ad = [
	"lt1",
	"dk1",
	"lt2",
	"dk2",
	"accent1",
	"accent2",
	"accent3",
	"accent4",
	"accent5",
	"accent6",
	"hlink",
	"folHlink"
];
function od(e, t, n) {
	if (!(t > 0)) return e.toUpperCase();
	let r = parseInt(e, 16), i = (e) => Math.round(n ? e * (1 - t) : e + (255 - e) * t);
	return [
		i(r >> 16 & 255),
		i(r >> 8 & 255),
		i(r & 255)
	].map((e) => e.toString(16).padStart(2, "0")).join("").toUpperCase();
}
function sd(e, t, n = 1, r = dd, i, a, o) {
	let s = fd(e, t, n, r, i, a, o), c = [], l = {
		left: ud(s.left),
		center: ud(s.center),
		right: ud(s.right)
	}, u = (e) => l[e].filter((e) => e.length > 0).length;
	if (+(u("left") > 0) + +(u("center") > 0) + +(u("right") > 0) <= 1) {
		let e = (e, t) => {
			for (let n of ud(e)) n.length > 0 && c.push({
				kind: "paragraph",
				paragraph: {
					properties: { alignment: t },
					runs: n
				}
			});
		};
		return e(s.left, "left"), e(s.center, "center"), e(s.right, "right"), c;
	}
	let d = Math.max(l.left.length, l.center.length, l.right.length);
	for (let e = 0; e < d; e++) {
		let t = l.left[e] ?? [], n = l.center[e] ?? [], r = l.right[e] ?? [];
		if (t.length + n.length + r.length === 0) continue;
		let i = [...t];
		n.length > 0 && i.push(cd, ...n), r.length > 0 && i.push(cd, ...r), c.push({
			kind: "paragraph",
			paragraph: {
				properties: { tabs: ld },
				runs: i
			}
		});
	}
	return c;
}
var cd = {
	text: "	",
	properties: {}
}, ld = [{
	positionPt: M(0),
	relativeTo: "center",
	alignment: "center"
}, {
	positionPt: M(0),
	relativeTo: "right",
	alignment: "right"
}];
function ud(e) {
	let t = [[]];
	for (let n of e) {
		let e = n.text.split(/\r\n|\r|\n/);
		for (let r = 0; r < e.length; r++) {
			r > 0 && t.push([]);
			let i = e[r];
			i.length > 0 && t[t.length - 1].push({
				...n,
				text: i
			});
		}
	}
	return t;
}
var dd = 11;
function fd(e, t, n, r, i, a, o) {
	let s = {
		left: [],
		center: [],
		right: []
	}, c = s.center, l = !1, u = !1, d = !1, f = !1, p, m, h = "", g = () => {
		let e = (p ?? r) * n;
		return {
			...l ? { bold: !0 } : {},
			...u ? { italic: !0 } : {},
			...d ? { underline: "single" } : {},
			...f ? { strike: !0 } : {},
			...e === dd ? {} : { fontSizePt: M(e) },
			...m === void 0 ? {} : { colorHex: m }
		};
	}, _ = () => {
		h.length > 0 && (c.push({
			text: h,
			properties: g()
		}), h = "");
	}, v = (e) => {
		_(), c.push({
			text: "1",
			properties: g(),
			field: e
		});
	}, y = 0;
	for (; y < e.length;) {
		let n = e[y];
		if (n !== "&") {
			h += n, y++;
			continue;
		}
		let r = e[y + 1];
		if (r === void 0) {
			h += "&";
			break;
		}
		if (r === "&") h += "&", y += 2;
		else if (r === "L" || r === "C" || r === "R") _(), c = r === "L" ? s.left : r === "R" ? s.right : s.center, l = !1, u = !1, d = !1, f = !1, p = void 0, m = void 0, y += 2;
		else if (r === "P") v("PAGE"), y += 2;
		else if (r === "N") v("NUMPAGES"), y += 2;
		else if (r === "A") h += t, y += 2;
		else if (r === "B") _(), l = !l, y += 2;
		else if (r === "I") _(), u = !u, y += 2;
		else if (r === "U") _(), d = !d, y += 2;
		else if (r === "S") _(), f = !f, y += 2;
		else if (r === "K") {
			y += 2;
			let t = /^(\d\d)([+-])(\d\d\d)/.exec(e.slice(y));
			if (t) {
				y += t[0].length;
				let e = ad[Number(t[1])], n = e ? a?.get(e) : void 0;
				_(), m = n ? od(n, Number(t[3]) / 1e3, t[2] === "-") : void 0;
				continue;
			}
			let n = "";
			for (; n.length < 6 && y < e.length && /[0-9A-Fa-f]/.test(e[y]);) n += e[y], y++;
			n.length === 6 && (_(), m = n.toUpperCase());
		} else if (r === "\"") {
			y += 2;
			let t = "";
			for (; y < e.length && e[y] !== "\"";) t += e[y], y++;
			y < e.length && y++;
			let n = (t.split(",")[1] ?? "").toLowerCase();
			n.length > 0 && (_(), l = n.includes("bold"), u = n.includes("italic") || n.includes("oblique"));
		} else if (r >= "0" && r <= "9") {
			y += 1;
			let t = "";
			for (; y < e.length && e[y] >= "0" && e[y] <= "9";) t += e[y], y++;
			let n = Number(t);
			Number.isFinite(n) && n > 0 && n <= 409 && (_(), p = n);
		} else r === "F" ? (i !== void 0 && i.length > 0 && (h += i), y += 2) : ((r === "D" || r === "T") && o && (h += r === "D" ? pd(o) : md(o)), y += 2);
	}
	return _(), s;
}
function pd(e) {
	let t = (e) => String(e).padStart(2, "0");
	return `${t(e.getUTCMonth() + 1)}/${t(e.getUTCDate())}/${String(e.getUTCFullYear())}`;
}
function md(e) {
	let t = (e) => String(e).padStart(2, "0");
	return `${t(e.getUTCHours())}:${t(e.getUTCMinutes())}:${t(e.getUTCSeconds())}`;
}
// src/ream/excel/sheet-to-flow.ts
var hd = "_xlsxHeaderDefault", gd = "_xlsxFooterDefault", _d = {
	properties: {
		pageBreakBefore: !0,
		spacingLine: M(0),
		spacingLineRule: "exact"
	},
	runs: []
}, vd = 1e6, yd = 2, bd = {
	pageSize: {
		width: M(vd),
		height: M(vd)
	},
	margins: {
		top: M(yd),
		right: M(yd),
		bottom: M(yd),
		left: M(yd),
		header: M(0),
		footer: M(0)
	},
	headers: [],
	footers: []
};
function xd(e, t = {}) {
	let n = [], r = [], a = [], o = [], s = t.screen === !0, c, l = /* @__PURE__ */ new Map(), d = new Map(e.sheets.map((e) => [e.name, e.grid])), f = 0, p = e.sheets.filter((e) => !e.hidden).length, m = e.sheets.filter((e) => !e.hidden), h = m.some((t) => Kd(t, e.styles)) ? void 0 : m.find((e) => Gd(e)) ?? m[0];
	for (let i = 0; i < e.sheets.length; i++) {
		let u = e.sheets[i];
		if (u.hidden) continue;
		if (!s && !Kd(u, e.styles) && u !== h) {
			p--;
			continue;
		}
		let m = { value: 1 }, g = { lefts: [0] }, _ = {
			dxPt: 0,
			dyPt: 0
		}, v = s || u.grid.pageSetup?.cellComments === "asDisplayed", y = df(u, v, s), b = of(u.formControls, u.activeXControls), x = v ? (u.comments ?? []).flatMap((e) => Od(e, u.grid.rightToLeft === !0)) : [], S = s ? void 0 : Jo(e.definedNames, i), C = s ? void 0 : Yo(e.definedNames, i), w = ds(u.grid, e.sharedStrings, e.styles, e.date1904, {
			...s ? { screen: s } : {},
			...t.spill === !1 ? { spill: !1 } : {},
			...s && t.wholeSheetPages === !0 ? { image: !0 } : {},
			...S ? { printArea: S } : {},
			...C ? { titleRows: C } : {},
			gridLines: s ? u.grid.showGridLines !== !1 : u.grid.printOptions?.gridLines === !0,
			sheetGrids: d,
			sheetName: u.name,
			definedNames: e.definedNames,
			...u.hyperlinks ? { hyperlinks: u.hyperlinks } : {},
			...e.sharedStringRuns ? { sharedStringRuns: e.sharedStringRuns } : {},
			...t.now ? { now: t.now } : {},
			...t.digitWidthPt === void 0 ? {} : { digitWidthPt: t.digitWidthPt },
			...e.styles.fonts[0]?.sizePt === void 0 ? {} : { defaultFontPt: e.styles.fonts[0].sizePt },
			...t.losses ? { losses: t.losses } : {},
			...s && u.comments && u.comments.length > 0 ? { noteFlags: Sd(u.comments) } : {},
			scaleSink: m,
			bandSink: g,
			headingSink: _,
			...y ? { drawingExtentPt: y } : {},
			...s ? {} : { drawingBoxesPt: Yd(u, [...b, ...x]) }
		}), T = s ? t.wholeSheetPages === !0 ? bd : Ho(u.grid) : hf(Ho(u.grid), u, l, m.value, e.styles.fonts[0]?.sizePt, f, t.fileName, e.themePalette, t.now);
		f === 0 && (c = T), r.push(T), o.push(u.name), t.sheetHeadings === !0 ? n.push({
			kind: "paragraph",
			paragraph: {
				properties: {
					outlineLevel: 0,
					...f > 0 && !s ? { pageBreakBefore: !0 } : {}
				},
				runs: [{
					text: u.name,
					properties: {}
				}]
			}
		}) : f > 0 && !s && n.push({
			kind: "paragraph",
			paragraph: _d
		});
		let E = [], ee = u.grid.chartSheet === !0 && !s;
		for (let e of u.charts ?? []) (!e.screenOnly || s) && E.push({
			kind: "chart",
			chart: ee ? {
				...af(0, 0, 1),
				chartRelId: e.chartPartPath,
				width: M(Zo(u.grid)),
				height: M(ts(u.grid)),
				paragraphProperties: {}
			} : {
				...af(e.xPt, e.yPt, m.value),
				chartRelId: e.chartPartPath,
				width: M(e.widthPt * m.value),
				height: M(e.heightPt * m.value),
				paragraphProperties: {}
			}
		});
		for (let e of u.images ?? []) (!e.screenOnly || s) && E.push({
			kind: "image",
			image: {
				...af(e.xPt, e.yPt, m.value),
				resource: e.resourceId,
				width: M(e.widthPt * m.value),
				height: M(e.heightPt * m.value),
				paragraphProperties: {}
			}
		});
		for (let [e, t] of (u.shapes ?? []).entries()) (s || !u.screenOnlyShapes?.has(e)) && E.push({
			kind: "shape",
			shape: s ? t : pf(t, m.value)
		});
		let te = w.length === 0 && !s ? rf(b, ts(u.grid), m.value, nf).flatMap((e) => rf(e, Zo(u.grid), m.value)) : [b];
		for (let e = 0; e < te.length; e++) {
			e > 0 && E.push({
				kind: "paragraph",
				paragraph: _d
			});
			for (let t of te[e]) E.push({
				kind: "shape",
				shape: s ? t : pf(t, m.value)
			});
		}
		for (let e of x) E.push({
			kind: "shape",
			shape: s ? e : pf(e, m.value)
		});
		let { grid: ne, loose: D } = s ? {
			grid: w,
			loose: E
		} : Jd(w, E, S !== void 0), re = qd(s ? D : D.map((e) => e.kind === "shape" ? {
			...e,
			shape: ff(e.shape, u.grid, y, m.value)
		} : e), ne, g.lefts).map((e) => _.dxPt > 0 || _.dyPt > 0 ? $d(e, _.dxPt, _.dyPt) : e);
		n.push(...u.grid.rightToLeft === !0 ? Xd(re, s ? void 0 : Zo(u.grid), (y?.widthPt ?? 0) * m.value) : re);
		for (let e of u.slicers ?? []) n.push({
			kind: "table",
			table: xc(e)
		});
		let ie = !s && u.grid.pageSetup?.cellComments === "atEnd";
		if (u.comments && u.comments.length > 0) {
			if (ie) n.push(...jd(u.comments));
			else if (!v) t.losses?.push({
				severity: "dropped",
				feature: "comments",
				detail: `${u.comments.length} cell note(s) not printed — <pageSetup cellComments> is "${u.grid.pageSetup?.cellComments ?? "none"}"`,
				where: `sheet "${u.name}"`
			});
			else {
				let e = u.comments.filter((e) => e.shown === void 0).length;
				e > 0 && t.losses?.push({
					severity: "dropped",
					feature: "comments",
					detail: s ? `${e} cell note(s) not shown — a hidden note shows only while its cell is pointed at` : `${e} cell note(s) not printed — "asDisplayed" prints the notes the sheet shows`,
					where: `sheet "${u.name}"`
				});
			}
		}
		u.formControls && u.formControls.length > 0 && n.push(...sf(u.formControls)), u.activeXControls && u.activeXControls.length > 0 && n.push(...lf(u.activeXControls)), a.push(n.length), f++;
	}
	e.embeddedObjects && t.losses?.push({
		severity: "dropped",
		feature: "shapes",
		detail: `${String(e.embeddedObjects)} embedded object(s) not rendered — an OLE embedding draws as an icon from a metafile preview`
	}), e.metafilePictures && t.losses?.push({
		severity: "dropped",
		feature: "images",
		detail: `${String(e.metafilePictures)} picture(s) not rendered — a WMF/EMF/PICT metafile is replayed, not embedded; the anchor keeps its space`
	});
	let g = r.length > 1 || s ? r.map((e, t) => ({
		properties: e,
		endIndex: a[t],
		...s ? { sheet: { name: o[t] } } : {}
	})) : [];
	return {
		kind: "flow",
		body: u(n, i),
		sections: g,
		...c ? { section: c } : {},
		styles: i,
		resources: e.resources,
		...e.chartData && e.chartData.size > 0 ? { charts: e.chartData } : {},
		...l.size > 0 ? { headersFooters: l } : {},
		...e.info ? { info: e.info } : {},
		floatsOverText: !0
	};
}
function Sd(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e;
		try {
			e = ye(n.ref);
		} catch {
			continue;
		}
		let r = Fs(e.row, e.column), i = t.get(r) ?? {
			notes: [],
			thread: []
		};
		(n.threaded ? i.thread : i.notes).push(n.author ? `${n.author}: ${n.text}` : n.text), t.set(r, i);
	}
	let n = /* @__PURE__ */ new Map();
	for (let [e, { notes: r, thread: i }] of t) n.set(e, i.length > 0 ? {
		kind: "thread",
		text: i.join("\n")
	} : {
		kind: "note",
		text: r.join("\n")
	});
	return n;
}
var Cd = 1.5, wd = 2, Td = .75, Ed = "Tahoma", Dd = 9;
function Od(e, t) {
	let n = e.shown;
	if (!n) return [];
	let r = e.runs ?? [{ text: e.author ? `${e.author}:\n${e.text}` : e.text }], i = {
		...af(n.xPt, n.yPt, 1),
		width: M(n.widthPt),
		height: M(n.heightPt),
		geometry: {
			kind: "preset",
			preset: "rect"
		},
		fill: {
			kind: "solid",
			colorHex: n.fillHex
		},
		line: {
			width: M(Td),
			colorHex: n.lineHex
		},
		...n.shadow ? { shadow: {
			dxPt: wd,
			dyPt: wd,
			blurPt: 0,
			colorHex: "000000",
			alpha: 1
		} } : {},
		text: {
			content: kd(r, n.textAlign),
			insetLeft: M(Cd),
			insetTop: M(Cd),
			insetRight: M(Cd),
			insetBottom: M(Cd),
			anchor: "t"
		},
		paragraphProperties: {}
	}, a = n.cornerXPt, o = n.cornerYPt, s = Math.min(Math.max(a, n.xPt), n.xPt + n.widthPt), c = Math.min(Math.max(o, n.yPt), n.yPt + n.heightPt);
	if (s === a && c === o) return [i];
	let l = s > a !== t, u = c > o;
	return [{
		...af(Math.min(s, a), Math.min(c, o), 1),
		width: M(Math.abs(a - s)),
		height: M(Math.abs(o - c)),
		geometry: {
			kind: "preset",
			preset: "line"
		},
		fill: { kind: "none" },
		line: {
			width: M(Td),
			colorHex: n.lineHex,
			tailEnd: {
				type: "triangle",
				width: "sm",
				length: "sm"
			}
		},
		...l || u ? { transform: {
			...l ? { flipH: !0 } : {},
			...u ? { flipV: !0 } : {}
		} } : {},
		paragraphProperties: {}
	}, i];
}
function kd(e, t) {
	let n = [[]];
	for (let t of e) t.text.split(/\r\n|\r|\n/).forEach((e, r) => {
		r > 0 && n.push([]), e.length > 0 && n[n.length - 1].push({
			text: e,
			properties: Ad(t)
		});
	});
	for (; n.length > 1 && n[n.length - 1].length === 0;) n.pop();
	return n.map((e) => ({
		kind: "paragraph",
		paragraph: {
			properties: t ? { alignment: t } : {},
			runs: e
		}
	}));
}
function Ad(e) {
	let t = e.fontName ?? Ed;
	return {
		fontFamily: {
			ascii: t,
			hAnsi: t,
			cs: t
		},
		fontSizePt: M(e.sizePt ?? Dd),
		colorHex: e.colorHex ?? "000000",
		...e.bold ? { bold: !0 } : {},
		...e.italic ? { italic: !0 } : {},
		...e.underline ? { underline: "single" } : {},
		...e.strike ? { strike: !0 } : {},
		...e.vertAlign ? { verticalAlign: e.vertAlign } : {}
	};
}
function jd(e) {
	let t = [{
		kind: "paragraph",
		paragraph: {
			properties: {},
			runs: [{
				text: "Comments",
				properties: { bold: !0 }
			}]
		}
	}];
	for (let n of e) {
		let e = n.text.replace(/\s+/g, " ").trim(), r = n.author ? `${n.ref} — ${n.author}: ` : `${n.ref}: `;
		t.push({
			kind: "paragraph",
			paragraph: {
				properties: {},
				runs: [{
					text: r,
					properties: { bold: !0 }
				}, ...e.length > 0 ? [{
					text: e,
					properties: {}
				}] : []]
			}
		});
	}
	return t;
}
var Md = 8.4, Nd = .6, Pd = 1.2, Fd = 8.4, Id = 11.5, Ld = .75, Rd = "808080", zd = 8, Bd = 10;
function Vd(e) {
	switch ((e ?? "").toLowerCase()) {
		case "radio": return "radio";
		case "checkbox": return "checkbox";
		case "gbox": return "group";
		case "button":
		case "buttons": return "button";
		case "label": return "label";
		default: return "frame";
	}
}
function Hd(e) {
	switch (e) {
		case "option": return "radio";
		case "checkbox": return "checkbox";
		case "button":
		case "toggle": return "button";
		case "label": return "label";
		default: return "frame";
	}
}
function Ud(e, t, n, r, i, a) {
	return {
		float: {
			wrap: "none",
			posH: {
				relativeFrom: "margin",
				offsetPt: M(e.xPt + t)
			},
			posV: {
				relativeFrom: "margin",
				offsetPt: M(e.yPt + n)
			}
		},
		width: M(r),
		height: M(i),
		...a,
		paragraphProperties: {}
	};
}
function Wd(e, t, n, r, i) {
	let a = [], o = { kind: "none" }, s = {
		kind: "preset",
		preset: "rect"
	}, c = {
		kind: "preset",
		preset: "ellipse"
	}, l = {
		colorHex: Rd,
		width: M(Ld)
	}, u = {
		colorHex: "000000",
		width: M(Ld)
	};
	if (t === "radio" || t === "checkbox") {
		let n = t === "radio" ? Md : Fd, i = Math.max(0, (e.heightPt - n) / 2);
		if (a.push(Ud(e, 0, i, n, n, {
			geometry: t === "radio" ? c : s,
			fill: {
				kind: "solid",
				colorHex: "FFFFFF"
			},
			line: {
				colorHex: "000000",
				width: M(Nd)
			}
		})), r) {
			let r = n - 2 * Pd;
			if (t === "radio") a.push(Ud(e, Pd, i + Pd, r, r, {
				geometry: c,
				fill: {
					kind: "solid",
					colorHex: "000000"
				}
			}));
			else for (let t of [!1, !0]) a.push(Ud(e, Pd, i + Pd, r, r, {
				geometry: {
					kind: "preset",
					preset: "line"
				},
				fill: o,
				line: {
					colorHex: "000000",
					width: M(Nd)
				},
				...t ? { transform: { flipV: !0 } } : {}
			}));
		}
	} else t !== "label" && a.push(Ud(e, 0, 0, e.widthPt, e.heightPt, {
		geometry: s,
		fill: o,
		line: t === "group" ? l : u
	}));
	if (n !== void 0 && n.length > 0) {
		let r = t === "radio" || t === "checkbox" ? Id : 3, c = [{
			text: n,
			properties: { fontSizePt: M(i) }
		}];
		a.push(Ud(e, 0, 0, e.widthPt, e.heightPt, {
			geometry: s,
			fill: o,
			text: {
				content: [{
					kind: "paragraph",
					paragraph: {
						properties: t === "button" ? { alignment: "center" } : {},
						runs: c
					}
				}],
				insetLeft: M(r),
				insetTop: M(1),
				insetRight: M(1),
				insetBottom: M(1),
				anchor: t === "group" ? "t" : "ctr"
			}
		}));
	}
	return a;
}
function Gd(e) {
	let t = e.grid.headerFooter;
	return !!(t && ((t.oddHeader?.length ?? 0) > 0 || (t.oddFooter?.length ?? 0) > 0));
}
function Kd(e, t) {
	return !!(e.grid.cells.some((e) => e.rawValue !== "" || e.inlineText !== void 0) || e.grid.cells.some((e) => Xs(e, t)) || (e.charts?.length ?? 0) > 0 || (e.images?.length ?? 0) > 0 || (e.shapes?.length ?? 0) > 0 || (e.slicers?.length ?? 0) > 0 || (e.comments?.length ?? 0) > 0 || (e.formControls?.length ?? 0) > 0 || (e.activeXControls?.length ?? 0) > 0);
}
function qd(e, t, n) {
	let r = t.filter((e) => e.kind === "table").length;
	if (e.length === 0 || n.length < 2 || r !== n.length) return [...e, ...t];
	let i = (e) => {
		let t = 0;
		for (; t + 1 < n.length && e >= n[t + 1];) t++;
		return t;
	}, a = n.map(() => []);
	for (let t of e) {
		let e = Zd(t);
		if (e === void 0) {
			a[0].push(t);
			continue;
		}
		let r = i(e), o = e + (Qd(t) ?? 0);
		for (let e = r; e < n.length && !(e > r && o <= n[e]); e++) a[e].push(ef(t, n[e]));
	}
	let o = [], s = 0;
	for (let e of t) o.push(e), e.kind === "table" && o.push(...a[s++]);
	return o;
}
function Jd(e, t, n) {
	if (!e.some((e) => e.kind === "table" && e.table.overlay)) return {
		grid: [...e],
		loose: [...t]
	};
	let r = /* @__PURE__ */ new Set();
	return {
		grid: e.map((e) => {
			if (e.kind !== "table" || !e.table.overlay) return e;
			let n = e.table.overlay, i = t.filter((e) => {
				let t = Zd(e), r = Qd(e) ?? 0;
				return t !== void 0 && t < n.sheetLeftPt + n.widthPt && t + r > n.sheetLeftPt;
			});
			for (let e of i) r.add(e);
			if (i.length === 0) {
				let { overlay: t, ...n } = e.table;
				return {
					kind: "table",
					table: n
				};
			}
			return {
				kind: "table",
				table: {
					...e.table,
					overlay: {
						...n,
						drawings: i
					}
				}
			};
		}),
		loose: t.filter((e) => !r.has(e) && (!n || Zd(e) === void 0))
	};
}
function Yd(e, t) {
	let n = [], r = (e, t, r, i) => {
		e !== void 0 && t !== void 0 && n.push({
			xPt: e,
			yPt: t,
			widthPt: r,
			heightPt: i
		});
	};
	for (let t of e.charts ?? []) t.screenOnly || r(t.xPt, t.yPt, t.widthPt, t.heightPt);
	for (let t of e.images ?? []) t.screenOnly || r(t.xPt, t.yPt, t.widthPt, t.heightPt);
	for (let [n, i] of [...e.shapes ?? [], ...t].entries()) n < (e.shapes ?? []).length && e.screenOnlyShapes?.has(n) || r(i.float?.posH?.offsetPt, i.float?.posV?.offsetPt, i.width, i.height);
	return n;
}
function Xd(e, t, n) {
	let r = e.find((e) => e.kind === "table")?.table, i = [];
	for (let a of e) {
		a.kind === "table" && (r = a.table);
		let e = Zd(a), o = Qd(a);
		if (a.kind === "table" || e === void 0 || o === void 0) {
			i.push(a);
			continue;
		}
		let s = r ? r.grid.reduce((e, t) => e + t, 0) : n, c = t === void 0 ? 0 : r?.properties.alignment === "center" ? (t - s) / 2 : t - s;
		i.push(ef(a, e - (c + s - e - o)));
	}
	return i;
}
function Zd(e) {
	return (e.kind === "chart" ? e.chart.float : e.kind === "image" ? e.image.float : e.kind === "shape" ? e.shape.float : void 0)?.posH?.offsetPt;
}
function Qd(e) {
	if (e.kind === "chart") return e.chart.width;
	if (e.kind === "image") return e.image.width;
	if (e.kind === "shape") return e.shape.width;
}
function $d(e, t, n) {
	let r = (e) => {
		let r = e.float;
		return r ? {
			...e,
			float: {
				...r,
				...r.posH ? { posH: {
					...r.posH,
					offsetPt: M((r.posH.offsetPt ?? 0) + t)
				} } : {},
				...r.posV ? { posV: {
					...r.posV,
					offsetPt: M((r.posV.offsetPt ?? 0) + n)
				} } : {}
			}
		} : e;
	};
	return e.kind === "chart" ? {
		...e,
		chart: r(e.chart)
	} : e.kind === "image" ? {
		...e,
		image: r(e.image)
	} : e.kind === "shape" ? {
		...e,
		shape: r(e.shape)
	} : e;
}
function ef(e, t) {
	if (t === 0) return e;
	let n = (e) => ({
		...e,
		float: {
			...e.float,
			posH: {
				...e.float.posH,
				offsetPt: M((e.float.posH.offsetPt ?? 0) - t)
			}
		}
	});
	return e.kind === "chart" ? {
		...e,
		chart: n(e.chart)
	} : e.kind === "image" ? {
		...e,
		image: n(e.image)
	} : e.kind === "shape" ? {
		...e,
		shape: n(e.shape)
	} : e;
}
var tf = {
	anchorOf: (e) => e.float?.posH?.offsetPt,
	sizeOf: (e) => e.width,
	shifted: (e, t) => ({
		...e,
		float: {
			...e.float,
			posH: {
				...e.float.posH,
				offsetPt: M((e.float.posH.offsetPt ?? 0) - t)
			}
		}
	})
}, nf = {
	anchorOf: (e) => e.float?.posV?.offsetPt,
	sizeOf: (e) => e.height,
	shifted: (e, t) => ({
		...e,
		float: {
			...e.float,
			posV: {
				...e.float.posV,
				offsetPt: M((e.float.posV.offsetPt ?? 0) - t)
			}
		}
	})
};
function rf(e, t, n, r = tf) {
	if (e.length === 0 || !(t > 0)) return [e];
	let i = Math.max(0, ...e.map((e) => (r.anchorOf(e) ?? 0) * n + r.sizeOf(e))), a = Math.ceil(i / t);
	if (a <= 1) return [e];
	let o = Array.from({ length: a }, () => []);
	for (let i of e) {
		let e = r.anchorOf(i), s = (e ?? 0) * n, c = s + r.sizeOf(i), l = Math.max(0, Math.min(a - 1, Math.floor(s / t))), u = Math.max(l, Math.min(a - 1, Math.ceil(c / t) - 1));
		for (let a = l; a <= u; a++) {
			if (!i.float || e === void 0) {
				o[a].push(i);
				continue;
			}
			let { text: s, ...c } = i;
			(a === l || c.line || c.fill.kind !== "none") && o[a].push(r.shifted(a === l ? i : c, a * t / n));
		}
	}
	return o.filter((e) => e.length > 0);
}
function af(e, t, n) {
	return e === void 0 || t === void 0 ? {} : { float: {
		wrap: "none",
		posH: {
			relativeFrom: "margin",
			offsetPt: M(e * n)
		},
		posV: {
			relativeFrom: "margin",
			offsetPt: M(t * n)
		}
	} };
}
function of(e, t) {
	let n = [];
	for (let t of e ?? []) t.box && n.push(...Wd(t.box, Vd(t.objectType), t.caption, t.checked === !0, t.fontSizePt ?? zd));
	for (let e of t ?? []) {
		if (!e.box) continue;
		let t = e.value === "1" || e.value?.toLowerCase() === "true";
		n.push(...Wd(e.box, Hd(e.type), e.caption, t, Bd));
	}
	return n;
}
function sf(e) {
	let t = e.filter((e) => e.box === void 0);
	if (t.length === 0) return [];
	let n = [{
		kind: "paragraph",
		paragraph: {
			properties: {},
			runs: [{
				text: "Form controls",
				properties: { bold: !0 }
			}]
		}
	}];
	for (let e of t) n.push({
		kind: "paragraph",
		paragraph: {
			properties: {},
			runs: [{
				text: cf(e),
				properties: {}
			}]
		}
	});
	return n;
}
function cf(e) {
	let t = e.name ?? e.objectType ?? "Control";
	switch ((e.objectType ?? "").toLowerCase()) {
		case "checkbox": return `${e.checked ? "[x]" : "[ ]"} ${t}`;
		case "radio": return `${e.checked ? "(o)" : "( )"} ${t}`;
		case "buttons": return `[ ${t} ]`;
		case "spin":
		case "scroll": return e.value === void 0 ? t : `${t} (value ${e.value})`;
		case "drop":
		case "list": return `${t} (list)`;
		default: return e.objectType ? `${t} (${e.objectType})` : t;
	}
}
function lf(e) {
	let t = e.filter((e) => e.box === void 0);
	if (t.length === 0) return [];
	let n = [{
		kind: "paragraph",
		paragraph: {
			properties: {},
			runs: [{
				text: "ActiveX controls",
				properties: { bold: !0 }
			}]
		}
	}];
	for (let e of t) n.push({
		kind: "paragraph",
		paragraph: {
			properties: {},
			runs: [{
				text: uf(e),
				properties: {}
			}]
		}
	});
	return n;
}
function uf(e) {
	let t = e.caption && e.caption.length > 0 ? e.caption : e.type, n = e.value === "1" || e.value?.toLowerCase() === "true";
	switch (e.type) {
		case "checkbox": return `${n ? "[x]" : "[ ]"} ${t}`;
		case "option": return `${n ? "(o)" : "( )"} ${t}`;
		case "button":
		case "toggle": return `[ ${t} ]`;
		case "textbox": return `[ ${e.value ?? e.caption ?? ""} ]`;
		case "combo":
		case "list": return `${t} (list)`;
		case "spin":
		case "scroll": return e.value === void 0 ? t : `${t} (value ${e.value})`;
		case "label": return e.caption ?? "Label";
		default: return t;
	}
}
function df(e, t, n) {
	let r = 0, i = 0;
	for (let [t, a] of (e.shapes ?? []).entries()) (n || !e.screenOnlyShapes?.has(t)) && (r = Math.max(r, (a.float?.posH?.offsetPt ?? 0) + a.width), i = Math.max(i, (a.float?.posV?.offsetPt ?? 0) + a.height));
	for (let t of e.charts ?? []) (!t.screenOnly || n) && (r = Math.max(r, (t.xPt ?? 0) + t.widthPt), i = Math.max(i, (t.yPt ?? 0) + t.heightPt));
	for (let t of e.images ?? []) (!t.screenOnly || n) && (r = Math.max(r, (t.xPt ?? 0) + t.widthPt), i = Math.max(i, (t.yPt ?? 0) + t.heightPt));
	for (let n of t ? e.comments ?? [] : []) n.shown && (r = Math.max(r, n.shown.xPt + n.shown.widthPt + wd), i = Math.max(i, n.shown.yPt + n.shown.heightPt + wd));
	return r > 0 || i > 0 ? {
		widthPt: r,
		heightPt: i
	} : void 0;
}
function ff(e, t, n, r) {
	let i = t.printOptions;
	if (!n || !i?.horizontalCentered && !i?.verticalCentered) return e;
	let a = Ho(t), o = a.pageSize, s = a.margins;
	if (!o || !s) return e;
	let c = i.horizontalCentered && t.rightToLeft !== !0 ? (o.width - s.left - s.right - n.widthPt * r) / 2 : 0, l = i.verticalCentered ? (o.height - s.top - s.bottom - n.heightPt * r) / 2 : 0;
	if (c <= 0 && l <= 0) return e;
	let u = e.float?.posH, d = e.float?.posV;
	return e.float ? {
		...e,
		float: {
			...e.float,
			...u && c > 0 ? { posH: {
				...u,
				offsetPt: M((u.offsetPt ?? 0) + c)
			} } : {},
			...d && l > 0 ? { posV: {
				...d,
				offsetPt: M((d.offsetPt ?? 0) + l)
			} } : {}
		}
	} : e;
}
function pf(e, t) {
	if (!(t > 0) || t >= .999) return e;
	let n = (e) => e?.offsetPt === void 0 ? void 0 : e.offsetPt * t, r = e.float?.posH, i = e.float?.posV;
	return {
		...e,
		width: M(e.width * t),
		height: M(e.height * t),
		...e.float ? { float: {
			...e.float,
			...r ? { posH: {
				...r,
				...mf(n(r))
			} } : {},
			...i ? { posV: {
				...i,
				...mf(n(i))
			} } : {}
		} } : {}
	};
}
function mf(e) {
	return e === void 0 ? {} : { offsetPt: M(e) };
}
function hf(e, t, n, r, a, o, s, c, l) {
	let d = `${hd}${o}`, f = `${gd}${o}`, p = t.grid.headerFooter;
	if (!p || !p.oddHeader && !p.oddFooter) return e;
	let m = [], h = [];
	if (p.oddHeader) {
		let e = sd(p.oddHeader, t.name, r, a, s, c, l);
		e.length > 0 && (n.set(d, u(e, i)), m.push({
			type: "default",
			relationshipId: d
		}));
	}
	if (p.oddFooter) {
		let e = sd(p.oddFooter, t.name, r, a, s, c, l);
		e.length > 0 && (n.set(f, u(e, i)), h.push({
			type: "default",
			relationshipId: f
		}));
	}
	return m.length === 0 && h.length === 0 ? e : {
		...e,
		headers: m,
		footers: h
	};
}
// src/ream/excel/table-style-presets.ts
var gf = [
	{
		color: [1, 0],
		fill: [9, .8],
		border: {
			left: ["thin", [9, .4]],
			right: ["thin", [9, .4]],
			top: ["thin", [9, .4]],
			bottom: ["thin", [9, .4]],
			vertical: ["thin", [9, .4]],
			horizontal: ["thin", [9, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0]
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["medium", [9, 0]] }
	},
	{ fill: [9, .6] },
	{
		color: [1, 0],
		fill: [8, .8],
		border: {
			left: ["thin", [8, .4]],
			right: ["thin", [8, .4]],
			top: ["thin", [8, .4]],
			bottom: ["thin", [8, .4]],
			vertical: ["thin", [8, .4]],
			horizontal: ["thin", [8, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["medium", [8, 0]] }
	},
	{ fill: [8, .6] },
	{
		color: [1, 0],
		fill: [7, .8],
		border: {
			left: ["thin", [7, .4]],
			right: ["thin", [7, .4]],
			top: ["thin", [7, .4]],
			bottom: ["thin", [7, .4]],
			vertical: ["thin", [7, .4]],
			horizontal: ["thin", [7, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["medium", [7, 0]] }
	},
	{ fill: [7, .6] },
	{
		color: [1, 0],
		fill: [6, .8],
		border: {
			left: ["thin", [6, .4]],
			right: ["thin", [6, .4]],
			top: ["thin", [6, .4]],
			bottom: ["thin", [6, .4]],
			vertical: ["thin", [6, .4]],
			horizontal: ["thin", [6, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["medium", [6, 0]] }
	},
	{ fill: [6, .6] },
	{
		color: [1, 0],
		fill: [5, .8],
		border: {
			left: ["thin", [5, .4]],
			right: ["thin", [5, .4]],
			top: ["thin", [5, .4]],
			bottom: ["thin", [5, .4]],
			vertical: ["thin", [5, .4]],
			horizontal: ["thin", [5, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["medium", [5, 0]] }
	},
	{ fill: [5, .6] },
	{
		color: [1, 0],
		fill: [4, .8],
		border: {
			left: ["thin", [4, .4]],
			right: ["thin", [4, .4]],
			top: ["thin", [4, .4]],
			bottom: ["thin", [4, .4]],
			vertical: ["thin", [4, .4]],
			horizontal: ["thin", [4, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["medium", [4, 0]] }
	},
	{ fill: [4, .6] },
	{
		color: [1, 0],
		fill: [0, -.15],
		border: {
			left: ["thin", [1, 0]],
			right: ["thin", [1, 0]],
			top: ["thin", [1, 0]],
			bottom: ["thin", [1, 0]],
			vertical: ["thin", [1, 0]],
			horizontal: ["thin", [1, 0]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["medium", [1, 0]] }
	},
	{ fill: [0, -.35] },
	{
		color: [1, 0],
		border: {
			top: ["medium", [1, 0]],
			bottom: ["medium", [1, 0]]
		}
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [9, 0],
		border: { bottom: ["medium", [1, 0]] }
	},
	{ border: { top: ["double", [1, 0]] } },
	{
		bold: !0,
		color: [0, 0],
		fill: [9, 0]
	},
	{ fill: [0, -.15] },
	{
		bold: !0,
		color: [0, 0],
		fill: [8, 0],
		border: { bottom: ["medium", [1, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [8, 0]
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [7, 0],
		border: { bottom: ["medium", [1, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [7, 0]
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [6, 0],
		border: { bottom: ["medium", [1, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [6, 0]
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [5, 0],
		border: { bottom: ["medium", [1, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [5, 0]
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [4, 0],
		border: { bottom: ["medium", [1, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [4, 0]
	},
	{
		color: [1, 0],
		border: {
			left: ["thin", [1, 0]],
			right: ["thin", [1, 0]],
			top: ["medium", [1, 0]],
			bottom: ["medium", [1, 0]],
			vertical: ["thin", [1, 0]],
			horizontal: ["thin", [1, 0]]
		}
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [1, 0],
		border: { bottom: ["medium", [1, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [1, 0]
	},
	{
		color: [1, 0],
		fill: [9, .8],
		border: {
			vertical: ["thin", [0, 0]],
			horizontal: ["thin", [0, 0]]
		}
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [9, 0],
		border: { bottom: ["thick", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [9, 0],
		border: { top: ["thick", [0, 0]] }
	},
	{
		color: [1, 0],
		fill: [8, .8],
		border: {
			vertical: ["thin", [0, 0]],
			horizontal: ["thin", [0, 0]]
		}
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [8, 0],
		border: { bottom: ["thick", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [8, 0],
		border: { top: ["thick", [0, 0]] }
	},
	{
		color: [1, 0],
		fill: [7, .8],
		border: {
			vertical: ["thin", [0, 0]],
			horizontal: ["thin", [0, 0]]
		}
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [7, 0],
		border: { bottom: ["thick", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [7, 0],
		border: { top: ["thick", [0, 0]] }
	},
	{
		color: [1, 0],
		fill: [6, .8],
		border: {
			vertical: ["thin", [0, 0]],
			horizontal: ["thin", [0, 0]]
		}
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [6, 0],
		border: { bottom: ["thick", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [6, 0],
		border: { top: ["thick", [0, 0]] }
	},
	{
		color: [1, 0],
		fill: [5, .8],
		border: {
			vertical: ["thin", [0, 0]],
			horizontal: ["thin", [0, 0]]
		}
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [5, 0],
		border: { bottom: ["thick", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [5, 0],
		border: { top: ["thick", [0, 0]] }
	},
	{
		color: [1, 0],
		fill: [4, .8],
		border: {
			vertical: ["thin", [0, 0]],
			horizontal: ["thin", [0, 0]]
		}
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [4, 0],
		border: { bottom: ["thick", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [4, 0],
		border: { top: ["thick", [0, 0]] }
	},
	{
		color: [1, 0],
		fill: [0, -.15],
		border: {
			vertical: ["thin", [0, 0]],
			horizontal: ["thin", [0, 0]]
		}
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [1, 0],
		border: { bottom: ["thick", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [1, 0],
		border: { top: ["thick", [0, 0]] }
	},
	{
		color: [1, 0],
		border: {
			left: ["thin", [9, .4]],
			right: ["thin", [9, .4]],
			top: ["thin", [9, .4]],
			bottom: ["thin", [9, .4]],
			horizontal: ["thin", [9, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["double", [9, 0]] }
	},
	{ fill: [9, .8] },
	{
		color: [1, 0],
		border: {
			left: ["thin", [8, .4]],
			right: ["thin", [8, .4]],
			top: ["thin", [8, .4]],
			bottom: ["thin", [8, .4]],
			horizontal: ["thin", [8, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["double", [8, 0]] }
	},
	{ fill: [8, .8] },
	{
		color: [1, 0],
		border: {
			left: ["thin", [7, .4]],
			right: ["thin", [7, .4]],
			top: ["thin", [7, .4]],
			bottom: ["thin", [7, .4]],
			horizontal: ["thin", [7, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["double", [7, 0]] }
	},
	{ fill: [7, .8] },
	{
		color: [1, 0],
		border: {
			left: ["thin", [6, .4]],
			right: ["thin", [6, .4]],
			top: ["thin", [6, .4]],
			bottom: ["thin", [6, .4]],
			horizontal: ["thin", [6, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["double", [6, 0]] }
	},
	{ fill: [6, .8] },
	{
		color: [1, 0],
		border: {
			left: ["thin", [5, .4]],
			right: ["thin", [5, .4]],
			top: ["thin", [5, .4]],
			bottom: ["thin", [5, .4]],
			horizontal: ["thin", [5, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["double", [5, 0]] }
	},
	{ fill: [5, .8] },
	{
		color: [1, 0],
		border: {
			left: ["thin", [4, .4]],
			right: ["thin", [4, .4]],
			top: ["thin", [4, .4]],
			bottom: ["thin", [4, .4]],
			horizontal: ["thin", [4, .4]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["double", [4, 0]] }
	},
	{ fill: [4, .8] },
	{
		color: [1, 0],
		border: {
			left: ["thin", [1, 0]],
			right: ["thin", [1, 0]],
			top: ["thin", [1, 0]],
			bottom: ["thin", [1, 0]],
			horizontal: ["thin", [1, 0]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["double", [1, 0]] }
	},
	{
		color: [1, 0],
		border: {
			left: ["thin", [9, 0]],
			right: ["thin", [9, 0]],
			top: ["thin", [9, 0]],
			bottom: ["thin", [9, 0]],
			vertical: ["thin", [9, 0]],
			horizontal: ["thin", [9, 0]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { bottom: ["medium", [9, 0]] }
	},
	{
		color: [1, 0],
		border: {
			left: ["thin", [8, 0]],
			right: ["thin", [8, 0]],
			top: ["thin", [8, 0]],
			bottom: ["thin", [8, 0]],
			vertical: ["thin", [8, 0]],
			horizontal: ["thin", [8, 0]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { bottom: ["medium", [8, 0]] }
	},
	{
		color: [1, 0],
		border: {
			left: ["thin", [7, 0]],
			right: ["thin", [7, 0]],
			top: ["thin", [7, 0]],
			bottom: ["thin", [7, 0]],
			vertical: ["thin", [7, 0]],
			horizontal: ["thin", [7, 0]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { bottom: ["medium", [7, 0]] }
	},
	{
		color: [1, 0],
		border: {
			left: ["thin", [6, 0]],
			right: ["thin", [6, 0]],
			top: ["thin", [6, 0]],
			bottom: ["thin", [6, 0]],
			vertical: ["thin", [6, 0]],
			horizontal: ["thin", [6, 0]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { bottom: ["medium", [6, 0]] }
	},
	{
		color: [1, 0],
		border: {
			left: ["thin", [5, 0]],
			right: ["thin", [5, 0]],
			top: ["thin", [5, 0]],
			bottom: ["thin", [5, 0]],
			vertical: ["thin", [5, 0]],
			horizontal: ["thin", [5, 0]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { bottom: ["medium", [5, 0]] }
	},
	{
		color: [1, 0],
		border: {
			left: ["thin", [4, 0]],
			right: ["thin", [4, 0]],
			top: ["thin", [4, 0]],
			bottom: ["thin", [4, 0]],
			vertical: ["thin", [4, 0]],
			horizontal: ["thin", [4, 0]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { bottom: ["medium", [4, 0]] }
	},
	{
		color: [1, 0],
		border: {
			left: ["thin", [1, 0]],
			right: ["thin", [1, 0]],
			top: ["thin", [1, 0]],
			bottom: ["thin", [1, 0]],
			vertical: ["thin", [1, 0]],
			horizontal: ["thin", [1, 0]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { bottom: ["medium", [1, 0]] }
	},
	{
		color: [1, 0],
		border: {
			left: ["thin", [9, 0]],
			right: ["thin", [9, 0]],
			top: ["thin", [9, 0]],
			bottom: ["thin", [9, 0]]
		}
	},
	{ border: { top: ["thin", [9, 0]] } },
	{ border: { left: ["thin", [9, 0]] } },
	{
		color: [1, 0],
		border: {
			left: ["thin", [8, 0]],
			right: ["thin", [8, 0]],
			top: ["thin", [8, 0]],
			bottom: ["thin", [8, 0]]
		}
	},
	{ border: { top: ["thin", [8, 0]] } },
	{ border: { left: ["thin", [8, 0]] } },
	{
		color: [1, 0],
		border: {
			left: ["thin", [7, 0]],
			right: ["thin", [7, 0]],
			top: ["thin", [7, 0]],
			bottom: ["thin", [7, 0]]
		}
	},
	{ border: { top: ["thin", [7, 0]] } },
	{ border: { left: ["thin", [7, 0]] } },
	{
		color: [1, 0],
		border: {
			left: ["thin", [6, 0]],
			right: ["thin", [6, 0]],
			top: ["thin", [6, 0]],
			bottom: ["thin", [6, 0]]
		}
	},
	{ border: { top: ["thin", [6, 0]] } },
	{ border: { left: ["thin", [6, 0]] } },
	{
		color: [1, 0],
		border: {
			left: ["thin", [5, 0]],
			right: ["thin", [5, 0]],
			top: ["thin", [5, 0]],
			bottom: ["thin", [5, 0]]
		}
	},
	{ border: { top: ["thin", [5, 0]] } },
	{ border: { left: ["thin", [5, 0]] } },
	{
		color: [1, 0],
		border: {
			left: ["thin", [4, 0]],
			right: ["thin", [4, 0]],
			top: ["thin", [4, 0]],
			bottom: ["thin", [4, 0]]
		}
	},
	{ border: { top: ["thin", [4, 0]] } },
	{ border: { left: ["thin", [4, 0]] } },
	{
		color: [1, 0],
		border: {
			left: ["thin", [1, 0]],
			right: ["thin", [1, 0]],
			top: ["thin", [1, 0]],
			bottom: ["thin", [1, 0]]
		}
	},
	{ border: { top: ["thin", [1, 0]] } },
	{ border: { left: ["thin", [1, 0]] } },
	{
		color: [9, -.25],
		border: {
			top: ["thin", [9, 0]],
			bottom: ["thin", [9, 0]]
		}
	},
	{
		bold: !0,
		color: [9, -.25],
		border: { bottom: ["thin", [9, 0]] }
	},
	{
		bold: !0,
		color: [9, -.25],
		border: { top: ["thin", [9, 0]] }
	},
	{
		bold: !0,
		color: [9, -.25]
	},
	{
		color: [8, -.25],
		border: {
			top: ["thin", [8, 0]],
			bottom: ["thin", [8, 0]]
		}
	},
	{
		bold: !0,
		color: [8, -.25],
		border: { bottom: ["thin", [8, 0]] }
	},
	{
		bold: !0,
		color: [8, -.25],
		border: { top: ["thin", [8, 0]] }
	},
	{
		bold: !0,
		color: [8, -.25]
	},
	{
		color: [7, -.25],
		border: {
			top: ["thin", [7, 0]],
			bottom: ["thin", [7, 0]]
		}
	},
	{
		bold: !0,
		color: [7, -.25],
		border: { bottom: ["thin", [7, 0]] }
	},
	{
		bold: !0,
		color: [7, -.25],
		border: { top: ["thin", [7, 0]] }
	},
	{
		bold: !0,
		color: [7, -.25]
	},
	{
		color: [6, -.25],
		border: {
			top: ["thin", [6, 0]],
			bottom: ["thin", [6, 0]]
		}
	},
	{
		bold: !0,
		color: [6, -.25],
		border: { bottom: ["thin", [6, 0]] }
	},
	{
		bold: !0,
		color: [6, -.25],
		border: { top: ["thin", [6, 0]] }
	},
	{
		bold: !0,
		color: [6, -.25]
	},
	{
		color: [5, -.25],
		border: {
			top: ["thin", [5, 0]],
			bottom: ["thin", [5, 0]]
		}
	},
	{
		bold: !0,
		color: [5, -.25],
		border: { bottom: ["thin", [5, 0]] }
	},
	{
		bold: !0,
		color: [5, -.25],
		border: { top: ["thin", [5, 0]] }
	},
	{
		bold: !0,
		color: [5, -.25]
	},
	{
		color: [4, -.25],
		border: {
			top: ["thin", [4, 0]],
			bottom: ["thin", [4, 0]]
		}
	},
	{
		bold: !0,
		color: [4, -.25],
		border: { bottom: ["thin", [4, 0]] }
	},
	{
		bold: !0,
		color: [4, -.25],
		border: { top: ["thin", [4, 0]] }
	},
	{
		bold: !0,
		color: [4, -.25]
	},
	{
		color: [1, 0],
		border: {
			top: ["thin", [1, 0]],
			bottom: ["thin", [1, 0]]
		}
	},
	{
		bold: !0,
		color: [1, 0],
		border: { bottom: ["thin", [1, 0]] }
	},
	{
		bold: !0,
		color: [1, 0],
		border: { top: ["thin", [1, 0]] }
	},
	{
		color: [0, 0],
		fill: [9, 0]
	},
	{
		color: [0, 0],
		fill: [7, 0]
	},
	{
		color: [0, 0],
		fill: [5, 0]
	},
	{
		color: [0, 0],
		fill: [1, 0]
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [1, 0],
		border: { bottom: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [9, -.5],
		border: { top: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [9, -.25],
		border: { right: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [9, -.25],
		border: { left: ["medium", [0, 0]] }
	},
	{ fill: [9, -.25] },
	{
		color: [0, 0],
		fill: [8, 0]
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [8, -.5],
		border: { top: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [8, -.25],
		border: { right: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [8, -.25],
		border: { left: ["medium", [0, 0]] }
	},
	{ fill: [8, -.25] },
	{
		bold: !0,
		color: [0, 0],
		fill: [7, -.5],
		border: { top: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [7, -.25],
		border: { right: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [7, -.25],
		border: { left: ["medium", [0, 0]] }
	},
	{ fill: [7, -.25] },
	{
		color: [0, 0],
		fill: [6, 0]
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [6, -.5],
		border: { top: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [6, -.25],
		border: { right: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [6, -.25],
		border: { left: ["medium", [0, 0]] }
	},
	{ fill: [6, -.25] },
	{
		bold: !0,
		color: [0, 0],
		fill: [5, -.5],
		border: { top: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [5, -.25],
		border: { right: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [5, -.25],
		border: { left: ["medium", [0, 0]] }
	},
	{ fill: [5, -.25] },
	{
		color: [0, 0],
		fill: [4, 0]
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [4, -.5],
		border: { top: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [4, -.25],
		border: { right: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [4, -.25],
		border: { left: ["medium", [0, 0]] }
	},
	{ fill: [4, -.25] },
	{
		color: [0, 0],
		fill: [1, .45]
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [1, .15],
		border: { top: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [1, .25],
		border: { right: ["medium", [0, 0]] }
	},
	{
		bold: !0,
		color: [0, 0],
		fill: [1, .25],
		border: { left: ["medium", [0, 0]] }
	},
	{ fill: [1, .25] }
], _f = {
	TableStyleLight1: {
		wholeTable: 140,
		firstColumnStripe: 26,
		firstRowStripe: 26,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 141,
		totalRow: 142
	},
	TableStyleLight2: {
		wholeTable: 136,
		firstColumnStripe: 78,
		firstRowStripe: 78,
		lastColumn: 139,
		firstColumn: 139,
		headerRow: 137,
		totalRow: 138
	},
	TableStyleLight3: {
		wholeTable: 132,
		firstColumnStripe: 75,
		firstRowStripe: 75,
		lastColumn: 135,
		firstColumn: 135,
		headerRow: 133,
		totalRow: 134
	},
	TableStyleLight4: {
		wholeTable: 128,
		firstColumnStripe: 72,
		firstRowStripe: 72,
		lastColumn: 131,
		firstColumn: 131,
		headerRow: 129,
		totalRow: 130
	},
	TableStyleLight5: {
		wholeTable: 124,
		firstColumnStripe: 69,
		firstRowStripe: 69,
		lastColumn: 127,
		firstColumn: 127,
		headerRow: 125,
		totalRow: 126
	},
	TableStyleLight6: {
		wholeTable: 120,
		firstColumnStripe: 66,
		firstRowStripe: 66,
		lastColumn: 123,
		firstColumn: 123,
		headerRow: 121,
		totalRow: 122
	},
	TableStyleLight7: {
		wholeTable: 116,
		firstColumnStripe: 63,
		firstRowStripe: 63,
		lastColumn: 119,
		firstColumn: 119,
		headerRow: 117,
		totalRow: 118
	},
	TableStyleLight8: {
		wholeTable: 113,
		firstColumnStripe: 115,
		secondColumnStripe: 115,
		firstRowStripe: 114,
		secondRowStripe: 114,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 39,
		totalRow: 80
	},
	TableStyleLight9: {
		wholeTable: 110,
		firstColumnStripe: 112,
		secondColumnStripe: 112,
		firstRowStripe: 111,
		secondRowStripe: 111,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 36,
		totalRow: 77
	},
	TableStyleLight10: {
		wholeTable: 107,
		firstColumnStripe: 109,
		secondColumnStripe: 109,
		firstRowStripe: 108,
		secondRowStripe: 108,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 34,
		totalRow: 74
	},
	TableStyleLight11: {
		wholeTable: 104,
		firstColumnStripe: 106,
		secondColumnStripe: 106,
		firstRowStripe: 105,
		secondRowStripe: 105,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 32,
		totalRow: 71
	},
	TableStyleLight12: {
		wholeTable: 101,
		firstColumnStripe: 103,
		secondColumnStripe: 103,
		firstRowStripe: 102,
		secondRowStripe: 102,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 30,
		totalRow: 68
	},
	TableStyleLight13: {
		wholeTable: 98,
		firstColumnStripe: 100,
		secondColumnStripe: 100,
		firstRowStripe: 99,
		secondRowStripe: 99,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 28,
		totalRow: 65
	},
	TableStyleLight14: {
		wholeTable: 95,
		firstColumnStripe: 97,
		secondColumnStripe: 97,
		firstRowStripe: 96,
		secondRowStripe: 96,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 25,
		totalRow: 62
	},
	TableStyleLight15: {
		wholeTable: 93,
		firstColumnStripe: 26,
		firstRowStripe: 26,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 94,
		totalRow: 80
	},
	TableStyleLight16: {
		wholeTable: 91,
		firstColumnStripe: 78,
		firstRowStripe: 78,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 92,
		totalRow: 77
	},
	TableStyleLight17: {
		wholeTable: 89,
		firstColumnStripe: 75,
		firstRowStripe: 75,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 90,
		totalRow: 74
	},
	TableStyleLight18: {
		wholeTable: 87,
		firstColumnStripe: 72,
		firstRowStripe: 72,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 88,
		totalRow: 71
	},
	TableStyleLight19: {
		wholeTable: 85,
		firstColumnStripe: 69,
		firstRowStripe: 69,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 86,
		totalRow: 68
	},
	TableStyleLight20: {
		wholeTable: 83,
		firstColumnStripe: 66,
		firstRowStripe: 66,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 84,
		totalRow: 65
	},
	TableStyleLight21: {
		wholeTable: 81,
		firstColumnStripe: 63,
		firstRowStripe: 63,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 82,
		totalRow: 62
	},
	TableStyleMedium1: {
		wholeTable: 79,
		firstColumnStripe: 26,
		firstRowStripe: 26,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 39,
		totalRow: 80
	},
	TableStyleMedium2: {
		wholeTable: 76,
		firstColumnStripe: 78,
		firstRowStripe: 78,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 36,
		totalRow: 77
	},
	TableStyleMedium3: {
		wholeTable: 73,
		firstColumnStripe: 75,
		firstRowStripe: 75,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 34,
		totalRow: 74
	},
	TableStyleMedium4: {
		wholeTable: 70,
		firstColumnStripe: 72,
		firstRowStripe: 72,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 32,
		totalRow: 71
	},
	TableStyleMedium5: {
		wholeTable: 67,
		firstColumnStripe: 69,
		firstRowStripe: 69,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 30,
		totalRow: 68
	},
	TableStyleMedium6: {
		wholeTable: 64,
		firstColumnStripe: 66,
		firstRowStripe: 66,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 28,
		totalRow: 65
	},
	TableStyleMedium7: {
		wholeTable: 61,
		firstColumnStripe: 63,
		firstRowStripe: 63,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 25,
		totalRow: 62
	},
	TableStyleMedium8: {
		wholeTable: 58,
		firstColumnStripe: 21,
		firstRowStripe: 21,
		lastColumn: 39,
		firstColumn: 39,
		headerRow: 59,
		totalRow: 60
	},
	TableStyleMedium9: {
		wholeTable: 55,
		firstColumnStripe: 18,
		firstRowStripe: 18,
		lastColumn: 36,
		firstColumn: 36,
		headerRow: 56,
		totalRow: 57
	},
	TableStyleMedium10: {
		wholeTable: 52,
		firstColumnStripe: 15,
		firstRowStripe: 15,
		lastColumn: 34,
		firstColumn: 34,
		headerRow: 53,
		totalRow: 54
	},
	TableStyleMedium11: {
		wholeTable: 49,
		firstColumnStripe: 12,
		firstRowStripe: 12,
		lastColumn: 32,
		firstColumn: 32,
		headerRow: 50,
		totalRow: 51
	},
	TableStyleMedium12: {
		wholeTable: 46,
		firstColumnStripe: 9,
		firstRowStripe: 9,
		lastColumn: 30,
		firstColumn: 30,
		headerRow: 47,
		totalRow: 48
	},
	TableStyleMedium13: {
		wholeTable: 43,
		firstColumnStripe: 6,
		firstRowStripe: 6,
		lastColumn: 28,
		firstColumn: 28,
		headerRow: 44,
		totalRow: 45
	},
	TableStyleMedium14: {
		wholeTable: 40,
		firstColumnStripe: 3,
		firstRowStripe: 3,
		lastColumn: 25,
		firstColumn: 25,
		headerRow: 41,
		totalRow: 42
	},
	TableStyleMedium15: {
		wholeTable: 37,
		firstColumnStripe: 26,
		firstRowStripe: 26,
		lastColumn: 39,
		firstColumn: 39,
		headerRow: 38,
		totalRow: 24
	},
	TableStyleMedium16: {
		wholeTable: 22,
		firstColumnStripe: 26,
		firstRowStripe: 26,
		lastColumn: 36,
		firstColumn: 36,
		headerRow: 35,
		totalRow: 24
	},
	TableStyleMedium17: {
		wholeTable: 22,
		firstColumnStripe: 26,
		firstRowStripe: 26,
		lastColumn: 34,
		firstColumn: 34,
		headerRow: 33,
		totalRow: 24
	},
	TableStyleMedium18: {
		wholeTable: 22,
		firstColumnStripe: 26,
		firstRowStripe: 26,
		lastColumn: 32,
		firstColumn: 32,
		headerRow: 31,
		totalRow: 24
	},
	TableStyleMedium19: {
		wholeTable: 22,
		firstColumnStripe: 26,
		firstRowStripe: 26,
		lastColumn: 30,
		firstColumn: 30,
		headerRow: 29,
		totalRow: 24
	},
	TableStyleMedium20: {
		wholeTable: 22,
		firstColumnStripe: 26,
		firstRowStripe: 26,
		lastColumn: 28,
		firstColumn: 28,
		headerRow: 27,
		totalRow: 24
	},
	TableStyleMedium21: {
		wholeTable: 22,
		firstColumnStripe: 26,
		firstRowStripe: 26,
		lastColumn: 25,
		firstColumn: 25,
		headerRow: 23,
		totalRow: 24
	},
	TableStyleMedium22: {
		wholeTable: 19,
		firstColumnStripe: 21,
		firstRowStripe: 21,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 1,
		totalRow: 20
	},
	TableStyleMedium23: {
		wholeTable: 16,
		firstColumnStripe: 18,
		firstRowStripe: 18,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 1,
		totalRow: 17
	},
	TableStyleMedium24: {
		wholeTable: 13,
		firstColumnStripe: 15,
		firstRowStripe: 15,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 1,
		totalRow: 14
	},
	TableStyleMedium25: {
		wholeTable: 10,
		firstColumnStripe: 12,
		firstRowStripe: 12,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 1,
		totalRow: 11
	},
	TableStyleMedium26: {
		wholeTable: 7,
		firstColumnStripe: 9,
		firstRowStripe: 9,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 1,
		totalRow: 8
	},
	TableStyleMedium27: {
		wholeTable: 4,
		firstColumnStripe: 6,
		firstRowStripe: 6,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 1,
		totalRow: 5
	},
	TableStyleMedium28: {
		wholeTable: 0,
		firstColumnStripe: 3,
		firstRowStripe: 3,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 1,
		totalRow: 2
	},
	TableStyleDark1: {
		wholeTable: 175,
		firstColumnStripe: 179,
		firstRowStripe: 179,
		lastColumn: 178,
		firstColumn: 177,
		headerRow: 147,
		totalRow: 176
	},
	TableStyleDark2: {
		wholeTable: 170,
		firstColumnStripe: 174,
		firstRowStripe: 174,
		lastColumn: 173,
		firstColumn: 172,
		headerRow: 147,
		totalRow: 171
	},
	TableStyleDark3: {
		wholeTable: 145,
		firstColumnStripe: 169,
		firstRowStripe: 169,
		lastColumn: 168,
		firstColumn: 167,
		headerRow: 147,
		totalRow: 166
	},
	TableStyleDark4: {
		wholeTable: 161,
		firstColumnStripe: 165,
		firstRowStripe: 165,
		lastColumn: 164,
		firstColumn: 163,
		headerRow: 147,
		totalRow: 162
	},
	TableStyleDark5: {
		wholeTable: 144,
		firstColumnStripe: 160,
		firstRowStripe: 160,
		lastColumn: 159,
		firstColumn: 158,
		headerRow: 147,
		totalRow: 157
	},
	TableStyleDark6: {
		wholeTable: 152,
		firstColumnStripe: 156,
		firstRowStripe: 156,
		lastColumn: 155,
		firstColumn: 154,
		headerRow: 147,
		totalRow: 153
	},
	TableStyleDark7: {
		wholeTable: 143,
		firstColumnStripe: 151,
		firstRowStripe: 151,
		lastColumn: 150,
		firstColumn: 149,
		headerRow: 147,
		totalRow: 148
	},
	TableStyleDark8: {
		wholeTable: 26,
		firstColumnStripe: 21,
		firstRowStripe: 21,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 146,
		totalRow: 80
	},
	TableStyleDark9: {
		wholeTable: 78,
		firstColumnStripe: 18,
		firstRowStripe: 18,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 145,
		totalRow: 80
	},
	TableStyleDark10: {
		wholeTable: 72,
		firstColumnStripe: 12,
		firstRowStripe: 12,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 144,
		totalRow: 80
	},
	TableStyleDark11: {
		wholeTable: 66,
		firstColumnStripe: 6,
		firstRowStripe: 6,
		lastColumn: 1,
		firstColumn: 1,
		headerRow: 143,
		totalRow: 80
	}
};
function vf(e) {
	let t = _f[e];
	if (!t) return;
	let n = {};
	for (let [e, r] of Object.entries(t)) n[e] = gf[r];
	return n;
}
// src/ream/excel/table-style.ts
function yf(e, t, n) {
	let r = t.tableStyles?.get(e);
	if (r) {
		let e = {};
		for (let n of r.elements) {
			let r = t.dxfs?.[n.dxfId];
			r && (e[n.type] = {
				dxf: r,
				...n.size === void 0 ? {} : { size: n.size }
			});
		}
		return e;
	}
	let i = vf(e);
	if (!i) return;
	let a = {};
	for (let [e, t] of Object.entries(i)) a[e] = { dxf: bf(t, n) };
	return a;
}
function bf(e, t) {
	let n = (e) => xt({
		"@_theme": String(e[0]),
		"@_tint": String(e[1])
	}, t), r = e.color ? n(e.color) : void 0, i = e.fill ? n(e.fill) : void 0, a = (e) => {
		if (!e) return;
		let t = n(e[1]);
		return {
			style: e[0],
			...t === void 0 ? {} : { colorHex: t }
		};
	}, o = {};
	for (let t of [
		"left",
		"right",
		"top",
		"bottom",
		"vertical",
		"horizontal"
	]) {
		let n = a(e.border?.[t]);
		n && (o[t] = n);
	}
	return {
		...e.bold || r !== void 0 ? { font: {
			...e.bold ? { bold: !0 } : {},
			...r === void 0 ? {} : { colorHex: r }
		} } : {},
		...i === void 0 ? {} : { fill: {
			patternType: "solid",
			fgColorHex: i,
			bgColorHex: i
		} },
		...Object.keys(o).length > 0 ? { border: o } : {}
	};
}
// src/ream/excel/xlsx-reader.ts
var xf = "xl/workbook.xml", Sf = "xl/sharedStrings.xml", Cf = "xl/styles.xml", wf = "docProps/core.xml", Tf = "xl/metadata.xml", Ef = "xl/richData/rdrichvaluestructure.xml", Df = "xl/richData/rdrichvalue.xml", Of = "/slicer", kf = "/slicerCache", Af = "/threadedComment", jf = "/person", Mf = 256, Nf = /^xl\/activeX\//i;
function Pf(e, t = {}) {
	let n = [];
	return {
		doc: xd(Ff(e), {
			...t,
			losses: n
		}),
		losses: n
	};
}
function Ff(t) {
	let n = re.open(t), i = n.getPart(xf);
	if (!i) throw Error("Not a valid xlsx: missing xl/workbook.xml");
	let { sheets: s, date1904: l, definedNames: u, calcProperties: d, workbookProtection: f, activeTab: p } = Be(i);
	if (s.length === 0) throw Error("xlsx has no sheets");
	let h = n.getPart(Sf), { texts: _, runs: v } = h ? Ae(h) : {
		texts: [],
		runs: []
	}, y = n.getPartRelationships(xf), b = ep(n, y), x = uu(n.getPart(Tf), n.getPart(Ef), n.getPart(Df)), S = n.getPart(Cf), C = S ? et(S, b) : $e, w = No(C), T = /* @__PURE__ */ new Map();
	for (let e of y) {
		if (!e.type.endsWith(jf)) continue;
		let t = n.resolveRelatedPart(xf, e);
		if (t) for (let [e, n] of hl(t.data)) T.set(e, n);
	}
	let E = /* @__PURE__ */ new Map(), ee = /* @__PURE__ */ new Map(), te = new g(), ne = ep(n, y), D = se(ne), ie = np(n, y), ae = ip(n, y), oe = rp(n, y), O = tp(n, y), k = C.fonts[0], ce = O ? {
		themeFonts: O,
		...O.minor.latin ? { family: O.minor.latin } : {}
	} : { family: k?.name?.trim().toLowerCase() === "calibri" && k.scheme === void 0 ? "Calibri" : "Aptos Narrow" }, A = [], le = /* @__PURE__ */ new Set(), j = 0, ue = 0, de = /* @__PURE__ */ new Map(), fe = [];
	for (let e = 0; e < s.length; e++) {
		let t = s[e], i = y.find((e) => e.id === t.relationshipId);
		if (!i) continue;
		let l = n.resolveRelatedPart(xf, i);
		if (!l) continue;
		let u = At(l.data, b);
		u = Wf(u, n, l.path, n.getPartRelationships(l.path)), u.chartSheet && u.pageSetup?.orientation === void 0 && (u = {
			...u,
			pageSetup: {
				...u.pageSetup,
				orientation: "landscape"
			}
		}), u = Uf(u, x);
		let d = [], f = [], p, h = /* @__PURE__ */ new Set();
		if (u.drawingRelId) {
			let e = n.getPartRelationships(l.path).find((e) => e.id === u.drawingRelId), t = e ? n.resolveRelatedPart(l.path, e) : void 0;
			if (t) {
				let { charts: e, pictures: i } = Ec(t.data, t.path, n, u, w);
				for (let t of e) {
					if (!E.has(t.chartPartPath)) {
						let e = n.getPart(t.chartPartPath), r = e ? m(e, D, void 0, ce) : null;
						if (!r) continue;
						e && ee.set(t.chartPartPath, new TextDecoder().decode(e)), E.set(t.chartPartPath, c(r, n, t.chartPartPath, D));
					}
					d.push({
						chartPartPath: t.chartPartPath,
						widthPt: t.widthPt,
						heightPt: t.heightPt,
						xPt: t.xPt,
						yPt: t.yPt,
						...t.screenOnly ? { screenOnly: !0 } : {},
						...t.anchor ? { anchor: t.anchor } : {}
					});
				}
				for (let e of i) {
					let t = n.getPart(e.imagePartPath);
					t && (o(t) === null && ue++, f.push({
						resourceId: te.put(t),
						widthPt: e.widthPt,
						heightPt: e.heightPt,
						xPt: e.xPt,
						yPt: e.yPt,
						...e.screenOnly ? { screenOnly: !0 } : {},
						...e.anchor ? { anchor: e.anchor } : {},
						...e.name ? { name: e.name } : {},
						...e.altText ? { altText: e.altText } : {}
					}));
				}
				if (r(t.data, ":sp>") || r(t.data, ":sp ")) {
					let e = zu(t.data, u, D, ie, ae, oe, h, w);
					e.length > 0 && (p = e);
				}
				let a = Bu(t.data, u, w);
				if (a.length > 0) {
					let e = n.getPartRelationships(t.path).filter((e) => e.type.endsWith("/diagramDrawing")), r = [];
					a.forEach((i, a) => {
						let o = e[a], s = o ? n.resolveRelatedPart(t.path, o) : void 0;
						s && r.push(...Vu(s.data, i, D, ie, ae, oe));
					}), r.length > 0 && (p = [...p ?? [], ...r]);
				}
			}
		}
		let g;
		if (u.tablePartRelIds && u.tablePartRelIds.length > 0) {
			let e = n.getPartRelationships(l.path), t = [];
			for (let r of u.tablePartRelIds) {
				let i = e.find((e) => e.id === r), a = i ? n.resolveRelatedPart(l.path, i) : void 0, o = a ? Hc(a.data) : void 0;
				o && (t.push(op(ap(o.table, ne), C, b)), o.id !== void 0 && de.set(o.id, {
					cells: u.cells,
					ref: o.table.ref,
					headerRows: o.table.headerRowCount,
					filters: o.filters
				}));
			}
			t.length > 0 && (g = t);
		}
		{
			let e = n.getPartRelationships(l.path), t = [];
			for (let r of e) {
				if (!r.type.endsWith(Of)) continue;
				let e = n.resolveRelatedPart(l.path, r);
				e && t.push(...ol(e.data));
			}
			t.length > 0 && fe.push({
				outIdx: A.length,
				defs: t
			});
		}
		let _;
		{
			let e = [];
			for (let t of n.getPartRelationships(l.path)) {
				if (!a(t.type, "pivotTable")) continue;
				let r = n.resolveRelatedPart(l.path, t), i = r ? Zc(r.data) : void 0;
				i && e.push(sp(i, ne));
			}
			e.length > 0 && (_ = e);
		}
		let v;
		if (u.hyperlinks && u.hyperlinks.length > 0) {
			let e = n.getPartRelationships(l.path), t = [];
			for (let n of u.hyperlinks) {
				if (n.relId === void 0) continue;
				let r = e.find((e) => e.id === n.relId);
				if (!r || r.targetMode !== "External" || !r.target) continue;
				let i = Ce(n.ref);
				i && t.push({
					ref: {
						startColumn: i.startColumn,
						startRow: i.startRow,
						endColumn: i.endColumn,
						endRow: i.endRow
					},
					url: r.target
				});
			}
			t.length > 0 && (v = t), u = {
				...u,
				hyperlinks: u.hyperlinks.map((t) => {
					if (t.relId === void 0) return t;
					let n = e.find((e) => e.id === t.relId);
					return n && n.targetMode === "External" && n.target ? {
						...t,
						target: n.target
					} : t;
				})
			};
		}
		let S;
		{
			let e = n.getPartRelationships(l.path), t = [];
			for (let r of e) {
				if (!a(r.type, "comments")) continue;
				let e = n.resolveRelatedPart(l.path, r);
				e && (t.push(...ml(e.data)), le.add(e.path));
			}
			for (let r of e) {
				if (!r.type.endsWith(Af)) continue;
				let e = n.resolveRelatedPart(l.path, r);
				e && t.push(...gl(e.data, T));
			}
			t.length > 0 && (S = t);
		}
		let re = n.getPartRelationships(l.path), O = [], se = (e) => {
			let t = gu(e.data), r = Cu(e.data), i = r ? n.getPartRelationships(e.path).find((e) => e.id === r) : void 0, a = i ? n.resolveRelatedPart(e.path, i) : void 0;
			return {
				type: "control",
				...a ? Iu(a.data) : {},
				...t
			};
		}, k = Gf(n, l.path, re, u, w);
		if (S && k.notes.length > 0) {
			S = $f(S, k.notes, u, w);
			let e = re.find((e) => e.id === u.legacyDrawingRelId), t = e ? n.resolveRelatedPart(l.path, e) : void 0;
			t && le.add(t.path);
		}
		let M;
		if (u.formControls && u.formControls.length > 0) {
			let e = [];
			for (let t of u.formControls) {
				if (t.print === !1 || t.shapeId !== void 0 && k.nonPrinting.has(t.shapeId)) continue;
				let r = re.find((e) => e.id === t.relId), i = r ? n.resolveRelatedPart(l.path, r) : void 0, a = t.shapeId === void 0 ? void 0 : k.anchoredBoxes.get(t.shapeId) ?? k.boxes.get(t.shapeId);
				if (i && Nf.test(i.path)) {
					O.push({
						...se(i),
						type: Su(i.data),
						...t.name ? { name: t.name } : {},
						...a ? { box: a } : {}
					});
					continue;
				}
				let o = i ? El(i.data) : {};
				e.push({
					...t.name ? { name: t.name } : {},
					...o,
					...a ? { box: a } : {}
				});
			}
			e.length > 0 && (M = e);
		}
		if (k.controls.length > 0 && (M = [...M ?? [], ...k.controls]), u.oleObjects && u.oleObjects.length > 0) for (let e of u.oleObjects) {
			if (!/^Forms\./i.test(e.progId ?? "")) {
				j++;
				continue;
			}
			let t = re.find((t) => t.id === e.relId), r = t ? n.resolveRelatedPart(l.path, t) : void 0;
			O.push({
				...r ? se(r) : {},
				type: _u(e.progId)
			});
		}
		let pe = O.length > 0 ? O : void 0, me = g || _ ? {
			...u,
			...g ? { tables: g } : {},
			..._ ? { pivotTables: _ } : {}
		} : u;
		A.push({
			name: t.name,
			...t.hidden ? { hidden: !0 } : {},
			...t.veryHidden ? { veryHidden: !0 } : {},
			grid: me,
			...d.length > 0 ? { charts: d } : {},
			...f.length > 0 ? { images: f } : {},
			...p ? { shapes: p } : {},
			...p && h.size > 0 ? { screenOnlyShapes: new Set(p.flatMap((e, t) => h.has(e) ? [t] : [])) } : {},
			...v ? { hyperlinks: v } : {},
			...S ? { comments: S } : {},
			...M ? { formControls: M } : {},
			...pe ? { activeXControls: pe } : {}
		});
	}
	if (fe.length > 0) {
		let e = /* @__PURE__ */ new Map();
		for (let t of y) {
			if (!t.type.endsWith(kf)) continue;
			let r = n.resolveRelatedPart(xf, t), i = r ? sl(r.data) : void 0;
			i && e.set(i.name, i);
		}
		for (let { outIdx: t, defs: n } of fe) {
			let r = A[t];
			if (!r) continue;
			let i = n.map((t) => cp(t, e.get(t.cacheName), de, C, _, l, ne));
			A[t] = {
				...r,
				slicers: i
			};
		}
	}
	for (let [e, t] of E) {
		let n = Vf(t, A, C, _, l);
		n !== t && E.set(e, n);
	}
	let M = n.getPart(wf), pe = mp(M ? e(M) : void 0), me = Rf(n, y), he = n.getPart(Lf), N = he ? zf(he) : void 0, P = n.listParts().filter((e) => If.test(e) && !le.has(e) && !le.has(e.replace(/\/_rels\/([^/]+)\.rels$/, "/$1"))).sort();
	return {
		kind: "sheet",
		sheets: A,
		styles: C,
		sharedStrings: _,
		...v.some((e) => e !== void 0) ? { sharedStringRuns: v } : {},
		definedNames: u,
		date1904: l,
		...E.size > 0 ? { chartData: E } : {},
		...ee.size > 0 ? { chartParts: ee } : {},
		resources: te,
		themePalette: b,
		...j > 0 ? { embeddedObjects: j } : {},
		...ue > 0 ? { metafilePictures: ue } : {},
		...pe ? { info: pe } : {},
		...d ? { calcProperties: d } : {},
		...f ? { workbookProtection: f } : {},
		...p === void 0 ? {} : { activeTab: p },
		...me ? { themePart: me } : {},
		...N ? { appProperties: N } : {},
		...P.length > 0 ? { unmodelledParts: P } : {}
	};
}
var If = /^(xl\/(vbaProject\.bin|pivotTables\/|pivotCache\/|slicers\/|slicerCaches\/|timelines\/|timelineCaches\/|externalLinks\/|connections\.xml|queryTables\/|ctrlProps\/|activeX\/|embeddings\/|comments\d*\.xml|threadedComments\/|persons\/|richData\/|customProperty|webextensions\/|model\/|printerSettings\/|diagrams\/|charts\/(?:_rels\/)?(?:style|colors)\d*\.xml|drawings\/vmlDrawing)|customXml\/|docProps\/custom\.xml)/i, Lf = "docProps/app.xml";
function Rf(e, t) {
	for (let n of t) if (a(n.type, "theme")) return e.resolveRelatedPart(xf, n)?.data;
}
function zf(e) {
	let t = new TextDecoder().decode(e), n = (e) => {
		let n = RegExp(`<(?:\\w+:)?${e}>([^<]*)</(?:\\w+:)?${e}>`).exec(t)?.[1]?.trim();
		return n ? Bf(n) : void 0;
	}, r = n("Application"), i = n("Company"), a = n("Manager"), o = {
		...r ? { application: r } : {},
		...i ? { company: i } : {},
		...a ? { manager: a } : {}
	};
	return Object.keys(o).length > 0 ? o : void 0;
}
function Bf(e) {
	return e.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}
function Vf(e, t, n, r, i) {
	let a = _(e.series.length), o = /* @__PURE__ */ new Map(), s = (e, t, n) => {
		let r = o.get(e);
		if (!r) {
			r = /* @__PURE__ */ new Map();
			for (let t of e.cells) {
				let e = `${String(t.row)}:${String(t.column)}`;
				r.has(e) || r.set(e, t);
			}
			o.set(e, r);
		}
		return r.get(`${String(t)}:${String(n)}`);
	}, c = (e) => {
		if (e === void 0) return;
		let o = Hf(e, t);
		if (!o) return;
		let c = [];
		for (let e = o.startRow; e <= o.endRow && c.length < a; e++) for (let t = o.startColumn; t <= o.endColumn && c.length < a; t++) {
			let a = s(o.grid, e, t);
			c.push(a ? hs(a, r, n, i) : "");
		}
		return c;
	}, l = !1, u = e.series.map((e) => {
		if (e.values.length > 0 && e.name !== void 0) return e;
		let t = e.values.length > 0 ? e.values : c(e.valuesRef)?.map((e) => Number(e) || 0), n = e.name ?? c(e.nameRef)?.find((e) => e.length > 0);
		return !t && n === void 0 ? e : (l = !0, {
			...e,
			...t ? { values: t } : {},
			...n === void 0 ? {} : { name: n }
		});
	}), d = e.categories.length > 0 ? e.categories : c(e.categoriesRef);
	return d && d.length > 0 && e.categories.length === 0 && (l = !0), l ? {
		...e,
		series: u,
		...d && d.length > 0 ? { categories: d } : {}
	} : e;
}
function Hf(e, t) {
	let n = e.lastIndexOf("!");
	if (n < 0) return;
	let r = e.slice(0, n).replace(/^'|'$/g, "").replace(/''/g, "'"), i = t.find((e) => e.name === r);
	if (!i) return;
	let a = Ce(e.slice(n + 1).replace(/\$/g, ""));
	return a ? {
		grid: i.grid,
		...a
	} : void 0;
}
function Uf(e, t) {
	if (t.size === 0) return e;
	let n = (e) => e.valueMetadataIndex === void 0 ? void 0 : t.get(e.valueMetadataIndex);
	if (!e.cells.some((e) => n(e) !== void 0)) return e;
	let r = e.cells.map((e) => {
		let t = n(e);
		return t === void 0 ? e : {
			...e,
			rawValue: t
		};
	});
	return {
		...e,
		cells: r
	};
}
function Wf(e, t, n, r) {
	let i = e.pageSetup, a = i?.printerSettingsRelId;
	if (!i || a === void 0) return e;
	let { printerSettingsRelId: o, ...s } = i, c = r.find((e) => e.id === a), l = c ? t.resolveRelatedPart(n, c) : void 0, u = l ? tu(l.data) : {};
	return {
		...e,
		pageSetup: {
			...s,
			...s.paperSize === void 0 && u.paperSize !== void 0 ? { paperSize: u.paperSize } : {},
			...s.orientation === void 0 && u.orientation !== void 0 ? { orientation: u.orientation } : {}
		}
	};
}
function Gf(e, t, n, r, i) {
	let a = {
		controls: [],
		notes: [],
		boxes: /* @__PURE__ */ new Map(),
		anchoredBoxes: /* @__PURE__ */ new Map(),
		nonPrinting: /* @__PURE__ */ new Set()
	}, o = r.legacyDrawingRelId;
	if (o === void 0) return a;
	let s = n.find((e) => e.id === o), c = s ? e.resolveRelatedPart(t, s) : void 0;
	if (!c) return a;
	let l = new Set((r.formControls ?? []).map((e) => e.shapeId).filter((e) => e !== void 0)), u = Ml(c.data), d = Ic(r, i), f = Lc(r), p = /* @__PURE__ */ new Map();
	for (let [e, t] of u.anchors) {
		let n = Kf(t, d, f);
		n && p.set(e, n);
	}
	let m = Jf(d), h = Jf(f), g = (e) => Kf(qf(e, m, h), m, h);
	for (let [e, t] of u.boxes) {
		if (p.has(e)) continue;
		let n = g(t);
		n && p.set(e, n);
	}
	let _ = [];
	for (let e of u.controls) {
		if (e.shapeId !== void 0 && l.has(e.shapeId)) continue;
		let t = (e.anchor && Kf(e.anchor, d, f)) ?? (e.box && g(e.box)) ?? e.box;
		_.push({
			objectType: e.objectType,
			...e.caption ? {
				name: e.caption,
				caption: e.caption
			} : {},
			...e.checked ? { checked: !0 } : {},
			...t ? { box: t } : {},
			...e.fontSizePt === void 0 ? {} : { fontSizePt: e.fontSizePt }
		});
	}
	return {
		controls: _,
		notes: u.notes,
		boxes: u.boxes,
		anchoredBoxes: p,
		nonPrinting: u.nonPrinting
	};
}
function Kf(e, t, n) {
	if (e[0] < 0 || e[2] < 0) return;
	let r = Zf(e[0], e[1], t), i = Zf(e[4], e[5], t), a = Zf(e[2], e[3], n), o = Zf(e[6], e[7], n);
	return i > r && o > a ? {
		xPt: r,
		yPt: a,
		widthPt: i - r,
		heightPt: o - a
	} : void 0;
}
function qf(e, t, n) {
	let r = (e) => Math.round(t(e) / Qf), i = (e) => Math.trunc(n(e) / Qf + 1e-6), a = (e, t, n) => {
		let r = 0, i = e / Qf;
		for (; r < n && i >= t(r);) i -= t(r), r++;
		return [r, i];
	}, [o, s] = a(e.xPt, r, Yf), [c, l] = a(e.yPt, i, Xf), [u, d] = a(e.xPt + e.widthPt, r, Yf), [f, p] = a(e.yPt + e.heightPt, i, Xf);
	return [
		o,
		s,
		c,
		l,
		u,
		d,
		f,
		p
	];
}
function Jf(e) {
	let t = /* @__PURE__ */ new Map();
	return (n) => {
		let r = t.get(n);
		return r === void 0 && t.set(n, r = e(n)), r;
	};
}
var Yf = 16384, Xf = 1048576;
function Zf(e, t, n) {
	let r = 0;
	for (let t = 0; t < e; t++) r += n(t);
	return r + t * Qf;
}
var Qf = .75;
function $f(e, t, n, r) {
	let i = /* @__PURE__ */ new Map();
	for (let e of t) i.set(`${e.row}:${e.column}`, e);
	if (i.size === 0) return [...e];
	let a = Ic(n, r), o = Lc(n), s = Zf;
	return e.map((e) => {
		if (e.threaded) return e;
		let t;
		try {
			t = ye(e.ref);
		} catch {
			return e;
		}
		let r = i.get(`${t.row}:${t.column}`);
		if (!r) return e;
		let c = r.anchor ? {
			...e,
			anchor: r.anchor
		} : e;
		if (!r.visible) return c;
		let l = r.anchor ? Kf(r.anchor, a, o) : void 0;
		if (!l && r.box && r.box.xPt >= 0 && r.box.yPt >= 0 && (l = r.box), !l) return c;
		let u = n.merges.find((e) => e.startRow === t.row && e.startColumn === t.column);
		return {
			...c,
			shown: {
				...l,
				cornerXPt: s((u?.endColumn ?? t.column) + 1, 0, a),
				cornerYPt: s(t.row, 0, o),
				fillHex: r.fillHex,
				lineHex: r.lineHex,
				shadow: r.shadow,
				...r.textAlign ? { textAlign: r.textAlign } : {}
			}
		};
	});
}
function ep(e, t) {
	let n = new Map(T);
	for (let r of t) {
		if (!a(r.type, "theme")) continue;
		let t = e.resolveRelatedPart(xf, r);
		if (t) {
			for (let [e, r] of b(t.data)) n.set(e, r);
			break;
		}
	}
	return n;
}
function tp(e, t) {
	for (let n of t) {
		if (!a(n.type, "theme")) continue;
		let t = e.resolveRelatedPart(xf, n);
		if (t) return ae(t.data);
	}
}
function np(e, t) {
	for (let n of t) {
		if (!a(n.type, "theme")) continue;
		let t = e.resolveRelatedPart(xf, n);
		if (t) return he(t.data);
	}
	return [];
}
function rp(e, t) {
	for (let n of t) {
		if (!a(n.type, "theme")) continue;
		let t = e.resolveRelatedPart(xf, n);
		if (t) return de(t.data);
	}
	return [];
}
function ip(e, t) {
	for (let n of t) {
		if (!a(n.type, "theme")) continue;
		let t = e.resolveRelatedPart(xf, n);
		if (t) return S(t.data);
	}
	return [];
}
function ap(e, t) {
	let n = e.styleName ? /TableStyle(Light|Medium|Dark)(\d+)/i.exec(e.styleName) : null;
	if (!n) return e;
	let r = n[1].toLowerCase(), i = (Number(n[2]) - 1) % 7, a = i === 0 ? "7F7F7F" : t.get(`accent${i}`) ?? "4472C4";
	return r === "light" ? {
		...e,
		headerHex: fp(a, .6),
		bandHex: fp(a, .85)
	} : {
		...e,
		headerHex: a,
		bandHex: fp(a, .8),
		headerTextHex: "FFFFFF"
	};
}
function op(e, t, n) {
	if (e.styleName === void 0) return e;
	let r = yf(e.styleName, t, {
		...n ? { theme: n } : {},
		indexed: w
	});
	return r ? {
		...e,
		style: r
	} : e;
}
function sp(e, t) {
	let n = e.styleName ? /PivotStyle(Light|Medium|Dark)(\d+)/i.exec(e.styleName) : null;
	if (!n) return e;
	let r = n[1].toLowerCase(), i = (Number(n[2]) - 1) % 7, a = i === 0 ? "7F7F7F" : t.get(`accent${i}`) ?? "4472C4";
	return r === "light" ? {
		...e,
		headerHex: fp(a, .6),
		bandHex: fp(a, .85)
	} : {
		...e,
		headerHex: a,
		bandHex: fp(a, .8),
		headerTextHex: "FFFFFF"
	};
}
function cp(e, t, n, r, i, a, o) {
	let s = t ? lp(t, n, r, i, a) : [];
	return {
		caption: e.caption,
		columnCount: e.columnCount,
		items: s,
		...dp(e.styleName, o)
	};
}
function lp(e, t, n, r, i) {
	let a = e.tableId === void 0 ? void 0 : t.get(e.tableId);
	if (!a || e.columnId === void 0) return [];
	let o = e.columnId - 1, s = a.ref.startColumn + o;
	if (s < a.ref.startColumn || s > a.ref.endColumn) return [];
	let c = a.ref.startRow + Math.max(1, a.headerRows), l = a.filters.find((e) => e.colId === o), u = l ? new Set(l.values) : void 0, d = /* @__PURE__ */ new Map();
	for (let e of a.cells) e.column !== s || e.row < c || e.row > a.ref.endRow || d.set(e.row, hs(e, r, n, i));
	let f = /* @__PURE__ */ new Set(), p = [];
	for (let e of [...d.keys()].sort((e, t) => e - t)) {
		let t = d.get(e);
		if (!(t === "" || f.has(t)) && (f.add(t), p.push({
			label: t,
			selected: !u || u.has(t)
		}), p.length >= Mf)) break;
	}
	return p;
}
function up(e) {
	let t = /SlicerStyle/gi, n = (t) => /[A-Za-z]/.test(e[t] ?? ""), r = (t) => /\d/.test(e[t] ?? "");
	for (let i = t.exec(e); i; i = t.exec(e)) {
		let i = t.lastIndex;
		for (; n(i);) i++;
		if (r(i)) {
			let t = i;
			for (; r(t);) t++;
			return e.slice(i, t);
		}
		t.lastIndex = i;
	}
}
function dp(e, t) {
	let n = e ? up(e) : void 0, r = n === void 0 ? 1 : (Number(n) - 1) % 7, i = r === 0 ? "7F7F7F" : t.get(`accent${r}`) ?? "4472C4";
	return {
		headerHex: i,
		headerTextHex: "FFFFFF",
		selectedHex: i,
		selectedTextHex: "FFFFFF"
	};
}
function fp(e, t) {
	let n = /^#?([0-9a-fA-F]{6})$/.exec(e), r = n ? parseInt(n[1], 16) : 4485828, i = (e) => {
		let n = r >> e & 255;
		return Math.round(n + (255 - n) * t);
	}, a = (e) => e.toString(16).padStart(2, "0").toUpperCase();
	return `${a(i(16))}${a(i(8))}${a(i(0))}`;
}
var pp = {
	id: "xlsx",
	produces: "sheet",
	supports: /* @__PURE__ */ new Set([ne.text, ne.tables]),
	sniff: (e) => e[0] === 80 && e[1] === 75 && s(e, "xl/workbook.xml"),
	read: (e) => ({
		doc: Ff(e),
		losses: []
	})
};
function mp(e) {
	if (e) return {
		...e.title ? { title: e.title } : {},
		...e.creator ? { author: e.creator } : {},
		...e.subject ? { subject: e.subject } : {},
		...e.keywords ? { keywords: e.keywords } : {},
		...e.created ? { creationDate: e.created } : {},
		...e.modified ? { modificationDate: e.modified } : {}
	};
}
export { Ic as a, ka as c, Tr as d, Y as f, ye as g, Se as h, xd as i, ha as l, Ce as m, Ff as n, Lc as o, K as p, pp as r, No as s, Pf as t, ga as u };
