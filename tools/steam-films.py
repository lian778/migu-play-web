#!/usr/bin/env python3
"""Build Steam trailer metadata from public AppDetails records. Requires Python 3.9+ and curl.
From the project root: python3 tools/steam-films.py
Add --refresh to fetch the current Steam lists instead of using local records.
If a movie has been removed, review its replacement in AppDetails before changing PICKS.
Probe only manifest texts and tiny byte ranges in each stream. No video is saved.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import json
from pathlib import Path
import re
import subprocess
import time
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parent.parent
TMP = ROOT / 'output' / 'steamfilms'
CORE = {730:'cs2',570:'dota',1172470:'apex',578080:'pubg'}
# Explicit movie IDs keep gameplay / launch selections stable if Steam inserts new
# trailers for DLC, story episodes, cosmetics or events at the top of the list.
PICKS = {
    730: (256972338, 'CS2', '发售预告'),
    570: (256819789, 'DOTA 2', '游戏集锦'),
    1172470: (257490366, 'Apex 英雄', '实机演示'),
    578080: (257200883, '绝地求生', '实机演示'),
    2358720: (256965216, '黑神话：悟空', '实机演示'),
    1551360: (256859757, '极限竞速：地平线 5', '发售预告'),
    1426210: (256827093, '双人成行', '官方预告'),
    1245620: (256846213, '艾尔登法环', '实机演示'),
    2001120: (257108048, '双影奇境', '实机演示'),
    1030300: (257186996, '空洞骑士：丝之歌', '发售预告'),
    1086940: (257327436, '博德之门 3', '发售预告'),
    1091500: (256810254, '赛博朋克 2077', '实机演示'),
    1145350: (257206304, '哈迪斯 2', '实机演示'),
    1145360: (256801288, '哈迪斯', '实机演示'),
    1174180: (256768378, '荒野大镖客 2', '发售预告'),
    1296830: (256869411, '暖雪', '实机演示'),
    1325200: (256821628, '仁王 2 完全版', '发售预告'),
    1366540: (256800538, '戴森球计划', '官方预告'),
    1448440: (256902396, '卧龙：苍天陨落', '实机演示'),
    1593500: (256864004, '战神', '特色预告'),
    1627720: (256902142, '匹诺曹的谎言', '实机演示'),
    1850570: (256878929, '死亡搁浅 导演剪辑版', '发售预告'),
    2246340: (257027128, '怪物猎人：荒野', '官方预告'),
    2420110: (257007287, '地平线 西之绝境', '发售预告'),
    268910: (256705156, '茶杯头', '发售预告'),
    292030: (257439714, '巫师 3：狂猎', '发售预告'),
    367520: (256679401, '空洞骑士', '发售预告'),
    582010: (256721637, '怪物猎人：世界', '官方预告'),
    601150: (256728740, '鬼泣 5', '官方预告'),
    750920: (256719568, '古墓丽影：暗影', '实机演示'),
    814380: (256745700, '只狼：影逝二度', '实机演示'),
    105600: (256785003, '泰拉瑞亚', '官方预告'),
    1260320: (257425708, '猛兽派对', '周年预告'),
    1364780: (256950421, '街头霸王 6', '发售预告'),
    1509960: (256829932, 'PICO PARK', '官方预告'),
    1568590: (256875497, '鹅鸭杀', '实机演示'),
    1623730: (257373728, '幻兽帕鲁', '发售预告'),
    1778820: (256921568, '铁拳 8', '官方预告'),
    227300: (256882174, '欧洲卡车模拟 2', '官方预告'),
    2379780: (257198110, '小丑牌', '实机演示'),
    244210: (2034977, '神力科莎', '发售预告'),
    255710: (256785384, '城市：天际线', '官方预告'),
    289070: (256672699, '文明 VI', '发售预告'),
    322330: (256833381, '饥荒联机版', '实机演示'),
    413150: (256815967, '星露谷物语', '官方预告'),
    477160: (256964165, '人类一败涂地', '周年预告'),
    548430: (256783673, '深岩银河', '实机演示'),
    550: (5268, '求生之路 2', '官方预告'),
    620: (5926, '传送门 2', '合作预告'),
    646570: (256740869, '杀戮尖塔', '发售预告'),
    728880: (256724865, '胡闹厨房 2', '发售预告'),
    892970: (257420513, '英灵神殿', '发售预告'),
}

def app_url(i):
    return f'https://store.steampowered.com/api/appdetails?appids={i}&l=schinese'

def get(url, i, limit=256*1024, sample=False, cors=True):
    parts = urlsplit(url)
    if parts.scheme != 'https' or (cors and (
        not re.fullmatch(r'video(?:\.[a-z]+)?\.steamstatic\.com', parts.netloc)
        or not parts.path.startswith(f'/store_trailers/{i}/')
    )):
        raise ValueError('Unexpected Steam path '+url)
    # All HTTP requests are read-only. Do not follow offsite redirects.
    last = 'unknown'
    for attempt in range(3):
        header = TMP / f'{i}.headers'
        cmd = ['curl','-sSf','--proto','=https','--connect-timeout','4','--max-time','10',
               '--max-filesize',str(limit),'-D',str(header)]
        if cors:
            cmd += ['-H','Origin: http://127.0.0.1:4179']
        if sample:
            cmd += ['--range','0-2047']
        req = subprocess.run(cmd+[url], capture_output=True)
        headers = header.read_text(errors='replace') if header.exists() else ''
        if req.returncode == 0 and req.stdout:
            if cors and not re.search(r'(?im)^access-control-allow-origin:\s*\*\s*$',headers):
                raise ValueError('Missing CORS header at '+url)
            return req.stdout
        last = req.stderr.decode(errors='replace')[:120]
        if attempt < 2:
            time.sleep(0.35+0.4*attempt)
    raise ValueError(f'{url} {last}')

def lookup(i, refresh):
    files = [TMP/f'app-{i}.json']+[ROOT/'output'/p/f'{i}.json' for p in ('packA','pack-b','linkcheck')]
    local = next((p for p in files if p.is_file()), None)
    if refresh or local is None:
        raw = get(app_url(i), i, 5*1024*1024, cors=False)
        obj = json.loads(raw)
        if obj.get(str(i),{}).get('success'):
            files[0].write_bytes(raw)
    else:
        obj = json.loads(local.read_bytes())
    d = obj[str(i)]['data']
    if d['steam_appid'] != i or d['type'] != 'game':
        raise ValueError('AppDetails mismatch')
    choices = d.get('movies', [])
    movie_id = PICKS[i][0]
    result = next((m for m in choices if m['id']==movie_id and m.get('hls_h264')),None)
    if not result:
        raise ValueError('Missing curated trailer. Review movie IDs '+str([m['id'] for m in choices]))
    return result

def manifest(url,i):
    text = get(url,i).decode('utf-8-sig')
    if not text.startswith('#EXTM3U'):
        raise ValueError('Invalid M3U8 '+url)
    return text

def track(url,i):
    text = manifest(url,i)
    init = re.search(r'#EXT-X-MAP:URI="([^"]+)"', text)
    chunks = [s.strip() for s in text.splitlines() if s.strip() and not s.startswith('#')]
    seconds = sum(float(n) for n in re.findall(r'#EXTINF:([0-9.]+)',text))
    if not init or not chunks or seconds<1 or '#EXT-X-ENDLIST' not in text:
        raise ValueError('Incomplete track '+url)
    for part,sign in [(init[1],b'ftyp'),(chunks[0],b'moof')]:
        start = get(urljoin(url,part), i, limit=8192, sample=True)
        if sign not in start:
            raise ValueError('Expected fragmented MP4 '+part)
    return round(seconds,2)

def check(i, refresh):
    movie_id, name, kind = PICKS[i]
    try:
        movie = lookup(i,refresh)
        url = movie['hls_h264']
        master = manifest(url,i)
        streams = re.findall(r'#EXT-X-STREAM-INF:([^\r\n]+)\r?\n([^\r\n]+)',master)
        options = [(int(m[1]),p) for a,p in streams if 'avc1' in a and (m:=re.search('RESOLUTION=[0-9]+x([0-9]+)',a))]
        audio = re.search(r'#EXT-X-MEDIA:TYPE=AUDIO,[^\r\n]*?URI="([^"]+)"',master)
        if not options or not audio:
            raise ValueError('Expected H.264 with audio')
        height,video = min(options,key=lambda p:abs(p[0]-720))
        duration = track(urljoin(url,video.strip()),i)
        a_duration = track(urljoin(url,audio[1]),i)
        film = dict(title=f'{name} · {kind}',url=url,steam=i,movieId=movie_id,duration=duration)
        info = dict(film=film,original=movie['name'].strip(),height=height,audio=a_duration)
        print(f'OK {i} {name} {height}p {duration}s + {a_duration}s',flush=True)
        return i,info
    except Exception as exc:
        print(f'FAIL {i} {name}: {exc}',flush=True)
        return i,dict(error=str(exc))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh',action='store_true',help='Re-fetch AppDetails for each game')
    args=parser.parse_args()
    TMP.mkdir(exist_ok=True,parents=True)
    with ThreadPoolExecutor(max_workers=5) as pool:
        rows = dict(pool.map(lambda i:check(i,args.refresh),PICKS))
    (TMP/'checks.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
    missing=[i for i,r in rows.items() if 'error' in r]
    if missing:
        raise SystemExit(f'Not replacing existing catalogue. Review {missing} in output/steamfilms/checks.json')
    entries={CORE.get(i,'steam'+str(i)):r['film'] for i,r in rows.items()}
    lines=['# Steam 官方预告片', '', f'{date.today().isoformat()} 核对，共 {len(entries)} 款。片源为各游戏在 Steam 商店公开展示的影片。根据片名优先选取实机、发售及本体预告，排除明确标注的剧情专片和扩展包。未逐帧审核剧情内容。', '',
           '表内各项均通过 H.264 主清单、所列分辨率视频清单和音频清单检查。逐轨检查初始化片段与首段的起始字节、媒体格式和跨域响应头。时长按视频清单计算。此项检查不代表已在所有浏览器完整播放。','',
           '项目仅保存索引与官方地址，播放时浏览器直接请求 Steam CDN。未打包原视频。地区、网络与发行商调整可能影响可用性。公开展示前须另行核对使用授权。可用 `python3 tools/steam-films.py --refresh` 复查。', '',
           '|游戏与商店|影片编号与记录|商店片名|播放清单|抽查画质|时长|','|---|---|---|---|---|---|']
    for i,r in rows.items():
        movie_id,name,_=PICKS[i]
        orig=r['original'].replace('|','\\|').replace('\n',' ')
        film=r['film']
        minutes,seconds=divmod(round(film['duration']),60)
        lines.append(f"|[{name}](https://store.steampowered.com/app/{i}/)|[{movie_id}]({app_url(i)})|{orig}|[HLS]({film['url']})|{r['height']}p|{minutes}:{seconds:02d}|")
    doc=ROOT/'public'/'art'/'steam-films.md'
    doc.write_text('\n'.join(lines)+'\n',encoding='utf-8')
    module=ROOT/'src'/'steamFilms.js'
    module.write_text('// Generated by tools/steam-films.py. See public/art/steam-films.md.\nexport const steamFilms = '+json.dumps(entries,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Published {len(entries)} trailer records.')

if __name__=='__main__':
    main()
