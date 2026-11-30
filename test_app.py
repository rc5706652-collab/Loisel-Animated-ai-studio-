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
        self.assertIn(b"Local procedural draft", body)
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
        self.assertTrue(json.loads(body)["generation_enabled"])
        self.assertFalse(json.loads(body)["neural_generation_verified"])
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
        self.assertIn("style matching and narration are not yet connected", page)
    def test_engine(self):
        code, body, kind, _ = self.route("/engine.js")
        self.assertEqual(code, 200)
        self.assertIn(b"compileScenes", body)
        self.assertIn(b"MediaRecorder", body)
        self.assertIn(b"createMediaStreamDestination", body)
    def test_generation_controls(self):
        page = (ROOT/"index.html").read_text()
        for term in ('id="generate"', 'id="cancel"', 'id="result-video"', 'id="download-video"'):
            self.assertIn(term, page)
    def test_director_routes(self):
        for path, term in (("/director-core.js", b"parseDirector"), ("/director-ui.js", b"director-consent"), ("/director-worker.js", b"Qwen2.5-0.5B-Instruct")):
            self.assertIn(term, self.route(path)[1])
    def test_director_disclosure(self):
        page = (ROOT/"index.html").read_text()
        self.assertIn("does not generate video, voice", page)
        self.assertIn("approximately 786 MB", page)
    def test_health_neural_status(self):
        value=json.loads(self.route("/api/health")[1])
        self.assertTrue(value["director_experimental"])
        self.assertFalse(value["director_inference_verified"])
if __name__ == "__main__":
    unittest.main()
