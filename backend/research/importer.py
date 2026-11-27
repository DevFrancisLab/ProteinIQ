"""CSV import and validation for choice-survey responses.

Format: docs/DATA_STRATEGY.md §4. Rules: §5.
Rows are numbered as in a spreadsheet: the header is row 1, the first response is row 2.
"""

from __future__ import annotations

import io
import re
from dataclasses import dataclass, field
from typing import Any

import pandas as pd
from django.conf import settings
from django.db import transaction

from ml_engine.design import TASKS_PER_BLOCK, load_design

from .models import ChoiceTask, ConsumerResponse, ResearchDataset

TASK_COLUMNS = [f"task_{i}" for i in range(1, TASKS_PER_BLOCK + 1)]
REQUIRED_COLUMNS = ["respondent_code", "block", *TASK_COLUMNS]
OPTIONAL_COLUMNS = {
    "age_band": {"18-24", "25-34", "35-44", "45-54", "55+"},
    "region": None,  # free text, max 60 chars
    "meat_frequency": {"daily", "weekly", "monthly", "rarely"},
}
IGNORED_KNOWN = {"timestamp"}  # Google Forms adds this
IDENTIFIER_PATTERN = re.compile(r"name|e-?mail|phone|mobile|tel", re.IGNORECASE)
ANSWER_MAP = {
    "a": "A", "option a": "A", "product a": "A",
    "b": "B", "option b": "B", "product b": "B",
    "none": "none", "none of these": "none", "neither": "none",
}
PREVIEW_ROWS = 20


