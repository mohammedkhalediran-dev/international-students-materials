// node --no-warnings tests/tools_api_check.mjs — رابط «التدريب على التشريح»: إعداد مستقل + فحص أنه عام قبل إظهاره للطلاب.
import { handleTools, checkPublic, cleanToolUrl } from "../functions/_lib/tools.js";
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log("FAIL", m); } };
const get = async (env, f) => (await handleTools(new Request("https://m.example/api/tools/config"), env, { fetch: f })).json();
const res = (status, type = "basic") => async () => ({ status, type });

ok(cleanToolUrl("http://insecure.example") === null, "http rejected");
ok(cleanToolUrl("javascript:alert(1)") === null, "javascript: rejected");
ok(cleanToolUrl("https://game.example/play") === "https://game.example/play", "https kept");
ok(await checkPublic("https://t/a", res(200)) === "public", "200 → public");
ok(await checkPublic("https://t/b", res(302)) === "private", "redirect → private");
ok(await checkPublic("https://t/c", res(401)) === "private", "401 → private");
ok(await checkPublic("https://t/d", res(0, "opaqueredirect")) === "private", "opaque redirect → private");
ok(await checkPublic("https://t/e", async () => { throw new Error("down"); }) === "unreachable", "network error → unreachable");

let d = await get({}, res(200));
ok(d.ok && d.speedAnatomy.available && d.speedAnatomy.url === "https://speedanatomy.app/", "no setting → official site when public");
d = await get({ SPEED_ANATOMY_URL: "https://pub.example/" }, res(200));
ok(d.speedAnatomy.available && d.speedAnatomy.url === "https://pub.example/", "public link → available with url");
d = await get({ SPEED_ANATOMY_URL: "https://priv.example/" }, res(302));
ok(!d.speedAnatomy.available && !d.speedAnatomy.url && d.speedAnatomy.status === "private", "private link → no url for students");
d = await get({ SPEED_ANATOMY_URL: "https://pub2.example/", SPEED_ANATOMY_ENABLED: "0" }, res(200));
ok(!d.speedAnatomy.available && d.speedAnatomy.status === "disabled", "manual switch off");
const post = await handleTools(new Request("https://m.example/api/tools/config", { method: "POST" }), {}, {});
ok(post.status === 404, "POST refused");
ok(await handleTools(new Request("https://m.example/api/other"), {}, {}) === null, "other paths untouched");

console.log(bad ? `TOOLS API FAILED: ${bad}/${n}` : `TOOLS API OK: ${n} checks`);
process.exit(bad ? 1 : 0);
