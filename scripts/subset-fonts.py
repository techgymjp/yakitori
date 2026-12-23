"""画面で使う文字だけに絞ったフォント（fonts/*.woff2）を作る。

アプリはオフラインでも遊べるよう、フォントを同梱している（Google Fonts から読み込まない）。
index.html や lang/*.js の文言を変えて新しい文字を使ったときは、これを実行し直す。

    pip install fonttools brotli
    python3 scripts/subset-fonts.py

フォント（すべて SIL Open Font License 1.1）
  Dela Gothic One・Zen Maru Gothic … 日本語と、英字などの言語
  Noto Sans … ベトナム語・トルコ語（と、ほかのフォントにない記号）
  Noto Sans KR / TC / Thai / Arabic … 韓国語・中国語（繁体字）・タイ語・アラビア語
"""
import glob
import os
import string
import subprocess
import tempfile
import urllib.request

ROOT = os.path.join(os.path.dirname(__file__), '..')
OUT = os.path.join(ROOT, 'fonts')
BASE = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'


def read(path):
    return open(path, encoding='utf-8').read()


def lang_text(*codes):
    return ''.join(read(os.path.join(ROOT, 'lang', f'{c}.js')) for c in codes)


ALL_TEXT = read(os.path.join(ROOT, 'index.html')) + ''.join(read(f) for f in glob.glob(os.path.join(ROOT, 'lang', '*.js')))
COMMON = string.printable + '０１２３４５６７８９×–—…’“”・〜～！？（）：、。「」【】←→⬇▶'

# (出力名, google/fonts のパス, そのフォントで描く文字)
FONTS = [
    ('DelaGothicOne-Regular', 'delagothicone/DelaGothicOne-Regular.ttf', ALL_TEXT),
    ('ZenMaruGothic-Medium', 'zenmarugothic/ZenMaruGothic-Medium.ttf', ALL_TEXT),
    ('ZenMaruGothic-Bold', 'zenmarugothic/ZenMaruGothic-Bold.ttf', ALL_TEXT),
    ('ZenMaruGothic-Black', 'zenmarugothic/ZenMaruGothic-Black.ttf', ALL_TEXT),
    ('NotoSans', 'notosans/NotoSans%5Bwdth,wght%5D.ttf', lang_text('vi', 'tr', 'ru', 'en') + '▶⬇'),
    ('NotoSansKR', 'notosanskr/NotoSansKR%5Bwght%5D.ttf', lang_text('ko')),
    ('NotoSansTC', 'notosanstc/NotoSansTC%5Bwght%5D.ttf', lang_text('zh-TW')),
    ('NotoSansThai', 'notosansthai/NotoSansThai%5Bwdth,wght%5D.ttf', lang_text('th')),
    ('NotoSansArabic', 'notosansarabic/NotoSansArabic%5Bwdth,wght%5D.ttf', lang_text('ar')),
]
LICENSES = {
    'OFL-ZenMaruGothic.txt': 'zenmarugothic/OFL.txt',
    'OFL-DelaGothicOne.txt': 'delagothicone/OFL.txt',
    'OFL-NotoSans.txt': 'notosans/OFL.txt',
}

os.makedirs(OUT, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    for name, rel, text in FONTS:
        chars = set(text) | set(COMMON)
        chars = ''.join(sorted(c for c in chars if c.isprintable() and ord(c) >= 0x20))
        text_file = os.path.join(tmp, name + '.txt')
        open(text_file, 'w', encoding='utf-8').write(chars)
        src = os.path.join(tmp, name + '.ttf')
        urllib.request.urlretrieve(BASE + rel, src)
        dst = os.path.join(OUT, name + '.woff2')
        subprocess.run(['pyftsubset', src, f'--text-file={text_file}', '--flavor=woff2',
                        '--layout-features=*', f'--output-file={dst}'], check=True)
        print(f'{dst}: {os.path.getsize(dst) // 1024} KB')
    for name, rel in LICENSES.items():
        urllib.request.urlretrieve(BASE + rel, os.path.join(OUT, name))
