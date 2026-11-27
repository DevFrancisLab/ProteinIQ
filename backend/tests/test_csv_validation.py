import pytest

from research.importer import FileValidationError, read_csv, validate
from tests.conftest import rows_to_csv


def run(rows, fieldnames=None):
    return validate(read_csv(rows_to_csv(rows, fieldnames)))


def test_valid_file_has_no_errors(valid_rows):
    res = run(valid_rows)
    assert res.rows_read == 40 and len(res.valid_rows) == 40 and res.rejected == 0
    cov = res.coverage()
    assert cov["respondents"] == 40 and cov["tasks"] == 320


def test_three_bad_rows_are_reported_exactly(valid_rows):
    rows = [dict(r) for r in valid_rows]
    rows[0]["task_3"] = ""          # row 2: missing value
    rows[4]["block"] = "7"          # row 6: bad block
    rows[9]["task_1"] = "maybe"     # row 11: bad answer
    res = run(rows)
    assert res.rejected == 3
    assert {(e["row"], e["column"]) for e in res.errors} == {(2, "task_3"), (6, "block"), (11, "task_1")}
    assert {e["message"] for e in res.errors if e["row"] == 2} == {"Missing value"}
    assert len(res.valid_rows) == 37


def test_duplicate_respondent_rejected_second_occurrence(valid_rows):
    rows = [dict(r) for r in valid_rows]
    rows[5]["respondent_code"] = rows[1]["respondent_code"]
    res = run(rows)
    dup = [e for e in res.errors if e["column"] == "respondent_code"]
    assert len(dup) == 1 and dup[0]["row"] == 7 and "row 3" in dup[0]["message"]


def test_missing_required_column_is_file_error(valid_rows):
    rows = [{k: v for k, v in r.items() if k != "task_8"} for r in valid_rows]
    with pytest.raises(FileValidationError, match="task_8"):
        run(rows)


def test_identifier_columns_dropped_and_forms_headers_mapped(valid_rows):
    rows = []
    for r in valid_rows[:5]:
        row = {"Timestamp": "2026/11/01", "Email Address": "x@y.z", "Full name": "Someone",
               "Respondent code": r["respondent_code"], "Block": r["block"]}
        for t in range(1, 9):
            ans = r[f"task_{t}"]
            row[f"Task {t}"] = "None of these" if ans == "none" else f"Option {ans}"
        rows.append(row)
    res = run(rows)
    assert res.rejected == 0 and len(res.valid_rows) == 5
    assert set(res.dropped_columns) == {"Email Address", "Full name"}
    assert "Timestamp" in res.ignored_columns
    assert "email" not in str(res.valid_rows)


def test_optional_value_warning_and_straight_lining(valid_rows):
    rows = [dict(r) for r in valid_rows[:3]]
    rows[0]["age_band"] = "teen"
    for t in range(1, 9):
        rows[1][f"task_{t}"] = "A"
    res = run(rows)
    assert res.rejected == 0
    msgs = {(w["row"], w["message"].split(" ")[0]) for w in res.warnings}
    assert (2, "Unrecognised") in msgs and (3, "Chose") in msgs
    assert res.valid_rows[0]["age_band"] == ""


def test_non_utf8_and_oversize(settings):
    with pytest.raises(FileValidationError):
        read_csv(b"\xff\xfe\x00bad")
    settings.RESEARCH_MAX_UPLOAD_BYTES = 10
    with pytest.raises(FileValidationError) as exc:
        read_csv(b"respondent_code,block\n" * 5)
    assert exc.value.status == 413
