#!/usr/bin/env python3
"""Calculate a Seedance 2.6 cost from a local rates snapshot or pricing.json. No network is used."""

import argparse
import json
import math
from datetime import datetime, timezone
from pathlib import Path


IDS = {
    "standard": ("seedance-2-6", "seedance-2-6-second-line-l"),
    "flash": ("seedance-2-6-flash", "seedance-2-6-flash-second-line-l"),
}

SOURCES = {
    "standard": "https://www.eveapis.com/pricing/seedance-2-6-second-line-l",
    "flash": "https://www.eveapis.com/pricing/seedance-2-6-flash-second-line-l",
}

SIZES = {
    "standard": ("720p", "1080p", "4k"),
    "flash": ("720p", "1080p"),
}

NAMES = {
    "standard": "Seedance 2.6",
    "flash": "Seedance 2.6 Flash",
}

CNY_PER_USD_CREDIT = 7.3


def timestamp(value):
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed.astimezone(timezone.utc) if parsed.tzinfo else None
    except ValueError:
        return None


def finite_positive(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value) and value > 0


def pricing_model(catalog, variant):
    canonical, _ = IDS[variant]
    currency = catalog.get("currency")
    if currency not in ("CNY", "USD"):
        raise ValueError("pricing.json currency must be CNY or USD")
    if timestamp(catalog.get("checkedAt")) is None:
        raise ValueError("pricing.json checkedAt must be a valid date")
    rows = [item for item in catalog["rates"] if isinstance(item, dict) and item.get("id") == canonical]
    if not rows:
        return None
    allowed_sizes = SIZES[variant]
    tiers = {}
    limits = None
    for row in rows:
        if row.get("kind") != "video":
            raise ValueError(NAMES[variant] + " pricing.json kind must be video")
        outputs = row.get("outputs")
        if row.get("unit") != "second" or isinstance(outputs, bool) or outputs != 1:
            raise ValueError(NAMES[variant] + " pricing.json rows must bill one output by second")
        if row.get("source") != SOURCES[variant]:
            raise ValueError(NAMES[variant] + " pricing.json source must be exactly " + SOURCES[variant])
        field = "usd" if currency == "USD" else "cny"
        if not finite_positive(row.get(field)):
            raise ValueError(NAMES[variant] + " pricing.json " + field + " must be a finite positive number")
        cny = round(float(row["usd"]) * CNY_PER_USD_CREDIT, 7) if currency == "USD" else float(row["cny"])
        size = row.get("size").lower() if isinstance(row.get("size"), str) else ""
        if size not in allowed_sizes:
            raise ValueError(NAMES[variant] + " pricing.json has an unsupported size: " + str(row.get("size")))
        if size in tiers:
            raise ValueError(NAMES[variant] + " pricing.json repeats the " + size + " rate")
        minimum, maximum = row.get("minSeconds"), row.get("maxSeconds")
        if (
            not isinstance(minimum, int)
            or isinstance(minimum, bool)
            or not isinstance(maximum, int)
            or isinstance(maximum, bool)
            or minimum < 0
            or maximum <= minimum
        ):
            raise ValueError(NAMES[variant] + " pricing.json needs valid minSeconds and maxSeconds")
        if limits is None:
            limits = (minimum, maximum)
        elif limits != (minimum, maximum):
            raise ValueError(NAMES[variant] + " pricing.json rows use different duration limits")
        tiers[size] = {"size": size, "rate": cny, "input": 0, "meter": "seconds"}
    sizes = [size for size in allowed_sizes if size in tiers]
    minimum, maximum = limits
    return {
        "id": canonical,
        "kind": "video",
        "name": NAMES[variant],
        "sizes": sizes,
        "duration": [minimum, maximum],
        "direct": True,
        "group": "default",
        "url": SOURCES[variant],
        "checkedAt": catalog["checkedAt"],
        "rule": {
            "kind": "video",
            "sizes": sizes,
            "unit": "second",
            "min": minimum,
            "max": maximum,
            "reference": "included",
            "ignoreReferenceSeconds": True,
            "tiers": [tiers[size] for size in sizes],
        },
    }


def selected_model(catalog, variant):
    canonical, route = IDS[variant]
    if isinstance(catalog.get("rates"), list):
        return pricing_model(catalog, variant)
    models = catalog.get("models", [])
    selected = next(
        (
            item
            for item in models
            if item.get("id") == canonical and item.get("rule") and item.get("url") == SOURCES[variant]
        ),
        None,
    )
    if selected:
        return selected
    return next(
        (
            item
            for item in models
            if item.get("id") == route and item.get("rule") and item.get("url") == SOURCES[variant]
        ),
        None,
    )


