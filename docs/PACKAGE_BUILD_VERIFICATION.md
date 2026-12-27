# Bằng chứng triển khai luồng build chung

**Cập nhật tiếp theo:** luồng đã được kiểm chứng trên QF5 thật, gồm pass/error/timeout, resume đến delivery và Remotion Studio. Xem [bàn giao AG](AG_HANDOFF_QF5_VALIDATION.md) cho bằng chứng report v2; các kết quả tổng hợp bên dưới là lịch sử của phiên bản luồng đầu tiên.

Repo được xác minh: `E:\Media\quickflow-engine-v3`. Đã tạo `AGENTS.md` cạnh `README.md` và triển khai bộ nhận gói, chuẩn hóa plan, sinh project, dựng bundle và QA kỹ thuật. Đây là tác vụ thiết lập; **không có gói sản xuất thật của chủ sở hữu được build trong lượt này**.

## Kết quả thực tế

`npm run video:selftest` hoàn tất với exit code 0 qua cùng đường chạy dùng cho package thật, với chế độ `--test-run` được đánh dấu rõ:

- ZIP tổng hợp tên **`input(1).zip`**, có thư mục bọc, `BRIEF.md`, manifest tên **`arbitrary-content.dat`**, SVG test gốc, WAV PCM im lặng và prompt thumbnail dạng text.
- ID `qf1` chỉ là giá trị được ghi rõ trong **BRIEF kiểm thử**, không phải cấp mã sản xuất cho chủ sở hữu. Artifact nằm ở `out/self-test-builds/`, không phải `out/builds/`.
- Snapshot và checksum trùng byte đầu vào; manifest nhận theo chữ ký nội dung, không theo tên.
- `npm run check`: build, no-emit typecheck, lint và **23 tests pass; 0 fail**. Log thực tế được giữ trong bản build.
- Typecheck entry project được sinh: pass.
- Metadata asset SVG/WAV và thời lượng audio 1 giây: pass; audio không bị cắt bởi timeline.
- Chọn scene/layout tại 7 mốc biên/giữa theo thứ tự thuận/ngược: pass, không replay state.
- Remotion phát hiện đúng **một composition**, 1920×1080, 30 fps, **300 frames / 10 giây** theo plan kiểm thử.
- Các still readiness đã chạy tại frame **0, 75, 225, 299**. Không xem/đánh giá ảnh, không render/chờ/poll full MP4.
- Gọi lại cùng đầu vào dùng lại checkpoint sau khi xác minh integrity, **không sửa mtime báo cáo gốc**.
- Đổi tên cùng byte ZIP thành `renamed-package.payload` vẫn dùng lại artifact hợp lệ và ghi **receipt mới với đúng tên attachment được chọn**.
- Prompt thumbnail được nhận diện và giữ trong snapshot/inventory; không tạo ảnh thumbnail.

[Báo cáo máy của lần chạy](../out/self-test-builds/qf1/e512ba25f99c5e05fbc4/attempt-1/BUILD_REPORT.json) chứa stage/status thật, input SHA-256, inventory, plan source, asset probes, log, metadata, frame sample, integrity, Studio command và owner-only render command. Điểm truy cập kết quả mới nhất: `out/self-test-input/self-test-result.json`.

## Các trường hợp đã được kiểm tra

Tests bao gồm ID tiếng Việt/English/frontmatter/bảng/tiêu đề, mâu thuẫn hoặc thiếu ID, ZIP không hợp lệ, đường dẫn traversal/drive, symlink, tên xung đột Windows, nhiều BRIEF, tên ZIP có ngoặc hoặc không có extension, manifest không mang đuôi JSON, gói chỉ có creative docs cần agent authoring, asset path không cục bộ, SVG tham chiếu ngoài, audio giả, unsupported entity và sai tỷ lệ master. Có regression test cho calendar bận không bị ghi thành Free và nhãn chat trung lập/theo story không rò nội dung calendar sang chủ đề khác.

Tests foundation vẫn giữ arbitrary-frame purity, authored override precedence, dependency boundaries, no-Three imports và single-master/Phone390 render guard. Lựa chọn preview Studio mà chủ sở hữu đã lưu được giữ nguyên; test không ép nó về master.

## Phân biệt phạm vi

**Đã có:** luồng build project nối với repo và browser bundle, metadata/geometry/timing/asset validation, checkpoint có integrity, báo cáo thực tế và lệnh bàn giao. Project thật lấy mã từ BRIEF, thời lượng từ story và một master 16:9. Các module UI/đối tượng/flow vẫn tái sử dụng; nội dung demo không phải fallback.

**Công việc agent khi nhận creative package:** đọc tài liệu và tự author plan nếu chưa có; triển khai adapter cần thiết trong phạm vi được giao. Không chuyển yêu cầu viết JSON hoặc sửa dependency thường lệ cho chủ sở hữu. Bộ adapter hiện tại không chứng minh rằng mọi loại visual/asset tương lai đều đã có sẵn.

**Chưa được chứng minh:** hiểu nội dung/độ đẹp trên thiết bị thật, DOM wrapping ở mọi frame, độ dễ đọc cuối cùng, WebGL, standalone commercial extraction và mọi codec/loại package tương lai. Kiểm tra 14px và mật độ chữ là điều kiện/ước lượng kỹ thuật, không phải visual acceptance.

**Không thực hiện:** sản xuất một tập thật, full MP4, Shorts, nhạc/TTS mới, thumbnail, cloud, dịch vụ trả phí, publish, commit hoặc push. `CREATIVE_PLAYBOOK.md` chuẩn vẫn chờ bản thực; không tạo bản thay thế. Quyền duyệt hình ảnh/biên tập vẫn thuộc chủ sở hữu.

Các lần thử cũ được giữ dưới `out/`; ví dụ này không ghi đè artifact hay sửa thủ công của chủ sở hữu. [Quy trình vận hành](PACKAGE_BUILD_WORKFLOW.md) là hướng dẫn dùng; [AGENTS.md](../AGENTS.md) là chỉ thị cho các lượt build sau.
