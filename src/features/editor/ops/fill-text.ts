/** Put values into a translated sentence: `fillText(t('{count} shapes'), { count: 3 })`. */
export const fillText = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (all, name: string) => (Object.hasOwn(values, name) ? String(values[name]) : all))
