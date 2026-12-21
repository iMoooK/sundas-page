#!/usr/bin/env python3
"""Print and validate a Seedance 2.6 request. This script never sends it."""

import argparse
import json


ROUTES = {
    "standard": "seedance-2-6-second-line-l",
    "seedance-2-6": "seedance-2-6-second-line-l",
    "flash": "seedance-2-6-flash-second-line-l",
    "seedance-2-6-flash": "seedance-2-6-flash-second-line-l",
}


def request(options):
    model = ROUTES[options.model]
    if not 4 <= options.seconds <= 30:
        raise ValueError("seconds must be from 4 to 30")
    sizes = ["720p", "1080p"] if "flash" in model else ["720p", "1080p", "4k"]
    if options.resolution not in sizes:
        raise ValueError("resolution for this variant must be one of: " + ", ".join(sizes))
    if options.aspect not in ("16:9", "9:16", "1:1"):
        raise ValueError("aspect must be 16:9, 9:16 or 1:1")
    prompt = options.prompt.strip()
    if not prompt or len(prompt) > 1500:
        raise ValueError("prompt must contain 1 to 1500 characters")
    return {
        "model": model,
        "prompt": prompt,
        "seconds": options.seconds,
        "resolution": options.resolution,
        "aspect_ratio": options.aspect,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", choices=sorted(ROUTES), default="standard")
    parser.add_argument("--seconds", type=int, default=5)
    parser.add_argument("--resolution", choices=("720p", "1080p", "4k"), default="720p")
    parser.add_argument("--aspect", default="16:9")
    parser.add_argument(
        "--prompt",
        default="A slow push-in on a celadon cup beside a window. Keep the handle on the right. No cuts.",
    )
    try:
        print(json.dumps(request(parser.parse_args()), indent=2))
    except ValueError as error:
        parser.exit(1, str(error) + "\n")


if __name__ == "__main__":
    main()
