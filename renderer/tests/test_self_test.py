from conftest import FIXTURES
from volleyscore_renderer.self_test import self_test


def test_generates_both_files_through_the_window(make_video, tmp_path):
    video = make_video("partido.mp4", "-preset", "ultrafast", seconds=60, size="640x360")
    folder = tmp_path / "salida"
    folder.mkdir()

    code = self_test([str(FIXTURES / "match.zip"), str(video), str(folder)], None)

    assert code == 0
    assert sorted(path.suffix for path in folder.iterdir()) == [".mov", ".mp4"]


def test_fails_without_a_dialog_if_it_cannot_generate(tmp_path):
    missing = str(tmp_path / "missing.zip")

    assert self_test([missing, str(tmp_path / "missing.mp4"), str(tmp_path)], None) == 1
