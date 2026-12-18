#!/usr/bin/env python3
"""Preview, submit once, or recover a Seedance 2.5 L task with the Python standard library."""

import argparse
import json
import os
from pathlib import Path
import re
import shutil
import tempfile
import time
from email.utils import parsedate_to_datetime
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


ENDPOINT = "https://api.eveapis.com/v1/videos"
TASK_FILE = Path("task.id")
SUBMISSION_FILE = Path("submission.json")
SAMPLE = Path(__file__).with_name("request.json")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


# Authenticated requests stay on the EVA API origin, including content downloads.
OPENER = build_opener(NoRedirect())


def valid_task_id(value):
    if not isinstance(value, str) or not re.fullmatch(r"task_[A-Za-z0-9_-]+", value):
        raise ValueError("Expected the task_ ID from the EVA response.")
    return value


def request(path, key, timeout=20, data=None, request_id=None):
    headers = {"Authorization": "Bearer " + key}
    if data is not None:
        headers.update({"Content-Type": "application/json", "Idempotency-Key": request_id})
    return OPENER.open(Request(ENDPOINT + path, data=data, headers=headers), timeout=timeout)


def submit(body, key, request_id):
    if not re.fullmatch(r"[!-~]{1,128}", request_id or ""):
        raise ValueError("Set REQUEST_ID to a unique printable ASCII ID for this shot, without spaces.")
    if TASK_FILE.exists() or SUBMISSION_FILE.exists():
        raise ValueError("This directory already has a submission. Recover the task or check submission.json first.")
    # Reserve the shot before sending the POST. A missing response can still mean EVA accepted it.
    with SUBMISSION_FILE.open("x", encoding="utf-8") as saved:
        json.dump({"request_id": request_id, "request_body": body.decode("utf-8")}, saved, ensure_ascii=False, indent=2)
    try:
        with request("", key, timeout=60, data=body, request_id=request_id) as response:
            task_id = valid_task_id(json.load(response).get("id"))
        with TASK_FILE.open("x", encoding="utf-8") as saved:
            saved.write(task_id + "\n")
    except (OSError, ValueError) as error:
        status = f"HTTP {error.code}. " if isinstance(error, HTTPError) else ""
        raise ValueError(status + "Submission unconfirmed. Check EVA and submission.json before retrying.") from error
    print("Saved task.id:", task_id)


def retry_delay(value):
    if value and value.isascii() and value.isdecimal() and len(value) <= 9:
        return max(1, int(value))
    try:
        return max(1, parsedate_to_datetime(value).timestamp() - time.time())
    except (TypeError, ValueError, OverflowError):
        return 10


def video_response(path, key):
    url = ENDPOINT + path + "/content"
    redirect = None
    try:
        return request(path + "/content", key, timeout=90)
    except HTTPError as error:
        if error.code not in (301, 302, 303, 307, 308) or not error.headers.get("Location"):
            raise
        redirect = error.headers["Location"]
        error.close()
    # EVA may redirect to a signed delivery link. Follow it without the bearer token.
    for _ in range(4):
        url = urljoin(url, redirect)
        target = urlsplit(url)
        if target.scheme != "https" or not target.hostname or target.username or target.password:
            raise ValueError("Expected an HTTPS video delivery URL without inline credentials.")
        try:
            return OPENER.open(Request(url), timeout=90)
        except HTTPError as error:
            if error.code not in (301, 302, 303, 307, 308) or not error.headers.get("Location"):
                raise
            redirect = error.headers["Location"]
            error.close()
    raise ValueError("Too many video delivery redirects.")


def download(path, key, output):
    # Use a temporary file in the same directory, then create the final name without overwriting.
    with video_response(path, key) as response:
        if response.status != 200 or response.headers.get_content_type() not in ("video/mp4", "application/octet-stream"):
            raise ValueError("EVA did not return an MP4 download.")
        with tempfile.NamedTemporaryFile(dir=output.parent) as part:
            shutil.copyfileobj(response, part)
            part.flush()
            if not part.tell():
                raise ValueError("Received an empty video. Recover again using the same task ID.")
            length = response.headers.get("Content-Length")
            if length and length.isdecimal() and part.tell() != int(length):
                raise ValueError("Incomplete download. Recover again using the same task ID.")
            os.link(part.name, output)
    print("Saved", output)


def recover(task_id, key):
    path = "/" + quote(valid_task_id(task_id), safe="")
    output = Path(task_id + ".mp4")
    if output.exists():
        raise ValueError(f"Output already exists: {output}")
    for attempt in range(24):
        delay = 5
        try:
            with request(path, key) as response:
                task = json.load(response)
        except HTTPError as error:
            if error.code == 429:
                delay = retry_delay(error.headers.get("Retry-After"))
            elif error.code not in (500, 502, 503, 504):
                raise
        except (TimeoutError, URLError):
            pass
        else:
            status = task.get("status")
            if status == "completed":
                download(path, key, output)
                return
            if status == "failed":
                raise ValueError("Task failed. Check the error field for this task ID in EVA.")
            if status not in ("queued", "in_progress"):
                raise ValueError("Unexpected task status. Check the same ID in EVA.")
            print(status)
        if delay > 60:
            raise ValueError(f"Wait {delay:.0f} seconds, then recover with the same task ID.")
        if attempt < 23:
            time.sleep(delay)
    raise ValueError("Polling limit reached. Recover again with the same task ID later.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("preview", "submit", "recover"), nargs="?", default="preview")
    parser.add_argument("--request", type=Path, default=SAMPLE, help="JSON request for preview or submit")
    parser.add_argument("--task-id", help="Existing EVA task ID for recover, defaults to task.id")
    args = parser.parse_args()

    try:
        if args.command != "recover":
            body = args.request.read_bytes()
            if json.loads(body).get("model") != "seedance-2-5-second-line-l":
                raise ValueError("Expected the Seedance 2.5 L model ID in the request JSON.")
            if args.command == "preview":
                print(body.decode("utf-8").strip())
                return
        key = os.environ.get("EVA_API_KEY")
        if not key:
            raise ValueError("Set EVA_API_KEY before making a live request.")
        if args.command == "submit":
            submit(body, key, os.environ.get("REQUEST_ID"))
        else:
            task_id = args.task_id or TASK_FILE.read_text(encoding="utf-8").strip()
            recover(task_id, key)
    except HTTPError as error:
        parser.exit(1, f"HTTP {error.code}. Check the original task in EVA.\n")
    except (OSError, ValueError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
