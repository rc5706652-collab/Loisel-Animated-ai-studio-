import json
import unittest
from unittest.mock import Mock, patch
import auth, os
from app import Handler, ROOT

class TestPreview(unittest.TestCase):
    def route(self, path, head=False):
        h = object.__new__(Handler)
        h.path = path
        h.headers = {}
        h.respond = Mock()
        h.serve(head)
        return h.respond.call_args.args
    def test_home(self):
        code, body, kind, _ = self.route("/welcome")
        self.assertEqual(code, 200)
        self.assertIn(b"Every story", body)
        self.assertIn(b"Continue with Google", body)
        self.assertNotIn(b'id="brief"', body)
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
        self.assertTrue(self.route("/welcome", True)[3])
    def test_policy(self):
        page = (ROOT/"index.html").read_text()
        for term in ("5 <small>videos","30 <small>videos","Every 24 hours","Every 48 hours","5 free quality rejections","at least 10 followers","Hindi","English","Kannada"):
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
    def test_policy_api(self):
        data=json.loads(self.route("/api/policy")[1])
        self.assertEqual(data["normal"],{"videos":5,"hours":24})
        self.assertEqual(data["creator"]["videos"],30)
        self.assertFalse(data["enforced"])
    def test_studio_gate(self):
        self.assertEqual(self.route("/studio")[0],303)
        with patch("auth.session",return_value={"sub":"test"}):
            self.assertIn(b'id="brief"',self.route("/studio")[1])
    def test_missing_auth_config(self):
        with patch.dict(os.environ,{},clear=True):
            code,body,*_=self.route("/signin")
            self.assertEqual(code,503)
            self.assertIn(b"not configured",body)
    def test_signed_session(self):
        env={"GOOGLE_CLIENT_ID":"test","GOOGLE_CLIENT_SECRET":"test","SESSION_SECRET":"a"*48}
        with patch.dict(os.environ,env,clear=True):
            token=auth.sign({"sub":"123"},"session",60)
            self.assertEqual(auth.verify(token,"session")["sub"],"123")
            self.assertIsNone(auth.verify(token+"x","session"))
            self.assertIsNone(auth.verify(token,"oauth"))
            self.assertIsNone(auth.verify(auth.sign({"sub":"123"},"session",-1),"session"))
    def test_oauth_state_rejects_before_network(self):
        env={"GOOGLE_CLIENT_ID":"test","GOOGLE_CLIENT_SECRET":"test","SESSION_SECRET":"a"*48}
        with patch.dict(os.environ,env,clear=True),patch("auth.fetch_json") as fetch:
            flow=auth.sign({"state":"good","verifier":"test"},"oauth",60)
            with self.assertRaises(ValueError): auth.finish("code","bad",flow)
            fetch.assert_not_called()
    def test_oauth_exchange_mock(self):
        env={"GOOGLE_CLIENT_ID":"test","GOOGLE_CLIENT_SECRET":"test","SESSION_SECRET":"a"*48}
        with patch.dict(os.environ,env,clear=True),patch("auth.fetch_json",side_effect=[{"access_token":"mock"},{"sub":"123","email_verified":True}]):
            flow=auth.sign({"state":"good","verifier":"test"},"oauth",60)
            result=auth.finish("code","good",flow)
            self.assertIn("HttpOnly",result)
            self.assertIn("Secure",result)
            self.assertIn("SameSite=Lax",result)
    def test_entry_is_account_page(self):
        with patch("auth.configured",return_value=True),patch("auth.session",return_value=None):
            for path in ("/","/signin"):
                code,body,*_=self.route(path)
                self.assertEqual(code,200)
                self.assertIn(b'account-glass',body)
                self.assertIn(b'href="/auth/google"',body)
                self.assertNotIn(b'id="brief"',body)
    def test_signed_in_entry(self):
        with patch("auth.session",return_value={"sub":"test"}):
            self.assertEqual(self.route("/")[0],303)
            self.assertEqual(self.route("/signin")[0],303)
    def test_services_gate(self):
        self.assertEqual(self.route("/services")[0],303)
        with patch("auth.session",return_value={"sub":"test"}):
            code,body,*_=self.route("/services")
            self.assertEqual(code,200)
            self.assertIn(b'Video Generation',body)
            self.assertIn(b'/studio#studio',body)
    def test_callback_services(self):
        with patch("auth.configured",return_value=True),patch("auth.finish",return_value="mock-cookie"):
            result=self.route("/auth/google/callback?code=test&state=test")
            self.assertEqual(result[0],303)
            self.assertIn(("Location","/services"),result[4])
    def test_account_style(self):
        self.assertIn(b"prefers-reduced-motion",self.route("/account.css")[1])
    def test_mobile_neural_page(self):
        with patch("auth.session",return_value={"sub":"test"}):
            code,body,*_=self.route("/studio")
            self.assertEqual(code,200)
            self.assertIn(b'Generate video',body)
            self.assertIn(b'/draft#studio',body)
            self.assertNotIn(b'/engine.js',body)
    def test_neural_status_requires_auth(self):
        self.assertEqual(self.route("/api/neural/availability")[0],401)
        with patch("auth.session",return_value={"sub":"test"}),patch("neural_jobs.allowed",return_value=False):
            code,body,*_=self.route("/api/neural/availability")
            self.assertEqual(code,200)
            self.assertFalse(json.loads(body)["enabled"])
            self.assertEqual(self.route("/api/neural/video?id=x")[0],403)
if __name__ == "__main__":
    unittest.main()
