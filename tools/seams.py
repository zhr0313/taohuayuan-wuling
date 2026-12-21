from heads import head,hand
from collections import defaultdict
from pathlib import Path
import json
def split(part):
 groups=defaultdict(list)
 for i,j in enumerate(part.pick):
  groups[int(j)].append(i)
 return [a for a in groups.values() if len(a)>1]
Path('src/stitch.json').write_text(json.dumps({'face':split(head),'hand':split(hand)},separators=(',',':')))

