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
        self.assertIn(b"Enter demo studio", body)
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
    def test_public_studio(self):
        for path in ("/","/studio"):
            code,body,*_=self.route(path)
            self.assertEqual(code,200)
            self.assertIn(b'id="brief"',body)
            self.assertIn(b'Generate demo video',body)
            self.assertIn(b'/engine.js',body)
            self.assertNotIn(b'google',body.lower())
            self.assertNotIn(b'id="generate" disabled',body)
    def test_legacy_login_redirect(self):
        for path in ("/signin","/auth/google","/auth/google/callback","/draft"):
            result=self.route(path)
            self.assertEqual(result[0],303)
            self.assertIn(("Location","/studio"),result[4])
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
    def test_public_services(self):
        code,body,*_=self.route("/services")
        self.assertEqual(code,200)
        self.assertIn(b'Video Generation',body)
        self.assertNotIn(b'Sign out',body)
    def test_demo_script(self):
        code,body,*_=self.route("/demo-studio.js")
        self.assertEqual(code,200)
        self.assertIn(b'recordLocal',body)
        self.assertIn(b'Demo video ready',body)
        self.assertNotIn(b'/api/neural',body)
    def test_neural_disabled_even_for_signed_in_user(self):
        with patch("auth.session",return_value={"sub":"test"}),patch("neural_jobs.enabled",return_value=True):
            code,body,*_=self.route("/api/neural/availability")
            self.assertEqual(code,200)
            self.assertFalse(json.loads(body)["enabled"])
            self.assertEqual(self.route("/api/neural/video?id=x")[0],503)
    def test_neural_post_disabled(self):
        for path in ("/api/neural/submit","/api/neural/claim","/api/neural/finish"):
            h=object.__new__(Handler)
            h.path=path
            h.headers={}
            h.respond=Mock()
            h.do_POST()
            self.assertEqual(h.respond.call_args.args[0],503)
    def test_demo_health(self):
        value=json.loads(self.route("/api/health")[1])
        self.assertTrue(value["public_demo"])
        self.assertFalse(value["authentication_required"])
        self.assertFalse(value["neural_pilot_configured"])
    def test_illustrated_upgrade(self):
        page=self.route("/studio")[1]
        self.assertNotIn(b'id="style"',page)
        self.assertIn(b'illustrated',page.lower())
        engine=self.route("/engine.js")[1]
        self.assertIn(b'function scenePose',engine)
        self.assertIn(b'a.kind==="tiger"',engine)
        self.assertTrue(json.loads(self.route("/api/health")[1])["illustrated_demo_v2"])
    def test_traditional_puppet_style(self):
        self.assertIn(b'/puppet.js',self.route("/studio")[1])
        self.assertIn(b'return "puppet"',self.route("/engine.js")[1])
        self.assertIn(b'/puppet.js',self.route("/studio")[1])
        code,body,*_=self.route("/puppet.js")
        self.assertEqual(code,200)
        self.assertIn(b'function renderPuppet',body)
        self.assertIn(b'function puppetPose',body)
        self.assertTrue(json.loads(self.route("/api/health")[1])["traditional_puppet_rig"])
    def test_heritage_battlefield(self):
        self.assertIn(b'/heritage.js',self.route("/studio")[1])
        self.assertIn(b'renderHeritageBattle',self.route("/heritage.js")[1])
        self.assertIn(b'blindfold',self.route("/puppet.js")[1])
        self.assertTrue(json.loads(self.route("/api/health")[1])["heritage_battlefield"])
    def test_layered_artwork_integrity(self):
        import hashlib
        code,raw,*_=self.route("/artwork.json")
        self.assertEqual(code,200)
        self.assertEqual(hashlib.sha256(raw).hexdigest(),"e78a2bbd32b49a1c1c9553a28c65b0d244fbebfea32bbe7fcdaf9f9970e814ad")
        data=json.loads(raw)
        for key in ("queen_upper","queen_fore","queen_head","queen_head_visible","warrior_upper","warrior_fore","warrior_leg","warrior_head"):
            self.assertIn("<svg",data[key]["svg"])
        self.assertIn("arm1",data["queen_layers"])
    def test_layered_routes_and_formats(self):
        page=self.route("/studio")[1]
        self.assertIn(b'id="orientation"',page)
        self.assertIn(b'9:16',page)
        self.assertIn(b'16:9',page)
        self.assertIn(b'/layered.js',page)
        self.assertIn(b'LayeredHeritage',self.route("/layered.js")[1])
        self.assertEqual(json.loads(self.route("/api/health")[1])["aspect_ratios"],["9:16","16:9"])
    def test_heritage_action_timeline(self):
        page=self.route("/studio")[1]

        code=self.route("/layered.js")[1]
        self.assertIn(b'function motionPlan',code)
        self.assertIn(b'function pose',code)
        self.assertTrue(json.loads(self.route("/api/health")[1])["heritage_action_timeline"])
    def test_heritage_duel_preview(self):

        self.assertIn(b'function duelPose',self.route("/layered.js")[1])
        self.assertTrue(json.loads(self.route("/api/health")[1])["heritage_duel_preview"])
    def test_heritage_cast_variants(self):

        self.assertIn(b'function castPlan',self.route("/layered.js")[1])
        self.assertIn(b'function heldProp',self.route("/layered.js")[1])
        self.assertTrue(json.loads(self.route("/api/health")[1])["heritage_cast_variants"])
    def test_fast_motion(self):

        self.assertTrue(json.loads(self.route("/api/health")[1])["heritage_fast_motion"])
        self.assertIn(b'legSwing',self.route("/layered.js")[1])
    def test_jump_motion(self):

        self.assertTrue(json.loads(self.route("/api/health")[1])["heritage_jump_motion"])
        self.assertIn(b'ballistic-shaped arc',self.route("/layered.js")[1])
    def test_scene_narration(self):
        page=self.route("/studio")[1]
        self.assertIn(b'id="voice-prepare"',page)
        self.assertIn(b'/narration.js',page)
        self.assertIn(b'am_michael',self.route("/narration-worker.js")[1])
        self.assertIn(b'SceneNarration.fit',self.route("/engine.js")[1])
        health=json.loads(self.route("/api/health")[1])
        self.assertTrue(health["scene_narration_mixer"])
        self.assertFalse(health["tts_inference_verified"])
    def test_narration_guard(self):
        self.assertIn(b'id="voice-required"',self.route("/studio")[1])
        self.assertIn(b"Narrated export requires audio",self.route("/narration.js")[1])
        self.assertTrue(json.loads(self.route("/api/health")[1])["narration_required_guard"])
    def test_cinematic_camera(self):
        page=self.route("/studio")[1]

        self.assertNotIn(b'id="voice-required" type="checkbox" checked',page)
        self.assertIn(b"function cameraAt",self.route("/layered.js")[1])
        self.assertTrue(json.loads(self.route("/api/health")[1])["cinematic_camera_engine"])
    def test_dynamic_character_physics(self):
        page=self.route("/studio")[1]

        self.assertIn(b"function secondary",self.route("/layered.js")[1])
        self.assertTrue(json.loads(self.route("/api/health")[1])["dynamic_character_physics"])
    def test_comedy_preview(self):
        page=self.route("/studio")[1]
        self.assertNotIn(b'value="comedy"',page)
        self.assertIn(b'/comedy.js',page)
        self.assertIn(b'Comedy2D',self.route("/comedy.js")[1])
        self.assertTrue(json.loads(self.route("/api/health")[1])["comedy_2d_preview"])
    def test_prompt_style_routing(self):
        page=self.route("/studio")[1]
        self.assertNotIn(b'id="style"',page)
        self.assertIn(b"Describe your animation style",page)
        self.assertIn(b"detectAnimationStyle",self.route("/engine.js")[1])
        self.assertNotIn(b'$("style")',self.route("/demo-studio.js")[1])
        self.assertNotIn(b'$("style")',self.route("/narration.js")[1])
        self.assertTrue(json.loads(self.route("/api/health")[1])["prompt_style_routing"])
    def test_comedy_object_actions(self):
        self.assertTrue(json.loads(self.route("/api/health")[1])["comedy_object_actions"])
        self.assertIn(b"function armTo",self.route("/comedy.js")[1])
    def test_comedy_prompt_parser(self):
        self.assertTrue(json.loads(self.route("/api/health")[1])["comedy_prompt_parser"])
        self.assertIn(b"stripDirections",self.route("/comedy.js")[1])
        self.assertNotIn(b'id="style"',self.route("/studio")[1])
    def test_shared_action_engine(self):
        self.assertIn(b'/action-core.js',self.route("/studio")[1])
        self.assertIn(b'function sequence',self.route("/action-core.js")[1])
        self.assertIn(b'ActionCore.jump',self.route("/layered.js")[1])
        self.assertIn(b'ActionCore.jump',self.route("/comedy.js")[1])
        self.assertTrue(json.loads(self.route("/api/health")[1])["shared_action_engine"])
    def test_basic_action_batch(self):
        self.assertTrue(json.loads(self.route("/api/health")[1])["basic_action_batch"])
        self.assertIn(b"function basicMatches",self.route("/action-core.js")[1])
        self.assertIn(b"ActionCore.basic(",self.route("/layered.js")[1])
        self.assertIn(b"ActionCore.basic(",self.route("/comedy.js")[1])
    def test_grounded_comedy_rig(self):
        self.assertTrue(json.loads(self.route("/api/health")[1])["grounded_comedy_rig"])
        self.assertIn(b"function groundedRig",self.route("/comedy.js")[1])
        self.assertIn(b"function legJoint",self.route("/action-core.js")[1])
    def test_anime_rig_preview(self):
        self.assertIn(b'/anime.js',self.route("/studio")[1])
        self.assertNotIn(b'id="style"',self.route("/studio")[1])
        self.assertIn(b'Anime2D',self.route("/anime.js")[1])
        self.assertIn(b'Anime2D.compile',self.route("/engine.js")[1])
        self.assertTrue(json.loads(self.route("/api/health")[1])["anime_rig_preview"])
if __name__ == "__main__":
    unittest.main()
