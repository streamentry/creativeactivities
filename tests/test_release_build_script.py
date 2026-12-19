"""scripts/build_release.sh passes the telemetry build values to Flutter
through a private file, checks their shape and never prints them."""

import json
import os
import stat
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / 'scripts/build_release.sh'
# The public test key from the protocol vector. Not a real key.
TEST_KEY = 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8'
ENDPOINT = 'https://telemetry.example.test'

FAKE_FLUTTER = """#!/bin/sh
# Records how it was called and what the define file held, then succeeds.
printf '%s\\n' "$@" > "$RECORD_DIR/args"
for a in "$@"; do
  case "$a" in
    --dart-define-from-file=*)
      f=${a#--dart-define-from-file=}
      cp "$f" "$RECORD_DIR/defines.json"
      ls -l "$f" | cut -c1-10 > "$RECORD_DIR/mode"
      echo "$f" > "$RECORD_DIR/path" ;;
  esac
done
"""


class BuildReleaseScriptTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.addCleanup(lambda: subprocess.run(['rm', '-rf', str(self.dir)]))
        self.bin = self.dir / 'bin'
        self.bin.mkdir()
        flutter = self.bin / 'flutter'
        flutter.write_text(FAKE_FLUTTER)
        flutter.chmod(flutter.stat().st_mode | stat.S_IXUSR)
        self.record = self.dir / 'record'
        self.record.mkdir()

    def run_script(self, *args, **env):
        base = {
            'PATH': f'{self.bin}:/usr/bin:/bin',
            'RECORD_DIR': str(self.record),
            'TMPDIR': str(self.dir),
        }
        base.update(env)
        return subprocess.run(
            ['sh', str(SCRIPT), *args], env=base, capture_output=True,
            text=True, cwd=ROOT)

    def test_passes_the_values_in_a_private_file_and_removes_it(self):
        done = self.run_script(
            'appbundle', '--flavor', 'production',
            TELEMETRY_ENDPOINT=ENDPOINT, TELEMETRY_KEY=TEST_KEY)
        self.assertEqual(done.returncode, 0, done.stderr)
        args = (self.record / 'args').read_text().split()
        self.assertEqual(args[:2], ['build', 'appbundle'])
        self.assertIn('--release', args)
        self.assertIn('production', args)
        self.assertEqual(
            json.loads((self.record / 'defines.json').read_text()),
            {'TELEMETRY_ENDPOINT': ENDPOINT, 'TELEMETRY_KEY': TEST_KEY,
             'TELEMETRY_KID': 'v1'})
        self.assertEqual((self.record / 'mode').read_text().strip(), '-rw-------')
        self.assertFalse(Path((self.record / 'path').read_text().strip()).exists())

    def test_no_value_is_on_the_command_line_or_in_the_output(self):
        done = self.run_script(
            'apk', TELEMETRY_ENDPOINT=ENDPOINT, TELEMETRY_KEY=TEST_KEY,
            TELEMETRY_KID='v2')
        self.assertEqual(done.returncode, 0, done.stderr)
        args = (self.record / 'args').read_text()
        for secret in (TEST_KEY, ENDPOINT):
            self.assertNotIn(secret, args)
            self.assertNotIn(secret, done.stdout + done.stderr)
        defines = json.loads((self.record / 'defines.json').read_text())
        self.assertEqual(defines['TELEMETRY_KID'], 'v2')

    def test_refuses_missing_or_malformed_values_without_echoing_them(self):
        bad = {
            'no values at all': {},
            'http endpoint': {'TELEMETRY_ENDPOINT': 'http://x.test',
                              'TELEMETRY_KEY': TEST_KEY},
            'no key': {'TELEMETRY_ENDPOINT': ENDPOINT},
            'short key': {'TELEMETRY_ENDPOINT': ENDPOINT,
                          'TELEMETRY_KEY': TEST_KEY[:-1]},
            'padded key': {'TELEMETRY_ENDPOINT': ENDPOINT,
                           'TELEMETRY_KEY': TEST_KEY[:-1] + '='},
            'bad kid': {'TELEMETRY_ENDPOINT': ENDPOINT,
                        'TELEMETRY_KEY': TEST_KEY, 'TELEMETRY_KID': 'a b'},
        }
        for name, env in bad.items():
            with self.subTest(name):
                done = self.run_script('ios', **env)
                self.assertNotEqual(done.returncode, 0)
                self.assertFalse((self.record / 'args').exists())
                self.assertNotIn(TEST_KEY, done.stdout + done.stderr)

    def test_a_build_without_usage_statistics_must_say_so(self):
        done = self.run_script('apk', ALLOW_NO_TELEMETRY='1')
        self.assertEqual(done.returncode, 0, done.stderr)
        args = (self.record / 'args').read_text()
        self.assertNotIn('dart-define', args)

    def test_unknown_target_is_refused(self):
        done = self.run_script(
            'web', TELEMETRY_ENDPOINT=ENDPOINT, TELEMETRY_KEY=TEST_KEY)
        self.assertEqual(done.returncode, 2)


if __name__ == '__main__':
    unittest.main()
