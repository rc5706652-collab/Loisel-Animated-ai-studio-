import json
import unittest
from unittest.mock import Mock
from app import Handler, ROOT

class TestPreview(unittest.TestCase):
    def route(self, path, head=False):
        h = object.__new__(Handler)
        h.path = path
        h.respond = Mock()
        h.serve(head)
        return h.respond.call_args.args
    def test_home(self):
        code, body, kind, _ = self.route("/")
        self.assertEqual(code, 200)
        self.assertIn(b"Every story", body)
        self.assertIn(b"Enter the studio", body)
        self.assertIn(b"Generation engine in development", body)
    def test_css(self):
        code, body, kind, _ = self.route("/style.css")
        self.assertEqual(code, 200)
        self.assertIn(b"perspective:650px", body)
        self.assertIn(b"prefers-reduced-motion", body)
    def test_js(self):
        code, body, kind, _ = self.route("/studio.js")
        self.assertEqual(code, 200)
        self.assertIn(b"validateBrief", body)
        self.assertIn(b"localStorage", body)
    def test_health(self):
        code, body, kind, _ = self.route("/api/health")
        self.assertEqual(code, 200)
        self.assertFalse(json.loads(body)["generation_enabled"])
    def test_unknown(self):
        self.assertEqual(self.route("/README.md")[0], 404)
    def test_head(self):
        self.assertTrue(self.route("/", True)[3])
    def test_policy(self):
        page = (ROOT/"index.html").read_text()
        for term in ("10 <small>videos","35 <small>videos","Every 48 hours","5 free quality rejections","at least 10 followers","Hindi","English","Kannada"):
            self.assertIn(term, page)
    def test_reference(self):
        page=(ROOT/"index.html").read_text()
        self.assertIn("stays on this device", page)
        self.assertIn("Saving a brief does not generate a video", page)
if __name__ == "__main__":
    unittest.main()
