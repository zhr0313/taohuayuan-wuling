"""Mix the real-time reader's voice cues with its Web Audio scene capture.

Called by walkthrough.cjs. The listener samples, voice start times and video ticks
share a clock. No audio from an earlier release is used.
"""
import json
from pathlib import Path
import subprocess
import sys

import numpy as np


def mix(base):
    trace = base.with_suffix('.json')
    log = json.loads(trace.read_text(encoding='utf-8'))
    listeners = json.loads(Path(str(base) + '_listener.json').read_text(encoding='utf-8'))
    fps, sample_rate = log['fps'], 44100
    assert len(listeners) == log['count']
    samples = np.fromfile(str(base) + '_field.pcm', dtype='<i2').reshape(-1, 2)
    assert abs(len(samples) - log['count'] * sample_rate / fps) < 1.1
    t = np.arange(len(listeners)) / fps
    x = np.clip((np.array([s['distance'] for s in listeners]) - 2.35) / (10.5 - 2.35), 0., 1.)
    gain = .965 - .778 * x*x * (3 - 2*x)
    gain[[s.get('speech', [''])[0] == 'reply' for s in listeners]] = .85
    for i in range(1, len(gain)):
        gain[i] += (gain[i-1] - gain[i]) * np.exp(-1 / (fps * .12))
    result = samples.astype(np.float32) / 32768
    last = 0
    folder = Path('assets/elder')
    script = json.loads((folder/'dialogue.json').read_text(encoding='utf-8'))
    assert len(log['speech']) == len(script)
    assert {e['name'] for e in log['speech']} == set(script)
    for cue in log['speech']:
        name = cue['name']
        segment = listeners[cue['frame']:cue['end']]
        assert all(s['speech'][0] == name for s in segment)
        start = float(np.median([(cue['frame']+i)/fps - s['speech'][1] for i,s in enumerate(segment)]))
        assert abs(start-cue['start']) < .51/fps
        decoded = subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',folder/(name+'.mp3'),
                                            '-ac','1','-ar',str(sample_rate),'-f','f32le','-'])
        voice = np.frombuffer(decoded, dtype='<f4')
        assert abs(len(voice) / sample_rate - script[name]['duration']) < .01
        a = round(start * sample_rate)
        b = a + len(voice)
        assert last <= a and b <= len(samples) and b <= (cue['end'] + 1) * sample_rate / fps
        level = np.interp(start + np.arange(len(voice)) / sample_rate, t, gain)
        result[a:b] += (voice * level)[:, None]
        last = b
    peak = float(np.max(np.abs(result)))
    norm = min(1.1, .90 / peak)
    result *= norm
    log['sound'].update(peak=peak*norm, rms=float(np.sqrt(np.mean(result**2))), voices=len(log['speech']))
    np.rint(result * 32766).astype('<i2').tofile(base.with_suffix('.pcm'))
    trace.write_text(json.dumps(log, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print('10 voice cues and field recording mixed', log['sound'])


if __name__ == '__main__':
    mix(Path(sys.argv[1]))
