import numpy as np
import pytest

from ml_engine import clogit
from ml_engine.data_prep import build_choice_data
from ml_engine.design import load_design
from ml_engine.evaluate import grouped_holdout, grouped_kfold
from ml_engine.explain import attribute_importance, contributions
from ml_engine.features import SOY_MINCE_V1, encode_alternatives, validate_alternative
from ml_engine.pipeline import TrainedModel, predict, train_model
from ml_engine.synthetic import assumed_params, generate_responses

SPEC = SOY_MINCE_V1


def tasks_from_rows(rows):
    design = load_design()
    tasks = []
    for r in rows:
        for t in range(1, 9):
            ans = r[f"task_{t}"]
            tasks.append({
                "respondent": r["respondent_code"],
                "alternatives": design[(r["block"], t)],
                "selected": None if ans == "none" else "AB".index(ans),
            })
    return tasks


@pytest.fixture(scope="module")
def synthetic_tasks():
    return tasks_from_rows(generate_responses(n_respondents=120, seed=42))


@pytest.fixture(scope="module")
def model(synthetic_tasks):
    return train_model(SPEC, synthetic_tasks)


def alt(flavour="plain", texture="fine", pack=250, price=120.0):
    return {"flavour": flavour, "texture": texture, "pack_size_g": pack, "price_per_100g_kes": price}


# --- features ---------------------------------------------------------------

def test_encoder_feature_order_is_stable():
    assert SPEC.feature_names() == [
        "flavour=tomato_onion", "flavour=pilau_spice", "texture=coarse",
        "pack_size_g=500", "price_per_100g_kes",
    ]
    x = encode_alternatives(SPEC, [alt("pilau_spice", "coarse", 500, 150.0)])[0]
    np.testing.assert_allclose(x, [0, 1, 1, 1, 1.0])


def test_spec_round_trips_through_dict():
    from ml_engine.features import EncoderSpec
    assert EncoderSpec.from_dict(SPEC.to_dict()) == SPEC


def test_out_of_range_levels_are_rejected():
    errors = validate_alternative(SPEC, alt(flavour="beef", price=200.0))
    assert set(errors) == {"flavour", "price_per_100g_kes"}
    with pytest.raises(ValueError):
        encode_alternatives(SPEC, [alt(price=60.0)])


# --- likelihood -------------------------------------------------------------

def test_gradient_matches_finite_differences(synthetic_tasks):
    data, _ = build_choice_data(SPEC, synthetic_tasks[:200])
    rng = np.random.default_rng(1)
    params = rng.normal(size=SPEC.n_features + 1)
    _, grad = clogit.neg_log_likelihood(params, data, lam=0.1)
    num = np.zeros_like(params)
    h = 1e-6
    for i in range(len(params)):
        e = np.zeros_like(params)
        e[i] = h
        num[i] = (clogit.neg_log_likelihood(params + e, data, 0.1)[0]
                  - clogit.neg_log_likelihood(params - e, data, 0.1)[0]) / (2 * h)
    np.testing.assert_allclose(grad, num, rtol=1e-5, atol=1e-5)


def test_fit_recovers_known_coefficients_on_large_simulated_data():
    """Code-correctness check only: data simulated from fixed coefficients."""
    rng = np.random.default_rng(7)
    true = assumed_params(SPEC)
    T = 20000
    X = rng.normal(size=(T, 2, SPEC.n_features))
    mask = np.ones((T, 2), dtype=bool)
    P = clogit.probabilities(true, X, mask)
    y = np.array([rng.choice(3, p=p) for p in P])
    fitted = clogit.fit(clogit.ChoiceData(X, mask, y), lam=0.0)
    np.testing.assert_allclose(fitted.params, true, atol=0.06)


# --- leakage ----------------------------------------------------------------

def test_grouped_holdout_has_disjoint_respondents():
    resp = np.array([f"R{i // 8}" for i in range(800)], dtype=object)
    tr, te = grouped_holdout(resp, seed=3)
    assert set(resp[tr]).isdisjoint(set(resp[te]))
    assert len(tr) + len(te) == len(resp)
    # Every respondent's tasks stay together.
    for r in set(resp[te]):
        assert np.all(np.isin(np.where(resp == r)[0], te))


def test_grouped_kfold_has_disjoint_respondents_and_covers_all():
    resp = np.array([f"R{i // 8}" for i in range(320)], dtype=object)
    seen = set()
    for tr, te in grouped_kfold(resp, k=5, seed=0):
        assert set(resp[tr]).isdisjoint(set(resp[te]))
        seen |= set(resp[te])
    assert seen == set(resp)


def test_training_evaluation_reports_disjoint_split(model):
    split = model.evaluation["split"]
    assert split["method"] == "grouped_holdout"
    assert split["train_respondents"] + split["test_respondents"] == 120
    assert split["test_respondents"] == 24


