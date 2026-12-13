"""Verify Git objects and record repository activity for human review."""

import argparse
from datetime import datetime, timezone
import hashlib
import html
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
from urllib import request

LEDGER_REF = 'refs/heads/qa-ledger'
MANIFEST = 'audit.json'
CHECKSUM = 'audit.sha256'


def git(*args, data=None, env=None):
    return subprocess.run(
        ['git', *args], input=data, stdout=subprocess.PIPE, check=True, env=env,
    ).stdout


def verify_object(kind, oid, data):
    actual = git('hash-object', '-t', kind, '--stdin', data=data).decode().strip()
    if actual != oid:
        raise ValueError(f'{kind} hash mismatch: expected {oid}, got {actual}')


def changes(base, head):
    args = ['diff-tree', '-r', '--raw', '--no-abbrev', '--no-renames', '--no-commit-id', '-z']
    if base is None:
        args.extend(['--root', head])
    else:
        args.extend([base, head])
    fields = git(*args).split(b'\0')
    for meta, name in zip(fields[0:-1:2], fields[1:-1:2]):
        old_mode, new_mode, old_oid, new_oid, status = meta[1:].decode().split()
        yield os.fsdecode(name), status, (old_mode, old_oid), (new_mode, new_oid)


def describe(entry, cache):
    mode, oid = entry
    if mode == '000000':
        return None
    if mode == '160000':
        return {'mode': mode, 'git_oid': oid, 'kind': 'gitlink'}
    if oid not in cache:
        data = git('cat-file', 'blob', oid)
        verify_object('blob', oid, data)
        kind = 'git_lfs_pointer' if data.startswith(b'version https://git-lfs.github.com/spec/v1\n') else 'blob'
        cache[oid] = {'git_oid': oid, 'kind': kind, 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)}
    return {'mode': mode, **cache[oid]}


def commit_record(oid, cache):
    verify_object('commit', oid, git('cat-file', 'commit', oid))
    fields = git('show', '-s', '--format=%T%x00%P%x00%an%x00%cn%x00%ct', oid).rstrip(b'\n').split(b'\0')
    tree, parents, author, committer, epoch = (field.decode('utf-8', 'replace') for field in fields)
    verify_object('tree', tree, git('cat-file', 'tree', tree))
    parents = parents.split()
    files = [
        {'path': path, 'status': status, 'before': describe(old, cache), 'after': describe(new, cache)}
        for path, status, old, new in changes(parents[0] if parents else None, oid)
    ]
    return {'commit': oid, 'tree': tree, 'parents': parents, 'author': author,
            'committer': committer, 'committed_unix': int(epoch), 'files': files}


def history(head, base=None):
    args = [head, f'^{base}'] if base else [head]
    return git('rev-list', '--reverse', '--date-order', *args).decode().splitlines()


def checksum_line(data):
    return f'{hashlib.sha256(data).hexdigest()}  {MANIFEST}\n'.encode()


def encode(manifest):
    return (json.dumps(manifest, ensure_ascii=True, indent=2, allow_nan=False) + '\n').encode()


def write_manifest(directory, manifest):
    directory.mkdir(parents=True, exist_ok=True)
    data = encode(manifest)
    (directory / MANIFEST).write_bytes(data)
    (directory / CHECKSUM).write_bytes(checksum_line(data))
    read_manifest(directory)


def read_manifest(directory):
    data = (directory / MANIFEST).read_bytes()
    if (directory / CHECKSUM).read_bytes() != checksum_line(data):
        raise ValueError('Audit manifest SHA-256 mismatch')
    ledger = json.loads(data)
    if ledger['format'] != 1:
        raise ValueError('Unsupported audit manifest format')
    return ledger


def check_sources(base, head):
    checked = 0
    for path, _, _, (mode, oid) in changes(base, head):
        if mode not in {'100644', '100755'}:
            continue
        if path.endswith('.json'):
            json.loads(git('cat-file', 'blob', oid), parse_constant=reject_json_constant)
        elif path.endswith('.py'):
            compile(git('cat-file', 'blob', oid), path, 'exec')
        elif path.endswith(('.mjs', '.cjs')):
            module_type = 'module' if path.endswith('.mjs') else 'commonjs'
            subprocess.run(
                ['node', '--check', f'--input-type={module_type}', '-'],
                input=git('cat-file', 'blob', oid), check=True,
            )
        else:
            continue
        checked += 1
    return checked


def reject_json_constant(value):
    raise ValueError(f'Invalid JSON constant {value}')


def verify_pr(base, head, output):
    base = git('merge-base', base, head).decode().strip()
    git('fsck', '--full', '--no-dangling', head)
    cache = {}
    commits = [commit_record(oid, cache) for oid in history(head, base)]
    checked = check_sources(base, head)
    write_manifest(output, {'format': 1, 'base': base, 'head': head, 'commits': commits, 'syntax_checked': checked})
    summary(f'### QA checks passed\n\nVerified {len(commits)} commits and {len(cache)} changed Git blobs. '
            f'Syntax checked {checked} changed source or JSON files. See the checksum manifest artifact.\n')


