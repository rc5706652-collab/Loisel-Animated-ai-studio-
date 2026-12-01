import unittest,os,base64
from unittest.mock import patch
import neural_jobs as n
class TestJobs(unittest.TestCase):
    def setUp(self): n.JOB=None
    def tearDown(self): n.JOB=None
    def test_disabled_by_default(self):
        with patch.dict(os.environ,{},clear=True): self.assertFalse(n.enabled())
    def test_worker_and_account(self):
        with patch.dict(os.environ,{"NEURAL_WORKER_TOKEN":"x"*32,"NEURAL_ALLOWED_SUBS":"a,b"},clear=True):
            self.assertTrue(n.allowed("a"));self.assertFalse(n.allowed("c"))
            self.assertTrue(n.worker_ok("Bearer "+"x"*32));self.assertFalse(n.worker_ok("bad"))
    def test_consent_and_input(self):
        for data in ({"prompt":"a","style":"cinematic"},{"prompt":"","style":"cinematic","consent":True},{"prompt":"a","style":"invalid","consent":True},{"prompt":"a","style":"cinematic","consent":True,"reference":"broken"}):
            with self.assertRaises(ValueError): n.request_data(data)
    def test_queue_and_ownership(self):
        d=n.submit("a",{"prompt":"warrior fights tiger","style":"cinematic","consent":True})
        self.assertIsNone(n.status("b",d["id"]))
        with self.assertRaises(RuntimeError): n.submit("b",{"prompt":"test","style":"puppet","consent":True})
        j=n.claim();self.assertIsNone(n.claim())
        self.assertEqual(j["prompt"],"warrior fights tiger")
        with self.assertRaises(RuntimeError): n.finish({"id":j["id"],"claim":"bad","success":False})
        raw=b"\x00\x00\x00\x18ftyp"+b"x"*24
        n.finish({"id":j["id"],"claim":j["claim"],"success":True,"video":base64.b64encode(raw).decode()})
        self.assertEqual(n.video("a",j["id"]),raw);self.assertIsNone(n.video("b",j["id"]))
    def test_failed_is_not_video(self):
        d=n.submit("a",{"prompt":"test","style":"horror","consent":True})
        j=n.claim();n.finish({"id":j["id"],"claim":j["claim"],"success":False})
        self.assertEqual(n.status("a",d["id"])["state"],"failed");self.assertIsNone(n.video("a",d["id"]))
