import unittest
from agent_script import BoundedOutput, MaxOutputChars, execute_script


class AgentScriptTests(unittest.TestCase):
    def test_uses_shared_bpy_and_returns_json(self):
        bpy = type('Scene', (), {'value': 1})()
        result = execute_script('bpy.value += 2\nprint("changed")\nresult = {"value": bpy.value}', bpy)
        self.assertTrue(result['ok'])
        self.assertEqual(result['result'], {'value': 3})
        self.assertEqual(bpy.value, 3)
        self.assertIn('changed', result['stdout'])

    def test_partial_errors_are_explicit(self):
        result = execute_script('bpy.append(1)\nraise ValueError("partial")', [])
        self.assertFalse(result['ok'])
        self.assertTrue(result['partialChangesPossible'])
        self.assertIn('partial', result['error'])

    def test_limits_output_without_accumulating_empty_parts(self):
        output = BoundedOutput()
        output.write('x' * (MaxOutputChars + 100))
        for _ in range(10000):
            output.write('ignored')
        self.assertEqual(len(output.value()), MaxOutputChars)
        self.assertEqual(len(output.parts), 1)
        self.assertTrue(output.truncated)

    def test_bounds_code_result_and_nonfinite_json(self):
        with self.assertRaises(ValueError):
            execute_script('x' * 65537, None)
        for code in ['result = "x" * 65537', 'result = float("nan")', 'result = bpy']:
            self.assertFalse(execute_script(code, object())['ok'])

    def test_fresh_namespace(self):
        execute_script('private = 3', None)
        self.assertFalse(execute_script('result = private', None)['ok'])