def validate_rates(model, variant):
    tiers = (model.get("rule") or {}).get("tiers")
    if not isinstance(tiers, list) or not tiers:
        raise ValueError("Verified Seedance 2.6 " + variant + " rates must be finite positive numbers")
    for tier in tiers:
        if not isinstance(tier, dict) or not finite_positive(tier.get("rate")):
            raise ValueError("Verified Seedance 2.6 " + variant + " rates must be finite positive numbers")
        input_rate = tier.get("input", 0)
        if not isinstance(input_rate, (int, float)) or isinstance(input_rate, bool) or not math.isfinite(input_rate) or input_rate < 0:
            raise ValueError("Verified Seedance 2.6 " + variant + " input rates must be finite and non-negative")
        if "refRate" in tier and not finite_positive(tier["refRate"]):
            raise ValueError("Verified Seedance 2.6 " + variant + " reference rates must be finite positive numbers")


def calculate(options, catalog):
    if not isinstance(catalog, dict):
        raise ValueError("rates file must contain a JSON object")
    model = selected_model(catalog, options.model)
    if not model:
        raise ValueError("The rates file has no verified Seedance 2.6 " + options.model + " rule")
    validate_rates(model, options.model)
    rule = model["rule"]
    resolution = str(options.resolution).lower()
    minimum = rule.get("min", 4)
    maximum = rule.get("max", 30)
    if not minimum <= options.seconds <= maximum or not 1 <= options.count <= 100000 or not 1 <= options.attempts <= 20:
        raise ValueError("seconds, count or attempts is outside the supported range")
    if options.reference_seconds < 0:
        raise ValueError("reference seconds cannot be negative")
    tier = next((item for item in rule["tiers"] if item["size"] == resolution), None)
    if not tier:
        raise ValueError("resolution is not supported by this route")
    reference = options.reference_seconds
    if rule.get("roundReference") and 0 < reference < 2:
        raise ValueError("Flash reference duration must be zero or at least two seconds")
    if reference and rule.get("referenceSizes") and resolution not in rule["referenceSizes"]:
        raise ValueError("resolution does not support reference video on this route")
    if rule.get("reference") == "disabled" and reference:
        raise ValueError("reference video is disabled on this route")
    rounded = math.floor(reference + 0.5) if rule.get("roundReference") else reference
    rate = tier.get("refRate", tier["rate"]) if reference else tier["rate"]
    total = (rate * options.seconds + rounded * tier.get("input", 0)) * options.count * options.attempts
    checked = model.get("checkedAt") or catalog.get("checkedAt")
    checked_at = timestamp(checked)
    fresh = False if checked_at is None else 0 <= (datetime.now(timezone.utc) - checked_at).total_seconds() <= 48 * 3600
    source = catalog.get("source")
    historical = isinstance(source, dict) and isinstance(source.get("note"), str)
    estimate_cny = round(total, 7)
    estimate_usd = round(estimate_cny / CNY_PER_USD_CREDIT, 7)
    currency = catalog.get("currency") if catalog.get("currency") in ("CNY", "USD") else "CNY"
    return {
        "model": model.get("name") or NAMES[options.model],
        "routeId": IDS[options.model][1],
        "resolution": resolution,
        "seconds": options.seconds,
        "referenceSeconds": reference,
        "count": options.count,
        "attempts": options.attempts,
        "currency": currency,
        "estimate": estimate_usd if currency == "USD" else estimate_cny,
        "estimateCny": estimate_cny,
        "estimateUsd": estimate_usd,
        "checkedAt": checked,
        "fresh": fresh,
        "quoteStatus": "dated-offline-snapshot" if historical else "calculated-from-supplied-rates",
        "note": source["note"]
        if historical
        else "Provided rates were read locally. Historical snapshots are examples only; verify freshness before using the estimate.",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", choices=sorted(IDS), default="standard")
    parser.add_argument("--resolution", default="720p")
    parser.add_argument("--seconds", type=int, default=5)
    parser.add_argument("--reference-seconds", type=float, default=0)
    parser.add_argument("--count", type=int, default=1)
    parser.add_argument("--attempts", type=int, default=1)
    parser.add_argument("--rates", type=Path, default=Path(__file__).with_name("rates.snapshot.json"))
    options = parser.parse_args()
    try:
        catalog = json.loads(options.rates.read_text(encoding="utf-8"))
        print(json.dumps(calculate(options, catalog), indent=2, ensure_ascii=False))
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.exit(1, str(error) + "\n")


if __name__ == "__main__":
    main()