def test_small_dataset_uses_grouped_cv():
    tasks = tasks_from_rows(generate_responses(n_respondents=40, seed=5))
    m = train_model(SPEC, tasks)
    assert m.evaluation["split"]["method"] == "grouped_kfold"
    assert "log_loss_sd" in m.evaluation["metrics"]["clogit"]


# --- training and prediction --------------------------------------------------

def test_model_beats_uniform_baseline_on_synthetic_holdout(model):
    m = model.evaluation["metrics"]
    assert m["clogit"]["log_loss"] < m["baseline_uniform"]["log_loss"]
    assert "binary_logistic_comparison" in m
    assert "baseline_frequency" in m


def test_training_is_deterministic(synthetic_tasks, model):
    again = train_model(SPEC, synthetic_tasks)
    np.testing.assert_allclose(again.coef, model.coef, atol=1e-8)
    assert again.data_hash == model.data_hash


def test_probabilities_sum_to_one_for_two_and_three_concepts(model):
    for alts in ([alt(), alt("tomato_onion")], [alt(), alt("tomato_onion"), alt("pilau_spice", "coarse", 500, 90.0)]):
        out = predict(model, alts)
        total = sum(r["choice_probability"] for r in out["results"]) + out["none_probability"]
        assert abs(total - 1.0) < 1e-9
        assert all(0.0 < r["choice_probability"] < 1.0 for r in out["results"])


def test_contributions_sum_to_utility(model):
    out = predict(model, [alt("tomato_onion", "coarse", 500, 90.0), alt()])
    for r in out["results"]:
        assert abs(sum(c["utility"] for c in r["contributions"]) + r["constant"] - r["utility"]) < 1e-9
    direct = contributions(SPEC, model.coef, alt("tomato_onion", "coarse", 500, 90.0))
    assert len(direct) == 4


def test_cheaper_price_raises_share_when_price_coefficient_negative(model):
    assert model.coefficients()["price_per_100g_kes"] < 0
    cheap = predict(model, [alt(price=90.0), alt()])["results"][0]["choice_probability"]
    dear = predict(model, [alt(price=150.0), alt()])["results"][0]["choice_probability"]
    assert cheap > dear


def test_attribute_importance_sums_to_100(model):
    imp = attribute_importance(SPEC, model.coef)
    assert abs(sum(i["importance_pct"] for i in imp) - 100.0) < 1e-9


def test_trained_model_round_trips(model):
    restored = TrainedModel.from_dict(model.to_dict())
    np.testing.assert_allclose(restored.params, model.params)
    assert restored.spec == model.spec


def test_enhanced_features_preserve_baseline_width_plus_interactions():
    from ml_engine.feature_engineering import enhanced_alternative_features

    rows = [alt("pilau_spice", "coarse", 500, 150.0), alt()]
    encoded = enhanced_alternative_features(SPEC, rows)
    assert encoded.shape == (2, SPEC.n_features + 4)


def test_residue_feature_encoder_is_a_fixed_vector_per_residue():
    from ml_engine.feature_engineering import encode_residue_window

    encoded = encode_residue_window("AD?")
    assert encoded.shape == (3, 5)
    np.testing.assert_allclose(encoded[2], np.zeros(5))


def test_market_simulation_is_bounded_and_reproducible(synthetic_tasks):
    from ml_engine.digital_twin import market_simulation
    from ml_engine.pipeline import train_model

    trained = train_model(SPEC, synthetic_tasks)
    result = market_simulation(
        trained.params,
        trained.spec,
        [alt(), alt("tomato_onion", "coarse", 500, 150.0)],
        n_sims=200,
        seed=7,
    )
    again = market_simulation(
        trained.params,
        trained.spec,
        [alt(), alt("tomato_onion", "coarse", 500, 150.0)],
        n_sims=200,
        seed=7,
    )
    first = [dat.__dict__ for dat in result["shares"]]
    second = [dat.__dict__ for dat in again["shares"]]
    assert first == second
    assert all(0 <= dat.lower_share <= dat.mean_share <= dat.upper_share <= 1
               for dat in result["shares"])


def test_choice_segments_require_enough_respondents(synthetic_tasks):
    from ml_engine.digital_twin import segment_choice_profiles

    result = segment_choice_profiles(synthetic_tasks, SPEC, k=3, seed=3)
    assert result["n_respondents"] == 120
    assert sum(segment["n_respondents"] for segment in result["segments"]) == 120


def test_bootstrap_choice_shares_are_bounded(synthetic_tasks):
    from ml_engine.digital_twin import bootstrap_choice_shares

    result = bootstrap_choice_shares(
        synthetic_tasks,
        SPEC,
        [alt(), alt("tomato_onion", "coarse", 500, 150.0)],
        n_bootstrap=100,
        seed=11,
    )
    assert result["n_bootstrap"] == 100
    assert len(result["shares"]) == 3
    for share in result["shares"]:
        assert 0 <= share["lower_95"] <= share["adoption_probability"] <= share["upper_95"] <= 1
