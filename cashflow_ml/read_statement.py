"""
Reading a bank statement CSV, defensively, in one place.

Banks export in whatever shape they feel like. This module turns any of the
common variations into one clean set of rows, and refuses -- loudly -- when it
finds something it cannot interpret.

The rule throughout: a figure we cannot read is an error, never a zero.
Silently treating "£3,200.00" as nothing produces a set of accounts that looks
perfectly reasonable and is wrong, which is far worse than a crash.
"""

from __future__ import annotations

import csv
import re
from datetime import date, datetime
from pathlib import Path

REQUIRED = ("date", "description", "paid in", "paid out", "counterparty")
OPTIONAL = ("property", "document")

# Day-first formats come first: these are UK bank exports. An ISO date is
# unambiguous so it can sit anywhere in the list.
DATE_FORMATS = (
    "%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y",
    "%Y-%m-%d", "%Y/%m/%d",
    "%d/%m/%y", "%d-%m-%y",
    "%d %b %Y", "%d %B %Y", "%d-%b-%Y", "%d-%b-%y",
)

# Everything a bank might wrap a number in.
CURRENCY = str.maketrans("", "", "£$€,   ")


class StatementError(Exception):
    """Something in the file cannot be read. The message says what and where."""


def sniff_delimiter(path: Path) -> str:
    """Comma, semicolon or tab.

    Excel on a machine with European regional settings writes semicolons, and
    that file read as comma-separated becomes one column with no usable
    headings.
    """
    with path.open(newline="", encoding="utf-8-sig") as handle:
        first = handle.readline()
    counts = {d: first.count(d) for d in (",", ";", "\t", "|")}
    best = max(counts, key=counts.get)
    return best if counts[best] else ","


def normalise_key(name: str) -> str:
    return re.sub(r"[\s_]+", " ", name.strip().lower())


def parse_amount(value: str, column: str, line: int) -> float:
    """A money cell to a number. Blank is zero; anything unreadable is an error."""
    if value is None:
        return 0.0
    text = str(value).strip()
    if not text or text in {"-", "--"}:
        return 0.0

    # (1,234.56) is the accounting way of writing a negative.
    negative = text.startswith("(") and text.endswith(")")
    if negative:
        text = text[1:-1]

    cleaned = text.translate(CURRENCY)
    # Trailing CR/DR markers some banks add.
    cleaned = re.sub(r"\s*(CR|DR)$", "", cleaned, flags=re.IGNORECASE)

    try:
        amount = float(cleaned)
    except ValueError:
        raise StatementError(
            f"line {line}: could not read {column} value {text!r}.\n"
            f"  Expected a number such as 3200 or 3,200.00 -- "
            f"remove any stray text from that cell."
        ) from None

    return -amount if negative else amount


def parse_date(value: str, line: int) -> date:
    """Try the formats a bank might use, in order, day-first."""
    text = str(value or "").strip()
    if not text:
        raise StatementError(f"line {line}: the date is blank.")

    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            continue

    raise StatementError(
        f"line {line}: could not read the date {text!r}.\n"
        f"  Supported formats include dd/mm/yyyy, yyyy-mm-dd and 01 Apr 2025."
    )


def read_statement(path: Path) -> tuple[list[dict], list[str]]:
    """Read and clean a statement. Returns (rows, warnings).

    Each row has: date (a real date), description, counterparty, property,
    document, paid_in, paid_out, amount. Warnings describe things that are
    odd but not fatal.
    """
    delimiter = sniff_delimiter(path)
    with path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle, delimiter=delimiter)
        raw = list(reader)
        headings = [normalise_key(h) for h in (reader.fieldnames or [])]

    if not headings:
        raise StatementError(f"{path.name} has no heading row.")

    missing = [c for c in REQUIRED if c not in headings]
    if missing:
        raise StatementError(
            f"{path.name} is missing these columns: {', '.join(missing)}.\n"
            f"  Found: {', '.join(headings)}\n"
            f"  Expected: {', '.join(REQUIRED + OPTIONAL)}"
            + (f"\n  (Read as {delimiter!r}-separated.)" if delimiter != "," else "")
        )

    if not raw:
        raise StatementError(f"{path.name} has headings but no transactions.")

    rows: list[dict] = []
    warnings: list[str] = []

    for index, record in enumerate(raw):
        line = index + 2          # +1 for the heading, +1 for 1-based counting
        clean = {normalise_key(k): (v or "") for k, v in record.items() if k}

        paid_in = parse_amount(clean.get("paid in"), "paid in", line)
        paid_out = parse_amount(clean.get("paid out"), "paid out", line)

        # A bank line is a receipt or a payment, never both.
        if paid_in and paid_out:
            warnings.append(
                f"line {line}: both paid in ({paid_in:,.2f}) and paid out "
                f"({paid_out:,.2f}) are filled in; treated as a net amount."
            )
        if paid_in < 0 or paid_out < 0:
            warnings.append(
                f"line {line}: a negative figure in a paid in / paid out "
                f"column. Check which way round this transaction goes."
            )

        description = clean.get("description", "").strip()
        if not description:
            warnings.append(f"line {line}: no description; it cannot be "
                            "categorised from its wording.")

        rows.append({
            "date": parse_date(clean.get("date"), line),
            "description": description,
            "counterparty": clean.get("counterparty", "").strip(),
            "property": clean.get("property", "").strip(),
            "document": clean.get("document", "").strip(),
            "paid_in": paid_in,
            "paid_out": paid_out,
            "amount": paid_in - paid_out,
        })

    if delimiter != ",":
        warnings.append(f"Read as {delimiter!r}-separated rather than comma.")

    return rows, warnings
