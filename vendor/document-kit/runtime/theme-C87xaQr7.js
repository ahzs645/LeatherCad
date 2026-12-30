// src/model/theme.ts
var e = {
	letter: {
		width: 612,
		height: 792
	},
	legal: {
		width: 612,
		height: 1008
	},
	a4: {
		width: 595.3,
		height: 841.9
	},
	tabloid: {
		width: 792,
		height: 1224
	}
}, t = 72, n = {
	top: t,
	right: t,
	bottom: t,
	left: t,
	header: t / 2,
	footer: t / 2
}, r = {
	body: {
		font: "Calibri",
		size: 11,
		color: "1f2933",
		after: 6,
		line: 1.15
	},
	title: {
		size: 24,
		bold: !0,
		after: 12,
		align: "center"
	},
	subtitle: {
		size: 14,
		color: "52606d",
		after: 12,
		align: "center"
	},
	headings: [
		{
			size: 16,
			bold: !0,
			before: 18,
			after: 6
		},
		{
			size: 13,
			bold: !0,
			before: 14,
			after: 4
		},
		{
			size: 12,
			bold: !0,
			before: 12,
			after: 4
		},
		{
			size: 11,
			bold: !0,
			italic: !0,
			before: 10,
			after: 3
		},
		{
			size: 11,
			italic: !0,
			before: 8,
			after: 2
		},
		{
			size: 10,
			italic: !0,
			before: 6,
			after: 2
		}
	],
	caption: {
		size: 10,
		bold: !0,
		before: 6,
		after: 6
	},
	note: {
		size: 9,
		color: "52606d",
		after: 6
	},
	small: {
		size: 8,
		color: "52606d",
		after: 4
	},
	header: {
		size: 8,
		color: "52606d",
		after: 0
	},
	footer: {
		size: 8,
		color: "52606d",
		after: 0
	},
	link: {
		color: "1d4ed8",
		underline: !0
	},
	table: {
		size: 9,
		headerFill: "e4e7eb",
		headerText: { bold: !0 },
		headerAlign: "center",
		groupFill: "f0f2f5",
		groupText: { bold: !0 },
		noteText: {
			size: 8,
			color: "52606d"
		},
		labelFill: "f5f7fa",
		outerBorder: {
			style: "single",
			width: .5,
			color: "9aa5b1"
		},
		innerBorder: {
			style: "single",
			width: .25,
			color: "cbd2d9"
		},
		cellPadding: {
			top: 3,
			bottom: 3,
			left: 5,
			right: 5
		},
		spacerHeight: 6,
		spaceAfter: 9,
		placeholderFill: "f5f7fa",
		placeholderBorder: {
			style: "dashed",
			width: .75,
			color: "9aa5b1"
		},
		placeholderText: {
			size: 10,
			color: "7b8794"
		}
	},
	captions: {
		table: "Table",
		figure: "Figure",
		separator: ": "
	},
	blankWidth: 144,
	placeholderMark: { highlight: "yellow" },
	page: {
		paper: "letter",
		orientation: "portrait",
		margins: { ...n }
	}
}, i = (e) => typeof e == "object" && !!e && !Array.isArray(e) && !(e instanceof Uint8Array);
function a(e, t) {
	if (t === void 0) return e;
	if (!i(e) || !i(t)) return t;
	let n = { ...e };
	for (let [e, r] of Object.entries(t)) r !== void 0 && (n[e] = a(n[e], r));
	return n;
}
function o(e) {
	if (!e) return r;
	let { headings: t, ...n } = e, i = a(r, n);
	if (!t) return i;
	let o = r.headings.map((e, n) => a(e, t[n]));
	return {
		...i,
		headings: o
	};
}
export { o as i, r as n, e as r, n as t };
