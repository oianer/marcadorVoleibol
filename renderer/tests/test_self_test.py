from volleyscore_renderer.self_test import self_test

# The rest is checked with the packaged program, which has the interface: see smoke-test.ps1.


def test_fails_without_a_dialog_if_it_cannot_start(tmp_path):
    missing = str(tmp_path / "missing.zip")

    assert self_test([missing]) == 1
