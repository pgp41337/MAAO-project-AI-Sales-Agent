export const uid = (p = "") => p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const now = () => new Date().toISOString();
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");
export const isHttps = (u?: string) => !!u && /^https?:\/\//i.test(u);
export const fmtDate = (d?: string) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(+t) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
