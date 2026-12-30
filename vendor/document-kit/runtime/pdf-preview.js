// src/layout/pdfSource.ts
function e(e) {
	let t = /* @__PURE__ */ new WeakMap();
	return (n, r) => {
		let i = t.get(n) ?? /* @__PURE__ */ new Map(), a = i.get(r);
		if (a) return a;
		let o = Promise.resolve().then(() => e(n, r));
		return i.set(r, o), t.set(n, i), o.catch(() => i.delete(r)), o;
	};
}
function t(e, t) {
	return t(e.bytes.slice());
}
export { e as createPdfSource, t as openPdfPreview };