def api(path):
    url = os.environ['GITHUB_API_URL'] + '/repos/' + os.environ['GITHUB_REPOSITORY'] + path
    req = request.Request(url, headers={'Accept': 'application/vnd.github+json',
                                      'Authorization': 'Bearer ' + os.environ['GH_TOKEN']})
    with request.urlopen(req, timeout=30) as response:
        return json.load(response)


def workflow_record(run):
    record = {key: run.get(key) for key in (
        'id', 'run_attempt', 'name', 'event', 'head_sha', 'head_branch', 'status',
        'conclusion', 'created_at', 'run_started_at', 'updated_at', 'html_url',
    )}
    record['head_repository'] = (run.get('head_repository') or {}).get('full_name')
    record['actor'] = (run.get('actor') or {}).get('login')
    record['triggering_actor'] = (run.get('triggering_actor') or {}).get('login')
    return record


def update_runs(records):
    known = {(run['id'], run['run_attempt']): run for run in records}
    current_id = int(os.environ['GITHUB_RUN_ID'])
    visible = {}
    page = 1
    while True:
        batch = api(f'/actions/runs?per_page=100&page={page}')['workflow_runs']
        for run in batch:
            visible.setdefault(run['id'], run)
        if len(batch) < 100:
            break
        page += 1
    for run in visible.values():
        run_id = run['id']
        if run_id == current_id:
            continue
        for attempt in range(1, run['run_attempt']):
            prior = known.get((run_id, attempt))
            if prior and prior['status'] == 'completed':
                continue
            earlier = api(f'/actions/runs/{run_id}/attempts/{attempt}')
            known[run_id, attempt] = workflow_record(earlier)
        known[run_id, run['run_attempt']] = workflow_record(run)
    visible_ids = visible.keys() | {current_id}
    for key, run in list(known.items()):
        if run['id'] not in visible_ids and run['status'] != 'completed':
            updated = api(f"/actions/runs/{run['id']}/attempts/{run['run_attempt']}")
            known[key] = workflow_record(updated)
    return sorted(known.values(), key=lambda run: (
        run['run_started_at'] or run['created_at'], run['id'], run['run_attempt'],
    ))


def summary(text):
    path = os.environ.get('GITHUB_STEP_SUMMARY')
    if path:
        with open(path, 'a', encoding='utf-8') as handle:
            handle.write(text)
    print(text)


def repository_tips():
    refs = git('for-each-ref', '--format=%(refname)%09%(objectname)', 'refs/remotes/origin/')
    branches = {}
    for line in refs.splitlines():
        ref, oid = line.split(b'\t')
        branch = os.fsdecode(ref).removeprefix('refs/remotes/origin/')
        if branch not in {'HEAD', 'qa-ledger'}:
            branches[branch] = oid.decode()
    return branches


def signal_heads(runs):
    repo = os.environ['GITHUB_REPOSITORY'].casefold()
    heads = {
        run['head_sha'] for run in runs
        if run['name'] in {'QA Branch Push Signal', 'Quality Assurance Audit'}
        and run['event'] == 'push' and (run['head_repository'] or '').casefold() == repo
    }
    if os.environ.get('GITHUB_EVENT_NAME') == 'push':
        payload = json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_bytes())
        heads.add(payload.get('after'))
    return sorted(oid for oid in heads if isinstance(oid, str) and re.fullmatch(r'[0-9a-f]{40}', oid)
                  and oid != '0' * 40)


def observed_history(head, branches, runs, known):
    tips = set(branches.values()) | {head}
    missing = []
    for oid in signal_heads(runs):
        if oid in known or oid in tips:
            continue
        exists = subprocess.run(
            ['git', 'cat-file', '-e', f'{oid}^{{commit}}'], stderr=subprocess.DEVNULL,
        ).returncode == 0
        if not exists:
            exists = subprocess.run(
                ['git', 'fetch', '--no-tags', 'origin', oid], stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            ).returncode == 0
        if exists:
            tips.add(oid)
        else:
            missing.append(oid)
    commits = git('rev-list', '--reverse', '--date-order', *sorted(tips)).decode().splitlines()
    return commits, missing


