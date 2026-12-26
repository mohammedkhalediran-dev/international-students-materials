// Offline, dependency-free verification. Run from the project root.
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
process.chdir(path.join(__dirname, '..'));
const suites = ['suite-storage-runtime.cjs', 'backup-runtime.cjs', 'storage-guard-runtime.cjs', 'suite-search-runtime.cjs', 'mask-storage-runtime.cjs', 'anki_scheduler_check.cjs', 'recovery-regression.cjs', 'recovery-restore-invariants.cjs', 'ink-regression.cjs', 'responsive-audit.cjs', 'mask-safety-check.cjs', 'mask_quiz_link_check.cjs', 'suite-notes-safety-check.cjs', 'suite-import-atomic-check.cjs', 'test-recovery-static.js', 'data_check.js', 'bank_data_check.js', 'bank_core_check.cjs', 'qlinks_check.cjs', 'text-cards-check.cjs', 'release-audit.cjs', 'baseline-preservation.cjs', 'auth_api_check.mjs', 'admin_api_check.mjs', 'timetable_api_check.mjs', 'timetable_pickday_check.cjs', 'grades_api_check.mjs', 'push_check.mjs', 'sw_notify_check.cjs', 'sw_cache_check.cjs', 'middleware_check.mjs', 'upload_api_check.mjs', 'kv_adapter_check.mjs', 'studio_core_check.cjs', 'studio_ink_core_check.cjs', 'studio_assets_check.cjs', 'ai_api_check.mjs', 'pdfnotes_api_check.mjs', 'pdf_sync_core_check.cjs', 'telegram_check.mjs', 'reports_api_check.mjs', 'dm_reads_check.mjs', 'chat_reads_check.mjs', 'chat_history_check.mjs', 'msg_edit_reply_check.mjs', 'css_comment_check.cjs', 'page_ids_check.cjs', 'banner_check.cjs', 'tour_check.cjs', 'messenger_check.mjs', 'assistant_v2_check.mjs', 'assistant_kb_check.mjs', 'assistant_agent_check.mjs', 'assistant_super_check.mjs', 'assistant_rag_check.mjs', 'assistant_study_check.mjs', 'assistant_reliability_check.mjs', 'assistant_lang_check.mjs', 'assistant_v12_check.mjs', 'assistant_limits_check.mjs', 'assistant_session_check.mjs', 'assistant_teach_check.mjs', 'assistant_deep_check.mjs', 'assistant_stored_check.mjs', 'assistant_platform_check.mjs', 'assistant_tidy_check.mjs', 'assistant_skills_check.mjs', 'assistant_deep4_check.mjs', 'assistant_source_check.mjs', 'assistant_keyboard_check.cjs', 'mine_api_check.mjs', 'profile_overview_check.mjs', 'username_check.mjs'];
for (const suite of suites) {
  const args = suite.endsWith('-runtime.cjs') ? ['--test', 'tests/' + suite] : ['tests/' + suite];
  const run = spawnSync(process.execPath, args, {stdio: 'inherit'});
  if (run.status !== 0) process.exit(run.status || 1);
}
let scripts = 0;
for (const filename of fs.readdirSync('site/js').filter(n => n.endsWith('.js'))) {
  const run = spawnSync(process.execPath, ['--check', 'site/js/' + filename], {encoding: 'utf8'});
  if (run.status !== 0) { console.error(filename, run.stderr); process.exit(1); }
  scripts++;
}
const html = fs.readFileSync('site/pdf-notes.html', 'utf8');
let inline = 0;
for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
  if (/\bsrc\s*=/.test(match[1])) continue;
  new vm.Script(match[2], {filename: 'pdf-notes.html inline ' + (++inline)});
}
console.log(`PASS syntax: ${scripts} external JS files and ${inline} inline reader scripts`);
