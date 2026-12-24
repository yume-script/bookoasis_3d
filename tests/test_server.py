"""웹 서버를 실제로 띄워서: 로그인 전 차단, 첫 관리자·로그인, 관람자 권한, 배달 이벤트 토큰, 정적 화면."""
import json
import os
import shutil
import sqlite3
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
TMP = tempfile.mkdtemp(prefix="boa3d_test_")
DB = os.path.join(TMP, "bo_general.db")
os.environ.update({"DATA_DIR": os.path.join(TMP, "data"), "BOOKOASIS_DB_URL": "sqlite:///" + os.path.join(TMP, "bo_{db_type}.db"), "BOOKOASIS_DB_TYPES": "general,audiobook,video",
                   "LIB3D_EVENT_TOKEN": "evt-token", "UPDATE_CHECK_URL": "", "BOA3D_ENV_FILE": os.path.join(TMP, ".env")})

from boa3d import auth, lib3d, lib3d_ai, lib3d_events, lib3d_presence, web  # noqa: E402


def _db():
    con = sqlite3.connect(DB)
    con.executescript("""
        CREATE TABLE libraries (id INTEGER PRIMARY KEY, name TEXT, path TEXT);
        CREATE TABLE books (id INTEGER PRIMARY KEY, library_id INT, file_path TEXT, series_name TEXT, is_deleted INT,
                            cover_image TEXT, title TEXT, file_format TEXT);
        INSERT INTO libraries VALUES (1, '만화', '/x');
        INSERT INTO books (id, library_id, file_path, series_name, is_deleted, title, file_format)
            VALUES (1, 1, '/x/1.zip', '드래곤 라자', 0, '1권', 'zip');
    """)
    con.commit()
    con.close()
    # 새 BookOasis: 오디오북·비디오는 books가 비어 있고 따로 둔 표에 있다 (작품 하나 = 폴더 하나)
    for t, tb, n, sub in (("audiobook", "audiobooks", "total_tracks", "author TEXT, publisher TEXT"), ("video", "videos", "total_episodes", "genres TEXT")):
        folder = os.path.join(TMP, t, "작품")
        os.makedirs(folder)
        for i in (2, 1, 10):
            open(os.path.join(folder, "%d화.%s" % (i, "mp3" if t == "audiobook" else "mp4")), "wb").close()
        with open(os.path.join(folder, "poster.jpg"), "wb") as f:
            f.write(b"\xff\xd8" + b"p" * 500)
        con = sqlite3.connect(os.path.join(TMP, "bo_%s.db" % t))
        con.executescript("""
            CREATE TABLE libraries (id INTEGER PRIMARY KEY, name TEXT, path TEXT);
            CREATE TABLE books (id INTEGER PRIMARY KEY, library_id INT, file_path TEXT, series_name TEXT, is_deleted INT,
                                cover_image TEXT, title TEXT, file_format TEXT);
            CREATE TABLE %s (id INTEGER PRIMARY KEY, library_id INT, title TEXT, poster TEXT, description TEXT, folder_path TEXT,
                             is_deleted INT, %s INT, %s);
            INSERT INTO libraries VALUES (1, '보관함', '/x');""" % (tb, n, sub))
        con.executemany("INSERT INTO %s (id, library_id, title, poster, description, folder_path, is_deleted, %s) VALUES (?,1,?,?,'소개',?,?,3)" % (tb, n),
                        [(7, "작품", os.path.join(folder, "poster.jpg"), folder, 0), (8, "지운 작품", "", folder, 1),
                         (9, "바깥 포스터", os.path.join(TMP, "bo_general.db"), folder, 0)])
        con.commit()
        con.close()


class Client:
    def __init__(self, base):
        self.base, self.cookie = base, ""

    def req(self, path, body=None, headers=None):
        h = dict(headers or {})
        if self.cookie:
            h["Cookie"] = self.cookie
        data = None
        if body is not None:
            data = json.dumps(body).encode()
            h["Content-Type"] = "application/json"
        r = urllib.request.Request(self.base + path, data=data, headers=h, method="POST" if body is not None else "GET")

        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, *a, **k):
                return None
        try:
            resp = urllib.request.build_opener(NoRedirect).open(r, timeout=10)
        except urllib.error.HTTPError as e:
            resp = e
        sc = resp.headers.get("Set-Cookie")
        if sc:
            self.cookie = sc.split(";")[0]
        raw = resp.read()
        try:
            return resp.status if hasattr(resp, "status") else resp.code, json.loads(raw)
        except ValueError:
            return resp.status if hasattr(resp, "status") else resp.code, raw


class ServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        _db()
        cls.server = web.make_server("127.0.0.1", 0)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.base = "http://127.0.0.1:%d" % cls.server.server_address[1]

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        shutil.rmtree(TMP, ignore_errors=True)

    def test_flow(self):
        c = Client(self.base)
        code, body = c.req("/api/lib3d/data")
        self.assertEqual(code, 401)
        code, _ = c.req("/library3d")
        self.assertEqual(code, 302)
        self.assertTrue(c.req("/api/auth/state")[1]["setup"])
        code, body = c.req("/api/auth/setup", {"username": "admin", "password": "secret123"})
        self.assertEqual(code, 200, body)
        self.assertTrue(c.cookie.startswith("boa3d_session="))
        code, log = c.req("/api/changelog")
        self.assertTrue(code == 200 and log["text"].startswith("# 변경 내역") and ("## " + log["version"]) in log["text"])   # 지금 버전이 변경 내역에 있다
        code, mods = c.req("/api/modules")
        self.assertEqual((mods["lib3d"], mods["role"]), (True, "admin"))
        code, data = c.req("/api/lib3d/data")
        self.assertEqual(code, 200)
        self.assertEqual([lib["name"] for lib in data["libraries"]], ["만화", "보관함", "보관함"])
        code, page = c.req("/library3d")
        self.assertEqual(code, 200)
        self.assertIn(b"library3d/app.js", page)
        self.assertEqual(c.req("/library3d/sky/moon.webp")[0], 200)
        self.assertEqual(c.req("/library3d/sky/stars.json")[0], 200)
        self.assertEqual(c.req("/library3d/cex.webp")[0], 200)
        self.assertEqual(c.req("/library3d/cex-banner.webp")[0], 200)
        for name in ("mountain.bin", "spring.webp", "summer.webp", "autumn.webp", "winter.webp"):   # 바깥의 먼 산
            code, raw = c.req("/library3d/mountain/" + name)
            self.assertTrue(code == 200 and len(raw) > 50000, name)
        # 아무도 없어 쉬던 백그라운드 작업은 화면의 위치 소식으로 깨어난다
        t = threading.Thread(target=lib3d_presence.rest, args=(0.05, 30), daemon=True)
        t.start()
        t.join(0.3)
        self.assertTrue(t.is_alive())
        self.assertEqual(c.req("/api/lib3d/presence", {"cid": "w1", "floor": "general"})[0], 200)
        t.join(5)
        self.assertFalse(t.is_alive())
        self.assertEqual(c.req("/api/lib3d/leave", {"cid": "w1"})[0], 200)
        self.assertEqual(lib3d_presence.active_count(), 0)
        # 관람자
        self.assertEqual(c.req("/api/users", {"username": "guest", "password": "secret123", "role": "viewer"})[0], 200)
        v = Client(self.base)
        self.assertEqual(v.req("/api/auth/login", {"username": "guest", "password": "secret123"})[0], 200)
        self.assertEqual(v.req("/api/lib3d/data")[0], 200)
        self.assertEqual(v.req("/api/lib3d/agents")[0], 403)
        self.assertEqual(v.req("/api/users")[0], 403)
        self.assertEqual(v.req("/api/lib3d/settings", {"libraries": None})[0], 403)
        # 서가 배치
        self.assertEqual(c.req("/api/lib3d/data")[1].get("layout"), "library")
        code, body = c.req("/api/lib3d/settings", {"layout": "maze"})
        self.assertEqual(code, 200)
        self.assertEqual(body.get("layout"), "maze")
        code, body = c.req("/api/lib3d/settings", {"layout": "이상한값"})
        self.assertEqual(code, 200)
        self.assertEqual(body.get("layout"), "library")
        self.assertEqual(v.req("/api/lib3d/settings", {"layout": "maze"})[0], 403)

    def test_media_tables(self):
        """오디오북·비디오를 따로 둔 표에서: 층(보관함)·표지·트랙·열기"""
        for t in ("audiobook", "video"):
            lib = [x for x in lib3d.data(force=True)["libraries"] if x["db_type"] == t][0]
            self.assertEqual([(s["title"], s["count"], s["last"]) for s in lib["series"]], [("바깥 포스터", 3, 9), ("작품", 3, 7)])
            key = t + ":7"
            self.assertEqual([v["key"] for v in lib3d.volumes(key)], [key])
            info = lib3d.book_info(key)
            self.assertEqual([x["name"] for x in info["tracks"]], ["1화", "2화", "10화"])
            self.assertTrue(lib3d.media_file(key, 2)[0].endswith("10화.mp3" if t == "audiobook" else "10화.mp4"))
            self.assertTrue(lib3d.open_url(key)[1].endswith("작품"))
            self.assertGreater(len(lib3d.cover(key)[0]), 200)
            self.assertEqual(lib3d._poster_file(os.path.join(TMP, "bo_general.db"), os.path.join(TMP, t, "작품")), b"")   # 작품 폴더 밖은 읽지 않는다
            self.assertRaises(ValueError, lib3d.volumes, t + ":999")
        self.assertEqual(lib3d_ai._book_detail("audiobook", 7)["summary"], "소개")

    def test_events(self):
        c = Client(self.base)
        body = {"type": "delivery", "source": "webtoon", "items": [{"title": "웹툰", "kind": "webtoon"}], "from": "무시"}
        self.assertEqual(c.req("/api/lib3d/events", body, {"Authorization": "Bearer nope"})[0], 401)
        code, out = c.req("/api/lib3d/events", body, {"Authorization": "Bearer evt-token"})
        self.assertEqual(code, 200, out)
        row = [r for r in lib3d_events._rows() if r["id"] == out["id"]][0]
        self.assertEqual((row["src"], row["from"]), ("webtoon", ""))
        self.assertEqual(c.req("/api/lib3d/events", {"type": "nope"}, {"Authorization": "Bearer evt-token"})[0], 400)

    def test_cookie_name(self):
        self.assertEqual(auth.COOKIE, "boa3d_session")

    def test_public_stats(self):
        c = Client(self.base)   # 로그인 안 한 상태로도 집계는 열려 있다(이름 없이 숫자만)
        code, body = c.req("/api/lib3d/stats")
        self.assertEqual(code, 200, body)
        self.assertTrue(body["ok"])
        self.assertEqual(body["visitors"], 0)
        self.assertEqual(body["reading"], 0)
        with open(os.path.join(ROOT, "VERSION"), encoding="utf-8") as f:
            self.assertEqual(body["version"], json.load(f)["version"])   # 버전은 VERSION 파일 한 곳에서


if __name__ == "__main__":
    unittest.main()
