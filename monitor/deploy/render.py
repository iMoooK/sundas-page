"""Render the server version of the local dashboard to stdout."""
import re
from pathlib import Path
html = (Path(__file__).resolve().parents[1]/'index.html').read_text()
core = (Path(__file__).resolve().parents[1]/'compare-core.mjs').read_text()
core = re.sub(r'(?m)^export\s+', '', core)
marker = '<!--MONITOR_COMPARE_INLINE-->'
if marker not in html:
    raise ValueError('Dashboard comparison marker missing')
html = html.replace(marker, '<script>(()=>{'+core+'\nwindow.MonitorCompare=Object.freeze({buildDashboardReport});})();</script>', 1)
for old, new in [
    ('<button id="reload">刷新数据</button>', '<form method="post" action="/logout"><button type="button" id="reload">刷新数据</button> <button type="submit">退出登录</button></form>'),
    ("if(!result.ok)throw Error();", "if(result.status===401){location.replace('/login');return}if(!result.ok)throw Error();"),
    (",'本机'", ''),
    (",r.local??'—'", ''),
    ('当前电脑', '各站所在服务器'),
    ('查询结果缓存 60 秒', '服务器每分钟采集，国内站单独同步'),
    ('sources.filter(x=>x.error)', 'sources.filter(x=>x.error||Date.now()-x.time>300000)'),
    (' 读取失败，', ' 数据延迟，'),
]:
    if old not in html:
        raise ValueError('Dashboard changed: '+old)
    html = html.replace(old, new)
print(html, end='')
