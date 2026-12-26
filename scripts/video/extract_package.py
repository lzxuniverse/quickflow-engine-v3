"""Content-based intake of an explicitly selected ZIP; never execute package code."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import sys
import tempfile
import unicodedata
import zipfile

MAX_FILES = 20000
MAX_BYTES = 4 * 1024**3
MAX_ENTRY = 2 * 1024**3


def digest(path):
    result = hashlib.sha256()
    with path.open('rb') as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b''):
            result.update(chunk)
    return result.hexdigest()


def safe_name(name):
    name = name.replace('\\', '/')
    parts = name.rstrip('/').split('/')
    if not name or name.startswith('/') or any(p in ('', '.', '..') for p in parts):
        raise ValueError(f'Unsafe archive path: {name}')
    for part in parts:
        if any(ord(c) < 32 for c in part) or any(c in '<>:"|?*' for c in part) or part.endswith(('.', ' ')):
            raise ValueError(f'Non-portable archive path: {name}')
        if re.fullmatch(r'(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\..*)?', part, re.I):
            raise ValueError(f'Reserved archive path: {name}')
    return '/'.join(parts)


def inventory(root):
    return [{'path': p.relative_to(root).as_posix(), 'size': p.stat().st_size, 'sha256': digest(p)}
            for p in sorted(root.rglob('*')) if p.is_file()]


def cache_valid(report, cache):
    root = Path(report['packageRoot'])
    if not root.is_dir() or root.is_symlink() or not root.resolve().is_relative_to(cache.resolve()):
        return False
    snapshot = Path(report['sourceSnapshot'])
    if not snapshot.resolve().is_relative_to(cache.resolve()) or not snapshot.is_file() or digest(snapshot) != report['source']['sha256']:
        return False
    return inventory(root) == report['files']


def intake(selected, repo):
    selected = selected.resolve(strict=True)
    if not selected.is_file() or not zipfile.is_zipfile(selected):
        raise ValueError('The selected attachment is not a readable ZIP archive (filename is irrelevant).')
    source_hash = digest(selected)
    cache = repo / 'out' / 'intake' / source_hash
    cache.mkdir(parents=True, exist_ok=True)
    cached_report = cache / 'intake.json'
    if cached_report.is_file():
        report = json.loads(cached_report.read_text(encoding='utf-8'))
        if report.get('source', {}).get('sha256') == source_hash and cache_valid(report, cache):
            report['source'].update({'path': str(selected), 'name': selected.name})
            return report
    work = Path(tempfile.mkdtemp(prefix='package-', dir=cache))
    archive = cache / 'source.archive'
    # Snapshot the exact input; extension/basename never chooses a different package.
    if selected != archive:
        shutil.copyfile(selected, archive)
    if digest(archive) != source_hash:
        raise ValueError('Input changed while being copied; retry with the same completed attachment.')
    with zipfile.ZipFile(archive) as package:
        entries = package.infolist()
        if len(entries) > MAX_FILES or sum(e.file_size for e in entries) > MAX_BYTES:
            raise ValueError('Archive exceeds the documented intake capacity; preserve it and review capacity.')
        names = set()
        files = set()
        folders = set()
        checked = []
        for entry in entries:
            name = safe_name(entry.filename)
            key = unicodedata.normalize('NFC', name).casefold()
            mode = entry.external_attr >> 16
            if stat.S_ISLNK(mode) or stat.S_IFMT(mode) not in (0, stat.S_IFREG, stat.S_IFDIR):
                raise ValueError(f'Links/special entries are not supported: {name}')
            if entry.flag_bits & 1:
                raise ValueError(f'Encrypted entry needs an accessible package: {name}')
            if entry.file_size > MAX_ENTRY:
                raise ValueError(f'Entry exceeds the documented intake capacity: {name}')
            if key in names:
                raise ValueError(f'Duplicate/case-colliding archive entry: {name}')
            names.add(key)
            parents = ['/'.join(key.split('/')[:i]) for i in range(1, len(key.split('/')))]
            if any(p in files for p in parents) or (not entry.is_dir() and key in folders):
                raise ValueError(f'File/directory collision: {name}')
            folders.update(parents)
            (folders if entry.is_dir() else files).add(key)
            checked.append((entry, name))
        actual_total = 0
        for entry, name in checked:
            destination = work.joinpath(*name.split('/'))
            if not destination.resolve().is_relative_to(work.resolve()):
                raise ValueError(f'Escaping path: {name}')
            if entry.is_dir():
                destination.mkdir(parents=True, exist_ok=True)
                continue
            destination.parent.mkdir(parents=True, exist_ok=True)
            written = 0
            with package.open(entry) as source, destination.open('xb') as target:
                while chunk := source.read(1024 * 1024):
                    written += len(chunk)
                    actual_total += len(chunk)
                    if written > MAX_ENTRY or actual_total > MAX_BYTES:
                        raise ValueError('Archive exceeds extraction capacity.')
                    target.write(chunk)
    meaningful = [p for p in work.rglob('*') if p.is_file() and '__MACOSX' not in p.parts and p.name != '.DS_Store']
    briefs = [p for p in meaningful if p.name.casefold() == 'brief.md']
    if len(briefs) != 1:
        raise ValueError(f'Expected exactly one BRIEF.md by content inventory; found {len(briefs)}.')
    # Unwrap only a common directory containing all meaningful content, not arbitrary folders by name.
    root = work
    while meaningful and len({p.relative_to(root).parts[0] for p in meaningful}) == 1:
        child = root / meaningful[0].relative_to(root).parts[0]
        if not child.is_dir():
            break
        root = child
    report = {
        'source': {'path': str(selected), 'name': selected.name, 'sha256': source_hash, 'size': selected.stat().st_size},
        'sourceSnapshot': str(archive), 'packageRoot': str(root), 'briefPath': str(briefs[0]),
        'files': inventory(root), 'status': 'intake-complete',
    }
    cached_report.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    return report


if __name__ == '__main__':
    try:
        repository = Path(__file__).resolve().parents[2]
        if str(repository).casefold() != r'E:\Media\quickflow-engine-v3'.casefold() or Path.cwd().resolve() != repository:
            raise ValueError(f'Wrong active repository: {Path.cwd()} (expected {repository})')
        if len(sys.argv) != 2:
            raise ValueError('Pass the exact selected attachment path as one argument.')
        print(json.dumps(intake(Path(sys.argv[1]), repository), ensure_ascii=True))
    except Exception as error:
        print(json.dumps({'error': str(error)}, ensure_ascii=True))
        sys.exit(1)
