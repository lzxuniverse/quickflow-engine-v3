# QuickFlow Engine V3

Mobile-first cinematic technology storytelling foundation. CEO-authorized Steps 1–2: a reusable 30-second calendar-workflow engine fixture, not a production episode. Primary delivery is 16:9, including viewing inside a portrait-held phone. **One 16:9 master only.** It must remain understandable on desktop, tablet, landscape phones and portrait-held phones displaying the complete landscape video. Shorts extraction belongs to the owner’s downstream YouTube workflow; this engine does not build, maintain or export a Shorts composition.

## Build video từ gói đính kèm

Khi anh đính kèm một gói và nhắn **“Build video từ gói này”**, agent dùng đúng tệp đó, xác minh nội dung và lấy mã tập từ `BRIEF.md`; không phụ thuộc tên ZIP, kể cả `input(1).zip`. Agent tự đọc/chuẩn hóa phần sáng tạo, build project, chạy QA kỹ thuật và bàn giao. Chỉ hỏi khi thiếu đầu vào hoặc có quyết định biên tập thật sự chặn build. Quy tắc bền vững: [AGENTS.md](AGENTS.md); quy trình và hợp đồng hiện hỗ trợ: [PACKAGE_BUILD_WORKFLOW.md](docs/PACKAGE_BUILD_WORKFLOW.md).

```powershell
npm run video:inspect -- --input 'C:\Attachments\input(1).zip'
npm run video:build -- --input 'C:\Attachments\input(1).zip'
```

Nếu gói chưa có manifest, agent tự soạn normalized plan từ nội dung đã giao và truyền `--plan`; không yêu cầu anh viết JSON. Đường dẫn trong ví dụ phải được thay bằng đúng tệp đính kèm thực tế.

Kết quả nằm trong `out/builds/<mã tập từ BRIEF>/<build-key>/attempt-N/`, gồm project/asset, browser bundle, báo cáo và log QA, lệnh Studio và lệnh render cho chủ sở hữu. Mỗi project chỉ có **một master 16:9** với ID lấy từ brief. Không tự render MP4 toàn bộ, không tạo Shorts, không visual QA loop, không commit/push/publish. [Bằng chứng kiểm thử luồng](docs/PACKAGE_BUILD_VERIFICATION.md).

Luồng mặc định hiện có **log và checkpoint từng bước**: validate chạy trong worker riêng, deadline mặc định 30 giây, heartbeat và `result.json` cho cả pass/lỗi/timeout. `PIPELINE_REPORT` xác định báo cáo build chính; `DELIVERY.json` trỏ đến project/bundle thực tế. Chạy lại tự dùng checkpoint hợp lệ, hoặc truyền `--resume '<BUILD_REPORT.json>'`. Chi tiết cờ timeout/stop-after và bài kiểm chứng recovery: [workflow](docs/PACKAGE_BUILD_WORKFLOW.md). [Bàn giao QF5 đã kiểm chứng cho AG](docs/AG_HANDOFF_QF5_VALIDATION.md).

## Start foundation reference Studio

From `E:\Media\quickflow-engine-v3`:

```powershell
npm ci
npm run studio
```

Dependencies are already installed in the current workspace; `npm ci` is for a fresh checkout. Open the **Local URL printed by Studio** (normally http://localhost:3000; an available port is selected if occupied). `npm run studio` builds the local packages first and starts Studio without automatically opening a browser. To choose a port explicitly, use `npm run studio -- --port=3100`.

| Composition ID | Size | Timing | Purpose |
| :--- | :--- | :--- | :--- |
| `CalendarWorkflow-16x9` | 1920×1080 | 30 fps / 900 frames | Foundation reference master; isolated episode builds use the ID in BRIEF.md |

For the development-only portrait-phone check, edit the sole composition’s Studio input props:

```json
{"previewMode":"phone390","showGuides":false}
```

Return `previewMode` to `"master"` for normal viewing; `showGuides: true` displays bounds. Phone390 contains the entire master at 390×219.375 canvas display pixels. Studio canvas zoom may additionally scale these pixels on your monitor; this is not a physical-device measurement. The mode is enabled only inside Studio when not rendering. Render-time inputs requesting `phone390` are ignored and the normal 1920×1080 master is used. Phone390 is not a registered composition, export or deliverable.

For package development, run `npm run dev:packages` in a second terminal while Studio runs. Fixture source changes are watched by Studio; package source changes require the build watcher or another `npm run build`. No full-render shortcut is included in the foundation commands.

## Implemented boundaries

- `packages/core`: pure shared contracts.
- `packages/tokens`: pure theme and typography.
- `packages/motion`: pure frame math.
- `packages/stage`: pure projection/contain geometry; `/react` stage and placement.
- `packages/ui-sim`: pure action/focus evaluator; `/react` shared panel, original chat and calendar-day surfaces.
- `packages/world-3d`: SVG-isometric 2.5D service object; no WebGL dependency.
- `packages/flows`: pure polyline sampling; `/react` explanatory directional packets/conduits.
- `packages/narrative`: screen-space text and progress.
- `packages/composer`: timeline, authored shot resolution, renderer callback injection; no visual-package imports.
- `apps/studio/fixtures/calendar-workflow`: fixture content, event data, shot plans and composition assembly. The arrangement is not enforced by any engine package.

Pure packages do not import React/Remotion. Layer 2 visual siblings do not import each other. No Three stack is installed and no `/three` API is advertised. Future WebGL, clean commercial extraction, broad simulator catalogs, and Steps 3–5 remain deferred. Package builds emit ESM/declarations without bundling host runtimes. Workspace packages are private pending commercial extraction authorization.

## Engineering checks

```powershell
npm run check
npm run verify:preview
```

`check` runs project builds, a separate no-emit typecheck, lint, and deterministic contract/state/geometry/boundary tests. `verify:preview` bundles the Studio entry, asserts that **exactly one 1920×1080 composition** is registered, and renders two bounded stills from that master. It may download Remotion's free local Chrome Headless Shell. Results and stills are under ignored `out/readiness/single-master/`; the script does not inspect images or encode a video. See [actual verification evidence](docs/FOUNDATION_VERIFICATION.md).

The provisional phone check targets at least **14 display px** for essential focused UI text and screen-space captions/headlines during stable holds at 390px contain width. Checks also cover 844×390 landscape-phone, 1024×768 tablet and 1920×1080 desktop viewports using the same master. Completed question/calendar/answer information has at least 90 frames of stable reading time; current windows are 234, 240 and 186 frames. Context chrome may be smaller or omitted. Purposeful focus and selective detail take precedence over showing the entire architecture or every UI detail simultaneously. These numerical geometry checks are not a physical-phone test or a proof of comprehensibility; owner visual/readability acceptance remains pending. Current visuals use system Arial/Helvetica/sans-serif rather than remote fonts or external media. Cross-machine raster/font equivalence is not claimed.

## Creative authority and reference

See [approved reference and inspection limits](references/README.md), [reconciled architecture](docs/architecture/V3_SYSTEM_ARCHITECTURE.md), [decisions and traceability](docs/architecture/V3_ADR_AND_TRACEABILITY.md), and [technical assessment](V3_TECHNICAL_ASSESSMENT.md).

The canonical `CREATIVE_PLAYBOOK.md` is still unavailable and is not reconstructed. The CEO explicitly authorized this bounded foundation under supplementary decisions. Reference footage is not embedded in the fixture. No music, narration, live API, commercial distribution, publishing, commit or push is part of this milestone. Full MP4 rendering remains outside the agent task.
