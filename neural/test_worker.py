import unittest,tempfile
from pathlib import Path
from neural.worker import validate,reference_file,build_command
class TestWorker(unittest.TestCase):
    def setUp(self):self.job={"id":"a"*32,"claim":"b"*64,"prompt":"warrior fights tiger","style":"cinematic"}
    def test_command(self):
        validate(self.job)
        cmd=build_command(self.job,Path("/tmp/job"),Path("/ltx"),Path("/venv/python"))
        self.assertEqual(cmd[cmd.index("--prompt")+1],self.job["prompt"])
        self.assertIn("benchmark",cmd)
        self.assertNotIn("--reference",cmd)
    def test_bad_job(self):
        for change in ({"id":"../x"},{"style":"unknown"},{"prompt":""},{"claim":"bad"}):
            with self.assertRaises(ValueError):validate({**self.job,**change})
    def test_bad_reference(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(ValueError):reference_file("YmFk",Path(d))
            self.assertIsNone(reference_file(None,Path(d)))
