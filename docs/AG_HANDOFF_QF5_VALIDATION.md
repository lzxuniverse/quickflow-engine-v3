# Bàn giao AG — QF5 validate và khôi phục luồng build

**Trạng thái: đã kiểm chứng trên ZIP và plan QF5 thực tế; sẵn sàng cho AG tiếp nhận.** Sửa ở **cấp engine**, không vá riêng nội dung QF5. Chưa commit/push bản sửa này và chưa gửi thông báo sang hệ thống bên ngoài.

## Composition và Studio

- Studio đang chạy: **http://localhost:3105**, composition **qf5**.
- Một master: **1920×1080, 30 fps, 19.050 frame / 10 phút 35 giây**.
- [Delivery paths và lệnh owner](../out/builds/qf5/ddd48230a6ad4171d50e/attempt-1/DELIVERY.json).
- [Báo cáo build thật](../out/builds/qf5/ddd48230a6ad4171d50e/attempt-1/BUILD_REPORT.json).
- [Toàn bộ kiểm chứng recovery](../out/recovery-verification/qf5/9ce1b877-3667-4643-a636-6a8cafa39c5c/verification.json) và [Studio HTTP readiness](../out/recovery-verification/qf5/9ce1b877-3667-4643-a636-6a8cafa39c5c/studio-check.json).
- ZIP SHA-256: `b81ba4fb79e5ef73724f5aa376f15524a732b5763296cd2d940da07846544897`.
- Plan gốc `out/authoring/qf5-plan.json`, SHA-256: `7582f37c4663f97a701eab241b78fdb653fddaeab30adc8f1779a86f9a19d9e1`.
- Engine fingerprint đã kiểm chứng: `5fb76cef35591fcbb5cf1ac6fb998c5c3c58c9f246cbedc07cc2203dd82807ab`.

ZIP/plan gốc không đổi byte sau kiểm chứng. Ca lỗi dùng bản sao riêng; không thay canonical images, creative playbook hoặc nội dung production gốc.

## Tái hiện và nguyên nhân xác minh được

1. Luồng cũ chạy ZIP QF5 thoát lỗi sau khoảng 1.063ms vì tiêu đề `# QF5 ...` bị coi là ID sai thay vì typography của `qf5`. [Log](../out/qf5-validation-review/zip-to-build.json).
2. Normalize/check trực tiếp plan gốc hoàn tất khoảng **281ms**, 11 cảnh, 19.050 frame, không lỗi chặn và 9 cảnh báo. **Không tái hiện được CPU hang trong normalize QF5.** [Log](../out/qf5-validation-review/authored-validation.json).
3. Validate cũ nằm trước báo cáo main build, không có deadline worker/kết quả từng bước/partial checkpoint. Đã sửa khả năng quan sát và khôi phục, không tuyên bố đã tìm thấy một vòng lặp treo không có bằng chứng.
4. Log test con có marker `BUILD_REPORT` như main. Đã tách **PIPELINE_REPORT / PIPELINE_STATUS** để không nhận nhầm báo cáo test con là kết quả QF5.

## Sửa tại đường chạy mặc định

- `scripts/video/build.ts`: orchestration theo bước; normalize sau khi đã có report; auto-resume hoặc `--resume`; stop-after là paused, không phải ready; signature giữ intake khi sửa plan và tính lại validation/downstream.
- `scripts/video/stage-runner.ts`: worker riêng, log live/heartbeat 5 giây, deadline thật, kết thúc cây process thuộc bước, JSON result cho pass/lỗi/timeout, lastCompletedStage, checksum và history. Blocker hiện tại được xóa khi khôi phục; lịch sử lỗi giữ nguyên.
- `scripts/video/stage-worker.ts`: operation chung cho intake/validate/assets/project/build/types/layout/bundle/metadata/stills/delivery.
- `scripts/video/build-files.ts`: tiện ích hash và kiểm tra đường dẫn/checkpoint.
- `scripts/video/intake.ts`: heading QF5 được chuẩn hóa về qf5, không đổi số; mã mâu thuẫn vẫn bị chặn.
- `scripts/video/verify-recovery.ts`, `tests/stage-runner.test.ts` và helper: kiểm chứng tái chạy được. Engine không hardcode dữ liệu nghiệp vụ QF5.

