export const pythonRecovery=`import json, os, re, shutil, time
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

task = os.environ["TASK_ID"].strip()
if not re.fullmatch(r"[A-Za-z0-9_.-]+", task) or task in (".", ".."):
    raise ValueError("请检查任务编号")
base = "https://api.eveapis.com/v1/videos/" + task
headers = {"Authorization": "Bearer " + os.environ["EVA_API_KEY"]}
out = Path(task + ".mp4")
if out.exists():
    raise SystemExit("文件已存在，请先检查 " + str(out))

for _ in range(30):
    try:
        with urlopen(Request(base, headers=headers), timeout=20) as r:
            data = json.load(r)
        status = data["status"]
        print(status)
        if status == "failed":
            raise SystemExit(data.get("error") or "任务失败")
        if status == "completed":
            url = data.get("url", "")
            if not url.startswith("https://"):
                raise SystemExit("暂无有效下载链接，请用原编号核对结果")
            # 下载地址不携带 API 密钥
            with urlopen(url, timeout=90) as r:
                if r.status != 200 or r.headers.get_content_type() in ("text/html","application/json"):
                    raise SystemExit("下载返回了非视频内容")
                with out.with_suffix(".part").open("wb") as f:
                    shutil.copyfileobj(r, f)
            if out.with_suffix(".part").stat().st_size == 0:
                raise SystemExit("文件为空，保留原编号重试")
            out.with_suffix(".part").rename(out)
            print("已保存", out)
            break
        if status not in ("queued","in_progress"):
            raise SystemExit("未知状态，请核对接口文档")
    except HTTPError as e:
        if e.code != 429:
            raise
        print("请求受限，按 Retry-After 等待后重跑", e.headers.get("Retry-After"))
        break
    time.sleep(5)
else:
    print("暂时停止查询，稍后用同一编号继续")`;

export const nodeRecovery=`import {setTimeout as wait} from "node:timers/promises";
import {createWriteStream, existsSync} from "node:fs";
import {rename, stat} from "node:fs/promises";
import {pipeline} from "node:stream/promises";

const id = process.env.TASK_ID?.trim();
if (!id || !/^[a-zA-Z0-9_.-]+$/.test(id) || [".",".."].includes(id)
    || !process.env.EVA_API_KEY) throw Error("检查环境变量");
const out = id + ".mp4";
if (existsSync(out)) throw Error("已有文件 " + out);
const endpoint = "https://api.eveapis.com/v1/videos/" + id;
async function recover() {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(endpoint, {
      headers: {Authorization:"Bearer " + process.env.EVA_API_KEY},
      redirect:"error", signal:AbortSignal.timeout(20000)
    });
    if (res.status === 429) {
      console.log("请求受限，按 Retry-After 等待后重跑", res.headers.get("retry-after"));
      return;
    }
    if (!res.ok) throw Error("查询失败 " + res.status);
    const task = await res.json();
    console.log(task.status);
    if (task.status === "failed") throw Error(JSON.stringify(task.error));
    if (task.status === "completed") {
      if (!task.url?.startsWith("https://")) throw Error("请核对下载链接");
      const video = await fetch(task.url, {signal:AbortSignal.timeout(90000)});
      if (video.status !== 200 || /html|json/i.test(video.headers.get("content-type")||""))
        throw Error("下载失败 " + video.status);
      await pipeline(video.body, createWriteStream(id + ".part"));
      if (!(await stat(id + ".part")).size) throw Error("文件为空");
      await rename(id + ".part", out);
      console.log("已保存 " + out);
      return;
    }
    if (!["queued","in_progress"].includes(task.status)) throw Error("请核对任务状态");
    await wait(5000);
  }
  console.log("暂时停止查询，稍后用同一编号继续");
}
await recover();`;
