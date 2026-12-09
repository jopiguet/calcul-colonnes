from scripts.download_bfs_pxweb import find_year_dimension, is_year_value


def test_year_dimension_detection() -> None:
    variables = [
        {"code": "Geschlecht", "text": "Sex", "values": ["M", "F"]},
        {"code": "Jahr", "text": "Year", "values": [str(y) for y in range(1971, 2026)]},
    ]
    assert find_year_dimension(variables)["code"] == "Jahr"


def test_year_value_detection() -> None:
    assert is_year_value("1948")
    assert is_year_value("2025")
    assert not is_year_value("Total")
    assert not is_year_value("01")
