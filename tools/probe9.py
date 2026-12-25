"""Review the V9 Steam movie IDs against current official manifests. Does not store videos."""
import concurrent.futures
import importlib.util
import json
from pathlib import Path

spec = importlib.util.spec_from_file_location('trailers', Path(__file__).with_name('steam-films.py'))
t = importlib.util.module_from_spec(spec)
spec.loader.exec_module(t)
t.TMP = t.ROOT / 'output' / 'film9'
t.TMP.mkdir(exist_ok=True, parents=True)
source = (t.ROOT / 'src' / 'steam9.js').read_text(encoding='utf-8')
items = json.loads(source.split('export const steam9 = ', 1)[1])
picks = {m['steam']: (m['movieId'], m['title'].split(' · ')[0], '商店视频') for m in items.values()}
t.PICKS.update(picks)

def review(i):
    path = t.TMP / f'{i}.verified'
    path.unlink(missing_ok=True)
    try:
        for suffix in ['&l=schinese', '']:
            raw = t.get(f'https://store.steampowered.com/api/appdetails?appids={i}{suffix}', i, 5*1024*1024, cors=False)
            if json.loads(raw).get(str(i), {}).get('success'):
                (t.TMP / f'app-{i}.json').write_bytes(raw)
                break
        else:
            raise ValueError('No app record')
        _, result = t.check(i, False)
        if 'film' in result:
            path.write_text(json.dumps(result, ensure_ascii=False), encoding='utf-8')
            return True
    except (ValueError, KeyError) as error:
        print(i, error)
    return False

if __name__ == '__main__':
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        checked = list(pool.map(review, picks))
    print(sum(checked), '/', len(checked))
    if not all(checked):
        raise SystemExit('Check unavailable titles before regenerating the video index.')
