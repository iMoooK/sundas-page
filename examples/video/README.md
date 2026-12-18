# Seedance 2.5 L video API example

From the repository root, run `python3 examples/video/seedance.py` to preview `request.json` offline. It uses the Python standard library and requires no account or API key for preview.

For live use, prepare a separate directory per shot and set `EVA_API_KEY` in your shell. Run `submit` only after checking your rate. A real generation is billed.

```sh
REPO="$PWD"
mkdir -p "$HOME/eva-shots/shot-001"
cd "$HOME/eva-shots/shot-001"
export REQUEST_ID="shot-001"
python3 "$REPO/examples/video/seedance.py" submit
python3 "$REPO/examples/video/seedance.py" recover
```

Add `--request /path/to/request.json` to preview or submit your own compatible payload. On a submit timeout, check EVA using the details in `submission.json`. If you find the original task ID, run `recover --task-id YOUR_TASK_ID`. If `task.id` is already saved, run `recover` in the same directory. Download promptly after completion. The L route documentation specifies a 12-hour download window.

## 中文说明

默认命令只预览，`submit` 才发起真实计费请求。每个镜头使用独立目录和唯一 `REQUEST_ID`。`recover` 只查询和下载已有任务。提交超时又没有任务编号时，先用 `submission.json` 里的编号和原请求核对 EVA 记录。

[中文接入教程](https://lonemade.cn/guides/seedance-python/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=video_example) · [EVA 视频 API 文档](https://www.eveapis.com/docs/published/video-generation-api)