def publish(head):
    remote = git('ls-remote', '--refs', 'origin', LEDGER_REF).split()
    previous = remote[0].decode() if remote else None
    with tempfile.TemporaryDirectory(prefix='qa-audit-') as tmp:
        directory = Path(tmp)
        manifest = {'format': 1, 'head': None, 'commits': [], 'workflow_runs': []}
        if previous:
            git('fetch', '--no-tags', 'origin', LEDGER_REF)
            for filename in (MANIFEST, CHECKSUM):
                (directory / filename).write_bytes(git('show', f'{previous}:{filename}'))
            manifest = read_manifest(directory)
        old_manifest = encode(manifest)
        known = {record['commit']: record for record in manifest['commits']}
        branches = repository_tips()
        runs = update_runs(manifest['workflow_runs'])
        observed, missing = observed_history(head, branches, runs, known)
        git('fsck', '--full', '--no-dangling', head)
        cache = {}
        for oid in observed:
            if oid not in known:
                known[oid] = commit_record(oid, cache)
        manifest['commits'] = sorted(known.values(), key=lambda item: item['committed_unix'])
        manifest['head'] = head
        manifest['reachable_commits'] = history(head)
        manifest['branch_heads'] = branches
        manifest['unavailable_push_commits'] = missing
        manifest['workflow_runs'] = runs
        if encode(manifest) == old_manifest:
            summary('### QA ledger is current\n')
            return
        write_manifest(directory, manifest)
        (directory / 'README.md').write_text(ledger_readme(manifest), encoding='utf-8')
        push_ledger(directory, previous, head)
        summary(f"### QA ledger updated\n\nRecorded {len(known)} commits and "
                f"{len(manifest['workflow_runs'])} workflow attempts. "
                f"[Review the QA ledger]({os.environ['GITHUB_SERVER_URL']}/"
                f"{os.environ['GITHUB_REPOSITORY']}/tree/qa-ledger).\n")


def table_cell(value):
    return html.escape(' '.join((value or '').split())).replace('|', '&#124;')


def ledger_readme(manifest):
    repo = os.environ['GITHUB_SERVER_URL'] + '/' + os.environ['GITHUB_REPOSITORY']
    lines = [
        '# All Medicine QA ledger', '',
        f"Verified default-branch tip [{manifest['head'][:12]}]({repo}/commit/{manifest['head']}).", '',
        'See [audit.json](audit.json) for complete commit, file and workflow records. '
        'Run `sha256sum -c audit.sha256` to check the manifest.', '',
        '## Recent commits across branches by commit time', '',
        '| Committed UTC | Commit | Author | Changed paths |', '| --- | --- | --- | ---: |',
    ]
    for record in manifest['commits'][-15:]:
        oid = record['commit']
        committed = datetime.fromtimestamp(record['committed_unix'], timezone.utc).isoformat()
        lines.append(f'| {committed} | [{oid[:12]}]({repo}/commit/{oid}) | '
                     f'{table_cell(record["author"])} | {len(record["files"])} |')
    if manifest.get('unavailable_push_commits'):
        lines += ['', f"{len(manifest['unavailable_push_commits'])} observed push tips are unavailable from GitHub."]
    lines += ['', '## Recent workflow attempts in UTC', '',
              '| Started | Workflow | Run | Commit | State |', '| --- | --- | --- | --- | --- |']
    for run in manifest['workflow_runs'][-25:]:
        started = run['run_started_at'] or run['created_at']
        oid = run['head_sha']
        state = run['conclusion'] or run['status']
        lines.append(f"| {started} | {table_cell(run['name'])} | [#{run['id']} attempt {run['run_attempt']}]"
                     f"({repo}/actions/runs/{run['id']}/attempts/{run['run_attempt']}) | "
                     f"[{oid[:12]}]({repo}/commit/{oid}) | {state} |")
    return '\n'.join(lines) + '\n'


def push_ledger(directory, previous, head):
    env = dict(os.environ, GIT_INDEX_FILE=str(directory / 'index'),
               GIT_AUTHOR_NAME='github-actions[bot]', GIT_COMMITTER_NAME='github-actions[bot]',
               GIT_AUTHOR_EMAIL='41898282+github-actions[bot]@users.noreply.github.com',
               GIT_COMMITTER_EMAIL='41898282+github-actions[bot]@users.noreply.github.com')
    for filename in (MANIFEST, CHECKSUM, 'README.md'):
        data = (directory / filename).read_bytes()
        oid = git('hash-object', '-w', '--stdin', data=data).decode().strip()
        git('update-index', '--add', '--cacheinfo', f'100644,{oid},{filename}', env=env)
    tree = git('write-tree', env=env).decode().strip()
    parent_args = ['-p', previous] if previous else []
    commit = git('commit-tree', tree, *parent_args, '-m', f'QA ledger for {head[:12]}', env=env).decode().strip()
    verify_object('commit', commit, git('cat-file', 'commit', commit))
    verify_object('tree', tree, git('cat-file', 'tree', tree))
    if git('show', f'{commit}:{MANIFEST}') != (directory / MANIFEST).read_bytes():
        raise ValueError('Candidate audit commit contains unexpected manifest bytes')
    if git('show', f'{commit}:{CHECKSUM}') != checksum_line((directory / MANIFEST).read_bytes()):
        raise ValueError('Candidate audit commit contains unexpected checksum bytes')
    git('push', 'origin', f'{commit}:{LEDGER_REF}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    verify = commands.add_parser('verify')
    verify.add_argument('base')
    verify.add_argument('head')
    verify.add_argument('output', type=Path)
    commands.add_parser('publish')
    args = parser.parse_args()
    if args.command == 'verify':
        verify_pr(args.base, args.head, args.output)
    else:
        publish(git('rev-parse', 'HEAD').decode().strip())


if __name__ == '__main__':
    main()