class FileValidationError(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.message = message
        self.status = status


@dataclass
class ValidationResult:
    rows_read: int = 0
    valid_rows: list[dict[str, Any]] = field(default_factory=list)
    errors: list[dict[str, Any]] = field(default_factory=list)
    warnings: list[dict[str, Any]] = field(default_factory=list)
    dropped_columns: list[str] = field(default_factory=list)
    ignored_columns: list[str] = field(default_factory=list)
    preview: list[dict[str, Any]] = field(default_factory=list)

    @property
    def rejected(self) -> int:
        return len({e["row"] for e in self.errors})

    def coverage(self) -> dict[str, Any]:
        design = load_design()
        per_block: dict[str, int] = {}
        levels: dict[str, dict[str, int]] = {}
        n_tasks = n_none = 0
        for r in self.valid_rows:
            per_block[str(r["block"])] = per_block.get(str(r["block"]), 0) + 1
            for t, col in enumerate(TASK_COLUMNS, start=1):
                n_tasks += 1
                n_none += r[col] == "none"
                for alt in design[(r["block"], t)]:
                    for k, v in alt.items():
                        key = str(int(v)) if isinstance(v, float) else str(v)
                        levels.setdefault(k, {})[key] = levels.setdefault(k, {}).get(key, 0) + 1
        return {
            "respondents": len(self.valid_rows),
            "tasks": n_tasks,
            "respondents_per_block": per_block,
            "none_rate": (n_none / n_tasks) if n_tasks else None,
            "levels": levels,
        }


def _normalise_header(h: str) -> str:
    h = str(h).strip().lower()
    h = re.sub(r"[\s\-]+", "_", h)
    return re.sub(r"[^a-z0-9_+]", "", h)


def read_csv(raw: bytes) -> pd.DataFrame:
    if len(raw) > settings.RESEARCH_MAX_UPLOAD_BYTES:
        raise FileValidationError(
            f"File is larger than {settings.RESEARCH_MAX_UPLOAD_BYTES // (1024 * 1024)} MB.", status=413
        )
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise FileValidationError("File is not UTF-8 text. Export the sheet as CSV (UTF-8).") from exc
    try:
        df = pd.read_csv(io.StringIO(text), dtype=str, keep_default_na=False, skipinitialspace=True)
    except (pd.errors.ParserError, pd.errors.EmptyDataError) as exc:
        raise FileValidationError(f"Could not read the CSV: {exc}") from exc
    if len(df) > settings.RESEARCH_MAX_ROWS:
        raise FileValidationError(f"File has {len(df)} rows. The limit is {settings.RESEARCH_MAX_ROWS}.", status=413)
    return df


def validate(df: pd.DataFrame) -> ValidationResult:
    result = ValidationResult(rows_read=len(df))
    rename: dict[str, str] = {}
    for col in df.columns:
        norm = _normalise_header(col)
        if norm in REQUIRED_COLUMNS or norm in OPTIONAL_COLUMNS:
            rename[col] = norm
        elif IDENTIFIER_PATTERN.search(norm):
            result.dropped_columns.append(str(col))
        else:
            result.ignored_columns.append(str(col))
    df = df[list(rename)].rename(columns=rename)
    if df.columns.duplicated().any():
        dupes = sorted(set(df.columns[df.columns.duplicated()]))
        raise FileValidationError(f"Duplicate columns after normalising headers: {', '.join(dupes)}.")
    missing = [c for c in REQUIRED_COLUMNS if c not in df.columns]
    if missing:
        raise FileValidationError(f"Missing required columns: {', '.join(missing)}.")
    if df.empty:
        raise FileValidationError("The file has a header but no responses.")

    blocks = {b for b, _ in load_design()}
    seen_codes: dict[str, int] = {}
    for idx, rec in enumerate(df.to_dict("records")):
        row_no = idx + 2
        errs: list[dict[str, Any]] = []
        warns: list[dict[str, Any]] = []
        clean: dict[str, Any] = {"source_row": row_no}

        code = str(rec["respondent_code"]).strip()
        if not code:
            errs.append({"row": row_no, "column": "respondent_code", "message": "Missing value"})
        elif len(code) > 60:
            errs.append({"row": row_no, "column": "respondent_code", "message": "Longer than 60 characters"})
        elif code in seen_codes:
            errs.append({"row": row_no, "column": "respondent_code",
                         "message": f"Duplicate respondent code (first seen on row {seen_codes[code]})"})
        else:
            seen_codes[code] = row_no
        clean["respondent_code"] = code

        block_raw = str(rec["block"]).strip()
        if not block_raw:
            errs.append({"row": row_no, "column": "block", "message": "Missing value"})
        elif not block_raw.isdigit() or int(block_raw) not in blocks:
            errs.append({"row": row_no, "column": "block",
                         "message": f"Block must be one of {', '.join(str(b) for b in sorted(blocks))}"})
        else:
            clean["block"] = int(block_raw)

        for col in TASK_COLUMNS:
            raw = str(rec[col]).strip()
            if not raw:
                errs.append({"row": row_no, "column": col, "message": "Missing value"})
                continue
            ans = ANSWER_MAP.get(raw.lower())
            if ans is None:
                errs.append({"row": row_no, "column": col,
                             "message": f"Answer {raw!r} is not A, B or None of these"})
            else:
                clean[col] = ans

        for col, allowed in OPTIONAL_COLUMNS.items():
            val = str(rec.get(col, "")).strip()
            if not val:
                clean[col] = ""
                continue
            if allowed is not None and val.lower() not in allowed:
                warns.append({"row": row_no, "column": col, "message": "Unrecognised value, set to empty"})
                clean[col] = ""
            elif allowed is None and len(val) > 60:
                warns.append({"row": row_no, "column": col, "message": "Longer than 60 characters, set to empty"})
                clean[col] = ""
            else:
                clean[col] = val.lower() if allowed is not None else val

        if not errs:
            answers = [clean[c] for c in TASK_COLUMNS]
            if all(a == "none" for a in answers):
                warns.append({"row": row_no, "column": None, "message": "Chose 'None of these' on every task"})
            elif len(set(answers)) == 1:
                warns.append({"row": row_no, "column": None,
                              "message": f"Chose option {answers[0]} on every task (possible straight-lining)"})
            result.valid_rows.append(clean)

        result.errors.extend(errs)
        result.warnings.extend(warns)
        if len(result.preview) < PREVIEW_ROWS:
            result.preview.append({
                "row": row_no,
                "status": "rejected" if errs else ("warning" if warns else "valid"),
                "values": {k: rec.get(k, "") for k in [*REQUIRED_COLUMNS, *OPTIONAL_COLUMNS] if k in rec},
                "messages": [e["message"] for e in errs + warns],
            })
    return result


@transaction.atomic
def commit(result: ValidationResult, *, name: str, data_type: str, source: str, source_citation: str = "",
           design_version: str = "soy_mince_v1", collection_method: str = "",
           metadata: dict[str, Any] | None = None) -> ResearchDataset:
    """Write valid rows in one transaction. Nothing is written if any step fails."""
    design = load_design()
    if result.errors and result.valid_rows:
        status = ResearchDataset.ValidationStatus.PARTIAL
    elif result.warnings:
        status = ResearchDataset.ValidationStatus.VALID_WITH_WARNINGS
    else:
        status = ResearchDataset.ValidationStatus.VALID
    meta = dict(metadata or {})
    meta.update({"rows_read": result.rows_read, "rejected_rows": result.rejected,
                 "dropped_columns": result.dropped_columns})
    dataset = ResearchDataset.objects.create(
        name=name, data_type=data_type, source=source, source_citation=source_citation,
        design_version=design_version, collection_method=collection_method, metadata=meta,
        n_respondents=len(result.valid_rows), n_tasks=len(result.valid_rows) * len(TASK_COLUMNS),
        validation_status=status,
    )
    responses = ConsumerResponse.objects.bulk_create([
        ConsumerResponse(
            dataset=dataset, respondent_code=r["respondent_code"], block=r["block"],
            age_band=r["age_band"], region=r["region"], meat_frequency=r["meat_frequency"],
            source_row=r["source_row"],
        )
        for r in result.valid_rows
    ])
    tasks = []
    for resp, r in zip(responses, result.valid_rows):
        for t, col in enumerate(TASK_COLUMNS, start=1):
            ans = r[col]
            tasks.append(ChoiceTask(response=resp, task_number=t, alternatives=design[(r["block"], t)],
                                    selected=ans, is_none=ans == "none"))
    ChoiceTask.objects.bulk_create(tasks)
    return dataset
