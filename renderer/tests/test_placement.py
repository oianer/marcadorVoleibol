import json

import pytest

from conftest import FIXTURES
from overlay_samples import make_project
from volleyscore_renderer.placement import Placement, place_scoreboard

CASES = json.loads((FIXTURES / "placement.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize("case", CASES, ids=[case["name"] for case in CASES])
def test_same_as_the_web(case):
    package = make_project(
        width=case["size"]["width"],
        height=case["size"]["height"],
        anchor=case["position"]["anchor"],
        offset_x=case["position"]["offsetX"],
        offset_y=case["position"]["offsetY"],
        scale=case["scale"],
    )
    placement = place_scoreboard(package, case["video"]["width"], case["video"]["height"])
    assert placement == Placement(**case["expected"])