Validate mặc định **30.000ms**, bước khác **180.000ms**; elapsed bao gồm startup và chi phí kết thúc process của OS. Log/result path được in ngay khi bắt đầu. Đây là worker hard timeout, không phải Promise race để bỏ mặc công việc còn chạy.

## Bằng chứng QF5

| Ca | Kết quả thực tế |
| :--- | :--- |
| Bản sao QF5 có width=1080 | PLAN_SCHEMA_ERROR, exit 1, last completed=package-intake; log/JSON lỗi tồn tại. |
| Sửa bản sao lỗi và resume | Giữ startedAt của intake; validate attempt 2 pass; attempt lỗi còn trong history. |
| Plan hợp lệ nhưng budget 1ms | STAGE_TIMEOUT; worker đóng; last completed=package-intake; elapsed **301ms** có overhead OS. |
| Resume với budget 30.000ms | Giữ intake, validate attempt 2 pass, rồi resume tiếp đến delivery ready-with-warnings; validate đã pass được dùng lại. |
| Plan QF5 gốc | Validate pass **766ms**; toàn luồng đến composition/still/delivery pass. |
| Gọi lại build hoàn tất | Đúng checkpoint, integrity hợp lệ, mtime report không đổi để giả là vừa QA lại. |

Budget 1ms cố ý bao gồm startup, không phải tuyên bố source QF5 tự treo. Unit test riêng kiểm tra worker chặn CPU để xác minh watchdog hoạt động ngoài event loop worker.

- [JSON lỗi validate](../out/builds/qf5/f1dd213e6708b43a7890/attempt-1/stages/validate-authored-plan/attempt-1/result.json).
- [Log lỗi](../out/builds/qf5/f1dd213e6708b43a7890/attempt-1/stages/validate-authored-plan/attempt-1/stage.log).
- [JSON timeout](../out/builds/qf5/102d25dea7c0b59e4a5a/attempt-1/stages/validate-authored-plan/attempt-1/result.json).
- [Log timeout](../out/builds/qf5/102d25dea7c0b59e4a5a/attempt-1/stages/validate-authored-plan/attempt-1/stage.log).
- [Resume sau timeout đến delivery](../out/builds/qf5/102d25dea7c0b59e4a5a/attempt-1/BUILD_REPORT.json).
- [Validate pass plan gốc](../out/builds/qf5/ddd48230a6ad4171d50e/attempt-1/stages/validate-authored-plan/attempt-1/result.json).

## Kiểm tra đã chạy

- Build, no-emit typecheck, lint, **27 tests pass / 0 fail** trong build QF5. [Log](../out/builds/qf5/ddd48230a6ad4171d50e/attempt-1/stages/engine-build-type-lint-tests/attempt-1/stage.log).
- Generated entry typecheck và forward/reverse scene/layout evaluation pass.
- Metadata đúng một composition qf5, kích thước/fps/thời lượng đúng.
- Bounded still readiness **675 (S01), 8.850 (S06), 16.125 (S10)** pass. Không xem/đánh giá ảnh, không contact sheet hay visual QA loop.
- Studio compile actual QF5 entry thành công; HTTP **200**. Đây là readiness, không phải browser/visual acceptance.
- Hồi quy `npm run video:selftest` với SVG/WAV im lặng, tên input(1).zip, đổi tên cùng byte và cache reuse cũng pass. [Kết quả](../out/self-test-input/self-test-result.json).

## AG tiếp tục

Mở Studio ở URL trên hoặc dùng studioCommand trong DELIVERY.json từ gốc repo. Chạy lại bằng cùng ZIP/plan và `--resume '<BUILD_REPORT.json>'`, hoặc để luồng tự chọn checkpoint hợp lệ. [Workflow](PACKAGE_BUILD_WORKFLOW.md) mô tả các cờ và marker mới.

Còn **9 cảnh báo mật độ chữ**. Plan hiện `audio: []`, `assets: []`; chưa có VO/media trong plan này. Không tự tạo VO, sửa kịch bản, thay canonical hay quyết định biên tập để che cảnh báo. Owner vẫn duyệt chất lượng hình ảnh/độ dễ đọc; bản bàn giao này chỉ chứng nhận luồng kỹ thuật đã kiểm chứng.

Không full MP4, Shorts, cloud, publishing, commit hoặc push. Lệnh render trong delivery chỉ dành cho owner; agent không thực thi/chờ/poll render toàn video.
