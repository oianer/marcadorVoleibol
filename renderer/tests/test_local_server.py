import http.client
import socket

import pytest

from volleyscore_renderer.local_server import LocalServer

VIDEO = bytes(range(256)) * 4000


@pytest.fixture
def folder(tmp_path):
    interface = tmp_path / "interface"
    (interface / "assets").mkdir(parents=True)
    (interface / "index.html").write_text("<p>Inicio</p>", encoding="utf-8")
    (interface / "assets" / "main.js").write_text("1", encoding="utf-8")
    (tmp_path / "secreto.txt").write_text("secreto", encoding="utf-8")
    return tmp_path


@pytest.fixture
def server(folder):
    local = LocalServer(folder / "interface")
    yield local
    local.close()


def get(server, path, method="GET", **headers):
    connection = http.client.HTTPConnection(server.host, timeout=10)
    try:
        connection.request(method, path, headers={"Host": server.host} | headers)
        response = connection.getresponse()
        return response, response.read()
    finally:
        connection.close()


def test_interface(server):
    response, body = get(server, f"/{server.code}/app/index.html?desktop")
    assert (response.status, body) == (200, b"<p>Inicio</p>")
    response, _ = get(server, f"/{server.code}/app/assets/main.js")
    assert response.headers["Content-Type"].startswith("text/javascript")


@pytest.mark.parametrize("path", [
    "/", "/app/index.html", "//app/index.html", "/{wrong}/app/index.html", "/%C3%B1/app/index.html", "/video",
    "/{code}", "/{code}/", "/{code}/app", "/{code}/app/", "/{code}/app/assets",
])  # fmt: skip
def test_without_the_code_or_without_a_file(server, folder, path):
    server.video = folder / "secreto.txt"
    wrong = "x" * len(server.code)
    assert get(server, path.format(code=server.code, wrong=wrong))[0].status == 404


def test_each_start_has_its_own_code(server, folder):
    other = LocalServer(folder / "interface")
    try:
        assert other.code != server.code and len(server.code) > 30
    finally:
        other.close()


@pytest.mark.parametrize("rest", [
    "../secreto.txt", "%2e%2e/secreto.txt", "..%2fsecreto.txt", "..%5csecreto.txt",
    "assets/../../secreto.txt",
    "{absolute}", "/{absolute}", "//localhost/c$/windows/win.ini", "%5c%5clocalhost%5cc$%5cwindows%5cwin.ini",
    "index.html::$DATA", "index.html%00", "NUL", "con",
])  # fmt: skip
def test_outside_the_folder(server, folder, rest):
    absolute = (folder / "secreto.txt").as_posix()
    response, body = get(server, f"/{server.code}/app/{rest.format(absolute=absolute)}")
    assert (response.status, body) == (404, b"")


@pytest.mark.parametrize("host", ["localhost:{port}", "evil.example:{port}", "127.0.0.1", "evil.example", ""])
def test_another_host(server, host):
    port = server.host.rpartition(":")[2]
    response, _ = get(server, f"/{server.code}/app/index.html", Host=host.format(port=port))
    assert response.status == 403


def test_two_hosts(server):
    with socket.create_connection(server.host.split(":")) as client:
        target = f"/{server.code}/app/index.html"
        client.sendall(f"GET {target} HTTP/1.1\r\nHost: {server.host}\r\nHost: evil\r\n\r\n".encode())
        assert b" 403 " in client.recv(100)


def test_only_from_this_computer(server):
    assert server._server.server_address[0] == "127.0.0.1"


def test_other_pages_cannot_read_it(server):
    response, _ = get(server, f"/{server.code}/app/index.html", Origin="https://evil.example")
    assert "Access-Control-Allow-Origin" not in response.headers
    assert response.headers["Cross-Origin-Resource-Policy"] == "same-origin"


@pytest.fixture
def video(server, folder):
    path = folder / "Peñón 1.mp4"
    path.write_bytes(VIDEO)
    server.video = path
    return f"/{server.code}/video"


def test_video(server, video):
    response, body = get(server, video)
    assert response.status == 200 and body == VIDEO
    assert response.headers["Content-Type"] == "video/mp4"
    assert response.headers["Accept-Ranges"] == "bytes"
    response, body = get(server, video, "HEAD")
    assert response.headers["Content-Length"] == str(len(VIDEO)) and body == b""


@pytest.mark.parametrize("asked, start, end", [
    ("bytes=0-", 0, len(VIDEO)),
    ("bytes=0-0", 0, 1),
    ("bytes=1000-1999", 1000, 2000),
    ("bytes=700000-99999999", 700000, len(VIDEO)),
    ("bytes=-10", len(VIDEO) - 10, len(VIDEO)),
    ("bytes=-99999999", 0, len(VIDEO)),
])  # fmt: skip
def test_part_of_the_video(server, video, asked, start, end):
    response, body = get(server, video, Range=asked)
    assert response.status == 206 and body == VIDEO[start:end]
    assert response.headers["Content-Range"] == f"bytes {start}-{end - 1}/{len(VIDEO)}"


@pytest.mark.parametrize("asked", [f"bytes={len(VIDEO)}-", "bytes=-0"])
def test_part_that_does_not_exist(server, video, asked):
    response, _ = get(server, video, Range=asked)
    assert response.status == 416
    assert response.headers["Content-Range"] == f"bytes */{len(VIDEO)}"


@pytest.mark.parametrize("asked", ["bytes=", "bytes=-", "bytes=5-2", "bytes=0-1,3-4", "lines=1-2"])
def test_range_not_understood(server, video, asked):
    response, body = get(server, video, Range=asked)
    assert response.status == 200 and body == VIDEO


def test_video_that_is_gone(server, video):
    server.video.unlink()
    assert get(server, video)[0].status == 404


def test_empty_video(server, video):
    server.video.write_bytes(b"")
    assert get(server, video)[0].status == 200
    assert get(server, video, Range="bytes=0-")[0].status == 416


def test_playing_another_video(server, folder):
    first, second = folder / "Peñón.mp4", folder / "set 2.mp4"
    first.write_bytes(b"first")
    second.write_bytes(b"second")
    old = server.play(first)
    new = server.play(second)
    # A new address each time, so that the window loads it again.
    assert old != new
    assert get(server, new.removeprefix(f"http://{server.host}"))[1] == b"second"
