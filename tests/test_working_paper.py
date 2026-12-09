import pytest

from scripts import build_working_paper as wp


def test_working_paper_is_current():
    rendered = wp.render(wp.TEMPLATE.read_text(encoding="utf-8"), wp.metrics())
    committed = wp.OUTPUT.read_text(encoding="utf-8")
    assert rendered == committed, "run: python scripts/build_working_paper.py"
    assert "{{" not in committed


def test_render_rejects_missing_and_unused_metrics():
    with pytest.raises(KeyError, match="without a metric"):
        wp.render("{{a}} {{b}}", {"a": "1"})
    with pytest.raises(KeyError, match="not used"):
        wp.render("{{a}}", {"a": "1", "b": "2"})
