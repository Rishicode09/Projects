"""
Regression tests.

Runs with pytest if you have it, or on its own:

    python test_model.py
    pytest -q

Each test here corresponds to a defect that actually occurred, so a failure
means a real behaviour has regressed, not that a number moved slightly.
"""

import io
import sys
import warnings

import numpy as np
import pandas as pd

from car_depreciation_model import (AGE_COL, MILEAGE_COL, PRICE_COL,
                                    AstraDepreciationModel, load_astra_csv)


def _csv(text: str, tmp_name: str) -> str:
    """Write a CSV literal to the scratch area and return its path."""
    import tempfile, os
    path = os.path.join(tempfile.gettempdir(), tmp_name)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(text)
    return path


def _sample() -> pd.DataFrame:
    return load_astra_csv(verbose=False)


# --------------------------------------------------------------------------
# Defects that actually happened
# --------------------------------------------------------------------------
def test_prices_typed_with_currency_symbols_are_read():
    """'£7,995' used to raise TypeError: '<=' not supported between str and int."""
    path = _csv("model,reg_year,mileage,asking_price_gbp\n"
                'Vauxhall Astra,2019,"58,000","£7,995"\n'
                "Volkswagen Golf,2020,42000,13250\n", "t_currency.csv")
    df = load_astra_csv(path, verbose=False)
    assert len(df) == 2
    assert pd.api.types.is_numeric_dtype(df[PRICE_COL])
    assert sorted(df[PRICE_COL]) == [7995, 13250]
    assert sorted(df[MILEAGE_COL]) == [42000, 58000]


def test_case_and_whitespace_variants_are_one_car():
    """'Golf', 'golf ' and 'GOLF' used to become three separate groups."""
    path = _csv("model,reg_year,mileage,asking_price_gbp,fuel\n"
                "Vauxhall Astra ,2019,58000,7995,Petrol\n"
                "vauxhall astra,2021,30000,11500,petrol\n"
                "Volkswagen Golf,2020,42000,13250,Diesel\n"
                "VOLKSWAGEN GOLF,2018,75000,8995,Diesel \n", "t_case.csv")
    df = load_astra_csv(path, verbose=False)
    assert df["model"].nunique() == 2, sorted(df["model"].unique())
    assert df["fuel"].nunique() == 2, sorted(df["fuel"].unique())


def test_duplicate_index_does_not_break_fit():
    """pd.concat of two files gives a repeated index; fit used to raise."""
    base = _sample()
    dup = pd.concat([base.head(40), base.head(40)])
    assert not dup.index.is_unique
    model = AstraDepreciationModel(4.5).fit(dup, warn_on_bounds=False)
    assert np.isfinite(model.params_["V0"])


def test_r2_is_nan_not_negative_infinity_when_prices_are_flat():
    """Zero price variance divides by zero; R² came out as -inf."""
    base = _sample().copy()
    base[PRICE_COL] = 9000
    model = AstraDepreciationModel(4.5).fit(base, warn_on_bounds=False)
    assert np.isnan(model.metrics_["R2"])


def test_blank_categorical_is_unknown_not_the_string_nan():
    path = _csv("model,reg_year,mileage,asking_price_gbp,trim\n"
                "Vauxhall Astra,2019,58000,7995,\n"
                "Vauxhall Astra,2020,40000,9500,SRi\n", "t_blank.csv")
    df = load_astra_csv(path, verbose=False)
    assert set(df["trim"]) == {"Unknown", "SRi"}


def test_literal_none_is_a_category_not_a_missing_value():
    """pandas treats the string 'None' as NaN by default."""
    path = _csv("model,reg_year,mileage,asking_price_gbp,service_history\n"
                "Vauxhall Astra,2019,58000,7995,None\n"
                "Vauxhall Astra,2020,40000,9500,Full\n", "t_none.csv")
    df = load_astra_csv(path, verbose=False)
    assert set(df["service_history"]) == {"None", "Full"}


# --------------------------------------------------------------------------
# Core invariants
# --------------------------------------------------------------------------
def test_price_falls_with_age_and_with_mileage():
    model = AstraDepreciationModel(4.5).fit(_sample(), warn_on_bounds=False)
    by_age = model.predict(pd.DataFrame(
        {AGE_COL: np.arange(0, 11.0), "mileage_10k": np.full(11, 5.0)}))
    by_miles = model.predict(pd.DataFrame(
        {AGE_COL: np.full(11, 5.0), "mileage_10k": np.linspace(1, 20, 11)}))
    assert np.all(np.diff(by_age) < 0)
    assert np.all(np.diff(by_miles) < 0)


def test_multipliers_are_normalised_around_one():
    model = AstraDepreciationModel(4.5).fit(_sample(), warn_on_bounds=False)
    df = model.train_
    for col, levels in model.multipliers_.items():
        geo_mean = np.exp(np.mean(np.log(df[col].map(levels).astype(float))))
        assert abs(geo_mean - 1.0) < 1e-6, (col, geo_mean)


def test_prediction_interval_is_reproducible_and_ordered():
    model = AstraDepreciationModel(4.5).fit(_sample(), warn_on_bounds=False)
    head = model.train_.head(8)
    a = model.predict_with_uncertainty(head, n_bootstrap=50, random_state=1)
    b = model.predict_with_uncertainty(head, n_bootstrap=50, random_state=1)
    assert np.allclose(a["lower"], b["lower"]) and np.allclose(a["upper"], b["upper"])
    assert np.all(a["lower"] <= a["mean"]) and np.all(a["mean"] <= a["upper"])


def test_predict_before_fit_raises():
    try:
        AstraDepreciationModel().predict(_sample())
    except RuntimeError:
        return
    raise AssertionError("predict() before fit() should raise RuntimeError")


def test_unseen_category_falls_back_instead_of_crashing():
    model = AstraDepreciationModel(4.5).fit(_sample(), warn_on_bounds=False)
    value = model.predict_car(3, 30_000, trim="NoSuchTrim", fuel="Petrol")
    assert np.isfinite(value) and value > 0


def test_sample_fit_matches_the_documented_numbers():
    """The README quotes these; if they move, the README is wrong."""
    model = AstraDepreciationModel(4.5).fit(_sample(), warn_on_bounds=False)
    assert abs(model.params_["V0"] - 28_321) < 50
    assert abs(model.metrics_["R2"] - 0.991) < 0.002
    assert abs(model.metrics_["MAPE"] - 4.4) < 0.2


if __name__ == "__main__":
    warnings.simplefilter("ignore")
    tests = [(n, f) for n, f in sorted(globals().items())
             if n.startswith("test_") and callable(f)]
    failed = 0
    for name, fn in tests:
        try:
            fn()
            print(f"  PASS  {name}")
        except Exception as exc:                       # noqa: BLE001 - a test runner
            failed += 1
            print(f"  FAIL  {name}: {type(exc).__name__}: {exc}")
    print(f"\n{len(tests) - failed}/{len(tests)} passed")
    sys.exit(1 if failed else 0)
