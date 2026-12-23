import importlib.util
import re
from datetime import datetime, timezone
from pathlib import Path
import unittest
from unittest.mock import patch

spec=importlib.util.spec_from_file_location('readiness',Path(__file__).with_name('backend-readiness.py'))
r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)

class DeploymentGates(unittest.TestCase):
    def test_every_function_in_the_deploy_loop_is_verified(self):
        script=Path(__file__).with_name("deploy-backend.sh").read_text()
        deployed=script.split("for flexs_function in ",1)[1].split("; do",1)[0].split()
        self.assertEqual(set(deployed), set(r.FUNCTIONS))
        for name in deployed:
            rows=[{'slug':slug,'status':'ACTIVE','verify_jwt':False} for slug in deployed if slug != name]
            with self.assertRaises(r.ReadinessError):r.check_functions(rows)

    def test_history_requires_the_exact_o10_release_set(self):
        versions = [
            *[f'2026010100{i:04d}' for i in range(74)],
            r.BASELINE_MIGRATION,
            *r.RELEASE_MIGRATIONS,
        ]
        self.assertEqual(len(versions), r.EXPECTED_MIGRATION_COUNT)
        release = set(r.RELEASE_MIGRATIONS)
        applied = [version for version in versions if version not in release]
        rows = [{'version': version} for version in applied]
        self.assertEqual(r.check_history(rows, versions), sorted(release))
        self.assertEqual(r.check_history([{'version': version} for version in versions], versions, True), [])

        rejected = [
            (rows[:-1], versions, False),  # expected pre-release baseline missing
            ([row for row in rows if row['version'] != versions[0]], versions, False),  # extra historical migration pending
            (rows + [{'version': r.RELEASE_MIGRATIONS[0]}], versions, False),  # only one O10 migration pending
            ([{'version': version} for version in versions], versions, False),  # no O10 release work pending
            (rows, versions, True),  # post-deploy proof cannot pass before both migrations
            (rows + [dict(rows[0])], versions, False),  # duplicate remote version
            (rows + [{'version': '20261206003000'}], versions, False),  # unknown remote version
            ([], versions, False),  # empty remote history
            ([{'version': None}], versions, False),  # malformed remote row
            (rows, versions + [versions[0]], False),  # duplicate local version
            (rows, versions + ['20261007000001'], False),  # non-release date-prefix migration
            (rows, versions + ['20261007'], False),  # malformed local version
            (rows, [], False),  # empty local inventory
            (rows, [v for v in versions if v not in release], False),  # O10 migration files missing
            (rows, versions + ['20260102000000'], False),  # unexpected 79th local migration
        ]
        for bad_rows, bad_versions, deployed in rejected:
            with self.subTest(rows=bad_rows, versions=bad_versions, deployed=deployed):
                with self.assertRaises(r.ReadinessError):
                    r.check_history(bad_rows, bad_versions, deployed)


    def test_backups_must_be_completed_recent_and_timezone_aware(self):
        now=datetime(2026,10,7,tzinfo=timezone.utc)
        self.assertIn('Completed',r.check_backup({'backups':[{'status':'COMPLETED','inserted_at':'2026-10-06T00:00:00Z'}]},now))
        for status,time in [('FAILED','2026-10-06T00:00:00Z'),('COMPLETED','2020-01-01T00:00:00Z'),('COMPLETED','2026-10-06'),('COMPLETED','2026-10-09T00:00:00Z'),('COMPLETED',1796519086),('COMPLETED',None),('COMPLETED',[])]:
            with self.assertRaises(r.ReadinessError):r.check_backup({'backups':[{'status':status,'inserted_at':time}]},now)
    def test_pitr_flag_without_a_recent_recovery_point_is_insufficient(self):
        now=datetime(2026,10,7,tzinfo=timezone.utc)
        with self.assertRaises(r.ReadinessError):r.check_backup({'pitr_enabled':True},now)
        self.assertIn('physical',r.check_backup({'pitr_enabled':True,'physical_backup_data':{'latest_physical_backup_date_unix':int(now.timestamp())}},now))
    def test_secret_check_uses_names_without_exposing_values(self):
        rows=[{'name':name,'value':'must-never-be-printed'} for name in r.SECRETS]
        self.assertNotIn('must-never',r.check_secrets(rows))
        self.assertNotIn('optional',r.check_secrets(rows+[{'name':name} for name in r.OPTIONAL_SECRETS]))
        self.assertIn('optional names not set',r.check_secrets(rows))
        self.assertIn('STRIPE_SECRET_KEY',r.SECRETS)
        with self.assertRaises(r.ReadinessError):r.check_secrets(rows[:-1])
    def test_deployed_functions_require_exact_unique_inventory_and_explicit_auth_settings(self):
        rows=[{'slug':name,'status':'ACTIVE','verify_jwt':False} for name in r.FUNCTIONS]
        self.assertIn('ACTIVE',r.check_functions(rows))
        for invalid in (rows[:-1], rows + [dict(rows[0])], rows + [None],
                        rows + [{'slug':'','status':'ACTIVE','verify_jwt':False}],
                        rows + [{'slug':'   ','status':'ACTIVE','verify_jwt':False}],
                        rows + [{'slug':'push-delivery','status':'ACTIVE','verify_jwt':False}]):
            with self.assertRaises(r.ReadinessError):r.check_functions(invalid)
        for field,value in (('status','PAUSED'),('verify_jwt',True),('verify_jwt',None)):
            invalid=[dict(row) for row in rows]
            invalid[0][field]=value
            with self.assertRaises(r.ReadinessError):r.check_functions(invalid)

    def test_function_inventory_matches_deploy_loop_exactly_and_in_order(self):
        script=Path(__file__).with_name('deploy-backend.sh').read_text()
        match=re.search(r'for flexs_function in (.+?); do',script,re.S)
        self.assertIsNotNone(match, 'deployment loop must remain explicit and testable')
        deployed=tuple(match.group(1).split())
        self.assertEqual(deployed,r.FUNCTIONS)
        self.assertEqual(len(deployed),len(set(deployed)))
    def test_both_workflows_typecheck_every_deployed_function_in_order(self):
        root=Path(__file__).resolve().parents[1]
        expected=[f'supabase/functions/{name}/index.ts' for name in r.FUNCTIONS]
        for path in expected:
            self.assertTrue((root/path).is_file(), f'missing function entrypoint: {path}')
        for filename in ('marketplace-checks.yml', 'deploy-backend.yml'):
            workflow=(root/'.github'/'workflows'/filename).read_text()
            with self.subTest(workflow=filename):
                checks=re.findall(r'^\s*- run: deno check ([^\n]+)$',workflow,re.M)
                self.assertEqual(len(checks),1, 'expected one explicit Deno check step')
                args=checks[0].split()
                self.assertEqual(args[:2], ['--node-modules-dir=none', '--no-lock'])
                self.assertEqual(args[2:], expected)
                self.assertEqual(len(args[2:]),len(set(args[2:])))
                self.assertIn('supabase/functions/push-delivery/index.ts',args)

    def test_management_errors_do_not_leak_tokens_or_response_bodies(self):
        with patch.object(r.subprocess,'run',return_value=type('Result',(),{'returncode':22,'stdout':'private body','stderr':'private token'})()):
            with self.assertRaises(r.ReadinessError) as error:r.api('private-token','secrets')
            self.assertNotIn('private-token',str(error.exception));self.assertNotIn('private body',str(error.exception))
        with self.assertRaises(r.ReadinessError):r.api('token\ninjected','secrets')
    def test_management_errors_name_the_http_status_and_successes_are_parsed(self):
        def answer(stdout,code=0):return type('Result',(),{'returncode':code,'stdout':stdout,'stderr':''})()
        for status,words in [('401','does not accept the access token'),('403','refuses this project'),('404','does not find this project'),('500','HTTP status 500'),('000','No answer')]:
            with patch.object(r.subprocess,'run',return_value=answer('{"message":"private body"}\n'+status)):
                with self.assertRaises(r.ReadinessError) as error:r.api('private-token','secrets')
                self.assertIn(words,str(error.exception));self.assertNotIn('private',str(error.exception))
        with patch.object(r.subprocess,'run',return_value=answer('[{"name":"A"}]\n200')):
            self.assertEqual(r.api('token','secrets'),[{'name':'A'}])
        with patch.object(r.subprocess,'run',return_value=answer('[]\n201')):
            self.assertEqual(r.api('token','database/query','select 1'),[])

    def test_web_push_is_deployable_but_vapid_material_stays_optional(self):
        self.assertIn('push-delivery',r.FUNCTIONS)
        self.assertIn('20261210010000',r.RELEASE_MIGRATIONS)
        self.assertTrue({'VAPID_PUBLIC_KEY','VAPID_PRIVATE_KEY','VAPID_SUBJECT'}.issubset(r.OPTIONAL_SECRETS))
        rows=[{'slug':name,'status':'ACTIVE','verify_jwt':False} for name in r.FUNCTIONS]
        self.assertIn('ACTIVE',r.check_functions(rows))

if __name__=='__main__':unittest.main()
