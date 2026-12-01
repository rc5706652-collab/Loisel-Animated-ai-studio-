import unittest
from pathlib import Path
from neural.runner import prompts,motion_command,WIDTH,HEIGHT,FPS,FRAMES,PROFILES
class TestNeuralContract(unittest.TestCase):
    def test_three_styles(self):
        for style in ("puppet","cinematic","horror"):
            art,motion=prompts("A lone warrior fighting a tiger",style)
            for prompt in (art,motion):
                self.assertIn("warrior",prompt)
                self.assertIn("tiger",prompt)
    def test_invalid(self):
        for brief,style in (("","cinematic"),("x"*1201,"cinematic"),("test","bad")):
            with self.assertRaises(ValueError): prompts(brief,style)
    def test_motion_only_receives_new_art(self):
        cmd=motion_command("python",Path("/ltx"),Path("/job/original-keyframe.png"),Path("/job/motion"),"fight",42,Path("/job/config.yaml"))
        self.assertEqual(cmd[cmd.index("--conditioning_media_paths")+1],"/job/original-keyframe.png")
        self.assertNotIn("reference", " ".join(cmd))
        self.assertIn("--prompt=fight",cmd)
    def test_frames(self):
        self.assertEqual((FRAMES-1)%8,0)
        self.assertAlmostEqual(FRAMES/FPS,5,delta=.1)
        self.assertEqual(WIDTH%32,0)
        self.assertEqual(HEIGHT%32,0)
    def test_smoke_profile(self):
        p=PROFILES["smoke"]
        cmd=motion_command("python",Path("/ltx"),Path("/job/art.png"),Path("/job/motion"),"fight",42,Path("/job/config.yaml"),p)
        self.assertEqual(cmd[cmd.index("--num_frames")+1],"49")
        self.assertEqual(cmd[cmd.index("--width")+1],"256")
        self.assertEqual(cmd[cmd.index("--height")+1],"448")
        self.assertAlmostEqual(p[3]/p[2],2,delta=.1)
if __name__=="__main__": unittest.main()
